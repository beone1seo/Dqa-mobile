# DQA Mobile

Mobile app for **DQA – دقة للحلول المالية والمراجعة** (Android and iOS, with a web build).
It includes a branded splash screen, swipeable onboarding, Arabic right-to-left sign-in and registration,
email verification, password recovery, guest mode and push notifications.

Built with Expo SDK 58, React Native, Expo Router, React Hook Form + Zod, Reanimated and Gesture
Handler. The React Compiler is enabled.

## Prerequisites

- Node.js 20.19 or newer (developed on Node 22)
- A running DQA Backend API (separate repository: `DQA-Backend`)
- For native builds: Android Studio (Android) and/or Xcode (iOS, macOS only), or [EAS Build](https://docs.expo.dev/build/introduction/)

## Getting started

```bash
npm install
cp .env.example .env     # set EXPO_PUBLIC_API_URL
npm start                # Expo dev server
```

## Scripts

| Command           | Description                                       |
| ----------------- | ------------------------------------------------- |
| `npm start`       | Start the Expo dev server                         |
| `npm run android` | Build and run the native Android app              |
| `npm run ios`     | Build and run the native iOS app                  |
| `npm run web`     | Run in the browser                                |
| `npm run lint`    | ESLint (`expo lint`)                              |
| `npx tsc --noEmit` | Type-check                                       |

## Environment variables

| Variable              | Description |
| --------------------- | ----------- |
| `EXPO_PUBLIC_API_URL` | Backend origin without `/api`. iOS simulator / web: `http://localhost:5000`. Android emulator: `http://10.0.2.2:5000`. Physical device: `http://<your-computer-LAN-IP>:5000` |

Release builds (`NODE_ENV=production`: Gradle/Xcode release, `expo export`, EAS production) read
`.env.production` (committed, public: `https://api.dqaaccounting.com`) before `.env`, so an APK
never ships with the local development URL. A `localhost` URL on a phone points at the phone
itself, and every login / notification request fails with "تعذر الاتصال بالخادم".

`EXPO_PUBLIC_*` values are bundled into the app. **Never put secrets in them.**

## Push notifications

The app shows an in-app intro after sign-in or after entering as a guest. The system permission
dialog only opens when the user taps **Enable**, and the choice is remembered. With permission
granted, the device's Expo push token is registered with the backend, for the signed-in user or
as a guest. Tapping a notification whose data contains `url` (an in-app path such as
`/explore`) opens that screen.

Remote push **does not work in Expo Go on Android** (SDK 53+). It requires a development or
production build with credentials:

1. Link an EAS project: `npx eas init`. This adds `extra.eas.projectId` to `app.json`.
2. **Android:** create a Firebase project, download `google-services.json`, set
   `expo.android.googleServicesFile` in `app.json` and upload the FCM V1 service-account key
   with `eas credentials`.
3. **iOS:** a paid Apple Developer account. Let EAS generate the APNs key (`eas build` / `eas credentials`).
4. Build a development client: `eas build --profile development` (or `npx expo run:android` / `run:ios`).

Without a project ID, or in Expo Go on Android, the app still asks for permission but does not
request a push token. No token is ever faked.

## Input standard

All inputs use the shared components in `src/components/ui`. Forms bind them to React Hook Form
through `src/components/form/form-inputs.tsx` (`useController`). Focused fields use the brand
orange border, and errors use red. See [`docs/inputs.md`](docs/inputs.md).

## Legal documents

The documents always open inside the app (Expo Router; never an external browser or WebView):

- **From Register** (consent checkbox or the screen footer): `/legal-modal?document=terms|privacy`,
  a native modal (`presentation: 'modal'`) over the Register screen, which stays mounted. The close
  button (or Android back / iOS swipe-down) returns to the exact form state.
- **From anywhere else** (footers of the other auth screens): `/legal/terms` and `/legal/privacy`,
  regular screens pushed on the stack; back returns to the previous screen, or Home when there is
  none.

Both presentations render the same screen (`features/legal/components/legal-document-screen.tsx`).
They are not behind the auth guards. Their text and versions are managed from the Admin Dashboard
and loaded from the backend (`GET /api/pages/terms`, `GET /api/pages/privacy`, refetched on screen
focus and pull to refresh); nothing of their content is bundled in the app. Registration fetches the
versions in force (`GET /api/pages/legal/versions`) and sends
`legalConsent: { accepted: true, termsVersion, privacyVersion }`; if the backend refuses them
(documents updated meanwhile), the app refetches the versions and shows the backend message.
"من نحن" (`/about`, from the Home menu) is served the same way (`GET /api/pages/about`). The
link labels and the consent text use the documents' published titles (`GET /api/pages/legal/versions`).

Pages added in the Dashboard open at `/pages/[key]` (by their stable key, never their website
address), drawn with their layout (`sections` = the من نحن screen, `legal` = the legal document
screen); those marked "show in menus" are listed in the Home menu (`GET /api/pages`). Notification
links open a service by its stable id and a page by its key; a service address that is no longer
current (slug changed) is resolved by id, or through `GET /api/redirects/resolve`, and replaced.

## Project structure

```
src/
  app/                  Expo Router routes (screens): (auth), (tabs), legal, legal-modal, onboarding
  api/                  the only place that talks to the backend
    client.ts, config.ts  Axios instance (bearer tokens in SecureStore, refresh-and-retry)
    auth/               one module per operation: register, login, logout, session,
                        email-verification, password-recovery, change-password, types (+ index: authApi)
    notifications/      push subscriptions (+ index: notificationsApi)
  context/              global providers: auth, onboarding, push notifications
  components/ui/        shared UI and input components
  components/form/      React Hook Form bindings for the inputs
  design-system/        tokens, fonts, icons
  features/auth/        validation rules, schemas, form hooks (use-register-form, ...), auth components, token storage
  features/legal/       legal documents content and screen
  features/notifications/ push permission intro, token registration, deep links
  features/onboarding/  swipeable onboarding
  features/splash/      in-app brand splash (matches the native splash)
  hooks/, utils/        shared hooks and helpers
assets/                 images (WebP), brand marks
```

Screens never call Axios directly: their feature hook goes through a context or `src/api`.

`/android` and `/ios` are generated by `npx expo prebuild` and are not committed. `app.json` is
the source of truth for native configuration.
