import AsyncStorage from "@react-native-async-storage/async-storage";
import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { DELETED_RETENTION_DAYS, purgeExpiredNotes } from "@/constants/folders";
import { NOTES_STORAGE_KEY } from "@/constants/notes";
import { NOTE_DELETED_STORAGE_KEY, SYNC_INTERVAL_MS } from "@/constants/sync";
import { supabase } from "@/services/supabase";
import type { Note } from "@/types/note";
import { isUuid, newUuid } from "@/utils/id";
import { readIdList, writeIdList } from "@/utils/tombstones";
import { useAutoSync } from "./useAutoSync";

function hasContent(note: Note) {
  return note.title.trim().length > 0 && note.body.trim().length > 0;
}

function noteTime(note: Note) {
  const time = Date.parse(note.updatedAt);
  return Number.isNaN(time) ? 0 : time;
}

function isExpired(note: Note) {
  if (!note.deletedAt) return false;
  const time = Date.parse(note.deletedAt);
  if (Number.isNaN(time)) return false;
  return time < Date.now() - DELETED_RETENTION_DAYS * 24 * 60 * 60 * 1000;
}

/** Supabase `id` sütunu UUID-dir; köhnə ID-ləri çevirir. */
function withUuids(notes: Note[]): Note[] {
  return notes.map((note) =>
    isUuid(note.id) ? note : { ...note, id: newUuid() },
  );
}

function fromRow(row: any, userId: string): Note {
  return {
    id: row.id,
    title: row.title ?? "",
    body: row.body ?? "",
    color: row.color ?? "none",
    folder: row.folder ?? undefined,
    deletedAt: row.deleted_at ?? undefined,
    updatedAt: row.updated_at ?? new Date().toISOString(),
    owner: userId,
  };
}

function toRow(note: Note, userId: string) {
  return {
    id: note.id,
    user_id: userId,
    title: note.title,
    body: note.body,
    color: note.color,
    folder: note.folder ?? null,
    deleted_at: note.deletedAt ?? null,
    updated_at: note.updatedAt,
  };
}

export function useNotes(user: User | null) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [ready, setReady] = useState(false);
  const notesRef = useRef<Note[]>([]);
  const deletedRef = useRef<string[]>([]);
  const revisionRef = useRef(0);
  const syncingRef = useRef(false);
  const rerunRef = useRef(false);
  const syncRef = useRef<() => Promise<void>>(async () => {});

  const applyLocal = useCallback(async (next: Note[]) => {
    notesRef.current = next;
    revisionRef.current += 1;
    setNotes(next);
    try {
      await AsyncStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Səssiz: lokal yaddaş xətası sinxronu dayandırmır.
    }
  }, []);

  useEffect(() => {
    let active = true;

    void Promise.all([
      AsyncStorage.getItem(NOTES_STORAGE_KEY),
      readIdList(NOTE_DELETED_STORAGE_KEY),
    ])
      .then(([raw, deleted]) => {
        if (!active) return;
        deletedRef.current = deleted;

        let loaded: Note[] = [];
        if (raw) {
          try {
            const parsed: unknown = JSON.parse(raw);
            if (Array.isArray(parsed)) loaded = parsed as Note[];
          } catch {
            loaded = [];
          }
        }

        const deletedIds = new Set(deleted);
        const kept = purgeExpiredNotes(withUuids(loaded))
          .filter((note) => !deletedIds.has(note.id))
          .filter(hasContent);

        notesRef.current = kept;
        setNotes(kept);
        void AsyncStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(kept));
        setReady(true);
      })
      .catch(() => {
        if (!active) return;
        setNotes([]);
        setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const runSync = useCallback(async () => {
    if (!ready || !supabase || !user) return;
    if (syncingRef.current) {
      rerunRef.current = true;
      return;
    }

    const client = supabase;
    const userId = user.id;
    const revision = revisionRef.current;
    syncingRef.current = true;

    try {
      const { data, error } = await client
        .from("notes")
        .select("*")
        .eq("user_id", userId);
      if (error) return;

      const tombstones = new Set(deletedRef.current);
      const local = notesRef.current;
      const otherOwner = local.filter(
        (note) => note.owner && note.owner !== userId,
      );
      const owned = local.filter(
        (note) => !note.owner || note.owner === userId,
      );

      const merged = new Map<string, Note>();
      for (const row of data ?? []) {
        const note = fromRow(row, userId);
        if (!tombstones.has(note.id)) merged.set(note.id, note);
      }

      const pushIds = new Set<string>();
      for (const note of owned) {
        if (tombstones.has(note.id)) continue;
        const current = merged.get(note.id);
        if (!current || noteTime(note) >= noteTime(current)) {
          merged.set(note.id, { ...note, owner: userId });
          pushIds.add(note.id);
        }
      }

      const expiredIds = [...merged.values()]
        .filter(isExpired)
        .map((note) => note.id);
      for (const id of expiredIds) merged.delete(id);

      const deleteIds = [...new Set([...deletedRef.current, ...expiredIds])];
      if (deleteIds.length) {
        const { error: deleteError } = await client
          .from("notes")
          .delete()
          .in("id", deleteIds);
        if (!deleteError) {
          const remaining = deletedRef.current.filter(
            (id) => !deleteIds.includes(id),
          );
          deletedRef.current = remaining;
          await writeIdList(NOTE_DELETED_STORAGE_KEY, remaining);
        }
      }

      const rows = [...merged.values()]
        .filter((note) => pushIds.has(note.id) && hasContent(note))
        .map((note) => toRow(note, userId));
      if (rows.length) {
        const { error: upsertError } = await client.from("notes").upsert(rows);
        if (upsertError) return;
      }

      if (revisionRef.current !== revision) {
        rerunRef.current = true;
        return;
      }
      await applyLocal([...otherOwner, ...merged.values()]);
    } finally {
      syncingRef.current = false;
      if (rerunRef.current) {
        rerunRef.current = false;
        void syncRef.current();
      }
    }
  }, [applyLocal, ready, user]);

  useEffect(() => {
    syncRef.current = runSync;
  }, [runSync]);

  const requestSync = useCallback(() => {
    void syncRef.current();
  }, []);

  useAutoSync(
    Boolean(ready && user && supabase),
    requestSync,
    SYNC_INTERVAL_MS,
  );

  const commit = useCallback(
    (next: Note[]) => {
      void applyLocal(next);
      requestSync();
    },
    [applyLocal, requestSync],
  );

  useEffect(() => {
    const timer = setInterval(
      () => {
        const current = notesRef.current;
        const kept = purgeExpiredNotes(current);
        if (kept.length !== current.length) void applyLocal(kept);
      },
      60 * 60 * 1000,
    );
    return () => clearInterval(timer);
  }, [applyLocal]);

  const addNote = useCallback(
    (folder?: string) => {
      const note: Note = {
        id: newUuid(),
        title: "",
        body: "",
        color: "none",
        folder,
        updatedAt: new Date().toISOString(),
        owner: user?.id,
      };
      commit([note, ...notesRef.current]);
      return note;
    },
    [commit, user?.id],
  );

  const updateNote = useCallback(
    (id: string, patch: Partial<Omit<Note, "id">>) => {
      commit(
        notesRef.current.map((note) =>
          note.id === id
            ? { ...note, ...patch, updatedAt: new Date().toISOString() }
            : note,
        ),
      );
    },
    [commit],
  );

  const deleteNote = useCallback(
    (id: string) =>
      commit(
        notesRef.current.map((note) =>
          note.id === id
            ? { ...note, deletedAt: new Date().toISOString() }
            : note,
        ),
      ),
    [commit],
  );

  const restoreNote = useCallback(
    (id: string) =>
      commit(
        notesRef.current.map((note) =>
          note.id === id
            ? {
                ...note,
                deletedAt: undefined,
                updatedAt: new Date().toISOString(),
              }
            : note,
        ),
      ),
    [commit],
  );

  const deleteNotePermanently = useCallback(
    (id: string) => {
      const deleted = [...new Set([...deletedRef.current, id])];
      deletedRef.current = deleted;
      void writeIdList(NOTE_DELETED_STORAGE_KEY, deleted);
      commit(notesRef.current.filter((note) => note.id !== id));
    },
    [commit],
  );

  const clear = useCallback(() => {
    deletedRef.current = [];
    void writeIdList(NOTE_DELETED_STORAGE_KEY, []);
    commit([]);
  }, [commit]);

  const visibleNotes = user
    ? notes.filter((note) => !note.owner || note.owner === user.id)
    : notes.filter((note) => !note.owner);

  return {
    notes: [...visibleNotes].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    ),
    ready,
    addNote,
    updateNote,
    deleteNote,
    restoreNote,
    deleteNotePermanently,
    clear,
  };
}
