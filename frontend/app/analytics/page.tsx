"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calculator,
  TrendingUp,
  Percent,
  IndianRupee,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Coins,
  Receipt,
  Sparkles,
  ArrowUpRight,
  Sliders,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import { apiFetch, ApiError } from "@/lib/api";
import { Navbar } from "@/app/components/navbar";

interface Property {
  id: number;
  title: string;
  city: string;
  property_type: string;
  price: number;
  area: number;
  expected_rent: number;
}

interface ScenarioProjectionItem {
  year: number;
  projected_property_value: number;
  projected_annual_rent: number;
  projected_operating_expenses: number;
  projected_noi: number;
  projected_annual_cash_flow: number;
  cumulative_cash_flow: number;
  remaining_loan_balance: number;
  projected_equity: number;
  total_wealth_created: number;
}

interface CalculatedMetrics {
  purchase_price: number;
  down_payment: number;
  loan_amount: number;
  interest_rate: number;
  loan_tenure_years: number;
  monthly_rent: number;
  vacancy_rate: number;
  vacancy_loss_annual: number;
  effective_gross_income: number;
  maintenance_monthly: number;
  property_tax_annual: number;
  insurance_annual: number;
  other_expenses_monthly: number;
  annual_gross_income: number;
  annual_operating_expenses: number;
  monthly_operating_expenses: number;
  net_operating_income: number;
  gross_rental_yield: number;
  net_rental_yield: number;
  cap_rate: number;
  monthly_emi: number;
  total_interest_payable: number;
  total_loan_repayment: number;
  monthly_cash_flow: number;
  annual_cash_flow: number;
  total_cash_invested: number;
  cash_on_cash_return: number;
  roi: number;
  projections: ScenarioProjectionItem[];
}

interface SavedAnalysis {
  id: number;
  property_id: number;
  purchase_price: number;
  down_payment: number;
  monthly_rent: number;
  gross_rental_yield: number;
  net_rental_yield: number;
  monthly_cash_flow: number;
  monthly_emi: number;
  cap_rate: number;
  cash_on_cash_return: number;
  roi: number;
  created_at: string;
  projections?: ScenarioProjectionItem[];
}

export default function AnalyticsPage() {
  const router = useRouter();

  const [mounted, setMounted] = useState(false);
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<number | null>(null);
  const [savedAnalyses, setSavedAnalyses] = useState<SavedAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [notification, setNotification] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Form Inputs
  const [form, setForm] = useState({
    purchase_price: 6000000,
    down_payment: 1200000,
    interest_rate: 8.5,
    loan_tenure_years: 20,
    monthly_rent: 28000,
    vacancy_rate: 5.0,
    maintenance_monthly: 2500,
    property_tax_annual: 12000,
    insurance_annual: 6000,
    other_expenses_monthly: 1000,
    annual_appreciation_rate: 5.0,
    annual_rent_growth_rate: 3.5,
    annual_expense_growth_rate: 3.0,
  });

  const [calculated, setCalculated] = useState<CalculatedMetrics | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Format currency in Indian numbering system
  const formatINR = (val: number) => {
    return "₹" + Math.round(val).toLocaleString("en-IN");
  };

  // Load properties and existing analyses on load
  const loadInitialData = useCallback(async () => {
    setLoading(true);
    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      const [propData, analysisData] = await Promise.all([
        apiFetch<Property[]>("/api/properties/", { cache: "no-store" }),
        apiFetch<SavedAnalysis[]>("/api/analyses/", { cache: "no-store" }),
      ]);

      const validProps = Array.isArray(propData) ? propData : [];
      setProperties(validProps);
      setSavedAnalyses(Array.isArray(analysisData) ? analysisData : []);

      // Check URL search params for property_id
      let targetPropId: number | null = null;
      if (typeof window !== "undefined") {
        const urlParams = new URLSearchParams(window.location.search);
        const pidStr = urlParams.get("property_id");
        if (pidStr) {
          const pid = parseInt(pidStr, 10);
          if (validProps.some((p) => p.id === pid)) {
            targetPropId = pid;
          }
        }
      }

      if (!targetPropId && validProps.length > 0) {
        targetPropId = validProps[0].id;
      }

      if (targetPropId) {
        setSelectedPropertyId(targetPropId);
        const prop = validProps.find((p) => p.id === targetPropId);
        if (prop) {
          const price = Number(prop.price);
          const rent = Number(prop.expected_rent || 0);
          setForm((prev) => ({
            ...prev,
            purchase_price: price,
            down_payment: Math.round(price * 0.2), // default 20% down
            monthly_rent: rent,
          }));
        }
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        localStorage.removeItem("access_token");
        router.replace("/login");
        return;
      }
      setNotification({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to load properties.",
      });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Handle Property Selection change
  function handlePropertySelect(propertyId: number) {
    setSelectedPropertyId(propertyId);
    const prop = properties.find((p) => p.id === propertyId);
    if (prop) {
      const price = Number(prop.price);
      const rent = Number(prop.expected_rent || 0);
      setForm((prev) => ({
        ...prev,
        purchase_price: price,
        down_payment: Math.round(price * 0.2),
        monthly_rent: rent,
      }));
    }
  }

  // Handle input field changes
  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: parseFloat(value) || 0,
    }));
  }

  // Trigger calculation from backend API
  const runCalculation = useCallback(async () => {
    setCalculating(true);
    try {
      const data = await apiFetch<CalculatedMetrics>("/api/analyses/calculate", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setCalculated(data);
    } catch (err) {
      setNotification({
        type: "error",
        text: err instanceof Error ? err.message : "Calculation failed.",
      });
    } finally {
      setCalculating(false);
    }
  }, [form]);

  // Recalculate whenever form inputs change
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      runCalculation();
    }, 250);
    return () => clearTimeout(debounceTimer);
  }, [runCalculation]);

  // Save current analysis to database
  async function handleSaveAnalysis() {
    if (!selectedPropertyId) {
      setNotification({
        type: "error",
        text: "Please select a property to save this investment analysis.",
      });
      return;
    }

    setSaving(true);
    setNotification(null);

    try {
      const saved = await apiFetch<SavedAnalysis>("/api/analyses/", {
        method: "POST",
        body: JSON.stringify({
          property_id: selectedPropertyId,
          ...form,
        }),
      });

      setSavedAnalyses((prev) => [saved, ...prev]);
      setNotification({
        type: "success",
        text: `Analysis saved successfully for property #${selectedPropertyId}!`,
      });
      setTimeout(() => setNotification(null), 4000);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        localStorage.removeItem("access_token");
        router.replace("/login");
        return;
      }
      setNotification({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save analysis.",
      });
    } finally {
      setSaving(false);
    }
  }

  // Delete saved analysis
  async function handleDeleteAnalysis(id: number) {
    setDeletingId(id);
    try {
      await apiFetch(`/api/analyses/${id}`, {
        method: "DELETE",
      });
      setSavedAnalyses((prev) => prev.filter((a) => a.id !== id));
      setNotification({
        type: "success",
        text: "Saved analysis removed.",
      });
      setTimeout(() => setNotification(null), 3000);
    } catch (err) {
      setNotification({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete analysis.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  // Selected property object
  const currentProperty = useMemo(() => {
    return properties.find((p) => p.id === selectedPropertyId);
  }, [properties, selectedPropertyId]);

  // Chart Data preparation
  const chartData = useMemo(() => {
    if (!calculated || !calculated.projections) return [];
    return calculated.projections.map((p) => ({
      year: `Yr ${p.year}`,
      propertyValue: p.projected_property_value,
      remainingLoan: p.remaining_loan_balance,
      equity: p.projected_equity,
      annualCashFlow: p.projected_annual_cash_flow,
      cumulativeCashFlow: p.cumulative_cash_flow,
      noi: p.projected_noi,
      operatingExpenses: p.projected_operating_expenses,
      annualRent: p.projected_annual_rent,
    }));
  }, [calculated]);

  const expenseBreakdownData = useMemo(() => {
    if (!calculated) return [];
    return [
      { name: "Monthly Rent (EGI)", amount: Math.round(calculated.effective_gross_income / 12) },
      { name: "Operating Expenses", amount: Math.round(calculated.monthly_operating_expenses) },
      { name: "Loan EMI", amount: Math.round(calculated.monthly_emi) },
      { name: "Net Cash Flow", amount: Math.round(calculated.monthly_cash_flow) },
    ];
  }, [calculated]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0A1128] text-[#D4AF37] shadow-lg animate-pulse mb-4">
            <RefreshCw className="animate-spin" size={26} />
          </div>
          <p className="text-sm font-semibold text-[#0A1128]">Calibrating Financial Engines...</p>
          <p className="text-xs text-slate-500 mt-1">Loading DCF projections, yields and portfolio scenarios</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-24 text-slate-800">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8">

        {/* Page Title & Property Switcher */}
        <section className="flex flex-wrap items-center justify-between gap-5 border-b border-slate-200 pb-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-[#0E7490]">
                <Calculator size={16} />
              </span>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0E7490]">
                Financial Calculation & Scenario Engine
              </p>
            </div>

            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1128]">
              Investment Analytics
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Compute precise gross/net rental yields, capitalization rates, amortizing EMIs, and multi-year compounding scenarios.
            </p>
          </div>

          {/* Property Selector & Action Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="text-xs font-semibold text-slate-600">Active Asset:</label>
            {properties.length > 0 ? (
              <select
                value={selectedPropertyId || ""}
                onChange={(e) => handlePropertySelect(Number(e.target.value))}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-2xs outline-none transition focus:border-[#0E7490] focus:ring-2 focus:ring-teal-100"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.id} - {p.title} ({p.city}) - {formatINR(p.price)}
                  </option>
                ))}
              </select>
            ) : (
              <Link
                href="/properties/new"
                className="rounded-xl bg-[#0E7490] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0891B2]"
              >
                Add a property first
              </Link>
            )}

            <button
              onClick={handleSaveAnalysis}
              disabled={saving || !selectedPropertyId}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1128] px-4 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#101B3B] disabled:opacity-50 transition shadow-2xs"
            >
              {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
              Save Analysis
            </button>

            {selectedPropertyId && (
              <Link
                href={`/advisor?property_id=${selectedPropertyId}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-[#0E7490] hover:bg-teal-100 transition"
                title="Evaluate with AI Advisor"
              >
                <Sparkles size={14} />
                AI Audit
              </Link>
            )}
          </div>
        </section>

        {/* Notifications */}
        {notification && (
          <div
            className={`mt-6 flex items-center justify-between rounded-2xl border p-4 text-xs font-medium shadow-2xs ${
              notification.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {notification.type === "success" ? (
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle size={16} className="text-rose-600 shrink-0" />
              )}
              <span>{notification.text}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="font-semibold text-slate-500 hover:text-slate-800"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 1. Core Financial Metric Summary Cards */}
        {calculated && (
          <section className="mt-8">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Core Investment Return Profile
              </h2>
              {calculating && (
                <span className="inline-flex items-center gap-1.5 text-xs text-[#0E7490] font-medium">
                  <RefreshCw size={12} className="animate-spin" /> Live Updating...
                </span>
              )}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

              {/* Card 1: Gross Rental Yield */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:shadow-md">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Gross Rental Yield</p>
                  <span className="rounded-xl bg-teal-50 p-2 text-[#0E7490]">
                    <Percent size={16} />
                  </span>
                </div>
                <h3 className="mt-2.5 text-3xl font-extrabold text-[#0A1128] tracking-tight">
                  {calculated.gross_rental_yield}%
                </h3>
                <p className="mt-1 text-[11px] text-slate-400">
                  Annual Rent ÷ Purchase Price
                </p>
              </div>

              {/* Card 2: Net Rental Yield / Cap Rate */}
              <div className="relative overflow-hidden rounded-2xl border border-teal-200/80 bg-teal-50/20 p-5 shadow-sm transition hover:shadow-md">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0E7490]">Cap Rate / Net Yield</p>
                  <span className="rounded-xl bg-teal-100/60 p-2 text-[#0E7490]">
                    <TrendingUp size={16} />
                  </span>
                </div>
                <h3 className="mt-2.5 text-3xl font-extrabold text-[#0E7490] tracking-tight">
                  {calculated.net_rental_yield}%
                </h3>
                <p className="mt-1 text-[11px] text-slate-500">
                  NOI ({formatINR(calculated.net_operating_income)}) ÷ Price
                </p>
              </div>

              {/* Card 3: Monthly & Annual Cash Flow */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:shadow-md">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Monthly Net Cash Flow</p>
                  <span className={`rounded-xl p-2 ${calculated.monthly_cash_flow >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
                    <IndianRupee size={16} />
                  </span>
                </div>
                <h3 className={`mt-2.5 text-3xl font-extrabold tracking-tight ${calculated.monthly_cash_flow >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
                  {formatINR(calculated.monthly_cash_flow)}
                  <span className="text-xs font-normal text-slate-400">/mo</span>
                </h3>
                <p className="mt-1 text-[11px] text-slate-400">
                  Annualized: {formatINR(calculated.annual_cash_flow)}
                </p>
              </div>

              {/* Card 4: Cash-on-Cash Return */}
              <div className="relative overflow-hidden rounded-2xl border border-amber-200/80 bg-amber-50/20 p-5 shadow-sm transition hover:shadow-md">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">Cash-on-Cash Return</p>
                  <span className="rounded-xl bg-amber-100/60 p-2 text-amber-700">
                    <Coins size={16} />
                  </span>
                </div>
                <h3 className="mt-2.5 text-3xl font-extrabold text-[#C5A059] tracking-tight">
                  {calculated.cash_on_cash_return}%
                </h3>
                <p className="mt-1 text-[11px] text-slate-500">
                  Cash Flow ÷ Capital Outlay ({formatINR(calculated.total_cash_invested)})
                </p>
              </div>

            </div>
          </section>
        )}

        {/* 2. Interactive Input Engine & Mortgage Calculator */}
        <section className="mt-10 grid gap-8 lg:grid-cols-12">

          {/* Left Column: Financial & Operating Inputs (7 Cols) */}
          <div className="rounded-3xl border border-slate-200/90 bg-white p-7 shadow-sm lg:col-span-7">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-[#0A1128]">Property & Operating Assumptions</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {currentProperty ? `Active: ${currentProperty.title} (${currentProperty.city})` : "Configure investment parameters"}
                </p>
              </div>
              <span className="rounded-lg bg-slate-100 p-2 text-slate-600">
                <Sliders size={16} />
              </span>
            </div>

            <div className="mt-6 space-y-5">

              {/* Purchase Price and Down Payment */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Property Purchase Price (₹)</label>
                  <input
                    type="number"
                    name="purchase_price"
                    value={form.purchase_price}
                    onChange={handleInputChange}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-semibold outline-none transition focus:border-[#0E7490] focus:bg-white focus:ring-2 focus:ring-teal-100"
                    min="100000"
                    step="50000"
                  />
                  <span className="text-[11px] text-slate-400 mt-1 block">{formatINR(form.purchase_price)}</span>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">Down Payment (₹)</label>
                  <input
                    type="number"
                    name="down_payment"
                    value={form.down_payment}
                    onChange={handleInputChange}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-semibold outline-none transition focus:border-[#0E7490] focus:bg-white focus:ring-2 focus:ring-teal-100"
                    min="0"
                    step="25000"
                  />
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    {form.purchase_price > 0
                      ? `${Math.round((form.down_payment / form.purchase_price) * 100)}% equity contribution`
                      : "0%"}
                  </span>
                </div>
              </div>

              {/* Monthly Rent & Vacancy */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Expected Monthly Rent (₹)</label>
                  <input
                    type="number"
                    name="monthly_rent"
                    value={form.monthly_rent}
                    onChange={handleInputChange}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-semibold outline-none transition focus:border-[#0E7490] focus:bg-white focus:ring-2 focus:ring-teal-100"
                    min="0"
                    step="1000"
                  />
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    Gross Scheduled: {formatINR(form.monthly_rent * 12)}/yr
                  </span>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">Vacancy Allowance (%)</label>
                  <input
                    type="number"
                    name="vacancy_rate"
                    value={form.vacancy_rate}
                    onChange={handleInputChange}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-semibold outline-none transition focus:border-[#0E7490] focus:bg-white focus:ring-2 focus:ring-teal-100"
                    min="0"
                    max="100"
                    step="0.5"
                  />
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    Reserve: {formatINR((form.monthly_rent * 12 * form.vacancy_rate) / 100)}/yr
                  </span>
                </div>
              </div>

              {/* Operating Expenses */}
              <div className="border-t border-slate-100 pt-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Operating Expenses (Direct Non-Debt Outlays)
                </p>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Maintenance (₹/mo)</label>
                    <input
                      type="number"
                      name="maintenance_monthly"
                      value={form.maintenance_monthly}
                      onChange={handleInputChange}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs outline-none focus:border-[#0E7490] focus:bg-white"
                      min="0"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700">Property Tax (₹/yr)</label>
                    <input
                      type="number"
                      name="property_tax_annual"
                      value={form.property_tax_annual}
                      onChange={handleInputChange}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs outline-none focus:border-[#0E7490] focus:bg-white"
                      min="0"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700">Insurance (₹/yr)</label>
                    <input
                      type="number"
                      name="insurance_annual"
                      value={form.insurance_annual}
                      onChange={handleInputChange}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs outline-none focus:border-[#0E7490] focus:bg-white"
                      min="0"
                    />
                  </div>
                </div>
              </div>

              {/* Scenario Growth Assumptions */}
              <div className="border-t border-slate-100 pt-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Long-Term Scenario Escalatons
                </p>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Capital Appreciation (%)</label>
                    <input
                      type="number"
                      name="annual_appreciation_rate"
                      value={form.annual_appreciation_rate}
                      onChange={handleInputChange}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs outline-none focus:border-[#0E7490] focus:bg-white"
                      step="0.5"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700">Rent Inflation (%/yr)</label>
                    <input
                      type="number"
                      name="annual_rent_growth_rate"
                      value={form.annual_rent_growth_rate}
                      onChange={handleInputChange}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs outline-none focus:border-[#0E7490] focus:bg-white"
                      step="0.5"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700">Expense Inflation (%/yr)</label>
                    <input
                      type="number"
                      name="annual_expense_growth_rate"
                      value={form.annual_expense_growth_rate}
                      onChange={handleInputChange}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs outline-none focus:border-[#0E7490] focus:bg-white"
                      step="0.5"
                    />
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* Right Column: Loan and Mortgage Calculator (5 Cols) */}
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-7 shadow-sm lg:col-span-5">
            <div>
              <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-[#0E7490]">
                  <Receipt size={16} />
                </span>
                <h2 className="text-base font-bold text-[#0A1128]">Mortgage & Debt Service</h2>
              </div>

              <div className="mt-5 space-y-5">

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span>Borrowing Rate: {form.interest_rate}%</span>
                    <span className="text-slate-400 font-normal">Reducing balance EMI</span>
                  </div>
                  <input
                    type="range"
                    name="interest_rate"
                    min="0"
                    max="18"
                    step="0.25"
                    value={form.interest_rate}
                    onChange={handleInputChange}
                    className="mt-2 w-full accent-[#0E7490]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span>Tenure: {form.loan_tenure_years} Years</span>
                    <span className="text-slate-400 font-normal">{form.loan_tenure_years * 12} Installments</span>
                  </div>
                  <input
                    type="range"
                    name="loan_tenure_years"
                    min="0"
                    max="30"
                    step="1"
                    value={form.loan_tenure_years}
                    onChange={handleInputChange}
                    className="mt-2 w-full accent-[#0E7490]"
                  />
                </div>

                {/* Luxury Midnight Navy Mortgage Breakdown Panel */}
                {calculated && (
                  <div className="mt-6 rounded-2xl bg-[#0A1128] p-5 text-white shadow-md">
                    <p className="text-[11px] uppercase tracking-wider text-teal-300 font-medium">
                      Estimated Monthly Debt Service (EMI)
                    </p>
                    <p className="mt-1 text-3xl font-extrabold tracking-tight text-[#D4AF37]">
                      {formatINR(calculated.monthly_emi)}
                      <span className="text-xs font-normal text-slate-300"> / mo</span>
                    </p>

                    <div className="mt-5 space-y-2.5 border-t border-white/10 pt-4 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Senior Debt Principal</span>
                        <span className="font-semibold text-white">{formatINR(calculated.loan_amount)}</span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-slate-400">Cumulative Interest</span>
                        <span className="font-semibold text-amber-300">{formatINR(calculated.total_interest_payable)}</span>
                      </div>

                      <div className="flex justify-between border-t border-white/10 pt-2">
                        <span className="text-slate-300 font-medium">Total Cost of Senior Borrowing</span>
                        <span className="font-bold text-white">{formatINR(calculated.total_loan_repayment)}</span>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </div>

            <p className="mt-6 text-[11px] text-slate-400 border-t border-slate-100 pt-3 leading-relaxed">
              * Standard reducing-balance mathematical formula applied. Real debt agreements may include processing fees, prepayment conditions, and floating benchmark adjustments.
            </p>
          </div>

        </section>

        {/* 3. Scenario Analysis: Multi-Year Wealth Compounding Forecast */}
        {calculated && calculated.projections && (
          <section className="mt-12">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[#0A1128]">
                  Multi-Year Wealth Compounding Forecast
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Detailed trajectory of asset value, annual cash generation, debt paydown, and equity buildup.
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="h-2 w-2 rounded-full bg-[#0E7490]" />
                Assumptions: {form.annual_appreciation_rate}% Growth · {form.annual_rent_growth_rate}% Rent Escalation
              </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#0A1128] text-white font-semibold">
                    <tr>
                      <th className="px-5 py-3.5 text-[#D4AF37]">Timeline</th>
                      <th className="px-5 py-3.5">Asset Value</th>
                      <th className="px-5 py-3.5">Gross Scheduled Rent</th>
                      <th className="px-5 py-3.5">Annual NOI</th>
                      <th className="px-5 py-3.5">Net Cash Flow</th>
                      <th className="px-5 py-3.5">Cumulative Cash Flow</th>
                      <th className="px-5 py-3.5">Remaining Debt</th>
                      <th className="px-5 py-3.5 text-teal-300">Net Equity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {calculated.projections.map((p) => (
                      <tr key={p.year} className="hover:bg-slate-50/70 transition">
                        <td className="px-5 py-3.5 font-bold text-[#0A1128]">Year {p.year}</td>
                        <td className="px-5 py-3.5 font-semibold text-slate-900">{formatINR(p.projected_property_value)}</td>
                        <td className="px-5 py-3.5 text-slate-600">{formatINR(p.projected_annual_rent)}</td>
                        <td className="px-5 py-3.5 text-[#0E7490] font-medium">{formatINR(p.projected_noi)}</td>
                        <td className={`px-5 py-3.5 font-semibold ${p.projected_annual_cash_flow >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
                          {formatINR(p.projected_annual_cash_flow)}
                        </td>
                        <td className="px-5 py-3.5 font-medium">{formatINR(p.cumulative_cash_flow)}</td>
                        <td className="px-5 py-3.5 text-slate-500">{formatINR(p.remaining_loan_balance)}</td>
                        <td className="px-5 py-3.5 font-bold text-[#0E7490]">{formatINR(p.projected_equity)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* 4. Financial Charts with Deep Teal & Champagne Gold Accents */}
        {mounted && chartData.length > 0 && (
          <section className="mt-12">
            <h2 className="text-xl font-bold text-[#0A1128]">Financial Charts & Visual Projections</h2>
            <p className="mt-1 text-xs text-slate-500">
              High-resolution visualizations calibrated from active property and debt parameters.
            </p>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">

              {/* Chart 1: Equity Growth vs. Remaining Debt */}
              <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[#0A1128]">
                      Asset Value, Equity & Debt Amortization
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">10-year wealth compounding path</p>
                  </div>
                  <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-[10px] font-bold text-[#0E7490]">
                    AREA PROJECTION
                  </span>
                </div>

                <div className="mt-6 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="year" tick={{ fontSize: 11, fill: "#64748b" }} />
                      <YAxis
                        tick={{ fontSize: 10, fill: "#64748b" }}
                        tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
                      />
                      <Tooltip
                        formatter={(val: number) => formatINR(val)}
                        contentStyle={{ backgroundColor: "#0A1128", borderRadius: "12px", color: "#fff", border: "1px solid #1E293B", fontSize: "12px" }}
                      />
                      <Legend verticalAlign="top" height={36} iconType="circle" />
                      <Area type="monotone" dataKey="propertyValue" name="Asset Value" stroke="#0A1128" fill="#e2e8f0" strokeWidth={2} />
                      <Area type="monotone" dataKey="equity" name="Net Equity" stroke="#0E7490" fill="#ccfbf1" strokeWidth={2} />
                      <Area type="monotone" dataKey="remainingLoan" name="Remaining Debt" stroke="#e11d48" fill="#ffe4e6" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 2: Annual Net Operating Income vs Cash Flow */}
              <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[#0A1128]">
                      Annual NOI vs. Pre-Tax Cash Flow
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Operating earnings vs. cash realized in pocket</p>
                  </div>
                  <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-[10px] font-bold text-[#0E7490]">
                    BAR SPREAD
                  </span>
                </div>

                <div className="mt-6 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="year" tick={{ fontSize: 11, fill: "#64748b" }} />
                      <YAxis
                        tick={{ fontSize: 10, fill: "#64748b" }}
                        tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                      />
                      <Tooltip
                        formatter={(val: number) => formatINR(val)}
                        contentStyle={{ backgroundColor: "#0A1128", borderRadius: "12px", color: "#fff", border: "1px solid #1E293B", fontSize: "12px" }}
                      />
                      <Legend verticalAlign="top" height={36} iconType="circle" />
                      <Bar dataKey="noi" name="Net Operating Income (NOI)" fill="#0E7490" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="annualCashFlow" name="Annual Cash Flow" fill="#10B981" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 3: Monthly Operational Cash Flow Breakdown */}
              <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[#0A1128]">
                      Monthly Cash Flow Waterfall
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Rent income distribution per operational month</p>
                  </div>
                  <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">
                    MONTHLY WATERFALL
                  </span>
                </div>

                <div className="mt-6 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={expenseBreakdownData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
                      <YAxis
                        tick={{ fontSize: 10, fill: "#64748b" }}
                        tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                      />
                      <Tooltip
                        formatter={(val: number) => formatINR(val)}
                        contentStyle={{ backgroundColor: "#0A1128", borderRadius: "12px", color: "#fff", border: "1px solid #1E293B", fontSize: "12px" }}
                      />
                      <Bar dataKey="amount" name="Amount (₹/month)" fill="#0A1128" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 4: Cumulative Cash Flow Growth */}
              <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[#0A1128]">
                      Cumulative Cash Compounding
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Aggregated liquid capital generated over time</p>
                  </div>
                  <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-[#C5A059]">
                    COMPOUND CURVE
                  </span>
                </div>

                <div className="mt-6 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="year" tick={{ fontSize: 11, fill: "#64748b" }} />
                      <YAxis
                        tick={{ fontSize: 10, fill: "#64748b" }}
                        tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`}
                      />
                      <Tooltip
                        formatter={(val: number) => formatINR(val)}
                        contentStyle={{ backgroundColor: "#0A1128", borderRadius: "12px", color: "#fff", border: "1px solid #1E293B", fontSize: "12px" }}
                      />
                      <Legend verticalAlign="top" height={36} iconType="circle" />
                      <Line type="monotone" dataKey="cumulativeCashFlow" name="Cumulative Net Cash Flow" stroke="#D4AF37" strokeWidth={3} dot={{ r: 4, fill: "#0A1128" }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>
          </section>
        )}

        {/* 5. Saved Analysis History */}
        <section className="mt-14">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-xl font-bold text-[#0A1128]">
                Saved Portfolio Analyses
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Institutional record of scenarios evaluated and saved to your investor account.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {savedAnalyses.length} archived
            </span>
          </div>

          {savedAnalyses.length === 0 ? (
            <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <Calculator size={38} className="mx-auto text-slate-400" />
              <h3 className="mt-4 text-sm font-bold text-[#0A1128]">No saved financial analyses yet</h3>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                Adjust assumptions above and click &quot;Save Analysis&quot; to archive your scenario for future reference.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {savedAnalyses.map((item) => {
                const prop = properties.find((p) => p.id === item.property_id);
                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs transition hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-[#0E7490]">
                          Property #{item.property_id}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(item.created_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>

                      <h4 className="mt-3 font-bold text-slate-900 truncate">
                        {prop ? prop.title : `Property #${item.property_id}`}
                      </h4>

                      <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Acquisition Price</span>
                          <span className="font-semibold text-slate-900">{formatINR(item.purchase_price)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Gross Yield</span>
                          <span className="font-semibold text-[#0E7490]">{item.gross_rental_yield}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Cap Rate</span>
                          <span className="font-semibold text-emerald-700">{item.cap_rate}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Monthly Cash Flow</span>
                          <span className={`font-semibold ${item.monthly_cash_flow >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
                            {formatINR(item.monthly_cash_flow)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Cash-on-Cash Return</span>
                          <span className="font-semibold text-amber-700">{item.cash_on_cash_return}%</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                      <button
                        onClick={() => {
                          setSelectedPropertyId(item.property_id);
                          setForm((prev) => ({
                            ...prev,
                            purchase_price: item.purchase_price,
                            down_payment: item.down_payment,
                            monthly_rent: item.monthly_rent,
                          }));
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E7490] hover:text-[#0891B2]"
                      >
                        Load Assumptions <ArrowUpRight size={13} />
                      </button>

                      <button
                        onClick={() => handleDeleteAnalysis(item.id)}
                        disabled={deletingId === item.id}
                        className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-800 disabled:opacity-50"
                        title="Delete this analysis"
                      >
                        <Trash2 size={13} />
                        {deletingId === item.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="mt-16 border-t border-slate-200 py-6 text-center text-xs text-slate-400">
          © 2026 EstateIQ · Real Estate Investment Advisor · Projections are analytical approximations and do not constitute guaranteed investment returns.
        </footer>

      </div>
    </main>
  );
}
