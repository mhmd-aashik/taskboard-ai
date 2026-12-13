"use client";

import axios, { type InternalAxiosRequestConfig } from "axios";

import { tokenManager } from "./token-manager";
import type { TokenPair } from "@/types/auth";

const authBaseURL = process.env.NEXT_PUBLIC_AUTH_API_URL;

const boardBaseURL = process.env.NEXT_PUBLIC_BOARD_API_URL;

export const authApi = axios.create({
  baseURL: authBaseURL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

export const boardApi = axios.create({
  baseURL: boardBaseURL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

boardApi.interceptors.request.use(
  (config) => {
    const accessToken = tokenManager.getAccessToken();

    if (accessToken) {
      config.headers.set("Authorization", `Bearer ${accessToken}`);
    }

    return config;
  },

  (error) => Promise.reject(error),
);

type RetryConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const refreshToken = tokenManager.getRefreshToken();

    if (!refreshToken) {
      throw new Error("No refresh token");
    }

    const { data } = await authApi.post<TokenPair>("/auth/refresh", {
      refreshToken,
    });

    tokenManager.setTokens(data);

    return data.accessToken;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

boardApi.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config as RetryConfig | undefined;

    if (
      !originalRequest ||
      error.response?.status !== 401 ||
      originalRequest._retry
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const currentToken = tokenManager.getAccessToken();

      const previousHeader = originalRequest.headers.get("Authorization");

      // Another request may have already refreshed.
      const accessToken =
        currentToken && previousHeader !== `Bearer ${currentToken}`
          ? currentToken
          : await refreshAccessToken();

      originalRequest.headers.set("Authorization", `Bearer ${accessToken}`);

      return boardApi(originalRequest);
    } catch (refreshError) {
      tokenManager.clearTokens();

      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("auth:session-expired"));
      }

      return Promise.reject(refreshError);
    }
  },
);
