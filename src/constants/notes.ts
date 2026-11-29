export const NOTES_STORAGE_KEY = "f-todo-notes-v2";
export const FOLDERS_STORAGE_KEY = "f-todo-folders-v1";

export function formatNoteDate(iso: string): string {
  const date = new Date(iso);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() === new Date().getFullYear()
    ? `${month}/${day}`
    : `${month}/${day}/${date.getFullYear()}`;
}
