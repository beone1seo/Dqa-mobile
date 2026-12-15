export const tokenStorage = {
  usesBearerTokens: false,
  getAccessToken: (): string | null => null,
  setAccessToken: (_token: string | null) => {},
  getRefreshToken: async (): Promise<string | null> => null,
  setRefreshToken: async (_token: string): Promise<void> => {},
  clear: async (): Promise<void> => {},
};
