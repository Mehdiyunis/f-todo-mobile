import { Children, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { theme } from "@/constants/theme";

export function MasonryGrid({ children, listView = false }: { children: ReactNode; listView?: boolean }) {
  if (listView) return <View>{children}</View>;
  const items = Children.toArray(children);
  const left = items.filter((_, index) => index % 2 === 0);
  const right = items.filter((_, index) => index % 2 === 1);
  return (
    <View style={styles.grid}>
      <View style={styles.column}>{left}</View>
      <View style={styles.column}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", gap: theme.spacing.gap, alignItems: "flex-start" },
  column: { flex: 1 },
});
