import "react-native-url-polyfill/auto";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Linking from "expo-linking";
import * as Notifications from "expo-notifications";
import { SafeAreaView } from "react-native-safe-area-context";
import * as WebBrowser from "expo-web-browser";
import { FloatingActionButton } from "@/components/FloatingActionButton";
import {
  WEEKDAY_LABELS as labels,
  MONTH_NAMES as months,
  formatDuration as duration,
  getDateKey as keyOf,
} from "@/constants/todo";
import { supabase as db } from "@/services/supabase";
import { consumeAuthUrl } from "@/services/auth";
import { useTodos } from "@/hooks/useTodos";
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
  const [user, setUser] = useState<User | null>(null);
  const [account, setAccount] = useState(false),
    [login, setLogin] = useState(false),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [name, setName] = useState(""),
    [message, setMessage] = useState("");
  const { todos, ready, save } = useTodos(user, setMessage);
  const [form, setForm] = useState(false),
    [kind, setKind] = useState<"once" | "daily">("once"),
    [title, setTitle] = useState(""),
    [days, setDays] = useState([1, 2, 3, 4, 5, 6, 0]),
    [time, setTime] = useState("09:00");
  const [selected, setSelected] = useState<Todo | null>(null),
    [expanded, setExpanded] = useState(""),
    [now, setNow] = useState(Date.now());
  const today = new Date(),
    todayKey = keyOf(today);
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
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (db) {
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
    }
  }, []);
  useEffect(() => {
    if (Platform.OS === "android") {
      void Notifications.setNotificationChannelAsync("reminders", {
        name: "Xatırlatmalar",
        description: "Gündəlik todo xatırlatmaları",
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#687b5d",
        sound: "default",
        enableVibrate: true,
        enableLights: true,
        showBadge: true,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
        bypassDnd: false,
      }).catch((error) => {
        console.warn("Bildiriş kanalı yaradılmadı:", error);
      });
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
        const start = x.activeSince ?? end,
          delta = Math.floor((end - start) / 1000);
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
      id: `${Date.now()}-${Math.random()}`,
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
    if (!db) {
      setMessage("Supabase bağlantısı yoxdur.");
      return;
    }
    const redirect = Linking.createURL("auth/callback");
    const { data, error } = await db.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirect, skipBrowserRedirect: true },
    });
    if (error || !data.url) {
      setMessage(error?.message ?? "Google girişi alınmadı.");
      return;
    }
    const result = await WebBrowser.openAuthSessionAsync(data.url, redirect);
    if (result.type === "success") {
      const e = await consumeAuthUrl(result.url, db);
      setMessage(e?.message ?? "Uğurla daxil oldunuz.");
    }
  }
  const dateText = `${today.getDate()} ${months[today.getMonth()]}, ${["Bazar", "Bazar ertəsi", "Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə", "Şənbə"][today.getDay()]}`;
  function panel(
    label: string,
    sub: string,
    list: Todo[],
    k: "daily" | "once",
  ) {
    return (
      <View style={s.panel}>
        <View style={s.panelHead}>
          <Text style={[s.symbol, k === "once" && s.warm]}>
            {k === "daily" ? "◷" : "☷"}
          </Text>
          <View style={{ flex: 1 }}>
            <Text style={s.panelTitle}>{label}</Text>
            <Text style={s.sub}>{sub}</Text>
          </View>
          <Text style={s.count}>{list.length}</Text>
        </View>
        {list.length ? (
          list.map((t) => (
            <View key={t.id} style={s.rowWrap}>
              <View style={s.row}>
                <Pressable
                  style={[s.check, t.doneDates.includes(todayKey) && s.checked]}
                  onPress={() => toggle(t)}
                >
                  <Text style={s.checkmark}>
                    {t.doneDates.includes(todayKey) ? "✓" : ""}
                  </Text>
                </Pressable>
                <Pressable style={{ flex: 1 }} onPress={() => setSelected(t)}>
                  <Text
                    style={[s.todo, t.doneDates.includes(todayKey) && s.done]}
                  >
                    {t.title}
                  </Text>
                </Pressable>
                {k === "daily" && <Text style={s.time}>◷ {t.time}</Text>}
                <Pressable onPress={() => setSelected(t)}>
                  <Text style={s.arrow}>›</Text>
                </Pressable>
              </View>
              {k === "daily" && (
                <View style={s.timerRow}>
                  <Text style={s.elapsed}>{duration(seconds(t))}</Text>
                  <Pressable
                    style={s.timer}
                    onPress={() => timer(t, t.activeSince ? "pause" : "start")}
                  >
                    <Text style={s.timerText}>
                      {t.activeSince ? "Ⅱ Pauza" : "▶ Başla"}
                    </Text>
                  </Pressable>
                  {t.activeSince && (
                    <Pressable
                      style={[s.timer, s.stop]}
                      onPress={() => timer(t, "stop")}
                    >
                      <Text style={[s.timerText, { color: "#a56e4d" }]}>
                        ■ Dayandır
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          ))
        ) : (
          <View style={s.empty}>
            <Text style={s.emptyText}>
              {k === "daily"
                ? "Bu gün üçün təkrarlanan iş yoxdur."
                : "Siyahın hələ boşdur."}
            </Text>
            <Pressable
              onPress={() => {
                setKind(k);
                setForm(true);
              }}
            >
              <Text style={s.addText}>
                + {k === "daily" ? "Gündəlik əlavə et" : "İlk todonu yarat"}
              </Text>
            </Pressable>
          </View>
        )}
      </View>
    );
  }
  if (!ready)
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.center}>
          <Image source={require("../../f-square.png")} style={s.loadingLogo} resizeMode="contain" />
          <Text style={s.brand}>F-todo yüklənir…</Text>
        </View>
      </SafeAreaView>
    );
  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <Image source={require("../../f-square.png")} style={s.brandMark} resizeMode="contain" />
        <Pressable
          onPress={() => {
            setAccount(!account);
            setMessage("");
          }}
        >
          <Text style={s.account}>{user ? "Hesab" : "Daxil ol"}</Text>
        </Pressable>
      </View>
      {account ? (
        <ScrollView contentContainerStyle={s.accountPage}>
          <Text style={s.kicker}>F-TODO / HESAB</Text>
          <Text style={s.heroTitle}>
            {user ? "Hesabın" : login ? "Xoş gəldin" : "Hesab yarat"}
          </Text>
          {user ? (
            <>
              <Text style={s.sub}>{user.email}</Text>
              <Pressable style={s.primary} onPress={() => db?.auth.signOut()}>
                <Text style={s.primaryText}>Hesabdan çıx</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={s.sub}>
                Todo-larını cihazlar arasında sinxronlaşdır.
              </Text>
              <Pressable style={s.google} onPress={googleAuth}>
                <Text style={s.googleText}>Google ilə davam et</Text>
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
              />
              <Text style={s.label}>Şifrə</Text>
              <TextInput
                style={s.input}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholder="Şifrə"
              />
              <Pressable style={s.primary} onPress={emailAuth}>
                <Text style={s.primaryText}>
                  {login ? "Daxil ol" : "Hesab yarat"}
                </Text>
              </Pressable>
              <Pressable onPress={() => setLogin(!login)}>
                <Text style={s.switch}>
                  {login
                    ? "Yeni istifadəçisən? Hesab yarat"
                    : "Hesabın var? Daxil ol"}
                </Text>
              </Pressable>
              {message ? <Text style={s.message}>{message}</Text> : null}
            </>
          )}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={s.content}>
          {message ? <Text style={s.message}>{message}</Text> : null}
          <View style={s.dateLine}>
            <Text style={s.dateText}>▦ {dateText}</Text>
            <Text style={s.today}>BU GÜN</Text>
          </View>
          {panel("Gündəlik", "Hər günün kiçik addımları", daily, "daily")}
          {panel("Vaxtsız", "Öz vaxtında tamamla", once, "once")}
          {history.length > 0 && (
            <View style={s.history}>
              <Text style={s.kicker}>ƏVVƏLKİ GÜNLƏR</Text>
              {history.map((k) => {
                const d = new Date(k + "T12:00:00"),
                  items = todos.filter(
                    (t) =>
                      t.kind === "daily" &&
                      t.createdAt.slice(0, 10) <= k &&
                      t.days.includes(d.getDay()),
                  );
                return (
                  <View key={k}>
                    <Pressable
                      style={s.historyRow}
                      onPress={() => setExpanded(expanded === k ? "" : k)}
                    >
                      <Text style={s.historyDate}>
                        {d.getDate()} {months[d.getMonth()]}
                      </Text>
                      <Text style={s.sub}>
                        {items.filter((t) => t.doneDates.includes(k)).length}/
                        {items.length} tamamlandı {expanded === k ? "⌃" : "⌄"}
                      </Text>
                    </Pressable>
                    {expanded === k &&
                      items.map((t) => (
                        <View style={s.historyTask} key={t.id}>
                          <Pressable
                            style={[
                              s.check,
                              t.doneDates.includes(k) && s.checked,
                            ]}
                            onPress={() => toggle(t, k)}
                          >
                            <Text style={s.checkmark}>
                              {t.doneDates.includes(k) ? "✓" : ""}
                            </Text>
                          </Pressable>
                          <Text style={s.todo}>{t.title}</Text>
                        </View>
                      ))}
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}
      {!account && (
        <FloatingActionButton
          onPress={() => {
            setKind("once");
            setForm(true);
          }}
        />
      )}
      <Modal
        visible={form}
        transparent
        animationType="slide"
        onRequestClose={() => setForm(false)}
      >
        <KeyboardAvoidingView
          style={s.shade}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView contentContainerStyle={s.modalScroll}>
            <View style={s.card}>
              <Pressable style={s.close} onPress={() => setForm(false)}>
                <Text style={s.closeText}>×</Text>
              </Pressable>
              <Text style={s.kicker}>f. YENİ TODO</Text>
              <Text style={s.modalTitle}>Bir işə yer aç.</Text>
              <Text style={s.sub}>
                Fikrini yaz, qalanını zamanla həll edərik.
              </Text>
              <Text style={s.label}>Todo başlığı</Text>
              <TextInput
                style={s.input}
                value={title}
                onChangeText={setTitle}
                placeholder="Məsələn, kitabın 10 səhifəsini oxu"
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
                    <Text style={s.sub}>
                      {k === "once"
                        ? "Bir dəfəlik siyahıda qalsın"
                        : "Seçdiyin günlərdə təkrarlansın"}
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
                          style={{
                            color: days.includes(i) ? "#526448" : "#858980",
                            fontSize: 10,
                          }}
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
                  />
                </>
              )}
              <Pressable style={s.primary} onPress={create}>
                <Text style={s.primaryText}>Yadda saxla →</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
      <Modal
        visible={!!selected}
        transparent
        animationType="fade"
        onRequestClose={() => setSelected(null)}
      >
        <View style={s.shade}>
          <View style={s.detail}>
            <Pressable style={s.close} onPress={() => setSelected(null)}>
              <Text style={s.closeText}>×</Text>
            </Pressable>
            <Text style={s.kicker}>
              {selected?.kind === "daily" ? "GÜNDƏLİK TODO" : "VAXTSIZ TODO"}
            </Text>
            <Text style={s.modalTitle}>{selected?.title}</Text>
            <Text style={s.sub}>Bu gün fokus vaxtı</Text>
            <Text style={s.duration}>
              {selected ? duration(seconds(selected)) : "00:00:00"}
            </Text>
            {selected?.kind === "daily" && (
              <Text style={s.sub}>
                Xatırlatma · {selected.time} ·{" "}
                {selected.days.map((d) => labels[d]).join(", ")}
              </Text>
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
              <Text style={{ color: "#b6765e", fontWeight: "700" }}>
                Todonu sil
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default TodoScreen;

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f7f7f3" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    height: 50,
    marginHorizontal: 20,
    borderBottomWidth: 1,
    borderColor: "#e7e7df",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: { fontSize: 17, fontWeight: "700", color: "#292d26" },
  loadingLogo: { width: 88, height: 88, marginBottom: 18 },
  brandMark: {
    width: 27,
    height: 27,
    borderRadius: 9,
  },
  account: { color: "#526448", fontWeight: "700", fontSize: 14 },
  content: { paddingHorizontal: 20, paddingTop: 5, paddingBottom: 80 },
  hero: { paddingTop: 32, paddingBottom: 22 },
  kicker: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
    color: "#7b8a70",
  },
  heroTitle: {
    fontSize: 36,
    lineHeight: 42,
    fontWeight: "700",
    letterSpacing: -1.2,
    color: "#292d26",
    marginTop: 10,
  },
  sub: { color: "#858980", fontSize: 12, lineHeight: 18, marginTop: 5 },
  primary: {
    backgroundColor: "#687b5d",
    borderRadius: 7,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 17,
  },
  primaryText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  dateLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  dateText: { fontSize: 13, color: "#555b50", fontWeight: "600" },
  today: {
    backgroundColor: "#e9eee4",
    color: "#607454",
    fontSize: 9,
    overflow: "hidden",
    borderRadius: 5,
    paddingHorizontal: 7,
    paddingVertical: 4,
    fontWeight: "800",
  },
  panel: {
    backgroundColor: "#fff",
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#e6e6de",
    padding: 15,
    marginBottom: 13,
  },
  panelHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingBottom: 13,
    borderBottomWidth: 1,
    borderColor: "#eeeee8",
  },
  symbol: {
    width: 38,
    height: 38,
    textAlign: "center",
    textAlignVertical: "center",
    borderRadius: 9,
    overflow: "hidden",
    backgroundColor: "#edf1e9",
    color: "#687b5d",
    fontSize: 21,
  },
  warm: { backgroundColor: "#f7eee7", color: "#a56e4d" },
  panelTitle: { fontSize: 16, fontWeight: "700", color: "#2f332d" },
  count: {
    fontSize: 11,
    color: "#757a70",
    backgroundColor: "#f1f2ed",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: "hidden",
  },
  rowWrap: {
    paddingTop: 11,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderColor: "#f0f0ea",
  },
  row: { minHeight: 34, flexDirection: "row", alignItems: "center", gap: 8 },
  check: {
    width: 22,
    height: 22,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "#c9cfc1",
    alignItems: "center",
    justifyContent: "center",
  },
  checked: { backgroundColor: "#718467", borderColor: "#718467" },
  checkmark: { color: "#fff", fontSize: 13, fontWeight: "800" },
  todo: { flexShrink: 1, color: "#41463e", fontSize: 14, lineHeight: 19 },
  done: { color: "#9b9e96", textDecorationLine: "line-through" },
  time: { fontSize: 11, color: "#899080" },
  arrow: { fontSize: 26, lineHeight: 27, color: "#8d9485" },
  timerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 8,
    paddingLeft: 30,
  },
  elapsed: {
    color: "#657357",
    fontSize: 12,
    fontWeight: "700",
    marginRight: "auto",
    fontVariant: ["tabular-nums"],
  },
  timer: {
    backgroundColor: "#edf1e9",
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 5,
  },
  timerText: { color: "#526448", fontSize: 10, fontWeight: "700" },
  stop: { backgroundColor: "#f7eee7" },
  empty: { minHeight: 120, alignItems: "center", justifyContent: "center" },
  emptyText: { fontSize: 12, color: "#858980", marginBottom: 9 },
  addText: { fontSize: 12, color: "#607454", fontWeight: "700" },
  history: { marginTop: 20 },
  historyRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderColor: "#e7e7df",
  },
  historyDate: { fontSize: 13, fontWeight: "600", color: "#52574e" },
  historyTask: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    padding: 10,
    backgroundColor: "#fff",
  },
  accountPage: { padding: 24, paddingTop: 32 },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#5d6258",
    marginTop: 16,
    marginBottom: 7,
  },
  input: {
    height: 45,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e4dc",
    borderRadius: 6,
    paddingHorizontal: 12,
    color: "#343830",
    fontSize: 13,
  },
  google: {
    height: 44,
    borderWidth: 1,
    borderColor: "#deded7",
    backgroundColor: "#fff",
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 18,
  },
  googleText: { fontSize: 13, fontWeight: "700", color: "#383d35" },
  or: { textAlign: "center", color: "#999c93", fontSize: 11, marginTop: 12 },
  switch: {
    textAlign: "center",
    color: "#526448",
    fontWeight: "700",
    marginTop: 17,
    fontSize: 12,
  },
  message: {
    color: "#526448",
    backgroundColor: "#edf1e9",
    padding: 11,
    borderRadius: 5,
    lineHeight: 18,
    marginTop: 14,
    fontSize: 12,
  },
  shade: { flex: 1, backgroundColor: "#20241eb0", justifyContent: "flex-end" },
  modalScroll: { flexGrow: 1, justifyContent: "flex-end" },
  card: {
    backgroundColor: "#f7f7f3",
    padding: 23,
    paddingBottom: 32,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  close: { position: "absolute", top: 11, right: 15, zIndex: 2, padding: 7 },
  closeText: { fontSize: 28, color: "#858980" },
  modalTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#292d26",
    marginTop: 13,
    marginBottom: 2,
  },
  choiceRow: { flexDirection: "row", gap: 8 },
  choice: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#e8e7df",
    borderRadius: 6,
    backgroundColor: "#fff",
    padding: 10,
  },
  choiceOn: { borderColor: "#84977a", backgroundColor: "#f4f6f0" },
  choiceTitle: { fontSize: 12, fontWeight: "700", color: "#41463e" },
  days: { flexDirection: "row", justifyContent: "space-between", gap: 4 },
  day: {
    flex: 1,
    height: 34,
    borderWidth: 1,
    borderColor: "#e4e5dc",
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  dayOn: { backgroundColor: "#e9eee4", borderColor: "#d5dfce" },
  detail: {
    backgroundColor: "#f7f7f3",
    padding: 24,
    margin: 20,
    borderRadius: 12,
  },
  duration: {
    fontSize: 23,
    fontWeight: "700",
    color: "#58614e",
    marginVertical: 10,
    fontVariant: ["tabular-nums"],
  },
  delete: { marginTop: 20, paddingVertical: 10 },
});
