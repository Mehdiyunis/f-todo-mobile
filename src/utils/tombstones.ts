import AsyncStorage from "@react-native-async-storage/async-storage";

/** Cihazda silinmiş, amma hələ Supabase-dən silinməmiş ID-lər. */
export async function readIdList(key: string): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string")
      : [];
  } catch {
    return [];
  }
}

export function writeIdList(key: string, ids: string[]): Promise<void> {
  return AsyncStorage.setItem(key, JSON.stringify(ids)).catch(() => undefined);
}
