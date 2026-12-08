import { memo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { PhoneInput } from '@/components/ui/phone-input';
import { TextField } from '@/components/ui/text-field';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';
import { nameError, phoneError } from '@/features/auth/validation';

/**
 * "محتاج مساعدة من فريق دقة؟" (reference "home screen", scrolled view): name, mobile number and an
 * optional inquiry type, validated like the auth forms.
 *
 * The backend has no contact-request endpoint yet, so a valid form is not sent anywhere: the user
 * is told plainly that requests from the app are coming soon (no fake success). Connect
 * `onSubmitRequest` to the API once the endpoint exists.
 */
export const ContactSection = memo(function ContactSection() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('');
  const [errors, setErrors] = useState<{ name?: string | null; phone?: string | null }>({});

  const submit = () => {
    const next = { name: nameError(name), phone: phoneError(phone) };
    setErrors(next);
    if (next.name || next.phone) return;
    Alert.alert('قريباً', 'إرسال طلبات التواصل من التطبيق هيتفعّل قريباً. بياناتك ما اتبعتتش، ممكن تتواصل معانا من خلال حساباتنا على السوشيال ميديا.');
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
        <Pressable onPress={submit} accessibilityRole="button" style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Icon name="send" size={18} color="textPrimary" direction="ltr" />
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
