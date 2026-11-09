"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Lock,
  Mail,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Check,
} from "lucide-react";

import { apiFetch } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("access_token");
      if (token) {
        router.replace("/dashboard");
      }
    }
  }, [router]);

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      router.push("/login?registered=true");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-5 py-12">
      <div className="absolute top-1/2 left-1/2 -z-10 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-teal-500/5 blur-3xl pointer-events-none" />

      <div className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-8 shadow-xl shadow-slate-900/5 sm:p-10">
        
        {/* Brand Header */}
        <Link href="/" className="group mb-8 flex items-center gap-2.5 transition">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0A1128] text-[#D4AF37] shadow-sm ring-1 ring-white/20 transition group-hover:scale-105">
            <Building2 size={20} className="stroke-[2.2]" />
          </span>
          <span className="text-xl font-extrabold tracking-tight text-[#0A1128]">
            Estate<span className="text-teal-700">IQ</span>
          </span>
          <span className="ml-auto flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800">
            <ShieldCheck size={12} />
            Institutional
          </span>
        </Link>

        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0A1128] sm:text-3xl">
            Create Investor Account
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-500">
            Join EstateIQ to access quantitative real estate modeling.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/80 p-3.5 text-xs font-medium text-rose-900">
            <AlertCircle size={16} className="shrink-0 text-rose-600 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Email Address
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 transition focus-within:border-teal-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-100">
              <Mail size={16} className="text-slate-400 shrink-0" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="investor@example.com"
                className="w-full bg-transparent text-sm text-[#0A1128] outline-none placeholder:text-slate-400"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Password
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 transition focus-within:border-teal-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-100">
              <Lock size={16} className="text-slate-400 shrink-0" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full bg-transparent text-sm text-[#0A1128] outline-none placeholder:text-slate-400"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Confirm Password
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 transition focus-within:border-teal-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-100">
              <Lock size={16} className="text-slate-400 shrink-0" />
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full bg-transparent text-sm text-[#0A1128] outline-none placeholder:text-slate-400"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3 text-[11px] text-slate-500">
            <div className="flex items-center gap-1.5">
              <Check size={13} className="text-teal-600" />
              <span>Full access to AI Advisor and Yield Modeling</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <Check size={13} className="text-teal-600" />
              <span>Unlimited property comparisons and PDF reports</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0A1128] py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-[#101B3B] hover:ring-2 hover:ring-[#D4AF37]/50 disabled:opacity-50 transition-all duration-150"
          >
            {loading ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                Creating Account...
              </>
            ) : (
              <>
                Create Free Account
                <ArrowRight size={15} className="text-[#D4AF37]" />
              </>
            )}
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-slate-500">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-bold text-teal-700 hover:text-teal-900 underline underline-offset-4 transition"
          >
            Sign In
          </Link>
        </p>

      </div>
    </main>
  );
}
