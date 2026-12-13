import { memo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { contactApi } from '@/api/contact';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { PhoneInput } from '@/components/ui/phone-input';
import { TextField } from '@/components/ui/text-field';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';
import { splitApiError } from '@/features/auth/form-errors';
import { phoneError } from '@/features/auth/validation';
import { fullNameError } from '@/features/contact/contact-form';
import { newClientKey } from '@/features/reviews/reviews-meta';

/**
 * "محتاج مساعدة من فريق دقة؟" (reference "home screen", scrolled view): name, mobile number and an
 * optional inquiry type. A call-back request: saved with the contact messages (POST
 * /api/contact/messages); the full form is the "تواصل معانا" screen.
 */
export const ContactSection = memo(function ContactSection() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('');
  const [sending, setSending] = useState(false);
  const attempt = useRef({ content: '', key: '' });
  const [errors, setErrors] = useState<{ name?: string | null; phone?: string | null }>({});

  const submit = async () => {
    const next = { name: fullNameError(name), phone: phoneError(phone) };
    setErrors(next);
    if (next.name || next.phone || sending) return;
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
      await contactApi.send({ clientKey: attempt.current.key, ...body });
      attempt.current = { content: '', key: '' };
      setName('');
      setPhone('');
      setTopic('');
      Alert.alert('تم إرسال طلبك بنجاح', 'شكراً لتواصلك مع فريق دقة. هيتواصل معاك أحد مستشارينا قريباً.');
    } catch (error) {
      const { fieldErrors, formError } = splitApiError(error, ['name', 'phone']);
      setErrors(fieldErrors);
      if (formError) Alert.alert('تعذر إرسال الطلب', formError);
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.section} nativeID="home-contact">
      <AppText style={styles.title} accessibilityRole="header">
        محتاج مساعدة من فريق دقة؟
      </AppText>
      <AppText style={styles.subtitle}>سيب بياناتك وهنرجع نتواصل معاك.</AppText>
      <View style={styles.card}>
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
});
