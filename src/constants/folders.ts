export const BASE_FOLDERS: string[] = ["All", "Uncategorized", "Locked", "Recently Deleted"];
export const LOCKED_FOLDER = "Locked";
export const TRASH_FOLDER = "Recently Deleted";
export const DELETED_RETENTION_DAYS = 30;

type NoteLike = { folder?: string; deletedAt?: string };

export function noteInFolder(note: NoteLike, folder: string): boolean {
  if (folder === TRASH_FOLDER) return Boolean(note.deletedAt);
  if (note.deletedAt) return false;
  if (folder === "All") return note.folder !== LOCKED_FOLDER;
  if (folder === "Uncategorized") return !note.folder;
  return note.folder === folder;
}

export function purgeExpiredNotes<T extends NoteLike>(notes: T[]): T[] {
  const cutoff = Date.now() - DELETED_RETENTION_DAYS * 24 * 60 * 60 * 1000;
  return notes.filter((note) => {
    if (!note.deletedAt) return true;
    const time = Date.parse(note.deletedAt);
    return Number.isNaN(time) || time > cutoff;
  });
}
