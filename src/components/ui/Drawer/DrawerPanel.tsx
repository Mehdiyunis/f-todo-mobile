import {
  FolderClosed,
  Inbox,
  LayoutGrid,
  ListFilter,
  Lock,
  Trash2,
  UserRound,
} from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import {
  Animated,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useEffect, useRef, useState } from "react";
import { palette, theme } from "@/constants/theme";
import { DrawerFooter, type DrawerFooterAction } from "./DrawerFooter";
import { DrawerHeader } from "./DrawerHeader";
import { FolderItem } from "./FolderItem";
import { MoreItem } from "./MoreItem";

type FolderIcon = {
  icon: LucideIcon;
  color: string;
  background?: string;
  outlined?: boolean;
};

const FOLDER_ICONS: Record<string, FolderIcon> = {
  All: {
    icon: Inbox,
    color: palette.drawerAll,
    background: palette.drawerActive,
  },
  Uncategorized: { icon: FolderClosed, color: palette.drawerAll },
  Locked: { icon: Lock, color: palette.accent },
  "Recently Deleted": { icon: Trash2, color: palette.textSecondary },
};

const CUSTOM_FOLDER_ICON: FolderIcon = {
  icon: FolderClosed,
  color: palette.accent,
  background: palette.drawerActive,
};

type DrawerPanelProps = {
  visible: boolean;
  onClose: () => void;
  folders: string[];
  counts: Record<string, number>;
  selected: string;
  onSelectFolder: (name: string) => void;
  onNewFolder: () => void;
  email: string | null;
  onLogin: () => void;
  onSignup: () => void;
  onSignOut: () => void;
  onAccount: () => void;
  onSort: () => void;
  onToggleView: () => void;
};

export function DrawerPanel({
  visible,
  onClose,
  folders,
  counts,
  selected,
  onSelectFolder,
  onNewFolder,
  email,
  onLogin,
  onSignup,
  onSignOut,
  onAccount,
  onSort,
  onToggleView,
}: DrawerPanelProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const panelWidth = Math.min(width * 0.8, 380);
  const [mounted, setMounted] = useState(visible);
  const slide = useRef(new Animated.Value(-panelWidth)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      return;
    }
    if (!mounted) return;
    Animated.parallel([
      Animated.timing(slide, {
        toValue: -panelWidth,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(fade, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) setMounted(false);
    });
  }, [visible, mounted, panelWidth, slide, fade]);

  useEffect(() => {
    if (!mounted || !visible) return;
    slide.setValue(-panelWidth);
    fade.setValue(0);
    Animated.parallel([
      Animated.timing(slide, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(fade, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();
  }, [mounted, visible, panelWidth, slide, fade]);

  const footerActions: DrawerFooterAction[] = [
    { label: "Sırala", icon: ListFilter, onPress: onSort },
    { label: "Hesab", icon: UserRound, onPress: onAccount },
    { label: "Görünüş", icon: LayoutGrid, onPress: onToggleView },
  ];

  useEffect(() => {
    if (!visible) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [visible, onClose]);

  if (!mounted) return null;

  return (
    <View style={styles.root}>
      <Animated.View
          style={[StyleSheet.absoluteFill, styles.scrim, { opacity: fade }]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Paneli bağla"
            style={StyleSheet.absoluteFill}
            onPress={onClose}
          />
        </Animated.View>
        <Animated.View
          style={[
            styles.panel,
            {
              width: panelWidth,
              left: 0,
              top: 0,
              bottom: 0,
              transform: [{ translateX: slide }],
            },
          ]}
        >
          <DrawerHeader topInset={insets.top} onNew={onNewFolder} />
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {folders.map((name) => {
              const meta = FOLDER_ICONS[name] ?? CUSTOM_FOLDER_ICON;
              return (
                <FolderItem
                  key={name}
                  label={name}
                  count={counts[name] ?? 0}
                  icon={meta.icon}
                  iconColor={meta.color}
                  iconBackground={meta.background}
                  outlined={meta.outlined}
                  active={selected === name}
                  onPress={() => onSelectFolder(name)}
                />
              );
            })}
            <View style={styles.divider} />
            <Text style={styles.sectionTitle}>More</Text>
            {email ? (
              <>
                <MoreItem label={email} onPress={onAccount} />
                <MoreItem label="Çıxış" onPress={onSignOut} />
              </>
            ) : (
              <>
                <MoreItem label="Daxil ol" onPress={onLogin} />
                <MoreItem label="Hesab yarat" onPress={onSignup} highlighted />
              </>
            )}
          </ScrollView>
          <DrawerFooter actions={footerActions} />
        </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    elevation: 50,
  },
  scrim: { backgroundColor: "rgba(0,0,0,0.35)" },
  panel: {
    position: "absolute",
    backgroundColor: palette.drawer,
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
    borderTopRightRadius: theme.radius.drawer,
    borderBottomRightRadius: theme.radius.drawer,
    overflow: "hidden",
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 8, paddingTop: 4, paddingBottom: 8 },
  divider: {
    height: 1,
    backgroundColor: palette.drawerDivider,
    marginHorizontal: 12,
    marginTop: 8,
    marginBottom: 10,
  },
  sectionTitle: {
    color: palette.textSecondary,
    fontSize: 15,
    paddingHorizontal: 12,
    marginBottom: 4,
  },
});
