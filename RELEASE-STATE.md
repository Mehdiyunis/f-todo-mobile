# Buraxılış vəziyyəti (bazis)

Son yenilənmə: 2026-11-29

## Native qat (hazırkı APK-da olan)
- `expo ~58.1.0`, `expo-updates ~58.0.23` — OTA quraşdırılıb və build-ə daxildir.
- Pluginlər: `expo-router`, `expo-notifications`, `@react-native-google-signin/google-signin`, `expo-splash-screen`, `expo-web-browser`, `expo-dev-client`.
- `runtimeVersion`: `"1.0.0"` (sabit string; `appVersion` policy deyil). Build-dən **sonra** policy-dən string-ə dəyişildi, dəyər eyni olduğu üçün uyğunluq qorunur.
- `app.json` `version`: `1.0.0`; Android package `az.ftodo.app`; imza: EAS `oU7GB7pTFP` (default keystore).
- Kanallar: `preview`, `development`, `production`.

## Son build
- ID: `14d8d43a-1e4b-4441-bcb6-a763c5324574`
- Profil: `preview`, `distribution: internal`, `buildType: apk`
- Status: `finished` — 2026-11-29 15:40:56
- `version 1.0.0`, `versionCode 3`, `runtimeVersion 1.0.0`
- Fingerprint: `0481eb6154509b3989e9aaecfb850a163ddd65e8`
- EAS artifact: `https://expo.dev/artifacts/eas/atwCCtBNe8LDfS6DYzR4QUnjuibd96JvfGdOQL0awUw.apk`
- Daimi endirmə (sayta qoyuldu, deploy edildi): `https://f-todo.onrender.com/downloads/f-todo.apk?v=1.0.0`

## Update ya build?
**OTA update kifayətdir:** JS/TS kod, UI və stillər, biznes loqikası, string/constant dəyişiklikləri, Metro ilə bundle olunan assetlər, `app.json` `version` dəyişikliyi (runtimeVersion sabit olduğu üçün).
Komanda: `npx eas update --channel preview --environment preview --message "..."`

**Yeni build lazımdır:** native modul əlavə etmək/çıxarmaq/yeniləmək, plugin və ya permission dəyişikliyi, `app.json`-ın native hissəsi (icon, splash, package, orientation, updates.url, runtimeVersion), Expo SDK yüksəltməsi, imza/credential dəyişikliyi.

Hər buraxılışda versiyanı **üç yerdə** artır: bu layihədə `app.json` `version` və `src/constants/version.ts`, veb layihədə `lib/app-version.ts`. Publish etdikdən sonra bu faylı yenilə.
