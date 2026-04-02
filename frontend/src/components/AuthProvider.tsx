"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import { useAuthStore } from "@/lib/store";
import { getMe } from "@/lib/api";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setAuth, clearAuth, token, user, loading } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    const init = async () => {
      const existing = Cookies.get("ai_pro_token");
      if (!existing) {
        clearAuth();
        return;
      }
      try {
        const me = await getMe(existing);
        setAuth({ access_token: existing, token_type: "bearer", user: me });
      } catch {
        clearAuth();
      }
    };
    init();
  }, []);

  return <>{children}</>;
}
