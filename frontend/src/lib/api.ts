const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface User {
  id: string;
  email: string;
  full_name: string | null;
  is_email_verified: boolean;
  plan: string;
  free_credits: number;
  paid_credits: number;
  total_credits: number;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

async function apiFetch<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...options.headers,
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Error ${res.status}`;
    try {
      const data = await res.json();
      if (data?.detail) message = data.detail;
    } catch { /* ignore */ }
    throw new Error(message);
  }

  return res.json();
}

export async function registerUser(email: string, password: string, fullName?: string) {
  return apiFetch<{ message: string; verify_token?: string }>("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password, full_name: fullName }),
  });
}

export async function verifyEmail(token: string): Promise<TokenResponse> {
  return apiFetch<TokenResponse>("/api/v1/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

export async function login(email: string, password: string): Promise<TokenResponse> {
  return apiFetch<TokenResponse>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function getMe(token: string): Promise<User> {
  return apiFetch<User>("/api/v1/auth/me", { method: "GET" }, token);
}

export interface AnalysisRequest {
  property_url: string;
  title?: string;
  address?: string;
  city?: string;
  country?: string;
  property_type?: string;
  price?: number;
  rent_estimate?: number;
  area_sqm?: number;
  bedrooms?: number;
  bathrooms?: number;
  roi?: number;
  deal_score?: number;
  risk_level?: string;
  notes?: string;
}

export interface AnalysisResponse {
  cached: boolean;
  provider: string;
  model: string;
  remaining_credits: number;
  credit_source: string | null;
  analysis: {
    headline: string;
    summary: string;
    strengths: string[];
    risks: string[];
    decision: "BUY" | "REVIEW" | "AVOID" | string;
    score_explanation: string;
    next_step: string;
    [key: string]: any;
  };
}

export async function analyzeProperty(token: string, payload: AnalysisRequest): Promise<AnalysisResponse> {
  return apiFetch<AnalysisResponse>("/api/v1/analysis", {
    method: "POST",
    body: JSON.stringify(payload),
  }, token);
}

export async function getAnalysisHistory(token: string, page = 1, limit = 20) {
  return apiFetch<{ items: any[]; total: number; page: number; limit: number; pages: number }>(
    `/api/v1/analysis/history?page=${page}&limit=${limit}`,
    { method: "GET" },
    token
  );
}

export async function createCheckout(token: string, plan: "starter" | "pro"): Promise<{ checkout_url: string }> {
  return apiFetch<{ checkout_url: string }>("/api/v1/billing/checkout", {
    method: "POST",
    body: JSON.stringify({ plan }),
  }, token);
}
