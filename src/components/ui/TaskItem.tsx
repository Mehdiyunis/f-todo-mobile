import { Check } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "@/constants/theme";

type TaskItemProps = {
  title: string;
  done: boolean;
  onToggle: () => void;
  onOpen: () => void;
  meta?: string;
};

export function TaskItem({ title, done, onToggle, onOpen, meta }: TaskItemProps) {
  return (
    <View style={[styles.row, done && styles.rowDone]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={done ? "Tamamlanmadı kimi işarələ" : "Tamamlandı kimi işarələ"}
        onPress={onToggle}
        style={({ pressed }) => [styles.check, done && styles.checked, pressed && styles.pressed]}
      >
        {done && <Check size={16} color={theme.colors.background} strokeWidth={2.4} />}
      </Pressable>
      <Pressable onPress={onOpen} style={styles.textWrap}>
        <Text style={[styles.text, done && styles.doneText]} numberOfLines={2}>{title}</Text>
        {!!meta && <Text style={styles.meta}>{meta}</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.task,
    paddingHorizontal: 20,
    paddingVertical: 16,
    minHeight: 60,
    marginBottom: theme.spacing.gap,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  rowDone: { backgroundColor: "#171719" },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: theme.colors.textSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  checked: { backgroundColor: theme.colors.textPrimary, borderColor: theme.colors.textPrimary },
  pressed: { opacity: 0.7 },
  textWrap: { flex: 1 },
  text: { color: theme.colors.textPrimary, fontSize: theme.font.task, lineHeight: 24 },
  doneText: { color: theme.colors.textSecondary, textDecorationLine: "line-through" },
  meta: { color: theme.colors.textSecondary, fontSize: 12, marginTop: 4 },
});
