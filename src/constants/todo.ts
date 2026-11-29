export const TODO_STORAGE_KEY = "f-todo-items-v1";

export const WEEKDAY_LABELS = [
  "Baz",
  "B.e",
  "\u00c7.a",
  "\u00c7\u0259r",
  "C.a",
  "C\u00fcm",
  "\u015e\u0259n",
];

export const MONTH_NAMES = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avqust",
  "sentyabr",
  "oktyabr",
  "noyabr",
  "dekabr",
];

export const getDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const WEEKDAY_NAMES = [
  "Bazar",
  "Bazar ertəsi",
  "Çərşənbə axşamı",
  "Çərşənbə",
  "Cümə axşamı",
  "Cümə",
  "Şənbə",
];

export const formatDate = (date: Date | null) =>
  date ? `${date.getDate()} ${MONTH_NAMES[date.getMonth()]}, ${WEEKDAY_NAMES[date.getDay()]}` : "—";

export const formatDuration = (seconds: number) =>
  `${String(Math.floor(seconds / 3600)).padStart(2, "0")}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
