import { router } from 'expo-router';
import { memo, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { contactApi } from '@/api/contact';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { PhoneInput } from '@/components/ui/phone-input';
import { TextField } from '@/components/ui/text-field';
import { useAuth } from '@/context/auth-context';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';
import { splitApiError } from '@/features/auth/form-errors';
import { phoneError } from '@/features/auth/validation';
import { fullNameError } from '@/features/contact/contact-form';
import { newClientKey } from '@/features/reviews/reviews-meta';

import { keepCallbackDraft, takeCallbackDraft } from '../callback-draft';

/**
 * "محتاج مساعدة من فريق دقة؟" (reference "home screen", scrolled view): name, mobile number and an
 * optional inquiry type. A call-back request for signed-in customers (POST
 * /api/contact/callback-requests, which refuses guests): it becomes one of their conversations in
 * "طلباتي". A guest who sends it is offered Login / Register; what they typed comes back in the form
 * after signing in (callback-draft.ts), and `onRestored` lets Home scroll to it. The full form, open
 * to guests, is the "تواصل معانا" screen.
 */
export const ContactSection = memo(function ContactSection({ onRestored }: { onRestored?: (y: number) => void }) {
  const { status, logout } = useAuth();
  const signedIn = status === 'authenticated';
  // Signed in again after leaving guest mode from this form: its values come back once (lazy init).
  const [restored] = useState(() => (signedIn ? takeCallbackDraft() : null));
  const [name, setName] = useState(restored?.name ?? '');
  const [phone, setPhone] = useState(restored?.phone ?? '');
  const [topic, setTopic] = useState(restored?.topic ?? '');
  const [sending, setSending] = useState(false);
  const attempt = useRef({ content: '', key: '' });
  const [errors, setErrors] = useState<{ name?: string | null; phone?: string | null }>({});
  const [sectionY, setSectionY] = useState<number | null>(null);

  // Bring the restored form into view once its position is known.
  const scrolled = useRef(false);
  useEffect(() => {
    if (!restored || sectionY === null || scrolled.current) return undefined;
    scrolled.current = true;
    const timer = setTimeout(() => onRestored?.(sectionY), 250);
    return () => clearTimeout(timer);
  }, [restored, sectionY, onRestored]);

  /** Guests: keep the form, leave guest mode (Login opens), or go on to Register. */
  const askToSignIn = () => {
    const draft = { name, phone, topic };
    Alert.alert('سجّل الدخول لإرسال طلب التواصل', 'طلب التواصل متاح لأصحاب الحسابات، حتى تتابع رد فريق دقة في طلباتي. بياناتك هتفضل في النموذج بعد تسجيل الدخول.', [
      { text: 'إلغاء', style: 'cancel' },
      { text: 'إنشاء حساب', onPress: () => { keepCallbackDraft(draft); void logout().then(() => setTimeout(() => router.push('/register'), 0)); } },
      { text: 'تسجيل الدخول', onPress: () => { keepCallbackDraft(draft); void logout(); } },
    ]);
  };

  const submit = async () => {
    const next = { name: fullNameError(name), phone: phoneError(phone) };
    setErrors(next);
    if (next.name || next.phone || sending) return;
    if (!signedIn) {
      askToSignIn();
      return;
    }
    const inquiry = topic.trim();
    const body = {
      name: name.trim(),
      phone: phone.trim(),
      message: inquiry ? `طلب تواصل — نوع الاستفسار: ${inquiry}` : 'طلب تواصل من الصفحة الرئيسية للتطبيق',
    };
    // The same request sent again (a retry after a lost answer) keeps its key: saved once.
    const content = JSON.stringify(body);
    if (attempt.current.content !== content) attempt.current = { content, key: newClientKey() };
    setSending(true);
    try {
      await contactApi.requestCallback({ clientKey: attempt.current.key, ...body });
      attempt.current = { content: '', key: '' };
      setName('');
      setPhone('');
      setTopic('');
      Alert.alert('تم إرسال طلبك بنجاح', 'شكراً لتواصلك مع فريق دقة. هيتواصل معاك أحد مستشارينا قريباً، وتقدر تتابع الطلب في طلباتي.');
    } catch (error) {
      const { fieldErrors, formError } = splitApiError(error, ['name', 'phone']);
      setErrors(fieldErrors);
      if (formError) Alert.alert('تعذر إرسال الطلب', formError);
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.section} nativeID="home-contact" onLayout={restored ? (event) => setSectionY(event.nativeEvent.layout.y) : undefined}>
      <AppText style={styles.title} accessibilityRole="header">
        محتاج مساعدة من فريق دقة؟
      </AppText>
      <AppText style={styles.subtitle}>سيب بياناتك وهنرجع نتواصل معاك.</AppText>
      <View style={styles.card}>
        {restored ? (
          <View style={styles.notice} accessibilityRole="alert">
            <Icon name="check_circle" size={18} color="success" />
            <AppText style={styles.noticeText}>تم تسجيل الدخول. راجع بياناتك ثم اضغط إرسال طلب التواصل.</AppText>
          </View>
        ) : null}
        <TextField
          label="الاسم"
          icon="person"
          placeholder="أدخل اسمك الكامل"
          value={name}
          onChangeText={(value) => {
            setName(value);
            if (errors.name) setErrors((current) => ({ ...current, name: null }));
          }}
          error={errors.name ?? undefined}
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
        />
        <PhoneInput
          label="رقم الموبايل"
          placeholder="01XXXXXXXXX"
          value={phone}
          onChangeText={(value) => {
            setPhone(value);
            if (errors.phone) setErrors((current) => ({ ...current, phone: null }));
          }}
          error={errors.phone ?? undefined}
          autoComplete="tel"
          textContentType="telephoneNumber"
        />
        <TextField label="نوع الاستفسار (اختياري)" icon="assignment" placeholder="مثال: تأسيس شركة أو فحص ضريبي" value={topic} onChangeText={setTopic} maxLength={120} />
        <Pressable
          onPress={() => void submit()}
          disabled={sending}
          accessibilityRole="button"
          accessibilityState={{ disabled: sending, busy: sending }}
          style={({ pressed }) => [styles.button, (pressed || sending) && styles.pressed]}>
          {sending ? <ActivityIndicator size="small" color={colors.textPrimary} /> : <Icon name="send" size={18} color="textPrimary" direction="ltr" />}
          <AppText style={styles.buttonText}>إرسال طلب التواصل</AppText>
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  section: { backgroundColor: '#F6F8FC', paddingHorizontal: spacing.lg - 4, paddingTop: spacing.xl, paddingBottom: spacing.xl, gap: 4 },
  title: { fontFamily: fontFamily.arabic[700], fontSize: 19, lineHeight: 30, color: colors.textPrimary },
  subtitle: { fontFamily: fontFamily.arabic[400], fontSize: 12.5, lineHeight: 20, color: colors.textSecondary, marginBottom: spacing.sm },
  card: { backgroundColor: colors.background, borderRadius: radius.lg + 4, borderWidth: 1, borderColor: '#E3E9F4', padding: spacing.md, gap: spacing.sm },
  button: { marginTop: spacing.xs, height: 48, borderRadius: radius.md, backgroundColor: palette.orange400, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  buttonText: { fontFamily: fontFamily.arabic[700], fontSize: 14.5, lineHeight: 22, color: colors.textPrimary },
  pressed: { opacity: 0.8 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, padding: spacing.sm, borderRadius: radius.md, backgroundColor: '#ECFDF5' },
  noticeText: { flex: 1, fontFamily: fontFamily.arabic[600], fontSize: 13, lineHeight: 21, color: colors.success },
});
