"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  LayoutDashboard,
  LogOut,
  Building2,
  ArrowLeft,
  RefreshCw,
  ShieldCheck,
  Hash,
  Lock,
} from "lucide-react";

import { apiFetch, ApiError } from "@/lib/api";
import Navbar from "../components/navbar";

interface UserProfile {
  id: number;
  email: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;

    if (!token) {
      router.replace("/login");
      return;
    }

    apiFetch<UserProfile>("/api/auth/me", { cache: "no-store" })
      .then((data) => setUser(data))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          if (typeof window !== "undefined") {
            localStorage.removeItem("access_token");
          }
          router.replace("/login");
          return;
        }
        setError(err instanceof Error ? err.message : "Failed to load profile.");
      })
      .finally(() => setLoading(false));
  }, [router]);

  function handleLogout() {
    localStorage.removeItem("access_token");
    router.replace("/login");
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <Navbar />
        <div className="flex h-[70vh] flex-col items-center justify-center">
          <RefreshCw className="animate-spin text-teal-700 mb-3" size={32} />
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Loading Account Profile...
          </p>
        </div>
      </div>
    );
  }

  if (error && !user) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <Navbar />
        <div className="mx-auto mt-20 max-w-md rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-lg">
          <p className="text-xs font-bold text-rose-600">{error}</p>
          <button
            onClick={() => {
              localStorage.removeItem("access_token");
              router.replace("/login");
            }}
            className="mt-6 rounded-xl bg-[#0A1128] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#101B3B]"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      <Navbar />

      <main className="mx-auto max-w-4xl px-5 pt-8 sm:px-6">
        {/* Back Link */}
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-teal-700 transition mb-6 group"
        >
          <ArrowLeft size={14} className="transition-transform group-hover:-translate-x-1" />
          Back to Dashboard
        </Link>

        {/* Profile Card */}
        <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-10">
          
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-8">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0A1128] text-[#D4AF37] font-black text-xl shadow-sm ring-1 ring-white/20">
                {user.email.charAt(0).toUpperCase()}
              </span>

              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-extrabold tracking-tight text-[#0A1128]">
                    Account Profile
                  </h1>
                  <span className="rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                    Verified
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  EstateIQ Real Estate Portfolio Investor Account
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
              <ShieldCheck size={14} className="text-teal-700" />
              Secure Session
            </span>
          </div>

          {/* Account Details Matrix */}
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <Hash size={14} className="text-teal-700" />
                Investor Portfolio ID
              </p>
              <p className="mt-2 text-xl font-extrabold text-[#0A1128] font-mono">
                #{user.id}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Unique identifier for isolating your properties & analytics
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <Mail size={14} className="text-teal-700" />
                Registered Email Address
              </p>
              <p className="mt-2 truncate text-base sm:text-lg font-extrabold text-[#0A1128]">
                {user.email}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Primary contact for authentication and system alerts
              </p>
            </div>
          </div>

          {/* Security & Access Information */}
          <div className="mt-6 rounded-2xl border border-slate-100 bg-slate-50/40 p-5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0A1128]">
              <Lock size={15} className="text-teal-700" />
              <span>Data Protection & Session Protocol</span>
            </div>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              Your session is authenticated via OAuth2 JSON Web Tokens with 60-minute automated expiration. Cross-user isolation guarantees that no other user can access your properties, calculations, AI evaluations, or report downloads.
            </p>
          </div>

          {/* Actions Bar */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1128] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#101B3B] transition"
              >
                <LayoutDashboard size={14} className="text-[#D4AF37]" />
                Open Dashboard
              </Link>

              <Link
                href="/properties"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
              >
                <Building2 size={14} className="text-slate-500" />
                My Properties
              </Link>
            </div>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/60 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition"
            >
              <LogOut size={14} />
              Sign Out
            </button>
          </div>

        </div>
      </main>
    </div>
  );
}
