import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react-native";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { formatDate, formatDuration } from "@/constants/todo";
import { theme } from "@/constants/theme";
import type { Todo } from "@/types/todo";
import { TaskItem } from "./TaskItem";

type TasksViewProps = {
  todos: Todo[];
  dailyTodos: Todo[];
  onceTodos: Todo[];
  previousDays: string[];
  today: Date;
  todayKey: string;
  query: string;
  elapsed: (todo: Todo, date?: string) => number;
  onCreate: () => void;
  onToggleDone: (todo: Todo, date?: string) => void;
  onOpenDetails: (todo: Todo) => void;
};

export function TasksView({ todos, dailyTodos, onceTodos, previousDays, today, todayKey, query, elapsed, onCreate, onToggleDone, onOpenDetails }: TasksViewProps) {
  const [completedOpen, setCompletedOpen] = useState(false);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  const needle = query.trim().toLocaleLowerCase();
  const matches = (todo: Todo) => !needle || todo.title.toLocaleLowerCase().includes(needle);
  const todayTodos = [...dailyTodos, ...onceTodos].filter(matches);
  const pending = todayTodos.filter((todo) => !todo.doneDates.includes(todayKey));
  const completed = todayTodos.filter((todo) => todo.doneDates.includes(todayKey));

  function meta(todo: Todo, date = todayKey) {
    const parts: string[] = [];
    if (todo.kind === "daily") {
      if (todo.time) parts.push(todo.time);
      parts.push(formatDuration(elapsed(todo, date)));
    }
    return parts.join(" · ");
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.date}>{formatDate(today)}</Text>
      <Text style={styles.section}>To Be Completed</Text>
      {pending.map((todo) => (
        <TaskItem key={todo.id} title={todo.title} done={false} meta={meta(todo)} onToggle={() => onToggleDone(todo)} onOpen={() => onOpenDetails(todo)} />
      ))}
      {!pending.length && <Text style={styles.empty}>Bu gün üçün açıq tapşırıq yoxdur.</Text>}
      <Pressable style={({ pressed }) => [styles.add, pressed && styles.pressed]} onPress={onCreate}>
        <Plus size={18} color={theme.colors.textPrimary} strokeWidth={1.7}/>
        <Text style={styles.addText}>Yeni tapşırıq</Text>
      </Pressable>
      {!!completed.length && (
        <View style={styles.block}>
          <Pressable style={styles.toggle} onPress={() => setCompletedOpen(!completedOpen)}>
            <Text style={styles.toggleText}>Completed ({completed.length})</Text>
            <ChevronDown size={20} color={theme.colors.textSecondary} style={{ transform: [{ rotate: completedOpen ? "180deg" : "0deg" }] }}/>
          </Pressable>
          {completedOpen && completed.map((todo) => (
            <TaskItem key={todo.id} title={todo.title} done meta={meta(todo)} onToggle={() => onToggleDone(todo)} onOpen={() => onOpenDetails(todo)} />
          ))}
        </View>
      )}
      {previousDays.map((key) => {
        const date = new Date(`${key}T12:00:00`);
        const items = todos.filter((todo) => todo.kind === "daily" && todo.createdAt.slice(0, 10) <= key && todo.days.includes(date.getDay()) && matches(todo));
        if (!items.length) return null;
        const isOpen = expandedDate === key;
        return (
          <View key={key} style={styles.block}>
            <Pressable style={styles.toggle} onPress={() => setExpandedDate(isOpen ? null : key)}>
              <Text style={styles.toggleText}>{formatDate(date)}</Text>
              <ChevronDown size={20} color={theme.colors.textSecondary} style={{ transform: [{ rotate: isOpen ? "180deg" : "0deg" }] }}/>
            </Pressable>
            {isOpen && items.map((todo) => (
              <TaskItem key={todo.id} title={todo.title} done={todo.doneDates.includes(key)} meta={meta(todo, key)} onToggle={() => onToggleDone(todo, key)} onOpen={() => onOpenDetails(todo)} />
            ))}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: theme.spacing.screen, paddingBottom: 132 },
  date: { color: theme.colors.textSecondary, fontSize: 14, marginTop: 18, marginBottom: 26 },
  section: { color: theme.colors.textPrimary, fontSize: theme.font.section, fontWeight: "600", marginBottom: 14 },
  empty: { color: theme.colors.textSecondary, fontSize: 15, paddingVertical: 16 },
  add: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", paddingVertical: 12 },
  addText: { color: theme.colors.textPrimary, fontSize: 15 },
  block: { marginTop: 18 },
  toggle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14 },
  toggleText: { color: theme.colors.textSecondary, fontSize: 16, fontWeight: "600" },
  pressed: { opacity: 0.7 },
});
