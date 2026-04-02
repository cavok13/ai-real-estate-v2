import type { Metadata } from "next";
import "@/styles/globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "AI Real Estate Pro - Analyze Deals with AI",
  description: "Get instant AI-powered analysis of any property. Understand ROI, risks, and make better investment decisions.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-50">
        <AuthProvider>
          <div className="flex flex-col min-h-screen">
            <Navbar />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-slate-800 py-6">
              <div className="max-w-6xl mx-auto px-4 text-center text-sm text-slate-500">
                © {new Date().getFullYear()} AI Real Estate Pro. All rights reserved.
              </div>
            </footer>
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
