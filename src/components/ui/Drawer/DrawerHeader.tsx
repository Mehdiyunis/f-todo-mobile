import { Pressable, StyleSheet, Text, View } from "react-native";
import { palette } from "@/constants/theme";

type DrawerHeaderProps = {
  onNew: () => void;
};

export function DrawerHeader({ onNew }: DrawerHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>Folders</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Yeni qovluq yarat"
          onPress={onNew}
          style={({ pressed }) => [styles.new, pressed && styles.pressed]}
        >
          <Text style={styles.newText}>New</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 60 },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { color: palette.textSecondary, fontSize: 15 },
  new: { paddingVertical: 4, paddingLeft: 12 },
  newText: { color: palette.new, fontSize: 15, fontWeight: "500" },
  pressed: { opacity: 0.7 },
});
