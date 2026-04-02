"use client";

import Link from "next/link";
import { useAuthStore } from "@/lib/store";

export function Navbar() {
  const { user, clearAuth } = useAuthStore();

  return (
    <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center font-bold text-slate-900">
              AI
            </div>
            <span className="font-semibold text-lg">Real Estate Pro</span>
          </Link>

          <nav className="flex items-center gap-6">
            <Link href="/pricing" className="text-sm text-slate-300 hover:text-white transition-colors">
              Pricing
            </Link>
            
            {user ? (
              <>
                <Link href="/dashboard" className="text-sm text-slate-300 hover:text-white transition-colors">
                  Dashboard
                </Link>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-brand-400 font-medium">
                    {user.total_credits} credits
                  </span>
                  <button
                    onClick={clearAuth}
                    className="text-sm text-slate-400 hover:text-white transition-colors"
                  >
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <Link href="/login" className="text-sm text-slate-300 hover:text-white">
                  Login
                </Link>
                <Link href="/register" className="btn-primary text-sm">
                  Get Started
                </Link>
              </div>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
