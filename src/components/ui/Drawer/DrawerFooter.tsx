import type { LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { palette } from "@/constants/theme";

export type DrawerFooterAction = {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
};

type DrawerFooterProps = {
  actions: DrawerFooterAction[];
};

export function DrawerFooter({ actions }: DrawerFooterProps) {
  return (
    <View style={styles.footer}>
      {actions.map(({ label, icon: Icon, onPress }) => (
        <Pressable
          key={label}
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={onPress}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Icon size={22} color={palette.drawerIconMuted} strokeWidth={1.5} />
          <Text style={styles.label}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 12,
    paddingBottom: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: palette.drawerDivider,
  },
  action: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    minHeight: 56,
    borderRadius: 16,
  },
  pressed: { backgroundColor: palette.drawerActive },
  label: { color: palette.drawerIconMuted, fontSize: 12, textAlign: "center" },
});
