"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { verifyEmail } from "@/lib/api";
import { useAuthStore } from "@/lib/store";

export default function VerifyEmailPage() {
  const search = useSearchParams();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("Verifying your email...");

  useEffect(() => {
    const token = search.get("token");
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }

    const run = async () => {
      try {
        const data = await verifyEmail(token);
        setAuth(data);
        setStatus("success");
        setMessage("Email verified! Redirecting to dashboard...");
        setTimeout(() => {
          window.location.href = "/dashboard";
        }, 2000);
      } catch (err: any) {
        setStatus("error");
        setMessage(err.message || "Verification failed.");
      }
    };
    run();
  }, [search, setAuth]);

  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <div className={`text-lg font-semibold mb-4 ${
        status === "success" ? "text-brand-400" : status === "error" ? "text-red-400" : "text-slate-400"
      }`}>
        {status === "loading" && (
          <div className="w-12 h-12 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin mx-auto mb-4"></div>
        )}
        {status === "success" && <div className="text-5xl mb-4">✓</div>}
        {status === "error" && <div className="text-5xl mb-4">✗</div>}
        
        <p>{message}</p>
      </div>

      {status === "error" && (
        <Link href="/register" className="text-brand-400 hover:underline">
          Try registering again
        </Link>
      )}
    </div>
  );
}
