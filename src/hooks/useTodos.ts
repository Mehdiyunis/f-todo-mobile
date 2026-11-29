import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { User } from "@supabase/supabase-js";
import { TODO_STORAGE_KEY } from "../constants/todo";
import { supabase } from "../services/supabase";
import type { Todo } from "../types/todo";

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
    sessions: {},
  }));
}

export function useTodos(user: User | null, onMessage: SetMessage) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    AsyncStorage.getItem(TODO_STORAGE_KEY)
      .then((raw) => {
        if (!active) return;
        if (!raw) {
          setTodos([]);
        } else {
          const parsed: unknown = JSON.parse(raw);
          if (isTodoList(parsed)) setTodos(parsed);
          else onMessage("Cihazdakı Todo məlumatları oxuna bilmir.");
        }
        setReady(true);
      })
      .catch(() => {
        if (active) {
          onMessage("Cihaz yaddaşından Todo məlumatlarını oxumaq olmadı.");
          setReady(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!ready || !supabase || !user) return;
    const client = supabase;
    const currentUser = user;
    let active = true;

    async function syncTodos() {
      const { data, error } = await client
        .from("todos")
        .select("*")
        .order("created_at", { ascending: true });

      if (!active) return;
      if (error) {
        onMessage(`Todo-ları sinxronlaşdırmaq olmadı: ${error.message}`);
        return;
      }

      const cloudTodos: Todo[] = (data ?? []).map((row: any) => ({
        id: row.id,
        title: row.title,
        createdAt: row.created_at,
        kind: row.kind,
        days: row.days ?? [],
        time: row.time ?? "",
        doneDates: row.done_dates ?? [],
        elapsed: row.elapsed ?? {},
        owner: currentUser.id,
      }));

      const localTodos = todos.filter(
        (todo) => !todo.owner || todo.owner === currentUser.id,
      );
      const mergedTodos = [...cloudTodos];

      for (const todo of localTodos) {
        if (!mergedTodos.some((cloudTodo) => cloudTodo.id === todo.id)) {
          mergedTodos.push({ ...todo, owner: currentUser.id });
        }
      }

      if (mergedTodos.length) {
        const { error: saveError } = await client
          .from("todos")
          .upsert(toDatabaseRows(mergedTodos, currentUser.id));
        if (saveError) {
          onMessage(`Todo-ları sinxronlaşdırmaq olmadı: ${saveError.message}`);
          return;
        }
      }

      const preservedTodos = todos.filter(
        (todo) => todo.owner && todo.owner !== currentUser.id,
      );
      const allTodos = [...preservedTodos, ...mergedTodos];
      setTodos(allTodos);
      await AsyncStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(allTodos));
    }

    void syncTodos();

    return () => {
      active = false;
    };
  }, [ready, user?.id, onMessage]);

  const clear = useCallback(() => {
    setTodos([]);
    void AsyncStorage.removeItem(TODO_STORAGE_KEY);
  }, []);

  const save = useCallback(
    async (nextTodos: Todo[]) => {
      const hiddenTodos = user
        ? todos.filter((todo) => todo.owner && todo.owner !== user.id)
        : todos.filter((todo) => todo.owner);
      const allTodos = [...hiddenTodos, ...nextTodos];
      setTodos(allTodos);
      try {
        await AsyncStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(allTodos));
      } catch {
        onMessage("Todo məlumatlarını cihazda saxlamaq olmadı.");
      }

      if (!supabase || !user) return;

      const { error } = await supabase
        .from("todos")
        .upsert(
          toDatabaseRows(
            nextTodos.filter((todo) => !todo.owner || todo.owner === user.id),
            user.id,
          ),
        );

      if (error) {
        onMessage(`Todo-ları sinxronlaşdırmaq olmadı: ${error.message}`);
      }
    },
    [onMessage, todos, user],
  );

  const visibleTodos = todos.filter((todo) =>
    user ? !todo.owner || todo.owner === user.id : !todo.owner,
  );

  return { todos: visibleTodos, ready, save, clear };
}
