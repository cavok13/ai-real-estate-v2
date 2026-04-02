"use client";

import { create } from "zustand";
import Cookies from "js-cookie";
import type { User, TokenResponse } from "@/lib/api";

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  setAuth: (data: TokenResponse) => void;
  clearAuth: () => void;
  updateCredits: (credits: number) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  loading: true,
  
  setAuth: (data) => {
    Cookies.set("ai_pro_token", data.access_token, { expires: 7 });
    set({ user: data.user, token: data.access_token, loading: false });
  },
  
  clearAuth: () => {
    Cookies.remove("ai_pro_token");
    set({ user: null, token: null, loading: false });
  },
  
  updateCredits: (credits: number) => {
    set((state) => ({
      user: state.user ? { ...state.user, total_credits: credits } : null,
    }));
  },
}));
