import { LayoutGrid, ListFilter } from "lucide-react-native";
import { View } from "react-native";
import { theme } from "@/constants/theme";
import { CircleButton } from "./CircleButton";
import type { AppView } from "./SegmentedControl";
import { SegmentedControl } from "./SegmentedControl";

type HeaderProps = {
  view: AppView;
  onViewChange: (view: AppView) => void;
  gridView: boolean;
  onToggleView: () => void;
  onSort: () => void;
  onHeaderLayout: (top: number) => void;
};

const HEADER_HEIGHT = 64;
const SEGMENT_HEIGHT = 44;

export function Header({ view, onViewChange, gridView, onToggleView, onSort, onHeaderLayout }: HeaderProps) {
  return (
    <View
      style={{
        height: HEADER_HEIGHT,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 15,
      }}
      onLayout={(event) =>
        onHeaderLayout(event.nativeEvent.layout.y + (HEADER_HEIGHT - SEGMENT_HEIGHT) / 2)
      }
    >
      <View style={{ width: 48, height: 48 }} />
      <SegmentedControl value={view} onChange={onViewChange} />
      {view === "notes" ? (
        <CircleButton
          label={gridView ? "Siyahı görünüşünə keç" : "Şəbəkə görünüşünə keç"}
          onPress={onToggleView}
        >
          {gridView ? (
            <ListFilter size={20} color={theme.colors.textPrimary} strokeWidth={1.6} />
          ) : (
            <LayoutGrid size={20} color={theme.colors.textPrimary} strokeWidth={1.6} />
          )}
        </CircleButton>
      ) : (
        <CircleButton label="Sıralama" onPress={onSort}>
          <ListFilter size={20} color={theme.colors.textPrimary} strokeWidth={1.6} />
        </CircleButton>
      )}
    </View>
  );
}
