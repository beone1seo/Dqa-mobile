import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { User } from '@/api/auth';
import { contactApi, type ContactChannel, type ContactInfo } from '@/api/contact';
import { FormPhoneInput, FormTextArea, FormTextField } from '@/components/form/form-inputs';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { LogoMark } from '@/components/ui/brand-logo';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { KeyboardAwareScrollView } from '@/components/ui/keyboard-aware-scroll-view';
import { Skeleton, SkeletonGroup } from '@/components/ui/skeleton';
import { useAuth } from '@/context/auth-context';
import { colors, fontFamily, palette, radius, spacing, type ColorToken, type IconName } from '@/design-system';
import { FormAlert } from '@/features/auth/components/auth-bits';
import { useAuthForm } from '@/features/auth/hooks/use-auth-form';
import { PageError } from '@/features/pages/components/page-states';
import { fullNameOf, localPhone } from '@/features/profile/profile-fields';
import { FormOptionSelect } from '@/features/reviews/components/option-select';
import { newClientKey } from '@/features/reviews/reviews-meta';
import { useContactInfo, useServiceTree } from '@/features/services/catalog-store';

import { CONTACT_MESSAGE_MAX, contactSchema, requestedValue, requestOptions, toMessageBody, type ContactValues } from '../contact-form';

const BORDER = 'rgba(214, 227, 255, 0.7)';

const goHome = () => (router.canDismiss() ? router.dismissTo('/') : router.replace('/'));
const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

const openLink = (url: string) =>
  void Linking.openURL(url).catch(() => Alert.alert('تعذر الفتح', 'لا يوجد تطبيق مناسب على جهازك لفتح وسيلة التواصل دي.'));

// ---------------------------------------------------------------- contact methods

type MethodTone = 'orange' | 'green' | 'navy';
const TONES: Record<MethodTone, { background: string; icon: ColorToken }> = {
  orange: { background: '#FFEDE8', icon: 'accentStrong' },
  green: { background: '#ECFDF5', icon: 'success' },
  navy: { background: '#D6E3FF', icon: 'primaryStrong' },
};

function MethodCard({ icon, tone, title, action, onAction, strong = false, children }: { icon: IconName; tone: MethodTone; title: string; action: string; onAction: () => void; strong?: boolean; children: ReactNode }) {
  return (
    <View style={styles.method}>
      <View style={styles.methodTop}>
        <View style={[styles.methodIcon, { backgroundColor: TONES[tone].background }]}>
          <Icon name={icon} size={20} color={TONES[tone].icon} />
        </View>
        <View style={styles.methodCopy}>
          <AppText style={styles.methodTitle}>{title}</AppText>
          {children}
        </View>
      </View>
      <Pressable
        onPress={onAction}
        accessibilityRole="button"
        accessibilityLabel={`${action}: ${title}`}
        hitSlop={4}
        style={({ pressed }) => [styles.methodAction, strong && styles.methodActionStrong, pressed && styles.pressed]}>
        <AppText {...SINGLE_LINE_LABEL} style={[styles.methodActionText, strong && styles.methodActionTextStrong]}>
          {action}
        </AppText>
      </Pressable>
    </View>
  );
}

/** The values of one channel (several can be added in the Dashboard); each one opens its own link. */
function ChannelValues({ items }: { items: ContactChannel[] }) {
  return items.map((item) => (
    <AppText key={item.id} style={styles.methodValue} onPress={() => openLink(item.href)} accessibilityRole="link">
      {item.label ? `${item.label}: ` : ''}
      {`⁦${item.value}⁩`}
    </AppText>
  ));
}

function ContactMethods({ info, onVisit }: { info: ContactInfo; onVisit: () => void }) {
  const { address } = info;
  const [phone] = info.phones;
  const [whatsapp] = info.whatsapp;
  const [email] = info.emails;
  if (!phone && !whatsapp && !email && !address) return null;
  return (
    <View style={styles.methods}>
      {phone && (
        <MethodCard icon="call" tone="orange" title="الاتصال الهاتفي" action="اتصل الآن" onAction={() => openLink(phone.href)}>
          <ChannelValues items={info.phones} />
        </MethodCard>
      )}
      {whatsapp && (
        <MethodCard icon="chat" tone="green" title="WhatsApp" action="محادثة فورية" strong onAction={() => openLink(whatsapp.href)}>
          <ChannelValues items={info.whatsapp} />
        </MethodCard>
      )}
      {email && (
        <MethodCard icon="mail" tone="navy" title="البريد الإلكتروني" action="إرسال بريد" onAction={() => openLink(email.href)}>
          <ChannelValues items={info.emails} />
        </MethodCard>
      )}
      {address && (
        <MethodCard icon="location_on" tone="orange" title="زيارة المكتب" action="حجز موعد" onAction={onVisit}>
          <AppText
            style={styles.methodValue}
            {...(address.mapUrl && { accessibilityRole: 'link' as const, onPress: () => openLink(address.mapUrl ?? '') })}>
            {address.text}
          </AppText>
        </MethodCard>
      )}
    </View>
  );
}

// ---------------------------------------------------------------- form

type Receipt = { number: string; id?: string };
type Loaded = { info: ContactInfo; options: ReturnType<typeof requestOptions>; requested: string; user: User | null; onSent: (receipt: Receipt) => void };

function ContactBody({ info, options, requested, user, onSent }: Loaded) {
  const attempt = useRef({ content: '', key: '' });
  const { form, field, submit, submitting, formError } = useAuthForm<ContactValues>({
    schema: contactSchema,
    defaultValues: { name: user ? fullNameOf(user) : '', phone: localPhone(user?.phone), email: user?.email ?? '', request: requested, message: '' },
    apiFields: ['name', 'phone', 'email', 'request', 'message'],
    invalidMessage: 'يرجى تصحيح الحقول المحددة',
    onValid: async (values) => {
      const body = toMessageBody(values);
      // The same content sent again (a retry after a lost answer) keeps its key: saved once.
      const content = JSON.stringify(body);
      if (attempt.current.content !== content) attempt.current = { content, key: newClientKey() };
      try {
        const { message } = await contactApi.send({ clientKey: attempt.current.key, ...body });
        onSent(message);
      } catch (error) {
        const fields = (error as { fieldErrors?: Record<string, string> } | null)?.fieldErrors;
        const requestError = fields?.serviceId ?? fields?.topic;
        if (fields && requestError) fields.request = requestError;
        throw error;
      }
    },
  });

  const bookVisit = () => {
    form.setValue('request', 'topic:appointment', { shouldValidate: true });
    form.setFocus('message');
  };

  return (
    <>
      <ContactMethods info={info} onVisit={bookVisit} />
      <View style={styles.card}>
        <View style={styles.cardHead}>
          <Icon name="edit_note" size={20} color="fieldIcon" />
          <AppText style={styles.cardTitle} accessibilityRole="header">
            ابعتلنا استفسارك
          </AppText>
        </View>
        <FormTextField label="الاسم بالكامل" placeholder="أدخل اسمك بالكامل" autoComplete="name" textContentType="name" maxLength={100} {...field('name')} />
        <FormPhoneInput label="رقم الموبايل" placeholder="01XXXXXXXXX" autoComplete="tel" textContentType="telephoneNumber" {...field('phone')} />
        <FormTextField
          label="البريد الإلكتروني (اختياري)"
          placeholder="name@company.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          valueDirection="ltr"
          maxLength={254}
          {...field('email')}
        />
        <FormOptionSelect label="نوع الخدمة المطلوبة" placeholder="اختر نوع الخدمة" options={options} {...field('request')} />
        <FormTextArea label="تفاصيل الاستفسار" placeholder="اكتب تفاصيل استفسارك هنا..." minLines={3} maxLength={CONTACT_MESSAGE_MAX} {...field('message')} />
        {!user && <AppText style={styles.hint}>اكتب بريدك الإلكتروني لو حابب يوصلك الرد عليه، أو سجّل الدخول لمتابعة المحادثة من حسابك.</AppText>}
        <FormAlert message={formError} />
        <Pressable
          onPress={submit}
          disabled={submitting}
          accessibilityRole="button"
          accessibilityLabel="إرسال الرسالة"
          accessibilityState={{ disabled: submitting, busy: submitting }}
          style={({ pressed }) => [styles.submit, pressed && styles.pressed]}>
          {submitting ? (
            <ActivityIndicator color={colors.textPrimary} />
          ) : (
            <>
              <AppText {...SINGLE_LINE_LABEL} style={styles.submitText}>
                إرسال الرسالة
              </AppText>
              <Icon name="send" size={18} color="textPrimary" direction="ltr" />
            </>
          )}
        </Pressable>
      </View>
    </>
  );
}

function Success({ receipt, onAgain }: { receipt: Receipt; onAgain: () => void }) {
  return (
    <View style={[styles.card, styles.success]} accessibilityLiveRegion="polite">
      <View style={styles.successIcon}>
        <Icon name="check_circle" size={36} color="success" />
      </View>
      <AppText style={styles.successTitle} accessibilityRole="header">
        تم إرسال رسالتك بنجاح
      </AppText>
      <AppText style={styles.successText}>شكراً لتواصلك مع فريق دقة. تم استلام استفسارك بنجاح وسيقوم أحد مستشارينا بالتواصل معك قريباً.</AppText>
      <AppText style={styles.successNumber}>{`رقم الرسالة: ⁦${receipt.number}⁩`}</AppText>
      <View style={styles.successActions}>
        <Pressable onPress={goHome} accessibilityRole="button" style={({ pressed }) => [styles.submit, pressed && styles.pressed]}>
          <AppText {...SINGLE_LINE_LABEL} style={styles.submitText}>
            العودة للرئيسية
          </AppText>
        </Pressable>
        {!!receipt.id && (
          <Pressable
            onPress={() => router.push({ pathname: '/messages/[id]', params: { id: receipt.id ?? '' } })}
            accessibilityRole="button"
            style={({ pressed }) => [styles.submit, styles.secondary, pressed && styles.pressed]}>
            <AppText {...SINGLE_LINE_LABEL} style={styles.submitText}>
              متابعة المحادثة
            </AppText>
          </Pressable>
        )}
        <Pressable onPress={onAgain} accessibilityRole="button" style={({ pressed }) => [styles.submit, styles.secondary, pressed && styles.pressed]}>
          <AppText {...SINGLE_LINE_LABEL} style={styles.submitText}>
            إرسال استفسار آخر
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

function ContactSkeleton() {
  return (
    <SkeletonGroup label="جارٍ تحميل بيانات التواصل" style={styles.column}>
      <View style={styles.methods}>
        {[0, 1, 2, 3].map((index) => (
          <View key={index} style={styles.methodSkeleton}>
            <Skeleton height={132} radius={radius.lg} />
          </View>
        ))}
      </View>
      <Skeleton height={420} radius={radius.lg} />
    </SkeletonGroup>
  );
}

/**
 * "تواصل معانا" (design references dqa_contact_us.html and its success state): intro card, the
 * contact methods and the form. Details, subjects and services come from the backend (Dashboard:
 * "بيانات التواصل", "إدارة الخدمات"). `serviceId` / `topic` come from the booking buttons and select
 * the request in the form.
 */
export function ContactScreen({ serviceId, topic }: { serviceId?: string; topic?: string }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const info = useContactInfo();
  const services = useServiceTree();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const tree = services.data ?? [];

  let body: ReactNode;
  if (receipt) body = <Success receipt={receipt} onAgain={() => setReceipt(null)} />;
  else if (!info.data) body = info.status === 'error' ? <PageError message={info.error} onRetry={info.retry} /> : <ContactSkeleton />;
  // The form starts with the requested service selected, so it waits for the services' first answer.
  else if (!services.data && services.status === 'loading') body = <ContactSkeleton />;
  else {
    const requested = requestedValue(info.data.topics, tree, { serviceId, topic });
    body = (
      <ContactBody
        key={user?.id ?? 'guest'}
        info={info.data}
        options={requestOptions(info.data.topics, tree, requested)}
        requested={requested}
        user={user}
        onSent={setReceipt}
      />
    );
  }

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={goBack} hitSlop={8} accessibilityRole="button" accessibilityLabel="رجوع" style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          <Icon name="arrow_forward" size={18} direction="ltr" />
        </Pressable>
        <AppText style={styles.headerTitle} {...SINGLE_LINE_LABEL} accessibilityRole="header">
          تواصل معانا
        </AppText>
        <View style={styles.headerEnd}>
          <LogoMark size={24} tone="dark" />
        </View>
      </View>

      <KeyboardAwareScrollView style={styles.scroll} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.column}>
          <View style={styles.intro}>
            <AppText style={styles.introTitle}>تواصل معانا</AppText>
            <AppText style={styles.introText}>فريق دقة جاهز يجاوب على استفساراتك ويساعدك تختار الخدمة المناسبة.</AppText>
          </View>
          {body}
        </View>
      </KeyboardAwareScrollView>
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.gray50 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  back: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.gray50 },
  pressed: { opacity: 0.75 },
  headerTitle: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 16, lineHeight: 24, color: colors.textPrimary, textAlign: 'center' },
  headerEnd: { width: 36, alignItems: 'flex-end', justifyContent: 'center' },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  /** Full width on phones; a centered column on tablets. */
  column: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: spacing.lg },

  intro: { backgroundColor: palette.navy700, borderRadius: radius.lg, padding: spacing.md, gap: spacing.xs },
  introTitle: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 22, lineHeight: 32, color: '#FFFFFF' },
  introText: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[500], fontSize: 14, lineHeight: 22, color: '#D6E3FF' },

  methods: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  /** Two per row; a last single card takes the whole row. */
  method: {
    flexGrow: 1,
    flexBasis: '47%',
    justifyContent: 'space-between',
    gap: spacing.sm,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: colors.background,
  },
  methodSkeleton: { flexGrow: 1, flexBasis: '47%' },
  methodTop: { gap: spacing.xs },
  methodIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  methodCopy: { alignSelf: 'stretch', gap: 2 },
  methodTitle: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 21, color: colors.textPrimary },
  methodValue: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[500], fontSize: 12, lineHeight: 19, color: colors.textSecondary },
  methodAction: { height: 36, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xs, backgroundColor: palette.gray50 },
  methodActionStrong: { backgroundColor: '#0E786B' },
  methodActionText: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[700], fontSize: 12, lineHeight: 18, color: colors.textPrimary },
  methodActionTextStrong: { color: '#FFFFFF' },

  card: { backgroundColor: colors.background, borderRadius: radius.lg, borderWidth: 1, borderColor: BORDER, padding: spacing.md, gap: spacing.sm },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  cardTitle: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 16, lineHeight: 25, color: colors.textPrimary },
  hint: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[500], fontSize: 12, lineHeight: 19, color: colors.textSecondary },
  submit: {
    alignSelf: 'stretch',
    height: 46,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    backgroundColor: palette.orange400,
  },
  submitText: { flexShrink: 1, textAlign: 'center', fontFamily: fontFamily.arabic[700], fontSize: 14.5, lineHeight: 23, color: palette.navy700 },
  secondary: { backgroundColor: palette.gray50 },

  success: { alignItems: 'center', padding: spacing.xl, gap: spacing.sm },
  successIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ECFDF5' },
  successTitle: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[700], fontSize: 20, lineHeight: 31, color: colors.textPrimary },
  successText: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[500], fontSize: 13.5, lineHeight: 22, color: colors.textSecondary },
  successNumber: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fontFamily.arabic[600], fontSize: 12.5, lineHeight: 20, color: colors.textPrimary },
  successActions: { alignSelf: 'stretch', gap: spacing.xs, marginTop: spacing.xs },
});
