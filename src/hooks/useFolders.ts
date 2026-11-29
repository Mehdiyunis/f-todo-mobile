import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import { FOLDERS_STORAGE_KEY } from "@/constants/notes";

export function useFolders() {
  const [folders, setFolders] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(FOLDERS_STORAGE_KEY)
      .then((raw) => {
        if (!active) return;
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        setFolders(
          Array.isArray(parsed)
            ? parsed.filter(
                (x): x is string =>
                  typeof x === "string" && x.trim().length > 0,
              )
            : [],
        );
      })
      .catch(() => {
        if (active) setFolders([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const addFolder = useCallback(
    (raw: string) => {
      const name = raw.trim();
      if (!name || folders.includes(name)) return false;
      const next = [...folders, name];
      setFolders(next);
      void AsyncStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(next));
      return true;
    },
    [folders],
  );

  const clear = useCallback(() => {
    setFolders([]);
    void AsyncStorage.removeItem(FOLDERS_STORAGE_KEY);
  }, []);

  return { folders, addFolder, clear };
}
