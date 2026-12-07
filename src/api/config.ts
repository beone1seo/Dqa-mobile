/**
 * API configuration. The base URL comes from EXPO_PUBLIC_API_URL (see .env.example).
 *
 * Expo inlines EXPO_PUBLIC_* variables at build time, so the variable must be
 * referenced statically as process.env.EXPO_PUBLIC_API_URL. Never put secrets in
 * EXPO_PUBLIC_* variables: they are shipped inside the app bundle.
 *
 * Device notes for local development:
 *   - iOS simulator / web:   http://localhost:5000
 *   - Android emulator:      http://10.0.2.2:5000
 *   - Physical device:       http://<your-computer-LAN-IP>:5000
 */

function resolveBaseUrl(): string {
  const raw = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (!raw) {
    throw new Error(
      '[api] EXPO_PUBLIC_API_URL is not set. Copy .env.example to .env and set the backend URL, then restart Expo.',
    );
  }
  return raw.replace(/\/+$/, '');
}

const baseUrl = resolveBaseUrl();

export const API_CONFIG = Object.freeze({
  /** Backend origin, e.g. http://localhost:5000 */
  baseUrl,
  /** Prefix for feature routes (backend mounts them at /api). */
  apiUrl: `${baseUrl}/api`,
  /** Infrastructure health endpoint (outside /api). */
  healthUrl: `${baseUrl}/health`,
  timeoutMs: 15_000,
});
