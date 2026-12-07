import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useState } from "react";
import { StyleSheet, useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { TEXT_FONTS } from "@/design-system";
import { AuthProvider, useAuth } from "@/features/auth/auth-context";
import {
  OnboardingProvider,
  useOnboarding,
} from "@/features/onboarding/onboarding-context";
import { NotificationIntroSheet } from "@/features/notifications/components/notification-intro-sheet";
import { PushNotificationsProvider } from "@/features/notifications/push-notifications-context";
import { useNotificationDeepLinks } from "@/features/notifications/use-notification-deep-links";
import { BrandSplash } from "@/features/splash/brand-splash";

// Keep the native splash visible until fonts and the onboarding state are ready.
SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: true, duration: 250 });

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(TEXT_FONTS);

  return (
    <GestureHandlerRootView style={styles.root}>
      <OnboardingProvider>
        <AuthProvider>
          <PushNotificationsProvider>
            <RootNavigator fontsReady={fontsLoaded || !!fontError} />
          </PushNotificationsProvider>
        </AuthProvider>
      </OnboardingProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator({ fontsReady }: { fontsReady: boolean }) {
  const colorScheme = useColorScheme();
  const { status } = useOnboarding();
  const auth = useAuth();
  const [showSplash, setShowSplash] = useState(true);
  const hideSplash = useCallback(() => setShowSplash(false), []);

  const ready = fontsReady && status !== "loading" && auth.status !== "loading";
  const onboarded = status === "completed";
  const inApp = auth.status === "guest" || auth.status === "authenticated";
  // Notification taps open their screen once the app (not the auth / onboarding flow) is shown.
  useNotificationDeepLinks(ready && onboarded && inApp);

  if (!ready) return null;

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
        {/* Splash -> onboarding -> login (or guest) -> Home */}
        <Stack.Protected guard={onboarded && inApp}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        <Stack.Protected guard={onboarded && auth.status === "signedOut"}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={status === "pending"}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        {/* Terms of Use / Privacy Policy: always reachable (no guard), pushed over the current screen. */}
        <Stack.Screen name="legal" options={{ animation: "slide_from_left" }} />
      </Stack>

      {/* Push intro: after login (case A) or guest entry (case B), never over the splash. */}
      <NotificationIntroSheet allowed={onboarded && inApp && !showSplash} />
      {showSplash && (
        <BrandSplash onReady={SplashScreen.hide} onFinish={hideSplash} />
      )}
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
