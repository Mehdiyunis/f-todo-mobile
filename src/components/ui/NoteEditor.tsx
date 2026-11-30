import { Check, RotateCcw, Trash2, X } from "lucide-react-native";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { NOTE_COLORS } from "@/types/note";
import { palette, theme } from "@/constants/theme";
import type { Note, NoteColor } from "@/types/note";

const swatches: Record<NoteColor, string> = {
  none: palette.surface,
  pink: palette.pink,
  blue: palette.blue,
  green: palette.green,
  yellow: palette.yellow,
  purple: palette.purple,
  texture: "#232327",
};

type NoteEditorProps = {
  note: Note | null;
  onChange: (id: string, patch: Partial<Omit<Note, "id">>) => void;
  onDelete: (id: string) => void;
  onRestore: (id: string) => void;
  onDeletePermanently: (id: string) => void;
  onClose: () => void;
};

export function NoteEditor({ note, onChange, onDelete, onRestore, onDeletePermanently, onClose }: NoteEditorProps) {
  if (!note) return null;
  const background = note.color === "none" ? palette.background : swatches[note.color];
  const dark = note.color !== "none" && note.color !== "texture";
  const ink = dark ? palette.onColor : palette.textPrimary;
  const trashed = Boolean(note.deletedAt);
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.safe, { backgroundColor: background }]}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={styles.bar}>
            <PressableIcon label="Bağla" onPress={onClose}><X size={22} color={ink} strokeWidth={1.7}/></PressableIcon>
            <View style={styles.row}>
              {trashed ? (
                <>
                  <PressableIcon label="Bərpa et" onPress={() => { onRestore(note.id); onClose(); }}><RotateCcw size={20} color={ink} strokeWidth={1.7}/></PressableIcon>
                  <PressableIcon label="Tamamilə sil" onPress={() => { onDeletePermanently(note.id); onClose(); }}><Trash2 size={20} color={ink} strokeWidth={1.7}/></PressableIcon>
                </>
              ) : (
                <>
                  <PressableIcon label="Qeydi sil" onPress={() => { onDelete(note.id); onClose(); }}><Trash2 size={20} color={ink} strokeWidth={1.7}/></PressableIcon>
                  <PressableIcon label="Yadda saxla" onPress={onClose}><Check size={22} color={ink} strokeWidth={1.9}/></PressableIcon>
                </>
              )}
            </View>
          </View>
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <TextInput
              style={[styles.title, { color: ink }]}
              value={note.title}
              onChangeText={(value) => onChange(note.id, { title: value })}
              placeholder="Başlıq"
              placeholderTextColor={dark ? "#5a4f52" : theme.colors.textSecondary}
              editable={!trashed}
              autoFocus
            />
            <TextInput
              style={[styles.text, { color: ink }]}
              value={note.body}
              onChangeText={(value) => onChange(note.id, { body: value })}
              placeholder="Fikrini yaz..."
              placeholderTextColor={dark ? "#5a4f52" : theme.colors.textSecondary}
              multiline
              textAlignVertical="top"
              editable={!trashed}
            />
          </ScrollView>
          {!trashed && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={styles.swatchesScroll}
              contentContainerStyle={styles.swatches}
            >
              {NOTE_COLORS.map((color) => (
                <PressableIcon
                  key={color}
                  label={`Rəng: ${color}`}
                  onPress={() => onChange(note.id, { color })}
                >
                  <View
                    style={[
                      styles.swatch,
                      { backgroundColor: swatches[color] },
                      note.color === color && styles.swatchActive,
                    ]}
                  />
                </PressableIcon>
              ))}
            </ScrollView>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

function PressableIcon({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>{children}</Pressable>;
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  bar: { height: 64, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
  row: { flexDirection: "row", gap: 8 },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.6, transform: [{ scale: 0.98 }] },
  body: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  title: { fontSize: theme.font.pageTitle, fontWeight: "700", lineHeight: 42, marginBottom: 14 },
  text: { fontSize: theme.font.preview + 1, lineHeight: 24, minHeight: 240 },
  swatchesScroll: { flexGrow: 0, flexShrink: 0 },
  swatches: {
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 16,
  },
  swatch: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: "#3A3A3D" },
  swatchActive: { borderColor: palette.textPrimary, borderWidth: 2 },
});
