import { useFonts } from "expo-font";
import { DefaultTheme, Stack, ThemeProvider, type Theme } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { colors, TEXT_FONTS } from "@/design-system";
import { AuthProvider, useAuth } from "@/context/auth-context";
import { InboxProvider } from "@/context/inbox-context";
import {
  OnboardingProvider,
  useOnboarding,
} from "@/context/onboarding-context";
import { HomePermissionRequest } from "@/features/notifications/components/home-permission-request";
import { NotificationIntroSheet } from "@/features/notifications/components/notification-intro-sheet";
import { PushNotificationsProvider } from "@/context/push-notifications-context";
import { NotificationToast } from "@/features/notifications/components/notification-toast";
import { useNotificationDeepLinks } from "@/features/notifications/use-notification-deep-links";
import { useReturnToService } from "@/features/questionnaire/use-return-to-service";
import { useReturnToCalculator } from "@/features/calculators/return-after-login";
import { useSeasonalAppIcon } from "@/features/app-icon/use-seasonal-app-icon";
import { BrandSplash } from "@/features/splash/brand-splash";
import { IS_EXPO_GO } from "@/utils/runtime";

// Keep the native splash visible until fonts and the onboarding state are ready.
SplashScreen.preventAutoHideAsync();
// Fade-out options: development and release builds only. Expo Go does not support customizing its
// splash screen (it warns and ignores them), so they are not set there; the splash still hides.
if (!IS_EXPO_GO) SplashScreen.setOptions({ fade: true, duration: 250 });
// Root background = splash navy until the brand splash is gone: whatever shows between the native
// splash and the first JS frame is navy, never black (dark mode) or white. (app.json sets the same
// color natively for new builds.)
const SPLASH_NAVY = "#0A1F3C";
/**
 * Navigation theme: the app is designed light only. Its background is what shows behind screens while
 * they slide or fade; with the dark theme (phone in dark mode) or the navy root it flashed dark blue
 * between pages.
 */
const NAV_THEME: Theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.background, card: colors.background } };
/** Every screen paints its own background, so no root color shows through during transitions. */
const SCREEN_OPTIONS = { headerShown: false, animation: "fade", contentStyle: { backgroundColor: colors.background } } as const;
void SystemUI.setBackgroundColorAsync(SPLASH_NAVY).catch(() => undefined);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(TEXT_FONTS);

  return (
    <GestureHandlerRootView style={[styles.root, { backgroundColor: SPLASH_NAVY }]}>
      <OnboardingProvider>
        <AuthProvider>
          <InboxProvider>
            <PushNotificationsProvider>
              <RootNavigator fontsReady={fontsLoaded || !!fontError} />
            </PushNotificationsProvider>
          </InboxProvider>
        </AuthProvider>
      </OnboardingProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator({ fontsReady }: { fontsReady: boolean }) {
  const { status } = useOnboarding();
  const auth = useAuth();
  const [showSplash, setShowSplash] = useState(true);
  const hideSplash = useCallback(() => {
    setShowSplash(false);
    void SystemUI.setBackgroundColorAsync("#FFFFFF").catch(() => undefined);
  }, []);

  const ready = fontsReady && status !== "loading" && auth.status !== "loading";
  const onboarded = status === "completed";
  const inApp = auth.status === "guest" || auth.status === "authenticated";
  // Push taps open their notification once the session is restored and signed in (a tap made
  // while signed out stays pending until login).
  useNotificationDeepLinks(ready && onboarded && auth.status === "authenticated");
  // Signed in from a service's questions: back to that service.
  useReturnToService(ready && onboarded && auth.status === "authenticated");
  // Signed in from the calculator: back to the calculator screen that was asked for.
  useReturnToCalculator(ready && onboarded && auth.status === "authenticated");
  // Seasonal launcher icon chosen in the Dashboard: applied only while the app is in the background.
  useSeasonalAppIcon();

  // Not ready yet: the native splash (navy) is still on screen.
  if (!ready) return <View style={[styles.root, { backgroundColor: SPLASH_NAVY }]} />;

  return (
    <ThemeProvider value={NAV_THEME}>
      {/*
        White (not the splash navy of the root view) behind the navigator once the brand splash is
        gone: a page leaving or entering never uncovers a navy screen.
      */}
      <View style={[styles.root, { backgroundColor: showSplash ? SPLASH_NAVY : colors.background }]}>
        <Stack screenOptions={SCREEN_OPTIONS}>
          {/* Splash -> onboarding -> login (or guest) -> Home */}
          <Stack.Protected guard={onboarded && inApp}>
            <Stack.Screen name="(tabs)" />
            {/* Services catalogue: all services, sub-services, health check entry (guest or signed in). */}
            <Stack.Screen name="services" options={{ animation: "slide_from_left" }} />
            {/*
              "الآلة الحاسبة": signed-in users only. Reachable in the app (guest or signed in) so that a
              guest who opens it is sent to Login by CalculatorAuthGate and brought back after signing in.
            */}
            <Stack.Screen name="calculator/index" options={{ animation: "slide_from_left" }} />
            <Stack.Screen name="calculator/[page]" options={{ animation: "slide_from_left" }} />
            {/* Full-screen services search (Home's search bar), guests included. */}
            <Stack.Screen name="search" options={{ animation: "fade" }} />
          </Stack.Protected>
          {/* Notification inbox / push deep-link target: signed-in users only. */}
          <Stack.Protected guard={onboarded && auth.status === "authenticated"}>
            <Stack.Screen name="notifications" options={{ animation: "slide_from_left" }} />
            {/* "إضافة مستند جديد": signed-in customers only (documents belong to an account). */}
            <Stack.Screen name="documents/new" options={{ animation: "slide_from_left" }} />
            {/* New document review and the details of any request (their list is the "طلباتي" tab). */}
            <Stack.Screen name="reviews/new" options={{ animation: "slide_from_left" }} />
            <Stack.Screen name="reviews/[id]" options={{ animation: "slide_from_left" }} />
            {/* Conversations with the team: their list is the "طلباتي" tab (section messages); /messages redirects there. */}
            <Stack.Screen name="messages/index" options={{ animation: "slide_from_left" }} />
            <Stack.Screen name="messages/[id]" options={{ animation: "slide_from_left" }} />
            {/* "حسابي": edit (modal over the tab), missing data, password change and its recovery, account deletion. */}
            <Stack.Screen name="profile/edit" options={{ presentation: "transparentModal", animation: "fade" }} />
            <Stack.Screen name="profile/complete" options={{ animation: "slide_from_left" }} />
            <Stack.Screen name="profile/change-password" options={{ animation: "slide_from_left" }} />
            <Stack.Screen name="profile/delete-account" options={{ animation: "slide_from_left" }} />
            <Stack.Screen name="profile/forgot-password" options={{ animation: "slide_from_left" }} />
            <Stack.Screen name="profile/verify-reset-otp" options={{ animation: "slide_from_left" }} />
            <Stack.Screen name="profile/reset-password" options={{ animation: "slide_from_left" }} />
          </Stack.Protected>
          <Stack.Protected guard={onboarded && auth.status === "signedOut"}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
          <Stack.Protected guard={status === "pending"}>
            <Stack.Screen name="onboarding" />
          </Stack.Protected>
          {/*
            Terms of Use / Privacy Policy: reachable from every screen after onboarding (auth screens,
            guest or signed in), pushed over the current screen. Guarded by onboarding so that on a first
            launch "/" (whose tabs are protected) resolves to the onboarding screen, never to a legal page.
          */}
          <Stack.Protected guard={onboarded}>
            <Stack.Screen name="legal" options={{ animation: "slide_from_left" }} />
            {/* Opened from Register: a native modal over the form, which stays mounted (state kept). */}
            <Stack.Screen name="legal-modal" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
            {/* "من نحن" (Home menu): managed content page, signed in, guest or signed out. */}
            <Stack.Screen name="about" options={{ animation: "slide_from_left" }} />
            {/* "أسعارنا" (Home menu): prices managed in the Dashboard's "إدارة الأسعار". */}
            <Stack.Screen name="pricing" options={{ animation: "slide_from_left" }} />
            {/* "تواصل معانا": contact details (Dashboard) and the contact form; guests included. */}
            <Stack.Screen name="contact" options={{ animation: "slide_from_left" }} />
            {/* Any managed content page by its stable key (pages added in the Dashboard, notification links). */}
            <Stack.Screen name="pages/[key]" options={{ animation: "slide_from_left" }} />
            {/* Links that match no screen. */}
            <Stack.Screen name="+not-found" />
          </Stack.Protected>
        </Stack>
      </View>

      {/* Push intro: after login (case A) or guest entry (case B), never over the splash. */}
      <HomePermissionRequest allowed={onboarded && inApp && !showSplash} />
      {onboarded && inApp && !showSplash && <NotificationToast />}
      <NotificationIntroSheet allowed={onboarded && inApp && !showSplash} />
      {showSplash && (
        <BrandSplash onReady={SplashScreen.hide} onFinish={hideSplash} />
      )}
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
