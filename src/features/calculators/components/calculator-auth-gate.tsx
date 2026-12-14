import { useEffect, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { CalculatorPageKey } from '@/api/calculators';
import { DirectionView } from '@/components/ui/direction-view';
import { Skeleton, SkeletonGroup } from '@/components/ui/skeleton';
import { radius, spacing } from '@/design-system';
import { useAuth } from '@/context/auth-context';

import { returnToCalculatorAfterLogin } from '../return-after-login';
import { PAGE_BACKGROUND, ScreenHeader } from './calculator-parts';

/**
 * "الآلة الحاسبة" for signed-in users only. A guest leaves guest mode and lands on Login (the same
 * path as a service's questions); the requested calculator screen reopens after signing in
 * (useReturnToCalculator). Nothing of the calculator is loaded or shown before that.
 */
export function CalculatorAuthGate({ page, children }: { page: CalculatorPageKey | null; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { status, logout } = useAuth();
  const signedIn = status === 'authenticated';

  useEffect(() => {
    if (signedIn) return;
    returnToCalculatorAfterLogin(page);
    void logout();
  }, [signedIn, page, logout]);

  if (signedIn) return <>{children}</>;
  return (
    <DirectionView direction="rtl" style={styles.root}>
      <ScreenHeader title="الآلة الحاسبة" top={insets.top} />
      <SkeletonGroup label="جارٍ فتح تسجيل الدخول" style={styles.column}>
        <Skeleton height={150} radius={radius.lg} />
        <Skeleton height={110} radius={radius.lg} />
      </SkeletonGroup>
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PAGE_BACKGROUND },
  column: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: spacing.md, padding: spacing.lg },
});
