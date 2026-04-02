"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/store";
import { analyzeProperty, AnalysisResponse } from "@/lib/api";

export default function DashboardPage() {
  const router = useRouter();
  const { user, token, updateCredits } = useAuthStore();
  const [url, setUrl] = useState("");
  const [price, setPrice] = useState("");
  const [rent, setRent] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!user || !token) {
    router.push("/login");
    return null;
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const payload = {
        property_url: url,
        price: price ? Number(price) : undefined,
        rent_estimate: rent ? Number(rent) : undefined,
      };
      const data = await analyzeProperty(token, payload);
      setResult(data);
      updateCredits(data.remaining_credits);
    } catch (err: any) {
      setError(err.message || "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-slate-400">Analyze property deals with AI</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-brand-400">{user.total_credits}</p>
          <p className="text-sm text-slate-500">credits remaining</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Form */}
        <form onSubmit={onSubmit} className="card space-y-4">
          <h2 className="text-lg font-semibold">New Analysis</h2>
          
          <div>
            <label className="block text-sm font-medium mb-2">Property URL</label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.bayut.com/to-buy/..."
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Price (optional)</label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="250000"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Annual Rent (optional)</label>
              <input
                type="number"
                value={rent}
                onChange={(e) => setRent(e.target.value)}
                placeholder="18000"
                className="input-field"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || user.total_credits <= 0}
            className="w-full btn-primary py-3"
          >
            {loading ? "Analyzing..." : "Analyze Property"}
          </button>

          {user.total_credits <= 0 && (
            <p className="text-sm text-center text-slate-400">
              No credits left.{" "}
              <a href="/pricing" className="text-brand-400 hover:underline">
                Buy more credits
              </a>
            </p>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              {error}
            </div>
          )}
        </form>

        {/* Results */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Analysis Result</h2>
          
          {!result && !loading && (
            <div className="text-center py-12 text-slate-500">
              <p>Enter a property URL and click Analyze to see results.</p>
            </div>
          )}

          {loading && (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-slate-400">AI is analyzing...</p>
            </div>
          )}

          {result && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{result.analysis.headline}</h3>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  result.analysis.decision === "BUY" ? "bg-brand-500/20 text-brand-400" :
                  result.analysis.decision === "AVOID" ? "bg-red-500/20 text-red-400" :
                  "bg-yellow-500/20 text-yellow-400"
                }`}>
                  {result.analysis.decision}
                </span>
              </div>

              <p className="text-slate-300">{result.analysis.summary}</p>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-slate-800/50 rounded-lg">
                  <p className="text-xs text-slate-500 mb-1">Strengths</p>
                  <ul className="text-sm space-y-1">
                    {result.analysis.strengths?.slice(0, 3).map((s, i) => (
                      <li key={i} className="text-brand-400">• {s}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-3 bg-slate-800/50 rounded-lg">
                  <p className="text-xs text-slate-500 mb-1">Risks</p>
                  <ul className="text-sm space-y-1">
                    {result.analysis.risks?.slice(0, 3).map((r, i) => (
                      <li key={i} className="text-red-400">• {r}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-700">
                <p className="text-sm text-slate-400 mb-2">
                  <strong className="text-slate-300">Next Step:</strong> {result.analysis.next_step}
                </p>
                <p className="text-xs text-slate-500">
                  {result.cached ? "Cached result" : "New analysis"} • {result.provider}/{result.model} • {result.remaining_credits} credits left
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
