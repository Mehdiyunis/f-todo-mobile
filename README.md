# F-todo Mobile

Expo SDK 58 və React Native ilə hazırlanmış todo tətbiqi.

## İnkişaf

```sh
npm install
npm start
```

Supabase istəyə bağlıdır. `.env.example` faylını `.env` kimi kopyalayıb yalnız Supabase **Project URL** və **publishable/anon** açarını daxil edin. `service_role` açarını heç vaxt tətbiqə və ya `EXPO_PUBLIC_*` dəyişəninə qoymayın: bu dəyişənlər mobil tətbiqə daxil edilir. Açar əlavə etdikdən sonra Expo serverini yenidən başladın.

Supabase-də `todos` cədvəli üçün Row Level Security (RLS) aktiv olmalı, `user_id = auth.uid()` şərti ilə SELECT, INSERT, UPDATE və DELETE siyasətləri yaradılmalıdır. Mobil tətbiqdəki anon açar ictimai sayılır; məlumatları RLS qoruyur. `updated_at` sütunu və eyni RLS qaydaları veb layihəsindəki `supabase/schema.sql` ilə də qurulur; hər iki tətbiq bu cədvəli son dəyişiklik qalib qaydası ilə sinxronlaşdırır.

## Android telefona quraşdırma

EAS hesabına daxil olun (`npx eas-cli login`) və EAS layihəsini konfiqurasiya edin (`npx eas-cli build:configure`). Android APK yaratmaq üçün:

```sh
npx eas-cli build --platform android --profile preview
```

Build tamamlandıqda EAS-in verdiyi APK linkini telefonda açıb quraşdırın. USB/ADB ilə quraşdırmaq üçün APK-nı kompüterə endirin və işlədin:

```sh
adb install -r .\f-todo.apk
```

Qoşulmuş Android cihazına son uğurlu EAS build-i quraşdırmaq üçün:

```sh
npx eas-cli build:run --platform android
```

Qeyd: tətbiqdə dəyişiklik etdikdən sonra yeni APK build-i yaratmaq lazımdır. `npm run android` Expo development serverini başladır; ayrıca quraşdırılan APK yaratmır.

## Yoxlama

```sh
npm run typecheck
npm run format:check
```
