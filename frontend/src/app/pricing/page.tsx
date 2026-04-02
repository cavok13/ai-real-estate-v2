"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/lib/store";
import { createCheckout } from "@/lib/api";

export default function PricingPage() {
  const router = useRouter();
  const { user, token } = useAuthStore();
  const [loading, setLoading] = useState<string | null>(null);

  const handleUpgrade = async (plan: "starter" | "pro") => {
    if (!token) {
      router.push("/login");
      return;
    }
    setLoading(plan);
    try {
      const { checkout_url } = await createCheckout(token, plan);
      window.location.href = checkout_url;
    } catch (err: any) {
      alert(err.message || "Checkout failed");
      setLoading(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-16">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold mb-4">Simple, transparent pricing</h1>
        <p className="text-slate-400">Start free, upgrade when you&apos;re ready</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Free */}
        <div className="card">
          <h2 className="text-xl font-semibold mb-2">Free</h2>
          <p className="text-slate-400 text-sm mb-4">Try it out</p>
          <p className="text-4xl font-bold mb-2">$0</p>
          <p className="text-slate-500 text-sm mb-6">Forever</p>
          
          <ul className="space-y-2 text-sm mb-6">
            <li className="flex items-center gap-2">
              <span className="text-brand-500">✓</span> 3 property analyses
            </li>
            <li className="flex items-center gap-2">
              <span className="text-brand-500">✓</span> AI-powered insights
            </li>
            <li className="flex items-center gap-2">
              <span className="text-brand-500">✓</span> Email verification required
            </li>
          </ul>

          <Link href="/register" className="btn-secondary w-full block text-center">
            Get Started
          </Link>
        </div>

        {/* Starter */}
        <div className="card border-brand-500 relative">
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-brand-500 text-slate-900 text-xs font-semibold rounded-full">
            Most Popular
          </div>
          <h2 className="text-xl font-semibold mb-2">Starter</h2>
          <p className="text-slate-400 text-sm mb-4">For active investors</p>
          <p className="text-4xl font-bold mb-2">€19</p>
          <p className="text-slate-500 text-sm mb-6">per month</p>
          
          <ul className="space-y-2 text-sm mb-6">
            <li className="flex items-center gap-2">
              <span className="text-brand-500">✓</span> 100 analyses/month
            </li>
            <li className="flex items-center gap-2">
              <span className="text-brand-500">✓</span> All Free features
            </li>
            <li className="flex items-center gap-2">
              <span className="text-brand-500">✓</span> Analysis history
            </li>
            <li className="flex items-center gap-2">
              <span className="text-brand-500">✓</span> Priority support
            </li>
          </ul>

          <button
            onClick={() => handleUpgrade("starter")}
            disabled={loading === "starter"}
            className="w-full btn-primary py-3"
          >
            {loading === "starter" ? "Loading..." : "Upgrade to Starter"}
          </button>
        </div>

        {/* Pro */}
        <div className="card">
          <h2 className="text-xl font-semibold mb-2">Pro</h2>
          <p className="text-slate-400 text-sm mb-4">For power users</p>
          <p className="text-4xl font-bold mb-2">€49</p>
          <p className="text-slate-500 text-sm mb-6">per month</p>
          
          <ul className="space-y-2 text-sm mb-6">
            <li className="flex items-center gap-2">
              <span className="text-brand-500">✓</span> 500 analyses/month
            </li>
            <li className="flex items-center gap-2">
              <span className="text-brand-500">✓</span> All Starter features
            </li>
            <li className="flex items-center gap-2">
              <span className="text-brand-500">✓</span> API access (coming soon)
            </li>
            <li className="flex items-center gap-2">
              <span className="text-brand-500">✓</span> Team sharing (coming soon)
            </li>
          </ul>

          <button
            onClick={() => handleUpgrade("pro")}
            disabled={loading === "pro"}
            className="w-full btn-secondary py-3"
          >
            {loading === "pro" ? "Loading..." : "Upgrade to Pro"}
          </button>
        </div>
      </div>

      <p className="text-center mt-8 text-sm text-slate-500">
        All plans include access to our AI analysis engine powered by Groq.
        <br />
        Credits reset monthly. Cancel anytime.
      </p>
    </div>
  );
}
