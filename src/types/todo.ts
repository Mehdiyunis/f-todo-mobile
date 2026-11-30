export type Todo = {
  id: string;
  title: string;
  createdAt: string;
  kind: "once" | "daily";
  days: number[];
  time: string;
  doneDates: string[];
  elapsed: Record<string, number>;
  activeSince?: number;
  updatedAt?: string;
  owner?: string;
};
