import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { BrandLockup } from '@/components/ui/brand-logo';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { useAuth } from '@/context/auth-context';
import { colors, fontFamily, palette, radius, spacing, type IconName } from '@/design-system';

/** "روابط قد تهمك". The services need a session or guest mode; the prices are open to everyone. */
const QUICK_LINKS: readonly { href: Href; label: string; inApp: boolean }[] = [
  { href: '/services', label: 'خدماتنا', inApp: true },
  { href: '/services/health-check', label: 'الفحص السريع', inApp: true },
  { href: '/pricing', label: 'أسعارنا', inApp: false },
];

/**
 * Not found: an address that matches no screen, e.g. an old link. Exact values of the narrow-screen
 * layout of the design dqa_web_404_desktop (1).html, the same one the website uses. Home and the
 * services need a session or guest mode, so signed-out users go back to Login instead.
 */
export default function NotFoundScreen() {
  const insets = useSafeAreaInsets();
  const { status } = useAuth();
  const inApp = status === 'guest' || status === 'authenticated';

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.headerBar}>
          <BrandLockup />
        </View>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: CONTENT_PADDING + insets.bottom }]} showsVerticalScrollIndicator={false}>
        <View style={styles.column}>
          <View>
            <View style={styles.accent} />
            <AppText style={styles.title} accessibilityRole="header">
              يبدو أن هذه الصفحة تاهت في الدفاتر!
            </AppText>
            <AppText style={styles.text} textBreakStrategy="balanced">
              قلبنا الميزانية وفتّشنا كل الملفات، بس الصفحة دي قررت تاخد إجازة ومش لاقيينها. ارجع للصفحة الرئيسية أو استكشف خدماتنا مباشرة.
            </AppText>

            <View style={styles.actions}>
              {inApp ? (
                <>
                  <ActionButton icon="home" label="العودة للصفحة الرئيسية" onPress={() => router.replace('/')} />
                  <ActionButton label="تواصل معنا" onPress={() => router.replace({ pathname: '/', params: { focus: 'contact' } })} />
                </>
              ) : (
                <ActionButton icon="login" label="تسجيل الدخول" onPress={() => router.replace('/login')} />
              )}
            </View>

            <View style={styles.links}>
              <AppText style={styles.linksTitle}>روابط قد تهمك:</AppText>
              <View style={styles.linksList}>
                {QUICK_LINKS.filter((link) => inApp || !link.inApp).map((link) => (
                  <Pressable key={link.label} onPress={() => router.push(link.href)} accessibilityRole="link" accessibilityLabel={link.label} hitSlop={12} style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
                    <AppText {...SINGLE_LINE_LABEL} style={styles.linkText}>
                      {link.label}
                    </AppText>
                    <Icon name="arrow_back" size={16} color="textLabel" direction="ltr" />
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.visual}>
            <Image source={require('@/assets/images/not-found/not-found.png')} style={styles.art} contentFit="contain" accessibilityLabel="404" />
          </View>
        </View>
      </ScrollView>
    </DirectionView>
  );
}

/** Content-sized button of the design: navy with an orange icon, or light grey with a border. */
function ActionButton({ label, icon, onPress }: { label: string; icon?: IconName; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.button, icon ? styles.buttonPrimary : styles.buttonSoft, pressed && styles.pressed]}>
      {icon && <Icon name={icon} size={20} color="fieldIcon" />}
      <AppText {...SINGLE_LINE_LABEL} style={[styles.buttonText, !icon && styles.buttonTextSoft]}>
        {label}
      </AppText>
    </Pressable>
  );
}

const CONTENT_PADDING = 64;
/** Line colour of the design (slate 200). */
const LINE = '#E2E8F0';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  pressed: { opacity: 0.8 },

  header: { backgroundColor: colors.background, borderBottomWidth: 1, borderBottomColor: LINE },
  headerBar: { height: 64, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md },

  // Centred in the area under the header; scrolls when the screen is shorter.
  content: { flexGrow: 1, justifyContent: 'center', paddingTop: CONTENT_PADDING, paddingHorizontal: spacing.xl },
  column: { alignSelf: 'center', width: '100%', maxWidth: 1104, gap: 48 },

  accent: { width: 48, height: 4, marginBottom: 27, borderRadius: radius.pill, backgroundColor: palette.orange400 },
  title: { alignSelf: 'stretch', marginBottom: 20, fontFamily: fontFamily.arabic[700], fontSize: 36, lineHeight: 45, color: palette.navy700 },
  text: { alignSelf: 'stretch', maxWidth: 576, marginBottom: 32, fontFamily: fontFamily.arabic[400], fontSize: 16, lineHeight: 26, color: '#475569' },

  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginBottom: 40 },
  button: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 14, paddingHorizontal: 28, borderRadius: radius.sm },
  buttonPrimary: { backgroundColor: palette.navy700, boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)' },
  buttonSoft: { borderWidth: 1, borderColor: LINE, backgroundColor: colors.surfaceMuted },
  buttonText: { flexShrink: 1, fontFamily: fontFamily.arabic[700], fontSize: 16, lineHeight: 24, color: palette.white },
  buttonTextSoft: { fontFamily: fontFamily.arabic[600], color: palette.navy700 },

  links: { paddingTop: 24, borderTopWidth: 1, borderTopColor: LINE },
  linksTitle: { alignSelf: 'stretch', marginBottom: 12, fontFamily: fontFamily.arabic[700], fontSize: 12, lineHeight: 16, color: '#64748B' },
  linksList: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 24 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  linkText: { flexShrink: 1, fontFamily: fontFamily.arabic[600], fontSize: 14, lineHeight: 20, color: palette.navy700 },

  visual: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, overflow: 'hidden', borderRadius: radius.lg, borderWidth: 1, borderColor: 'rgba(226, 232, 240, 0.8)', backgroundColor: colors.surfaceMuted },
  // Full size from 360pt screens up, as in the design; smaller screens scale it inside the card.
  art: { width: 340, maxWidth: '110%', aspectRatio: 340 / 230 },
});
