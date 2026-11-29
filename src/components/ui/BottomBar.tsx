import { PenLine } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { theme } from "@/constants/theme";
import { CircleButton } from "./CircleButton";
import { SearchPill } from "./SearchPill";

type BottomBarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  onCreate: () => void;
  createLabel: string;
};

export function BottomBar({ query, onQueryChange, onCreate, createLabel }: BottomBarProps) {
  return (
    <View style={styles.bar}>
      <SearchPill value={query} onChange={onQueryChange} />
      <CircleButton label={createLabel} onPress={onCreate} size={56}>
        <PenLine size={22} color={theme.colors.textPrimary} strokeWidth={1.6} />
      </CircleButton>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: theme.spacing.screen,
    right: theme.spacing.screen,
    bottom: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
});
