/**
 * Shared API contract types. These mirror the backend response envelope
 * (backend/src/utils/ApiResponse.ts).
 */

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  /** Per-field validation messages (Arabic), e.g. { phone: 'هذا الرقم مسجل بالفعل' }. */
  errors?: Record<string, string>;
  /** Stable machine-readable code, e.g. EMAIL_NOT_VERIFIED, OTP_EXPIRED. */
  code?: string;
  details?: unknown;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export type ApiErrorKind =
  | 'network' // no response (offline, server down, DNS, CORS)
  | 'timeout' // request exceeded the configured timeout
  | 'canceled' // request aborted by the caller
  | 'http' // server responded with a non-2xx status
  | 'unknown';

/** Async function returning the current access token, or null when signed out. */
export type AuthTokenProvider = () => string | null | Promise<string | null>;

/** Called when the backend responds 401 and the session could not be refreshed. */
export type UnauthorizedHandler = (error: unknown) => void;

/** Tries to renew the session; resolves true if the failed request should be retried. */
export type SessionRefresher = () => Promise<boolean>;
