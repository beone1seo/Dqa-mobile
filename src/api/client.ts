import { AxiosError, create, isCancel, type AxiosInstance, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';

import { API_CONFIG } from './config';
import type {
  ApiErrorKind,
  ApiErrorResponse,
  ApiSuccessResponse,
  AuthTokenProvider,
  SessionRefresher,
  UnauthorizedHandler,
} from './types';

/** Normalized error thrown by every API call. Messages are user-facing (Arabic). */
export class ApiClientError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly code: string | null;
  /** Per-field validation messages returned by the backend. */
  readonly fieldErrors: Record<string, string>;
  readonly details: unknown;

  constructor(
    message: string,
    kind: ApiErrorKind,
    status: number | null = null,
    options: { code?: string | null; fieldErrors?: Record<string, string>; details?: unknown } = {},
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.kind = kind;
    this.status = status;
    this.code = options.code ?? null;
    this.fieldErrors = options.fieldErrors ?? {};
    this.details = options.details;
  }
}

export function isApiClientError(error: unknown): error is ApiClientError {
  return error instanceof ApiClientError;
}

function isErrorBody(value: unknown): value is ApiErrorResponse {
  return typeof value === 'object' && value !== null && (value as { success?: unknown }).success === false;
}

/** Turns any Axios/unknown error into an ApiClientError. */
/**
 * Message of an error answered by the hosting layer (reverse proxy / web server) instead of the API,
 * so without the API's JSON body: e.g. a file above the proxy's request size limit (413) or the API
 * process down or restarting (502 / 503 / 504).
 */
function nonApiErrorMessage(status: number): string {
  if (status === 413) return 'حجم الملف أكبر من المسموح به، اختر ملفًا أصغر';
  if (status === 502 || status === 503 || status === 504) return 'الخدمة غير متاحة مؤقتًا، حاول مرة أخرى بعد قليل';
  return 'حدث خطأ غير متوقع، حاول مرة أخرى';
}

export function normalizeApiError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) return error;

  if (isCancel(error)) {
    return new ApiClientError('تم إلغاء الطلب', 'canceled');
  }

  if (error instanceof AxiosError) {
    if (error.code === AxiosError.ECONNABORTED || error.code === AxiosError.ETIMEDOUT) {
      return new ApiClientError('انتهت مهلة الاتصال، حاول مرة أخرى', 'timeout');
    }
    if (error.response) {
      const body = error.response.data;
      if (isErrorBody(body)) {
        return new ApiClientError(body.message, 'http', error.response.status, {
          code: body.code ?? null,
          fieldErrors: body.errors ?? {},
          details: body.details,
        });
      }
      return new ApiClientError(nonApiErrorMessage(error.response.status), 'http', error.response.status, { details: body });
    }
    return new ApiClientError('تعذر الاتصال بالخادم، تحقق من اتصالك بالإنترنت', 'network');
  }

  return new ApiClientError('حدث خطأ غير متوقع، حاول مرة أخرى', 'unknown');
}

// ---------------------------------------------------------------------------
// Session hooks (registered by the auth feature)
// ---------------------------------------------------------------------------

let authTokenProvider: AuthTokenProvider | null = null;
let unauthorizedHandler: UnauthorizedHandler | null = null;
let sessionRefresher: SessionRefresher | null = null;

/** Registers a function that returns the current access token (native apps). */
export function setAuthTokenProvider(provider: AuthTokenProvider | null): void {
  authTokenProvider = provider;
}

/** Registers a callback invoked when a 401 cannot be recovered by refreshing the session. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

/** Registers the function that renews an expired session (refresh-token rotation). */
export function setSessionRefresher(refresher: SessionRefresher | null): void {
  sessionRefresher = refresher;
}

/**
 * How the backend should deliver sessions to this client:
 *  - native: tokens in the response body, kept in SecureStore, sent as Bearer tokens;
 *  - web (Expo web): HttpOnly cookies, never readable by JavaScript.
 */
export const CLIENT_PLATFORM = Platform.OS === 'web' ? 'web' : 'mobile';

// ---------------------------------------------------------------------------
// Axios instance
// ---------------------------------------------------------------------------

export const apiClient: AxiosInstance = create({
  baseURL: API_CONFIG.apiUrl,
  timeout: API_CONFIG.timeoutMs,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-DQA-Client': CLIENT_PLATFORM },
  withCredentials: CLIENT_PLATFORM === 'web',
});

apiClient.interceptors.request.use(async (config) => {
  if (authTokenProvider && !config.headers.Authorization) {
    const token = await authTokenProvider();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** Auth endpoints that must never trigger an automatic refresh-and-retry. */
const NO_REFRESH = /\/auth\/(login|register|refresh|logout|verify-email|resend-verification|verification-status|forgot-password|resend-reset-otp|verify-reset-otp|reset-password)$/;

let refreshInFlight: Promise<boolean> | null = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    const normalized = normalizeApiError(error);
    const config = (error as AxiosError).config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;

    if (normalized.status === 401 && config && !config._retried && sessionRefresher && !NO_REFRESH.test(config.url ?? '')) {
      config._retried = true;
      // Single-flight: concurrent 401s share one refresh.
      refreshInFlight ??= sessionRefresher().finally(() => {
        refreshInFlight = null;
      });
      if (await refreshInFlight) {
        delete config.headers.Authorization;
        return apiClient.request(config);
      }
    }

    if (normalized.status === 401 && !NO_REFRESH.test(config?.url ?? '')) unauthorizedHandler?.(normalized);
    if (__DEV__ && normalized.kind !== 'canceled' && normalized.kind !== 'http') {
      console.warn(`[api] ${normalized.kind}: ${normalized.message}`);
    }
    return Promise.reject(normalized);
  },
);

// ---------------------------------------------------------------------------
// Typed helpers: return the unwrapped `data` field of the backend envelope.
// ---------------------------------------------------------------------------

async function unwrap<T>(request: Promise<{ data: ApiSuccessResponse<T> }>): Promise<T> {
  const response = await request;
  return response.data.data;
}

export const api = {
  get: <T>(url: string, config?: AxiosRequestConfig) =>
    unwrap<T>(apiClient.get<ApiSuccessResponse<T>>(url, config)),
  post: <T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig) =>
    unwrap<T>(apiClient.post<ApiSuccessResponse<T>>(url, body, config)),
  put: <T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig) =>
    unwrap<T>(apiClient.put<ApiSuccessResponse<T>>(url, body, config)),
  patch: <T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig) =>
    unwrap<T>(apiClient.patch<ApiSuccessResponse<T>>(url, body, config)),
  delete: <T>(url: string, config?: AxiosRequestConfig) =>
    unwrap<T>(apiClient.delete<ApiSuccessResponse<T>>(url, config)),
};
