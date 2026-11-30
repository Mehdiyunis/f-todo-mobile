import AsyncStorage from "@react-native-async-storage/async-storage";
import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { TODO_STORAGE_KEY } from "../constants/todo";
import { SYNC_INTERVAL_MS, TODO_DELETED_STORAGE_KEY } from "../constants/sync";
import { supabase } from "../services/supabase";
import type { Todo } from "../types/todo";
import { isUuid, newUuid } from "../utils/id";
import { readIdList, writeIdList } from "../utils/tombstones";
import { useAutoSync } from "./useAutoSync";

type SetMessage = (message: string) => void;

function isTodoList(value: unknown): value is Todo[] {
  return (
    Array.isArray(value) &&
    value.every(
      (todo) =>
        todo &&
        typeof todo === "object" &&
        typeof todo.id === "string" &&
        typeof todo.title === "string" &&
        typeof todo.createdAt === "string" &&
        (todo.kind === "once" || todo.kind === "daily") &&
        Array.isArray(todo.days) &&
        Array.isArray(todo.doneDates) &&
        typeof todo.elapsed === "object" &&
        todo.elapsed !== null,
    )
  );
}

/** Supabase `id` sütunu UUID-dir; köhnə `Date.now()-random` ID-ləri çevirir. */
function withUuids(todos: Todo[]): Todo[] {
  const used = new Set(todos.map((todo) => todo.id).filter(isUuid));
  return todos.map((todo) => {
    if (isUuid(todo.id)) return todo;
    let id = newUuid();
    while (used.has(id)) id = newUuid();
    used.add(id);
    return { ...todo, id };
  });
}

function todoTime(todo: Todo) {
  const time = Date.parse(todo.updatedAt ?? todo.createdAt);
  return Number.isNaN(time) ? 0 : time;
}

function sameList<T>(a: T[] | undefined, b: T[] | undefined) {
  const left = a ?? [];
  const right = b ?? [];
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function sameRecord<T>(a: Record<string, T> | undefined, b: Record<string, T> | undefined) {
  const left = a ?? {};
  const right = b ?? {};
  const leftKeys = Object.keys(left).sort();
  const rightKeys = Object.keys(right).sort();
  return (
    leftKeys.length === rightKeys.length &&
    leftKeys.every((key, index) => key === rightKeys[index] && left[key] === right[key])
  );
}

function sameTodo(a: Todo, b: Todo) {
  return (
    a.title === b.title &&
    a.createdAt === b.createdAt &&
    a.kind === b.kind &&
    a.time === b.time &&
    a.activeSince === b.activeSince &&
    a.owner === b.owner &&
    sameList(a.days, b.days) &&
    sameList(a.doneDates, b.doneDates) &&
    sameRecord(a.elapsed, b.elapsed)
  );
}

function toDatabaseRows(todos: Todo[], userId: string) {
  return todos.map((todo) => ({
    id: todo.id,
    user_id: userId,
    title: todo.title,
    created_at: todo.createdAt,
    kind: todo.kind,
    days: todo.days,
    time: todo.time,
    done_dates: todo.doneDates,
    elapsed: todo.elapsed,
    updated_at: todo.updatedAt ?? todo.createdAt,
  }));
}

function fromRow(row: any, userId: string): Todo {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    kind: row.kind,
    days: row.days ?? [],
    time: row.time ?? "",
    doneDates: row.done_dates ?? [],
    elapsed: row.elapsed ?? {},
    updatedAt: row.updated_at ?? row.created_at,
    owner: userId,
  };
}

export function useTodos(user: User | null, onMessage: SetMessage) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [ready, setReady] = useState(false);
  const todosRef = useRef<Todo[]>([]);
  const deletedRef = useRef<string[]>([]);
  const revisionRef = useRef(0);
  const syncingRef = useRef(false);
  const rerunRef = useRef(false);
  const syncRef = useRef<() => Promise<void>>(async () => {});

  const applyLocal = useCallback(
    async (next: Todo[], notify: boolean) => {
      todosRef.current = next;
      revisionRef.current += 1;
      setTodos(next);
      try {
        await AsyncStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(next));
      } catch {
        if (notify) onMessage("Todo məlumatlarını cihazda saxlamaq olmadı.");
      }
    },
    [onMessage],
  );

  useEffect(() => {
    let active = true;

    void Promise.all([
      AsyncStorage.getItem(TODO_STORAGE_KEY),
      readIdList(TODO_DELETED_STORAGE_KEY),
    ])
      .then(([raw, deleted]) => {
        if (!active) return;
        deletedRef.current = deleted;

        if (!raw) {
          todosRef.current = [];
          setTodos([]);
          setReady(true);
          return;
        }

        const parsed: unknown = JSON.parse(raw);
        if (!isTodoList(parsed)) {
          onMessage("Cihazdakı Todo məlumatları oxuna bilmir.");
          setReady(true);
          return;
        }

        const deletedIds = new Set(deleted);
        const now = new Date().toISOString();
        const migrated = withUuids(parsed)
          .filter((todo) => !deletedIds.has(todo.id))
          .map((todo) => (todo.updatedAt ? todo : { ...todo, updatedAt: now }));

        todosRef.current = migrated;
        setTodos(migrated);
        void AsyncStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(migrated));
        setReady(true);
      })
      .catch(() => {
        if (!active) return;
        onMessage("Cihaz yaddaşından Todo məlumatlarını oxumaq olmadı.");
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
        .from("todos")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: true });
      if (error) return;

      const tombstones = new Set(deletedRef.current);
      const local = todosRef.current;
      const otherOwner = local.filter(
        (todo) => todo.owner && todo.owner !== userId,
      );
      const owned = local.filter(
        (todo) => !todo.owner || todo.owner === userId,
      );

      const merged = new Map<string, Todo>();
      for (const row of data ?? []) {
        const todo = fromRow(row, userId);
        if (!tombstones.has(todo.id)) merged.set(todo.id, todo);
      }

      const pushIds = new Set<string>();
      for (const todo of owned) {
        if (tombstones.has(todo.id)) continue;
        const current = merged.get(todo.id);
        if (!current || todoTime(todo) > todoTime(current)) {
          merged.set(todo.id, { ...todo, owner: userId });
          pushIds.add(todo.id);
        }
      }

      if (deletedRef.current.length) {
        // Köhnə qeydlərdə UUID olmayan ID-lər qalmış ola bilər; Supabase-ə göndərmə.
        const deleteIds = [...new Set(deletedRef.current.filter(isUuid))];
        if (deleteIds.length) {
          const { error: deleteError } = await client
            .from("todos")
            .delete()
            .in("id", deleteIds);
          if (!deleteError) {
            deletedRef.current = [];
            await writeIdList(TODO_DELETED_STORAGE_KEY, []);
          }
        } else {
          deletedRef.current = [];
          await writeIdList(TODO_DELETED_STORAGE_KEY, []);
        }
      }

      const rows = toDatabaseRows(
        [...merged.values()].filter((todo) => pushIds.has(todo.id)),
        userId,
      );
      if (rows.length) {
        const { error: upsertError } = await client.from("todos").upsert(rows);
        if (upsertError) return;
      }

      if (revisionRef.current !== revision) {
        rerunRef.current = true;
        return;
      }
      await applyLocal([...otherOwner, ...merged.values()], false);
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

  const clear = useCallback(() => {
    deletedRef.current = [];
    void writeIdList(TODO_DELETED_STORAGE_KEY, []);
    void applyLocal([], false);
  }, [applyLocal]);

  const save = useCallback(
    async (inputTodos: Todo[]) => {
      const current = todosRef.current;
      const previousOwned = user
        ? current.filter((todo) => !todo.owner || todo.owner === user.id)
        : current.filter((todo) => !todo.owner);
      const otherOwner = user
        ? current.filter((todo) => todo.owner && todo.owner !== user.id)
        : current.filter((todo) => todo.owner);

      const now = new Date().toISOString();
      const nextOwned = withUuids(inputTodos).map((todo) => {
        const previous = previousOwned.find((item) => item.id === todo.id);
        const owner = user?.id ?? todo.owner;
        return !previous || !sameTodo(previous, todo)
          ? { ...todo, owner, updatedAt: now }
          : { ...todo, owner };
      });

      const nextIds = new Set(nextOwned.map((todo) => todo.id));
      const removed = previousOwned
        .filter((todo) => !nextIds.has(todo.id))
        .map((todo) => todo.id);
      if (removed.length) {
        const deleted = [...new Set([...deletedRef.current, ...removed])];
        deletedRef.current = deleted;
        await writeIdList(TODO_DELETED_STORAGE_KEY, deleted);
      }

      await applyLocal([...otherOwner, ...nextOwned], true);
      requestSync();
    },
    [applyLocal, requestSync, user],
  );

  const visibleTodos = todos.filter((todo) =>
    user ? !todo.owner || todo.owner === user.id : !todo.owner,
  );

  return { todos: visibleTodos, ready, save, clear };
}
