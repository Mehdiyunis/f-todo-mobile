import type { ReactNode } from "react";
import { Pressable, StyleSheet } from "react-native";
import { theme } from "@/constants/theme";

type CircleButtonProps = {
  label: string;
  onPress: () => void;
  children: ReactNode;
  size?: number;
};

export function CircleButton({ label, onPress, children, size = 48 }: CircleButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { width: size, height: size, borderRadius: size / 2 },
        pressed && styles.pressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.7, transform: [{ scale: 0.98 }] },
});
