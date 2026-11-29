import { StyleSheet, Text, View } from "react-native";
import { formatNoteDate } from "@/constants/notes";
import { theme } from "@/constants/theme";

export function DatePill({ updatedAt }: { updatedAt: string }) {
  return (
    <View style={styles.pill}>
      <Text style={styles.text}>{formatNoteDate(updatedAt)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.radius.datePill,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: "flex-start",
  },
  text: { color: theme.colors.textSecondary, fontSize: theme.font.datePill },
});
