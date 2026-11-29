import { ChevronRight } from "lucide-react-native";
import { Pressable, StyleSheet, Text } from "react-native";
import { palette } from "@/constants/theme";

type MoreItemProps = {
  label: string;
  onPress: () => void;
  highlighted?: boolean;
};

export function MoreItem({ label, onPress, highlighted }: MoreItemProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
    >
      <Text
        style={[styles.label, highlighted && styles.highlighted]}
        numberOfLines={1}
      >
        {label}
      </Text>
      <ChevronRight size={16} color={palette.textSecondary} strokeWidth={1.6} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  pressed: { backgroundColor: palette.drawerActive },
  label: {
    flex: 1,
    color: palette.textPrimary,
    fontSize: 15,
    fontWeight: "400",
  },
  highlighted: { color: palette.accent },
});
