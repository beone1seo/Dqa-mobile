import { useState } from 'react';

import { useAsyncTask } from '@/hooks/use-async-task';

import type { OtpTimers } from '../auth-api';
import { retryAfterSeconds, splitApiError } from '../form-errors';
import { useCountdown } from '../use-countdown';
import { OTP_LENGTH } from '../validation';

type Notice = { tone: 'error' | 'info'; message: string | null };

type OtpVerificationOptions = {
  /** Timers of the current code, and when they were received. */
  timers: OtpTimers & { issuedAt: number };
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<OtpTimers>;
};

const elapsed = (issuedAt: number) => Math.floor((Date.now() - issuedAt) / 1000);
const remainingOf = (seconds: number, issuedAt: number) => Math.max(0, seconds - elapsed(issuedAt));
const messageOf = (error: unknown) => splitApiError(error, []).formError;

/**
 * OTP entry, verification and resend, shared by email verification and password recovery.
 * The flows stay separate: each passes its own verify/resend actions (different endpoints and
 * OTP purposes on the server).
 */
export function useOtpVerification({ timers, onVerify, onResend }: OtpVerificationOptions) {
  const [code, setCode] = useState('');
  /** Last outcome message (an error, or the confirmation of a resent code). */
  const [notice, setNotice] = useState<Notice | null>(null);
  const validity = useCountdown(remainingOf(timers.expiresInSeconds, timers.issuedAt));
  const cooldown = useCountdown(remainingOf(timers.resendAvailableInSeconds, timers.issuedAt));

  const [verify, submitting] = useAsyncTask(async (value: string) => {
    setNotice(null);
    try {
      await onVerify(value);
    } catch (error) {
      setNotice({ tone: 'error', message: messageOf(error) });
      setCode('');
    }
  });

  const [resendCode, resending] = useAsyncTask(async () => {
    setNotice(null);
    try {
      const next = await onResend();
      validity.restart(next.expiresInSeconds);
      cooldown.restart(next.resendAvailableInSeconds);
      setCode('');
      setNotice({ tone: 'info', message: 'تم إرسال رمز جديد إلى بريدك الإلكتروني' });
    } catch (error) {
      const wait = retryAfterSeconds(error);
      if (wait) cooldown.restart(wait);
      setNotice({ tone: 'error', message: messageOf(error) });
    }
  });

  const submit = (value: string = code) => {
    if (value.length === OTP_LENGTH) void verify(value);
  };

  const resend = () => {
    if (cooldown.remaining === 0) void resendCode();
  };

  /** Typing again clears a stale error (an info message stays). */
  const changeCode = (next: string) => {
    setCode(next);
    if (next && notice?.tone === 'error') setNotice(null);
  };

  return {
    code,
    changeCode,
    submit,
    resend,
    submitting,
    resending,
    canSubmit: code.length === OTP_LENGTH,
    error: notice?.tone === 'error' ? notice.message : null,
    info: notice?.tone === 'info' ? notice.message : null,
    expired: validity.remaining === 0,
    validityRemaining: validity.remaining,
    cooldownRemaining: cooldown.remaining,
  };
}
