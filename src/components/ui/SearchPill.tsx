import { Search } from "lucide-react-native";
import { StyleSheet, TextInput, View } from "react-native";
import { theme } from "@/constants/theme";

export function SearchPill({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <View style={styles.pill}>
      <Search size={20} color={theme.colors.textSecondary} strokeWidth={1.6} />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        placeholder="Search"
        placeholderTextColor={theme.colors.textSecondary}
        accessibilityLabel="Axtarış"
        returnKeyType="search"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flex: 1,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 20,
  },
  input: { flex: 1, color: theme.colors.textPrimary, fontSize: 15 },
});
