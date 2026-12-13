import type { TokenPair } from "@/types/auth";

let tokens: TokenPair | null = null;

export const tokenManager = {
  getAccessToken(): string | null {
    return tokens?.accessToken ?? null;
  },

  getRefreshToken(): string | null {
    return tokens?.refreshToken ?? null;
  },

  setTokens(value: TokenPair) {
    tokens = value;
  },

  clearTokens() {
    tokens = null;
  },

  isAuthenticated(): boolean {
    return Boolean(tokens?.accessToken);
  },
};
