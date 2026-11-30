import "react-native-url-polyfill/auto";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { ArrowLeft, FilePenLine } from "lucide-react-native";
import * as Linking from "expo-linking";
import * as Notifications from "expo-notifications";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import * as WebBrowser from "expo-web-browser";
import Constants from "expo-constants";
import { BottomBar } from "@/components/ui/BottomBar";
import { DrawerPanel } from "@/components/ui/Drawer/DrawerPanel";
import { GoogleIcon } from "@/components/ui/GoogleIcon";
import { Header } from "@/components/ui/Header";
import { SidebarToggle } from "@/components/ui/SidebarToggle";
import { UpdateBanner } from "@/components/ui/UpdateBanner";
import { MasonryGrid } from "@/components/ui/MasonryGrid";
import { NoteCard } from "@/components/ui/NoteCard";
import { NoteEditor } from "@/components/ui/NoteEditor";
import type { AppView } from "@/components/ui/SegmentedControl";
import { TasksView } from "@/components/ui/TasksView";
import { BASE_FOLDERS, TRASH_FOLDER, noteInFolder } from "@/constants/folders";
import {
  WEEKDAY_LABELS as labels,
  formatDate,
  formatDuration as duration,
  getDateKey as keyOf,
} from "@/constants/todo";
import { palette, theme } from "@/constants/theme";
import { APP_VERSION } from "@/constants/version";
import { useFolders } from "@/hooks/useFolders";
import { useKeyboardOffset } from "@/hooks/useKeyboardOffset";
import { useViewSwipe } from "@/hooks/useViewSwipe";
import { useNotes } from "@/hooks/useNotes";
import { useTodos } from "@/hooks/useTodos";
import { newUuid } from "@/utils/id";
import { supabase as db } from "@/services/supabase";
import { configureGoogleSignIn } from "@/services/google-signin";
import {
  consumeAuthUrl,
  deleteAccount as deleteAccountRecord,
} from "@/services/auth";
import type { Todo } from "@/types/todo";
import type { User } from "@supabase/supabase-js";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function TodoScreen() {
  const insets = useSafeAreaInsets();
  const statusBarH = insets.top || StatusBar.currentHeight || 0;
  const [headerTop, setHeaderTop] = useState(10);
  const [user, setUser] = useState<User | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [account, setAccount] = useState(false);
  const [login, setLogin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const messageOpacity = useRef(new Animated.Value(1)).current;
  const messageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keyboardOffset = useKeyboardOffset();
  const { todos, ready, save, clear: clearTodos } = useTodos(user, setMessage);
  const {
    notes,
    addNote,
    updateNote,
    deleteNote: deleteNoteRecord,
    restoreNote,
    deleteNotePermanently,
    clear: clearNotes,
  } = useNotes(user);
  const noteFolders = useMemo(
    () => notes.flatMap((note) => (note.folder ? [note.folder] : [])),
    [notes],
  );
  const { folders, addFolder, clear: clearFolders } = useFolders(noteFolders);

  const [view, setView] = useState<AppView>("notes");
  const [folder, setFolder] = useState("All");
  const [gridView, setGridView] = useState(true);
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [sortAlphabetical, setSortAlphabetical] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [form, setForm] = useState(false);
  const [kind, setKind] = useState<"once" | "daily">("once");
  const [title, setTitle] = useState("");
  const [days, setDays] = useState([1, 2, 3, 4, 5, 6, 0]);
  const [time, setTime] = useState("09:00");
  const [selected, setSelected] = useState<Todo | null>(null);
  const [now, setNow] = useState(Date.now());

  const { slide: swipeSlide, panHandlers } = useViewSwipe({
    enabled: !account && !drawer && !form && !selected && !editingId,
    onSwipeLeft: () => setView("tasks"),
    onSwipeRight: () => setView("notes"),
  });

  const today = new Date();
  const todayKey = keyOf(today);
  const daily = useMemo(
    () =>
      todos.filter(
        (t) => t.kind === "daily" && t.days.includes(today.getDay()),
      ),
    [todos, todayKey],
  );
  const once = useMemo(
    () =>
      todos.filter(
        (t) => t.kind === "once" && t.createdAt.slice(0, 10) <= todayKey,
      ),
    [todos, todayKey],
  );
  const history = useMemo(() => {
    const all = todos.filter((t) => t.kind === "daily");
    if (!all.length) return [];
    const first = new Date(
      Math.min(...all.map((t) => new Date(t.createdAt).getTime())),
    );
    const d = new Date(today);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - 1);
    const out: string[] = [];
    while (d >= first) {
      const k = keyOf(d);
      if (
        all.some(
          (t) => t.createdAt.slice(0, 10) <= k && t.days.includes(d.getDay()),
        )
      )
        out.push(k);
      d.setDate(d.getDate() - 1);
    }
    return out;
  }, [todos, todayKey]);

  const editingNote = notes.find((note) => note.id === editingId) ?? null;
  const folderCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const name of [...BASE_FOLDERS, ...folders])
      counts[name] = notes.filter((note) => noteInFolder(note, name)).length;
    return counts;
  }, [notes, folders]);
  const visibleNotes = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return notes
      .filter(
        (note) =>
          noteInFolder(note, folder) &&
          (!needle ||
            `${note.title} ${note.body}`.toLocaleLowerCase().includes(needle)),
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, folder, query]);
  const sortedDaily = sortAlphabetical
    ? [...daily].sort((a, b) => a.title.localeCompare(b.title))
    : daily;
  const sortedOnce = sortAlphabetical
    ? [...once].sort((a, b) => a.title.localeCompare(b.title))
    : once;

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (messageTimer.current) clearTimeout(messageTimer.current);
    if (!message) return;
    messageOpacity.stopAnimation();
    messageOpacity.setValue(1);
    messageTimer.current = setTimeout(() => {
      Animated.timing(messageOpacity, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setMessage("");
      });
    }, 3000);
    return () => {
      if (messageTimer.current) clearTimeout(messageTimer.current);
    };
  }, [message, messageOpacity]);
  useEffect(() => {
    if (!db) return;
    db.auth
      .getSession()
      .then(({ data }) => setUser(data.session?.user ?? null));
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    const link = Linking.addEventListener("url", ({ url }) => {
      void consumeAuthUrl(url, db).then((e) => {
        if (e) setMessage(e.message);
      });
    });
    void Linking.getInitialURL().then((u) => {
      if (u) void consumeAuthUrl(u, db);
    });
    return () => {
      subscription.unsubscribe();
      link.remove();
    };
  }, []);
  useEffect(() => {
    if (Platform.OS === "android") {
      void Notifications.setNotificationChannelAsync("reminders", {
        name: "Xatırlatmalar",
        description: "Gündəlik todo xatırlatmaları",
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: palette.accent,
        sound: "default",
        enableVibrate: true,
        enableLights: true,
        showBadge: true,
        lockscreenVisibility:
          Notifications.AndroidNotificationVisibility.PRIVATE,
        bypassDnd: false,
      }).catch((error) => console.warn("Bildiriş kanalı yaradılmadı:", error));
    }
  }, []);

  function seconds(t: Todo) {
    return (
      (t.elapsed[todayKey] ?? 0) +
      (t.activeSince
        ? Math.max(0, Math.floor((now - t.activeSince) / 1000))
        : 0)
    );
  }
  async function toggle(t: Todo, k = todayKey) {
    await save(
      todos.map((x) =>
        x.id === t.id
          ? {
              ...x,
              doneDates: x.doneDates.includes(k)
                ? x.doneDates.filter((d) => d !== k)
                : [...x.doneDates, k],
            }
          : x,
      ),
    );
  }
  async function timer(t: Todo, action: "start" | "pause" | "stop") {
    const end = Date.now();
    await save(
      todos.map((x) => {
        if (x.id !== t.id) return x;
        if (action === "start") return { ...x, activeSince: end };
        const start = x.activeSince ?? end;
        const delta = Math.floor((end - start) / 1000);
        return {
          ...x,
          elapsed: {
            ...x.elapsed,
            [todayKey]: (x.elapsed[todayKey] ?? 0) + delta,
          },
          activeSince: undefined,
        };
      }),
    );
  }
  function elapsed(t: Todo, date = todayKey) {
    return seconds(t) + ((t.elapsed[date] ?? 0) - (t.elapsed[todayKey] ?? 0));
  }
  async function create() {
    if (!title.trim()) return;
    if (kind === "daily" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      Alert.alert("Saatı yoxlayın", "Saatı SS:DD formatında daxil edin.");
      return;
    }
    if (kind === "daily" && !days.length) {
      Alert.alert(
        "Gün seçin",
        "Gündəlik todo üçün ən azı bir gün seçilməlidir.",
      );
      return;
    }
    const t: Todo = {
      id: newUuid(),
      title: title.trim(),
      createdAt: new Date().toISOString(),
      kind,
      days: kind === "daily" ? days : [],
      time: kind === "daily" ? time : "",
      doneDates: [],
      elapsed: {},
      owner: user?.id,
    };
    await save([...todos, t]);
    if (kind === "daily") {
      const p = await Notifications.requestPermissionsAsync();
      if (p.granted)
        for (const day of days) {
          const [hour, minute] = time.split(":").map(Number);
          await Notifications.scheduleNotificationAsync({
            content: { title: "F-todo xatırladır", body: t.title },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
              weekday: day + 1,
              hour,
              minute,
              channelId: "reminders",
            } as any,
          });
        }
    }
    setForm(false);
    setTitle("");
  }
  async function emailAuth() {
    if (!db) {
      setMessage(
        "Supabase bağlantısı yoxdur. mobile/.env faylında açarları əlavə edin.",
      );
      return;
    }
    const r = login
      ? await db.auth.signInWithPassword({ email, password })
      : await db.auth.signUp({
          email,
          password,
          options: {
            data: { username: name },
            emailRedirectTo: Linking.createURL("auth/callback"),
          },
        });
    setMessage(
      r.error?.message ??
        (login
          ? "Uğurla daxil oldunuz."
          : "Təsdiq linki e-poçtunuza göndərildi."),
    );
  }
  async function googleAuth() {
    setGoogleLoading(true);
    try {
      if (!db) {
        setMessage("Supabase bağlantısı yoxdur.");
        return;
      }
      if (Platform.OS !== "web") {
        if (Constants.appOwnership === "expo") {
          setMessage(
            "Native Google Sign-In Expo Go-da işləmir. Quraşdırılmış build APK-ni açın.",
          );
          return;
        }
        let googleSignIn: typeof import("@react-native-google-signin/google-signin");
        try {
          googleSignIn = require("@react-native-google-signin/google-signin");
        } catch (nativeModuleError) {
          console.error(
            "Google Sign-In native module unavailable:",
            nativeModuleError,
          );
          setMessage(
            "Bu tətbiq build-ində Google Sign-In modulu yoxdur. Development APK-ni yenidən build edib quraşdırın.",
          );
          return;
        }
        const { GoogleSignin } = googleSignIn;
        if (!configureGoogleSignIn()) {
          setMessage("Google girişi konfiqurasiya edilməyib. App-i yeniləyin.");
          return;
        }
        await GoogleSignin.hasPlayServices();
        const res = await GoogleSignin.signIn();
        if (res.type === "cancelled") return;
        const idToken = res.data?.idToken ?? (res as any).idToken;
        if (!idToken)
          throw new Error(
            "Google ID token alınmadı. Web client ID-ni yoxlayın.",
          );
        const { error } = await db.auth.signInWithIdToken({
          provider: "google",
          token: idToken,
        });
        if (error) throw error;
        setMessage("Uğurla daxil oldunuz.");
        return;
      }
      const redirectTo = Linking.createURL("auth/callback");
      const { data, error } = await db.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error || !data?.url) {
        setMessage(error?.message ?? "Google girişi alınmadı.");
        return;
      }
      const result = await WebBrowser.openAuthSessionAsync(
        data.url,
        redirectTo,
      );
      if (result.type === "success") {
        const authError = await consumeAuthUrl(result.url, db);
        if (authError) {
          setMessage(authError.message);
          return;
        }
        const { data: sessionData } = await db.auth.getSession();
        setUser(sessionData.session?.user ?? null);
        setMessage(
          sessionData.session
            ? "Uğurla daxil oldunuz."
            : "Giriş təsdiqləndi, amma session yaradılmadı.",
        );
      } else if (result.type === "cancel" || result.type === "dismiss")
        setMessage("Google girişi ləğv edildi.");
    } catch (error) {
      if (Platform.OS !== "web" && Constants.appOwnership !== "expo") {
        const code = (error as { code?: string })?.code;
        if (code === "SIGN_IN_CANCELLED") return;
        if (code === "IN_PROGRESS") {
          setMessage("Google girişi artıq davam edir.");
          return;
        }
        if (code === "PLAY_SERVICES_NOT_AVAILABLE") {
          setMessage("Google Play Services mövcud deyil və ya yenilənməlidir.");
          return;
        }
      }
      setMessage(
        error instanceof Error ? error.message : "Google girişi alınmadı.",
      );
    } finally {
      setGoogleLoading(false);
    }
  }
  async function handleDeleteAccount() {
    setDeleting(true);
    setDeleteError("");
    try {
      const error = await deleteAccountRecord(db);
      if (error) {
        setDeleteError(error);
        return;
      }
      clearTodos();
      clearNotes();
      clearFolders();
      setDeleteConfirm(false);
      setAccount(false);
      setMessage("Hesabın silindi.");
    } catch {
      setDeleteError("Hesab silinərkən xəta baş verdi.");
    } finally {
      setDeleting(false);
    }
  }

  function handleCreate() {
    if (view === "notes") {
      const custom =
        folder !== "All" &&
        folder !== "Uncategorized" &&
        folder !== TRASH_FOLDER
          ? folder
          : undefined;
      setEditingId(addNote(custom).id);
    } else {
      setKind("once");
      setForm(true);
    }
  }
  function createFolder() {
    Alert.prompt(
      "Yeni qovluq",
      "Qovluq adını daxil edin",
      [
        { text: "Ləğv et", style: "cancel" },
        {
          text: "Yarat",
          onPress: (value) => {
            const name = value?.trim();
            if (!name) return;
            if (BASE_FOLDERS.includes(name) || !addFolder(name)) {
              setMessage("Bu qovluq artıq var.");
              return;
            }
            setFolder(name);
            setView("notes");
          },
        },
      ],
      "plain-text",
      "Yeni qovluq",
    );
  }

  if (!ready) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.center}>
          <Image
            source={require("../../f-square.png")}
            style={s.loadingLogo}
            resizeMode="contain"
          />
          <Text style={[s.heroTitle, { fontSize: 18 }]}>F-todo yüklənir…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.safe}>
      {!account ? (
        <>
          <Header
            view={view}
            onViewChange={setView}
            gridView={gridView}
            onToggleView={() => setGridView(!gridView)}
            onSort={() => setSortAlphabetical(!sortAlphabetical)}
            onHeaderLayout={(top) => setHeaderTop(top - statusBarH)}
          />
          <View style={[s.sidebarToggle, { top: statusBarH + headerTop }]}>
            <SidebarToggle onPress={() => setDrawer(!drawer)} />
          </View>
        </>
      ) : null}
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {message ? (
          <Animated.Text
            style={[s.message, { opacity: messageOpacity }]}
            pointerEvents="none"
          >
            {message}
          </Animated.Text>
        ) : null}
        {account ? (
          <ScrollView
            contentContainerStyle={s.accountPage}
            keyboardShouldPersistTaps="handled"
          >
            <Pressable
              onPress={() => setAccount(false)}
              style={s.backIconButton}
              accessibilityRole="button"
            >
              <ArrowLeft size={28} color={palette.accent} strokeWidth={2.5} />
            </Pressable>
            <Text style={s.heroTitle}>
              {user ? "Hesabın" : login ? "Xoş gəldin" : "Hesab yarat"}
            </Text>
            {user ? (
              <>
                <Text style={s.sub}>{user.email}</Text>
                <Text style={s.versionText}>Versiya {APP_VERSION}</Text>
                <Pressable style={s.primary} onPress={() => db?.auth.signOut()}>
                  <Text style={s.primaryText}>Hesabdan çıx</Text>
                </Pressable>
                <Text style={s.dangerLabel}>TƏHLÜKƏLİ ZONA</Text>
                <Pressable
                  style={s.dangerButton}
                  onPress={() => {
                    setDeleteError("");
                    setDeleteConfirm(true);
                  }}
                >
                  <Text style={s.dangerButtonText}>Hesabımı sil</Text>
                </Pressable>
                {deleteConfirm ? (
                  <View style={s.confirmBox}>
                    <Text style={s.sub}>
                      Bu əməliyyat geri qaytarıla bilməz. Hesabın və bütün
                      məlumatların silinəcək.
                    </Text>
                    <Pressable
                      style={[s.dangerButton, s.dangerSolid]}
                      onPress={handleDeleteAccount}
                      disabled={deleting}
                    >
                      <Text style={s.dangerSolidText}>
                        {deleting ? "Silinir…" : "Bəli, hesabımı sil"}
                      </Text>
                    </Pressable>
                    <Pressable
                      style={s.confirmCancel}
                      onPress={() => setDeleteConfirm(false)}
                      disabled={deleting}
                    >
                      <Text style={s.link}>Ləğv et</Text>
                    </Pressable>
                  </View>
                ) : null}
                {deleteError ? (
                  <Text style={s.deleteError}>{deleteError}</Text>
                ) : null}
              </>
            ) : (
              <>
                <Pressable
                  style={s.google}
                  onPress={googleAuth}
                  disabled={googleLoading}
                >
                  <View style={s.googleRow}>
                    <GoogleIcon size={18} />
                    <Text style={s.googleText}>Google ilə davam et</Text>
                  </View>
                </Pressable>
                <Text style={s.or}>və ya e-poçt ilə</Text>
                {!login && (
                  <>
                    <Text style={s.label}>Ad</Text>
                    <TextInput
                      style={s.input}
                      value={name}
                      onChangeText={setName}
                      placeholder="Adın"
                      placeholderTextColor={palette.textSecondary}
                    />
                  </>
                )}
                <Text style={s.label}>E-poçt</Text>
                <TextInput
                  style={s.input}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="sen@example.com"
                  placeholderTextColor={palette.textSecondary}
                />
                <Text style={s.label}>Şifrə</Text>
                <TextInput
                  style={s.input}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  placeholder="Şifrə"
                  placeholderTextColor={palette.textSecondary}
                />
                <Pressable style={s.primary} onPress={emailAuth}>
                  <Text style={s.primaryText}>
                    {login ? "Daxil ol" : "Hesab yarat"}
                  </Text>
                </Pressable>
                <Pressable onPress={() => setLogin(!login)} style={s.back}>
                  <Text style={s.link}>
                    {login
                      ? "Yeni istifadəçisən? Hesab yarat"
                      : "Hesabın var? Daxil ol"}
                  </Text>
                </Pressable>
              </>
            )}
          </ScrollView>
        ) : (
          <Animated.View
            style={[s.flex, { transform: [{ translateX: swipeSlide }] }]}
            {...panHandlers}
          >
            {view === "notes" ? (
              <ScrollView
                style={s.scroll}
                contentContainerStyle={[
                  s.notesContent,
                  visibleNotes.length === 0 && s.notesContentEmpty,
                ]}
                keyboardShouldPersistTaps="handled"
              >
                <Text style={s.pageTitle}>{folder}</Text>
                {visibleNotes.length === 0 ? (
                  <View style={s.emptyState}>
                    <FilePenLine
                      size={80}
                      color={palette.textSecondary}
                      strokeWidth={1}
                    />
                    <Text style={s.emptyText}>Bu qovluq boşdur</Text>
                  </View>
                ) : (
                  <MasonryGrid listView={!gridView}>
                    {visibleNotes.map((note) => (
                      <NoteCard
                        key={note.id}
                        note={note}
                        onOpen={(n) => setEditingId(n.id)}
                      />
                    ))}
                  </MasonryGrid>
                )}
              </ScrollView>
            ) : (
              <TasksView
                todos={todos}
                dailyTodos={sortedDaily}
                onceTodos={sortedOnce}
                previousDays={history}
                today={today}
                todayKey={todayKey}
                query={query}
                elapsed={elapsed}
                onCreate={() => {
                  setKind("once");
                  setForm(true);
                }}
                onToggleDone={toggle}
                onOpenDetails={setSelected}
              />
            )}
            <BottomBar
              query={query}
              onQueryChange={setQuery}
              onCreate={handleCreate}
              createLabel={view === "notes" ? "Yeni qeyd" : "Yeni tapşırıq"}
            />
          </Animated.View>
        )}
      </KeyboardAvoidingView>

      <DrawerPanel
        visible={drawer}
        onClose={() => setDrawer(false)}
        folders={[...BASE_FOLDERS, ...folders]}
        counts={folderCounts}
        selected={folder}
        onSelectFolder={(name) => {
          setFolder(name);
          setView("notes");
          setDrawer(false);
        }}
        onNewFolder={() => {
          createFolder();
          setDrawer(false);
        }}
        email={user?.email ?? null}
        onLogin={() => {
          setLogin(true);
          setAccount(true);
          setDrawer(false);
        }}
        onSignup={() => {
          setLogin(false);
          setAccount(true);
          setDrawer(false);
        }}
        onSignOut={() => {
          void db?.auth.signOut();
          setDrawer(false);
        }}
        onAccount={() => {
          setAccount(true);
          setDrawer(false);
        }}
        onSettings={() => {}}
      />

      <NoteEditor
        note={editingNote}
        onChange={updateNote}
        onDelete={deleteNoteRecord}
        onRestore={restoreNote}
        onDeletePermanently={deleteNotePermanently}
        onClose={() => {
          if (
            editingNote &&
            (!editingNote.title.trim() || !editingNote.body.trim())
          ) {
            deleteNotePermanently(editingNote.id);
          }
          setEditingId(null);
        }}
      />

      <Modal
        visible={form}
        transparent
        animationType="slide"
        onRequestClose={() => setForm(false)}
      >
        <View style={[s.shade, { paddingBottom: keyboardOffset }]}>
          <ScrollView
            contentContainerStyle={s.modalScroll}
            keyboardShouldPersistTaps="handled"
          >
            <View style={s.card}>
              <Pressable style={s.close} onPress={() => setForm(false)}>
                <Text style={s.closeText}>×</Text>
              </Pressable>
              <Text style={s.heroTitle}>Bir işə yer aç.</Text>
              <Text style={s.sub}>
                Fikrini yaz, qalanını zamanla həll edərik.
              </Text>
              <Text style={s.label}>Todo başlığı</Text>
              <TextInput
                style={s.input}
                value={title}
                onChangeText={setTitle}
                placeholder="Məsələn, kitabın 10 səhifəsini oxu"
                placeholderTextColor={palette.textSecondary}
                maxLength={120}
              />
              <Text style={s.label}>Təkrarlanma</Text>
              <View style={s.choiceRow}>
                {(["once", "daily"] as const).map((k) => (
                  <Pressable
                    key={k}
                    style={[s.choice, kind === k && s.choiceOn]}
                    onPress={() => setKind(k)}
                  >
                    <Text style={s.choiceTitle}>
                      {k === "once" ? "Vaxtsız" : "Gündəlik"}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {kind === "daily" && (
                <>
                  <Text style={s.label}>Həftənin günləri</Text>
                  <View style={s.days}>
                    {labels.map((x, i) => (
                      <Pressable
                        key={x}
                        style={[s.day, days.includes(i) && s.dayOn]}
                        onPress={() =>
                          setDays(
                            days.includes(i)
                              ? days.length > 1
                                ? days.filter((d) => d !== i)
                                : days
                              : [...days, i],
                          )
                        }
                      >
                        <Text
                          style={[s.dayText, days.includes(i) && s.dayTextOn]}
                        >
                          {x}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  <Text style={s.label}>Xatırlatma saatı (HH:MM)</Text>
                  <TextInput
                    style={s.input}
                    value={time}
                    onChangeText={setTime}
                    placeholder="09:00"
                    placeholderTextColor={palette.textSecondary}
                  />
                </>
              )}
              <Pressable style={s.primary} onPress={create}>
                <Text style={s.primaryText}>Yadda saxla</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal
        visible={!!selected}
        transparent
        animationType="fade"
        onRequestClose={() => setSelected(null)}
      >
        <View style={s.shadeCenter}>
          <View style={s.detail}>
            <Pressable style={s.close} onPress={() => setSelected(null)}>
              <Text style={s.closeText}>×</Text>
            </Pressable>
            <Text style={s.heroTitle}>{selected?.title}</Text>
            {selected?.kind === "daily" && (
              <Text style={s.sub}>Xatırlatma · {selected.time}</Text>
            )}
            <Text style={s.duration}>
              {selected ? duration(seconds(selected)) : "00:00:00"}
            </Text>
            {selected?.kind === "daily" && (
              <View style={s.timerRow}>
                <Pressable
                  style={s.timer}
                  onPress={() =>
                    timer(selected, selected.activeSince ? "pause" : "start")
                  }
                >
                  <Text style={s.timerText}>
                    {selected.activeSince ? "Pauza" : "Başla"}
                  </Text>
                </Pressable>
                {!!selected.activeSince && (
                  <Pressable
                    style={s.timer}
                    onPress={() => timer(selected, "stop")}
                  >
                    <Text style={s.timerText}>Dayandır</Text>
                  </Pressable>
                )}
              </View>
            )}
            <Pressable
              style={s.delete}
              onPress={() =>
                Alert.alert("Todonu sil?", "Bu əməliyyat geri qaytarılmır.", [
                  { text: "Ləğv et", style: "cancel" },
                  {
                    text: "Sil",
                    style: "destructive",
                    onPress: async () => {
                      if (selected) {
                        await save(todos.filter((t) => t.id !== selected.id));
                        if (db && user)
                          await db
                            .from("todos")
                            .delete()
                            .eq("id", selected.id)
                            .eq("user_id", user.id);
                      }
                      setSelected(null);
                    },
                  },
                ])
              }
            >
              <Text style={s.deleteText}>Todonu sil</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <UpdateBanner />
    </SafeAreaView>
  );
}

export default TodoScreen;

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  flex: { flex: 1 },
  sidebarToggle: {
    position: "absolute",
    left: 15,
    width: 48,
    height: 48,
    zIndex: 100,
    elevation: 100,
  },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  loadingLogo: { width: 88, height: 88, marginBottom: 18 },
  scroll: { flex: 1 },
  notesContent: { paddingHorizontal: theme.spacing.screen, paddingBottom: 132 },
  notesContentEmpty: { flexGrow: 1 },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 80,
    gap: 14,
  },
  emptyText: {
    color: palette.textSecondary,
    fontSize: 15,
  },
  pageTitle: {
    color: palette.textPrimary,
    fontSize: 22,
    fontWeight: "700",
    marginTop: 18,
    marginBottom: 18,
  },
  heroTitle: {
    color: palette.textPrimary,
    fontSize: 28,
    fontWeight: "700",
    marginTop: 12,
  },
  sub: {
    color: palette.textSecondary,
    fontSize: 14,
    marginTop: 6,
    lineHeight: 20,
  },
  message: {
    position: "absolute",
    top: 12,
    left: 16,
    right: 16,
    zIndex: 200,
    elevation: 200,
    color: palette.textPrimary,
    backgroundColor: palette.surfaceElevated,
    padding: 12,
    borderRadius: 14,
    fontSize: 13,
  },
  label: {
    color: palette.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 18,
    marginBottom: 8,
  },
  input: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: palette.surfaceElevated,
    paddingHorizontal: 14,
    color: palette.textPrimary,
    fontSize: 15,
  },
  primary: {
    minHeight: 48,
    borderRadius: 999,
    backgroundColor: palette.accent,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
  },
  primaryText: { color: palette.onColor, fontWeight: "700", fontSize: 15 },
  google: {
    minHeight: 48,
    borderRadius: 999,
    backgroundColor: "#4285F4",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
  },
  googleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  googleText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
  or: {
    textAlign: "center",
    color: palette.textSecondary,
    fontSize: 12,
    marginTop: 14,
  },
  back: { alignSelf: "flex-start", paddingVertical: 12 },
  backIconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: palette.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  link: { color: palette.accent, fontSize: 14, fontWeight: "600" },
  accountPage: { padding: 20, paddingBottom: 60 },
  choiceRow: { flexDirection: "row", gap: 10 },
  choice: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    backgroundColor: palette.surfaceElevated,
  },
  choiceOn: { borderWidth: 1, borderColor: palette.accent },
  choiceTitle: { color: palette.textPrimary, fontSize: 14, fontWeight: "600" },
  days: { flexDirection: "row", justifyContent: "space-between", gap: 4 },
  day: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    backgroundColor: palette.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  dayOn: { backgroundColor: palette.accent },
  dayText: { color: palette.textSecondary, fontSize: 10 },
  dayTextOn: { color: palette.onColor, fontWeight: "700" },
  shade: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.74)",
    justifyContent: "flex-end",
  },
  shadeCenter: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.74)",
    justifyContent: "center",
    padding: 16,
  },
  modalScroll: { flexGrow: 1, justifyContent: "flex-end" },
  card: {
    backgroundColor: palette.surface,
    padding: 24,
    paddingBottom: 32,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  detail: { backgroundColor: palette.surface, padding: 24, borderRadius: 24 },
  close: { position: "absolute", top: 14, right: 16, zIndex: 2, padding: 6 },
  closeText: { color: palette.textSecondary, fontSize: 26, lineHeight: 28 },
  duration: {
    color: palette.textPrimary,
    fontSize: 24,
    fontWeight: "700",
    marginVertical: 14,
    fontVariant: ["tabular-nums"],
  },
  timerRow: { flexDirection: "row", gap: 10 },
  timer: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: palette.surfaceElevated,
  },
  timerText: { color: palette.textPrimary, fontSize: 14 },
  delete: { marginTop: 20, paddingVertical: 10 },
  deleteText: { color: palette.accent, fontWeight: "600" },
  dangerLabel: {
    color: palette.textSecondary,
    fontSize: 11,
    fontWeight: "600",
    marginTop: 28,
  },
  dangerButton: {
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: palette.danger,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
  },
  dangerButtonText: { color: palette.danger, fontSize: 14, fontWeight: "600" },
  dangerSolid: { backgroundColor: palette.danger },
  dangerSolidText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
  confirmBox: { marginTop: 10 },
  confirmCancel: { alignSelf: "center", paddingVertical: 12 },
  deleteError: { color: palette.danger, fontSize: 13, marginTop: 10 },
  versionText: { color: palette.textSecondary, fontSize: 12, marginTop: 8 },
});
