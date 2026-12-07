import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { DirectionView } from '@/components/ui/direction-view';
import { Icon } from '@/components/ui/icon';
import { OtpInput } from '@/components/ui/otp-input';
import { colors } from '@/design-system';

import type { OtpTimers } from '../auth-api';
import { useOtpVerification } from '../hooks/use-otp-verification';
import { formatSeconds } from '../use-countdown';
import { OTP_LENGTH } from '../validation';
import { AuthScreenLayout } from './auth-screen-layout';
import { FormAlert, InlineLink } from './auth-bits';

export type OtpVerificationViewProps = {
  heroCaption: string;
  title?: string;
  subtitle: string;
  maskedEmail: string;
  /** Timers of the current code, and when they were received. */
  timers: OtpTimers & { issuedAt: number };
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<OtpTimers>;
  footer?: ReactNode;
};

/**
 * OTP verification screen (design screen 9), shared by email verification and password recovery.
 * The two flows stay separate: each passes its own verify/resend actions (different endpoints,
 * different OTP purposes on the server).
 */
export function OtpVerificationView({ heroCaption, title = 'رمز التحقق', subtitle, maskedEmail, timers, onVerify, onResend, footer }: OtpVerificationViewProps) {
  const otp = useOtpVerification({ timers, onVerify, onResend });
  const resendLabel =
    otp.cooldownRemaining > 0 ? `إعادة الإرسال بعد ${formatSeconds(otp.cooldownRemaining)}` : otp.resending ? 'جارٍ الإرسال...' : 'إعادة إرسال الرمز';

  return (
    <AuthScreenLayout hero="security" heroCaption={heroCaption} title={title} subtitle={subtitle} footer={footer}>
      <View style={styles.emailChip} accessibilityLabel={`البريد الإلكتروني: ${maskedEmail}`}>
        <Icon name="mail" size={16} color="fieldIcon" />
        <DirectionView direction="ltr">
          <AppText variant="captionStrong" color="textPrimary" style={styles.emailText}>
            {maskedEmail}
          </AppText>
        </DirectionView>
      </View>

      <View style={styles.codeBlock}>
        <AppText variant="fieldLabel" color="textLabel">
          أدخل رمز التحقق المكون من 6 أرقام
        </AppText>
        <OtpInput length={OTP_LENGTH} value={otp.code} onChange={otp.changeCode} onComplete={otp.submit} error={!!otp.error} disabled={otp.submitting} />

        <View style={styles.timerRow}>
          <View style={styles.timer}>
            <Icon name="schedule" size={16} color={otp.expired ? 'danger' : 'fieldIcon'} />
            {otp.expired ? (
              <AppText variant="caption" color="danger">
                انتهت صلاحية الرمز، اطلب رمزاً جديداً
              </AppText>
            ) : (
              <>
                <AppText variant="caption" color="textSecondary">
                  صالح لمدة
                </AppText>
                <AppText variant="code" color="textPrimary" style={styles.countdown}>
                  {formatSeconds(otp.validityRemaining)}
                </AppText>
              </>
            )}
          </View>
          <InlineLink label={resendLabel} onPress={otp.resend} disabled={otp.cooldownRemaining > 0 || otp.resending} />
        </View>
      </View>

      <FormAlert message={otp.error} />
      <FormAlert message={otp.info} tone="info" />

      <Button variant="strong" label="تأكيد الرمز" loading={otp.submitting} disabled={!otp.canSubmit} onPress={() => otp.submit()} />
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  emailChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surfaceMuted,
    marginTop: -8,
  },
  emailText: {
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  codeBlock: {
    gap: 10,
  },
  timerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countdown: {
    letterSpacing: 1,
  },
});
