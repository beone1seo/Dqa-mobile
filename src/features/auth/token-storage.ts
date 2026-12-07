import * as SecureStore from 'expo-secure-store';

/**
 * Native session storage. The refresh token lives in the platform keystore (iOS Keychain /
 * Android Keystore) via expo-secure-store; the short-lived access token is kept in memory only.
 */
const REFRESH_TOKEN_KEY = 'dqa.auth.refreshToken.v1';
const OPTIONS: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

let accessToken: string | null = null;

export const tokenStorage = {
  /** Native apps send the access token as a Bearer header. */
  usesBearerTokens: true,
  getAccessToken: () => accessToken,
  setAccessToken: (token: string | null) => {
    accessToken = token;
  },
  async getRefreshToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY, OPTIONS);
    } catch {
      return null;
    }
  },
  async setRefreshToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token, OPTIONS);
  },
  async clear(): Promise<void> {
    accessToken = null;
    try {
      await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY, OPTIONS);
    } catch {
      /* nothing stored */
    }
  },
};
