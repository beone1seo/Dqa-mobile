/**
 * Web (Expo web) session storage: nothing is stored in JavaScript. The backend keeps the session
 * in HttpOnly cookies (sent automatically with `withCredentials`), so tokens are never placed in
 * localStorage or exposed to scripts.
 */
export const tokenStorage = {
  usesBearerTokens: false,
  getAccessToken: (): string | null => null,
  setAccessToken: (_token: string | null) => {},
  getRefreshToken: async (): Promise<string | null> => null,
  setRefreshToken: async (_token: string): Promise<void> => {},
  clear: async (): Promise<void> => {},
};
