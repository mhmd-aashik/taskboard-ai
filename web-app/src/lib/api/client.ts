"use client";

import axios from "axios";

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
