"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Heart,
  Calculator,
  Sparkles,
  FileDown,
  MapPin,
  RefreshCw,
  Plus,
  Layers,
  CheckCircle2,
  AlertCircle,
  StickyNote,
} from "lucide-react";

import { apiFetch, ApiError } from "@/lib/api";
import Navbar from "../components/navbar";

interface Property {
  id: number;
  owner_id: number;
  title: string;
  city: string;
  property_type: string;
  price: number;
  area: number;
  expected_rent: number;
  created_at: string;
}

interface FavoriteItem {
  id: number;
  user_id: number;
  property_id: number;
  notes?: string;
  created_at: string;
  property: Property;
}

export default function FavoritesPage() {
  const router = useRouter();

  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [notification, setNotification] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const formatCurrency = (val: number) =>
    "₹" + Math.round(val).toLocaleString("en-IN");

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      const data = await apiFetch<FavoriteItem[]>("/api/favorites/", { cache: "no-store" });
      setFavorites(Array.isArray(data) ? data : []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("access_token");
        }
        router.replace("/login");
        return;
      }
      setNotification({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to load favorites.",
      });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  async function handleRemoveFavorite(propertyId: number) {
    setRemovingId(propertyId);
    try {
      await apiFetch(`/api/favorites/${propertyId}`, { method: "DELETE" });
      setFavorites((prev) => prev.filter((f) => f.property_id !== propertyId));
      setNotification({ type: "success", text: "Property removed from saved watchlist." });
      setTimeout(() => setNotification(null), 3000);
    } catch (err) {
      setNotification({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to remove favorite.",
      });
    } finally {
      setRemovingId(null);
    }
  }

  async function handleDownloadPDF(propertyId: number, title: string) {
    setDownloadingId(propertyId);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
      const res = await fetch(
        `${apiUrl.replace(/\/+$/, "")}/api/reports/${propertyId}/pdf`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      if (!res.ok) throw new Error("Could not download report PDF");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeTitle = (title || "property").replace(/[^a-zA-Z0-9_-]/g, "_");
      a.download = `EstateIQ_Report_${safeTitle}_${propertyId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setNotification({
        type: "error",
        text: err instanceof Error ? err.message : "PDF download failed.",
      });
    } finally {
      setDownloadingId(null);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <Navbar />
        <div className="flex h-[70vh] flex-col items-center justify-center">
          <RefreshCw className="animate-spin text-teal-700 mb-3" size={32} />
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Loading Watchlist...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      <Navbar />

      <main className="mx-auto max-w-7xl px-5 pt-8 sm:px-6">
        
        {/* Header Section */}
        <section className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <Heart size={16} className="fill-rose-500 text-rose-500" />
              <p className="text-xs font-bold uppercase tracking-widest text-rose-700">
                Shortlisted Deals Watchlist
              </p>
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0A1128]">
              Saved Properties ({favorites.length})
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
              Shortlisted investment properties for expedited due diligence, scenario modeling, and PDF export.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {favorites.length >= 2 && (
              <Link
                href="/compare"
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/80 px-4 py-2 text-xs font-bold text-teal-900 hover:bg-teal-100 transition shadow-2xs"
              >
                <Layers size={14} className="text-teal-700" />
                Compare Watchlist
              </Link>
            )}

            <Link
              href="/properties"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1128] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#101B3B] hover:ring-2 hover:ring-[#D4AF37]/50 transition"
            >
              <Plus size={14} className="text-[#D4AF37]" />
              Browse Properties
            </Link>
          </div>
        </section>

        {/* Notifications */}
        {notification && (
          <div
            className={`mt-6 flex items-center justify-between rounded-2xl border p-4 text-xs font-semibold shadow-2xs ${
              notification.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-900"
            }`}
          >
            <div className="flex items-center gap-2">
              {notification.type === "success" ? (
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle size={16} className="text-rose-600 shrink-0" />
              )}
              <span>{notification.text}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="font-bold underline hover:opacity-80"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Empty State */}
        {favorites.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-xs">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <Heart size={26} className="fill-rose-500" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-[#0A1128]">
              Your watchlist is empty
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 leading-relaxed">
              Click the heart icon on any property in your directory to bookmark it for fast comparisons and reports.
            </p>
            <Link
              href="/properties"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0A1128] px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#101B3B] transition"
            >
              <Building2 size={15} className="text-[#D4AF37]" />
              Explore Properties
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {favorites.map((item) => {
              const prop = item.property;
              const yieldVal =
                prop.price > 0 && prop.expected_rent > 0
                  ? (((prop.expected_rent * 12) / prop.price) * 100).toFixed(2)
                  : "0.00";
              const isRemoving = removingId === prop.id;
              const isDownloading = downloadingId === prop.id;

              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition duration-150 hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="p-5 sm:p-6">
                    {/* Top Row */}
                    <div className="flex items-center justify-between">
                      <span className="rounded-lg border border-teal-200/70 bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
                        {prop.property_type}
                      </span>

                      <button
                        onClick={() => handleRemoveFavorite(prop.id)}
                        disabled={isRemoving}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 transition"
                        title="Remove from watchlist"
                      >
                        <Heart size={15} className="fill-rose-600" />
                      </button>
                    </div>

                    <h3 className="mt-3.5 text-lg font-bold text-[#0A1128] truncate">
                      {prop.title}
                    </h3>

                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin size={13} className="text-slate-400" />
                      {prop.city}
                    </p>

                    {/* Financial Specs */}
                    <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 space-y-2 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Purchase Price</span>
                        <span className="font-extrabold text-[#0A1128]">
                          {formatCurrency(Number(prop.price))}
                        </span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Expected Rent</span>
                        <span className="font-bold text-teal-700">
                          {formatCurrency(Number(prop.expected_rent))}/mo
                        </span>
                      </div>

                      <div className="flex justify-between items-center border-t border-slate-200/60 pt-2">
                        <span className="text-slate-500">Gross Rental Yield</span>
                        <span className="font-extrabold text-teal-800">
                          {yieldVal}%
                        </span>
                      </div>
                    </div>

                    {/* Investor Due Diligence Notes */}
                    {item.notes ? (
                      <div className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/30 p-3 text-xs">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
                          <StickyNote size={12} className="text-amber-700" />
                          <span>Investor Notes</span>
                        </div>
                        <p className="mt-1 text-slate-700 leading-relaxed text-[11px] italic">
                          &quot;{item.notes}&quot;
                        </p>
                      </div>
                    ) : (
                      <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-2.5 text-center text-[11px] text-slate-400">
                        No investor notes recorded
                      </div>
                    )}
                  </div>

                  {/* Actions Toolbar */}
                  <div className="grid grid-cols-3 border-t border-slate-100 bg-slate-50/60 p-2.5 gap-1.5 text-center">
                    <Link
                      href={`/advisor?property_id=${prop.id}`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-teal-200/70 bg-white py-1.5 text-[11px] font-bold text-teal-900 hover:bg-teal-50 transition shadow-2xs"
                    >
                      <Sparkles size={12} className="text-[#D4AF37]" />
                      Advisor
                    </Link>

                    <Link
                      href={`/analytics?property_id=${prop.id}`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                    >
                      <Calculator size={12} className="text-teal-700" />
                      Analyze
                    </Link>

                    <button
                      onClick={() => handleDownloadPDF(prop.id, prop.title)}
                      disabled={isDownloading}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition shadow-2xs"
                    >
                      {isDownloading ? (
                        <RefreshCw size={12} className="animate-spin text-teal-700" />
                      ) : (
                        <FileDown size={12} className="text-teal-700" />
                      )}
                      PDF
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

      </main>
    </div>
  );
}
