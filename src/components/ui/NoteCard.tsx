import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { formatNoteDate } from "@/constants/notes";
import { theme } from "@/constants/theme";
import type { Note, NoteColor } from "@/types/note";

const cardColors: Partial<Record<NoteColor, string>> = {
  pink: theme.colors.pink,
  blue: theme.colors.blue,
  green: theme.colors.green,
  yellow: theme.colors.yellow,
  purple: theme.colors.purple,
};

export function NoteCard({ note, onOpen }: { note: Note; onOpen: (note: Note) => void }) {
  const background = cardColors[note.color] ?? theme.colors.surface;
  const colored = !!cardColors[note.color];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Qeyd: ${note.title || "Yeni qeyd"}`}
      onPress={() => onOpen(note)}
      style={({ pressed }) => [styles.card, { backgroundColor: background }, pressed && styles.pressed]}
    >
      {note.color === "texture" && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%" viewBox="0 0 200 200" preserveAspectRatio="none">
            <Path d="M0 55 Q50 15 100 55 T200 55" stroke="#33333A" strokeWidth={1} fill="none" />
            <Path d="M0 100 Q50 60 100 100 T200 100" stroke="#3B3B42" strokeWidth={1} fill="none" />
            <Path d="M0 145 Q50 105 100 145 T200 145" stroke="#33333A" strokeWidth={1} fill="none" />
          </Svg>
        </View>
      )}
      <Text style={[styles.title, colored && styles.darkText]} numberOfLines={3}>
        {note.title || "Yeni qeyd"}
      </Text>
      {!!note.body && (
        <Text style={[styles.preview, colored ? styles.darkPreview : styles.previewBase]} numberOfLines={3}>
          {note.body}
        </Text>
      )}
      <View style={[styles.datePill, note.color === "texture" && styles.texturePill]}>
        <Text style={[styles.dateText, colored && styles.darkText]}>{formatNoteDate(note.updatedAt)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: theme.radius.card,
    padding: theme.spacing.card,
    minHeight: 120,
    marginBottom: theme.spacing.gap,
    justifyContent: "space-between",
    overflow: "hidden",
  },
  pressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
  title: { color: theme.colors.textPrimary, fontSize: theme.font.cardTitle, fontWeight: "600", lineHeight: 24 },
  preview: { marginTop: 8, fontSize: theme.font.preview, lineHeight: 20 },
  previewBase: { color: theme.colors.textSecondary },
  darkText: { color: theme.colors.onColor },
  darkPreview: { color: "#3A3033" },
  datePill: {
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.radius.datePill,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: "flex-start",
    marginTop: 14,
  },
  texturePill: { backgroundColor: "rgba(255,255,255,0.10)" },
  dateText: { color: theme.colors.textSecondary, fontSize: theme.font.datePill },
});
