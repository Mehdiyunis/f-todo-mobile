export const NOTE_COLORS = [
  "none",
  "pink",
  "blue",
  "green",
  "yellow",
  "purple",
  "texture",
] as const;

export type NoteColor = (typeof NOTE_COLORS)[number];

export type Note = {
  id: string;
  title: string;
  body: string;
  color: NoteColor;
  folder?: string;
  deletedAt?: string;
  updatedAt: string;
  owner?: string;
};
