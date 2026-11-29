import type { LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { palette } from "@/constants/theme";

type FolderItemProps = {
  label: string;
  count: number;
  icon: LucideIcon;
  iconColor: string;
  iconBackground?: string;
  outlined?: boolean;
  active: boolean;
  onPress: () => void;
};

export function FolderItem({
  label,
  count,
  icon: Icon,
  iconColor,
  iconBackground,
  outlined,
  active,
  onPress,
}: FolderItemProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${count} qeyd`}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.item,
        active && styles.active,
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.icon,
          { backgroundColor: iconBackground ?? "transparent" },
          outlined && styles.outlined,
        ]}
      >
        <Icon size={22} color={iconColor} strokeWidth={1.6} />
      </View>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.count}>{count}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  active: { backgroundColor: palette.drawerActive },
  pressed: { opacity: 0.8 },
  icon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  outlined: { borderWidth: 1, borderColor: palette.textSecondary },
  label: {
    flex: 1,
    color: palette.textPrimary,
    fontSize: 15,
    fontWeight: "400",
  },
  count: { color: palette.textSecondary, fontSize: 14 },
});
