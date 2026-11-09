"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Plus,
  MapPin,
  IndianRupee,
  Home,
  RefreshCw,
  TrendingUp,
  Percent,
  ArrowRight,
  Calculator,
  Sparkles,
  Heart,
  Layers,
  FileText,
} from "lucide-react";

import { apiFetch, ApiError } from "@/lib/api";
import Navbar from "../components/navbar";

interface UserData {
  id: number;
  email: string;
}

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

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<UserData | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;

    if (!token) {
      router.replace("/login");
      setLoading(false);
      return;
    }

    try {
      const userData = await apiFetch<UserData>("/api/auth/me", {
        cache: "no-store",
      });
      setUser(userData);

      const propertyData = await apiFetch<Property[]>("/api/properties/", {
        cache: "no-store",
      });

      setProperties(Array.isArray(propertyData) ? propertyData : []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("access_token");
        }
        router.replace("/login");
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Failed to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Aggregate metrics
  const totalProperties = properties.length;

  const totalInvestment = properties.reduce(
    (sum, property) => sum + Number(property.price || 0),
    0
  );

  const monthlyRent = properties.reduce(
    (sum, property) => sum + Number(property.expected_rent || 0),
    0
  );

  const annualRent = monthlyRent * 12;

  const grossRentalYield =
    totalInvestment > 0
      ? ((annualRent / totalInvestment) * 100).toFixed(2)
      : "0.00";

  // Recent 3 properties sorted by newest
  const recentProperties = [...properties]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 3);

  const formatCurrency = (amount: number) =>
    "₹" + amount.toLocaleString("en-IN");

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <Navbar />
        <div className="flex h-[70vh] flex-col items-center justify-center">
          <RefreshCw className="animate-spin text-teal-700 mb-3" size={32} />
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Synthesizing Portfolio Analytics...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      {/* Global Navigation Bar */}
      <Navbar />

      <main className="mx-auto max-w-7xl px-5 pt-8 sm:px-6">
        
        {/* Top Executive Header */}
        <section className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-teal-600 animate-pulse" />
              <p className="text-xs font-bold uppercase tracking-widest text-teal-800">
                Portfolio Executive Summary
              </p>
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0A1128]">
              Investor Dashboard
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
              Welcome back, <strong className="text-slate-800 font-semibold">{user?.email}</strong>
            </p>
          </div>

          {/* Quick Action Navigation Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={loadDashboard}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition shadow-2xs"
              title="Refresh Portfolio Data"
            >
              <RefreshCw size={15} />
            </button>

            <Link
              href="/advisor"
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200/90 bg-teal-50/70 px-3.5 py-2 text-xs font-bold text-teal-900 hover:bg-teal-100 transition shadow-2xs"
            >
              <Sparkles size={14} className="text-[#D4AF37]" />
              AI Deal Room
            </Link>

            <Link
              href="/analytics"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
            >
              <Calculator size={14} className="text-teal-700" />
              Analytics
            </Link>

            <Link
              href="/compare"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
            >
              <Layers size={14} className="text-slate-500" />
              Compare
            </Link>

            <Link
              href="/favorites"
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100 transition shadow-2xs"
            >
              <Heart size={14} className="fill-rose-500 text-rose-500" />
              Watchlist
            </Link>

            <Link
              href="/properties/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1128] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#101B3B] hover:ring-2 hover:ring-[#D4AF37]/50 transition"
            >
              <Plus size={15} className="text-[#D4AF37]" />
              Add Deal
            </Link>
          </div>
        </section>

        {/* Error Notification */}
        {error && (
          <div className="mt-6 flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-900">
            <span>{error}</span>
            <button onClick={loadDashboard} className="underline hover:text-rose-950">
              Try again
            </button>
          </div>
        )}

        {/* 4 Executive KPI Cards */}
        <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          
          {/* Card 1: Total Portfolio Properties */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Tracked Assets
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-[#0A1128]">
                <Building2 size={18} />
              </span>
            </div>
            <p className="mt-3 text-3xl font-black text-[#0A1128]">
              {totalProperties}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {totalProperties === 1 ? "1 active property" : `${totalProperties} active properties in portfolio`}
            </p>
          </div>

          {/* Card 2: Total Acquisition Capital */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Portfolio Capital
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                <IndianRupee size={18} />
              </span>
            </div>
            <p className="mt-3 text-3xl font-black text-[#0A1128] truncate" title={formatCurrency(totalInvestment)}>
              {formatCurrency(totalInvestment)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Combined acquisition value
            </p>
          </div>

          {/* Card 3: Expected Gross Annual Rent */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Annual Rental Run-Rate
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                <TrendingUp size={18} />
              </span>
            </div>
            <p className="mt-3 text-3xl font-black text-teal-800 truncate" title={formatCurrency(annualRent)}>
              {formatCurrency(annualRent)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {formatCurrency(monthlyRent)} / month
            </p>
          </div>

          {/* Card 4: Portfolio Gross Rental Yield */}
          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/20 p-5 shadow-xs transition hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                Weighted Gross Yield
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0A1128] text-[#D4AF37]">
                <Percent size={18} />
              </span>
            </div>
            <p className="mt-3 text-3xl font-black text-[#0A1128]">
              {grossRentalYield}%
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Annual gross income ÷ capital base
            </p>
          </div>

        </section>

        {/* Visual Benchmark Strip */}
        <section className="mt-8 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-sm font-bold text-[#0A1128]">
                Yield Performance vs. Indian Real Estate Benchmarks
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Comparing current portfolio yield against standard institutional asset benchmarks.
              </p>
            </div>
            <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800">
              Portfolio Yield: {grossRentalYield}%
            </span>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600">Residential Benchmark</span>
                <span className="font-bold text-slate-900">3.0% – 4.5%</span>
              </div>
              <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-slate-400 rounded-full" style={{ width: "35%" }} />
              </div>
              <p className="mt-2 text-[11px] text-slate-400">Typical tier-1 apartments (Bengaluru, Mumbai, NCR)</p>
            </div>

            <div className="rounded-xl border border-teal-100 bg-teal-50/40 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-teal-900">Your Portfolio Yield</span>
                <span className="font-extrabold text-teal-700">{grossRentalYield}%</span>
              </div>
              <div className="mt-2 h-2 w-full rounded-full bg-teal-100 overflow-hidden">
                <div
                  className="h-full bg-teal-600 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(10, Number(grossRentalYield) * 10))}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-teal-700 font-medium">Weighted average across your tracked assets</p>
            </div>

            <div className="rounded-xl border border-amber-100 bg-amber-50/40 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-900">Commercial Benchmark</span>
                <span className="font-bold text-amber-950">6.5% – 8.5%</span>
              </div>
              <div className="mt-2 h-2 w-full rounded-full bg-amber-100 overflow-hidden">
                <div className="h-full bg-amber-500 rounded-full" style={{ width: "75%" }} />
              </div>
              <p className="mt-2 text-[11px] text-slate-400">Institutional grade Grade-A office & retail parks</p>
            </div>
          </div>
        </section>

        {/* Recent Properties Section */}
        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold text-[#0A1128]">
                  Recent Properties
                </h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
                  Latest {recentProperties.length}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Fast access to recently added investment opportunities.
              </p>
            </div>

            {properties.length > 0 && (
              <Link
                href="/properties"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-900 transition"
              >
                View all properties ({totalProperties})
                <ArrowRight size={14} />
              </Link>
            )}
          </div>

          {/* Empty State */}
          {properties.length === 0 && !error ? (
            <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-xs">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                <Home size={26} />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#0A1128]">
                No properties in portfolio yet
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 leading-relaxed">
                Add your first real estate deal to unlock quantitative cash flow projections and AI advisory intelligence.
              </p>
              <Link
                href="/properties/new"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0A1128] px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#101B3B] transition"
              >
                <Plus size={15} className="text-[#D4AF37]" />
                Add Your First Property
              </Link>
            </div>
          ) : (
            <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {recentProperties.map((property) => {
                const yieldVal =
                  property.price > 0 && property.expected_rent > 0
                    ? (((property.expected_rent * 12) / property.price) * 100).toFixed(2)
                    : "0.00";

                return (
                  <article
                    key={property.id}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition duration-150 hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="p-5">
                      <div className="flex items-center justify-between">
                        <span className="rounded-lg bg-teal-50 border border-teal-200/70 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
                          {property.property_type}
                        </span>
                        <span className="font-mono text-xs font-semibold text-slate-400">
                          #{property.id}
                        </span>
                      </div>

                      <h3 className="mt-3 text-lg font-bold text-[#0A1128] truncate">
                        {property.title}
                      </h3>

                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPin size={13} className="text-slate-400" />
                        {property.city}
                      </p>

                      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs">
                        <div>
                          <p className="text-[11px] text-slate-400">Purchase Price</p>
                          <p className="font-bold text-[#0A1128]">
                            {formatCurrency(Number(property.price))}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-400">Expected Rent</p>
                          <p className="font-bold text-teal-700">
                            {formatCurrency(Number(property.expected_rent))}/mo
                          </p>
                        </div>
                        <div className="mt-1">
                          <p className="text-[11px] text-slate-400">Area</p>
                          <p className="font-semibold text-slate-700">
                            {Number(property.area).toLocaleString("en-IN")} sq.ft.
                          </p>
                        </div>
                        <div className="mt-1">
                          <p className="text-[11px] text-slate-400">Gross Yield</p>
                          <p className="font-bold text-[#0A1128]">
                            {yieldVal}%
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Actions Footer */}
                    <div className="grid grid-cols-3 border-t border-slate-100 bg-slate-50/60 p-2 gap-1.5 text-center">
                      <Link
                        href={`/advisor?property_id=${property.id}`}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-teal-200/70 bg-white py-1.5 text-[11px] font-bold text-teal-800 hover:bg-teal-50 transition"
                      >
                        <Sparkles size={12} className="text-[#D4AF37]" />
                        Advisor
                      </Link>

                      <Link
                        href={`/analytics?property_id=${property.id}`}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition"
                      >
                        <Calculator size={12} className="text-teal-700" />
                        Analyze
                      </Link>

                      <Link
                        href={`/reports/${property.id}`}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition"
                      >
                        <FileText size={12} className="text-slate-500" />
                        Report
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

      </main>
    </div>
  );
}
