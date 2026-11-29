import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import { NOTES_STORAGE_KEY } from "@/constants/notes";
import { purgeExpiredNotes } from "@/constants/folders";
import type { Note } from "@/types/note";

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(NOTES_STORAGE_KEY)
      .then((raw) => {
        if (!active) return;
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        const loaded = Array.isArray(parsed) ? (parsed as Note[]) : [];
        const kept = purgeExpiredNotes(loaded);
        setNotes(kept);
        if (kept.length !== loaded.length)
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

  const commit = useCallback((next: Note[]) => {
    setNotes(next);
    void AsyncStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setNotes((current) => {
        const kept = purgeExpiredNotes(current);
        if (kept.length !== current.length)
          void AsyncStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(kept));
        return kept;
      });
    }, 60 * 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  const addNote = useCallback(
    (folder?: string) => {
      const note: Note = {
        id: `${Date.now()}-${Math.random()}`,
        title: "",
        body: "",
        color: "none",
        folder,
        updatedAt: new Date().toISOString(),
      };
      commit([note, ...notes]);
      return note;
    },
    [notes, commit],
  );

  const updateNote = useCallback(
    (id: string, patch: Partial<Omit<Note, "id">>) => {
      commit(
        notes.map((note) =>
          note.id === id
            ? { ...note, ...patch, updatedAt: new Date().toISOString() }
            : note,
        ),
      );
    },
    [notes, commit],
  );

  const deleteNote = useCallback(
    (id: string) =>
      commit(
        notes.map((note) =>
          note.id === id
            ? { ...note, deletedAt: new Date().toISOString() }
            : note,
        ),
      ),
    [notes, commit],
  );

  const restoreNote = useCallback(
    (id: string) =>
      commit(
        notes.map((note) =>
          note.id === id
            ? { ...note, deletedAt: undefined, updatedAt: new Date().toISOString() }
            : note,
        ),
      ),
    [notes, commit],
  );

  const deleteNotePermanently = useCallback(
    (id: string) => commit(notes.filter((note) => note.id !== id)),
    [notes, commit],
  );

  const clear = useCallback(() => commit([]), [commit]);

  return {
    notes: [...notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    ready,
    addNote,
    updateNote,
    deleteNote,
    restoreNote,
    deleteNotePermanently,
    clear,
  };
}
