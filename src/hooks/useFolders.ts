import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BASE_FOLDERS } from "@/constants/folders";
import { FOLDERS_STORAGE_KEY } from "@/constants/notes";

export function useFolders(noteFolders: string[] = []) {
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

  /** Başqa cihazdan sinxron gələn noteların qovluqları da görünsün. */
  const allFolders = useMemo(() => {
    const list = [...folders];
    for (const raw of noteFolders) {
      const name = raw.trim();
      if (name && !BASE_FOLDERS.includes(name) && !list.includes(name))
        list.push(name);
    }
    return list;
  }, [folders, noteFolders]);

  const addFolder = useCallback(
    (raw: string) => {
      const name = raw.trim();
      if (!name || allFolders.includes(name)) return false;
      const next = [...folders, name];
      setFolders(next);
      void AsyncStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(next));
      return true;
    },
    [allFolders, folders],
  );

  const clear = useCallback(() => {
    setFolders([]);
    void AsyncStorage.removeItem(FOLDERS_STORAGE_KEY);
  }, []);

  return { folders: allFolders, addFolder, clear };
}
