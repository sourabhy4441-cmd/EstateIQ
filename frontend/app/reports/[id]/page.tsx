"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Building2,
  Printer,
  Download,
  ArrowLeft,
  RefreshCw,
  AlertCircle,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Compass,
  FileText,
  BadgeCheck,
} from "lucide-react";

import { apiFetch, ApiError } from "@/lib/api";

interface PropertyData {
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

interface ProjectionYear {
  year: number;
  property_value: number;
  annual_gross_rent: number;
  annual_operating_expenses: number;
  net_operating_income: number;
  annual_debt_service: number;
  annual_net_cash_flow: number;
  cumulative_cash_flow: number;
  remaining_loan_balance: number;
  total_equity: number;
  total_roi_percentage: number;
}

interface AIEvaluationData {
  verdict: string;
  attractiveness_score: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  risks: string[];
  suggested_next_steps: string[];
}

interface ReportData {
  property: PropertyData;
  metrics: Record<string, number>;
  projections: ProjectionYear[];
  ai_evaluation: AIEvaluationData | null;
  generated_at: string;
  report_title: string;
  user_email: string;
}

export default function PropertyReportPage() {
  const params = useParams();
  const router = useRouter();
  const propertyId = params?.id as string;

  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [error, setError] = useState("");

  const loadReport = useCallback(async () => {
    if (!propertyId) return;
    setLoading(true);
    setError("");

    try {
      const data = await apiFetch<ReportData>(`/api/reports/${propertyId}/data`, {
        cache: "no-store",
      });
      setReport(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        localStorage.removeItem("access_token");
        router.replace("/login");
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load investment report."
      );
    } finally {
      setLoading(false);
    }
  }, [propertyId, router]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleDownloadPdf = async () => {
    if (!propertyId) return;
    setDownloadingPdf(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

      const res = await fetch(`${apiUrl}/api/reports/${propertyId}/pdf`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!res.ok) {
        throw new Error(`Failed to generate PDF (HTTP ${res.status})`);
      }

      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      const safeTitle = (report?.property.title || "property").replace(/[^a-zA-Z0-9_-]/g, "_");
      a.download = `EstateIQ_Report_${safeTitle}_${propertyId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to download PDF report");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (val?: number) => {
    if (val === undefined || val === null || isNaN(val)) return "₹0";
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const formatNumber = (val?: number, digits = 1) => {
    if (val === undefined || val === null || isNaN(val)) return "0";
    return Number(val).toFixed(digits);
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="flex flex-col items-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0A1128] text-[#D4AF37] shadow-lg animate-pulse mb-4">
            <RefreshCw className="animate-spin" size={26} />
          </div>
          <p className="text-sm font-semibold text-[#0A1128]">Synthesizing Institutional Dossier...</p>
          <p className="text-xs text-slate-500 mt-1">Calculating DCF matrices, debt service and growth scenarios</p>
        </div>
      </main>
    );
  }

  if (error || !report) {
    return (
      <main className="min-h-screen bg-[#F8FAFC] p-6 sm:p-12 flex items-center justify-center">
        <div className="mx-auto max-w-lg rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 mb-4">
            <AlertCircle size={28} />
          </div>
          <h2 className="text-xl font-bold text-[#0A1128]">Report Generation Unavailable</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">{error || "The requested investment report could not be compiled."}</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/properties"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0A1128] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E293B] transition"
            >
              <ArrowLeft size={14} /> Return to Portfolio
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const { property, metrics, projections, ai_evaluation } = report;

  return (
    <main className="min-h-screen bg-slate-100/70 pb-24 print:bg-white print:pb-0">
      {/* Top Action Header - Hidden when printing */}
      <div className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md px-6 py-3.5 print:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link
            href="/properties"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-[#0A1128] transition"
          >
            <ArrowLeft size={16} /> Return to Portfolio
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href={`/advisor?property_id=${property.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-2 text-xs font-semibold text-[#0E7490] hover:bg-teal-100 transition"
            >
              <Sparkles size={14} />
              AI Deal Room
            </Link>

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <Printer size={15} />
              Print
            </button>

            <button
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1128] px-4 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#101B3B] disabled:opacity-50 transition shadow-sm"
            >
              {downloadingPdf ? (
                <>
                  <RefreshCw className="animate-spin" size={14} />
                  Rendering PDF...
                </>
              ) : (
                <>
                  <Download size={14} />
                  Download PDF
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Printable Document Canvas */}
      <div className="mx-auto mt-8 max-w-5xl rounded-3xl border border-slate-200/90 bg-white p-8 sm:p-14 shadow-xl print:m-0 print:max-w-none print:rounded-none print:border-none print:p-6 print:shadow-none">

        {/* Brand & Document Meta Header */}
        <div className="flex flex-wrap items-start justify-between border-b border-slate-200 pb-8">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0A1128] text-[#D4AF37] shadow-sm">
                <Building2 size={20} />
              </span>
              <div>
                <span className="text-xl font-extrabold tracking-tight text-[#0A1128]">
                  Estate<span className="text-[#0E7490]">IQ</span>
                </span>
                <span className="ml-3 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0E7490]">
                  Institutional Dossier
                </span>
              </div>
            </div>

            <h1 className="mt-5 text-3xl font-extrabold text-[#0A1128] tracking-tight">
              {property.title}
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-500">
              {property.city} • {property.property_type} • {Number(property.area).toLocaleString("en-IN")} sq.ft.
            </p>
          </div>

          <div className="mt-5 sm:mt-0 text-left sm:text-right text-xs text-slate-500 space-y-1">
            <p>
              <strong className="text-[#0A1128] font-semibold">Prepared For:</strong> {report.user_email}
            </p>
            <p>
              <strong className="text-[#0A1128] font-semibold">Valuation Date:</strong>{" "}
              {new Date(report.generated_at).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </p>
            <div className="pt-1">
              <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                PROSPECTUS ID #{property.id} • STATUS: CERTIFIED ACTIVE
              </span>
            </div>
          </div>
        </div>

        {/* Executive Score & AI Verdict (if available) */}
        {ai_evaluation && (
          <section className="mt-8 rounded-3xl border border-teal-200/80 bg-gradient-to-br from-teal-50/50 via-white to-amber-50/30 p-7 print:border print:bg-white">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-teal-100 pb-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0E7490] text-white">
                  <Sparkles size={16} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0A1128]">
                    AI Investment Attestation & Due Diligence
                  </h2>
                  <p className="text-xs text-slate-500">Deterministic cash flow audit combined with micro-market signals</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="rounded-xl border border-teal-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0E7490] shadow-2xs">
                  Verdict: {ai_evaluation.verdict}
                </span>
                <span className="rounded-xl bg-[#0A1128] px-4 py-1.5 text-xs font-bold text-[#D4AF37] shadow-sm">
                  Score: {ai_evaluation.attractiveness_score}/100
                </span>
              </div>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-slate-700">
              {ai_evaluation.summary}
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                  <CheckCircle2 size={15} /> Identified Strengths
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                  {ai_evaluation.strengths.slice(0, 3).map((s, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="mt-1 h-1 w-1 rounded-full bg-emerald-600 shrink-0" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800">
                  <AlertTriangle size={15} /> Structural Weaknesses
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                  {ai_evaluation.weaknesses.slice(0, 3).map((w, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="mt-1 h-1 w-1 rounded-full bg-amber-600 shrink-0" />
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-rose-200/80 bg-rose-50/50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-800">
                  <ShieldAlert size={15} /> Critical Risk Exposure
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                  {ai_evaluation.risks.slice(0, 3).map((r, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="mt-1 h-1 w-1 rounded-full bg-rose-600 shrink-0" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        {/* Core Financial Metrics Matrix */}
        <section className="mt-10">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500">
              Section 1 · Primary Financial Metrics
            </h2>
            <span className="text-[11px] text-slate-400">Values calculated unlevered and levered</span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Gross Rental Yield</p>
              <p className="mt-2 text-2xl font-black text-[#0A1128]">
                {formatNumber(metrics.gross_rental_yield)}%
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Scheduled Rent ÷ Asset Value</p>
            </div>

            <div className="rounded-2xl border border-teal-200/80 bg-teal-50/30 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0E7490]">Net Rental Yield</p>
              <p className="mt-2 text-2xl font-black text-[#0E7490]">
                {formatNumber(metrics.net_rental_yield)}%
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Annual NOI ÷ Asset Value</p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Capitalization Rate</p>
              <p className="mt-2 text-2xl font-black text-emerald-700">
                {formatNumber(metrics.cap_rate)}%
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Unlevered unleveraged yield</p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Cash-on-Cash Return</p>
              <p className={`mt-2 text-2xl font-black ${metrics.cash_on_cash_return >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
                {formatNumber(metrics.cash_on_cash_return)}%
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Cash Flow ÷ Equity Outlay</p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Monthly Cash Flow</p>
              <p className={`mt-1.5 text-xl font-bold ${metrics.monthly_cash_flow >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
                {formatCurrency(metrics.monthly_cash_flow)}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">After debt service & reserves</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Annual Net Cash Flow</p>
              <p className={`mt-1.5 text-xl font-bold ${metrics.annual_cash_flow >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
                {formatCurrency(metrics.annual_cash_flow)}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">12-month net liquidity</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Monthly Debt Service</p>
              <p className="mt-1.5 text-xl font-bold text-[#0A1128]">
                {formatCurrency(metrics.monthly_emi)}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                {metrics.loan_tenure_years} yrs @ {formatNumber(metrics.interest_rate)}%
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Initial Equity Required</p>
              <p className="mt-1.5 text-xl font-bold text-[#0A1128]">
                {formatCurrency(metrics.total_cash_invested || metrics.down_payment)}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Down payment + closing cost</p>
            </div>
          </div>
        </section>

        {/* Detailed Financial & Debt Breakdown */}
        <section className="mt-10 grid gap-6 md:grid-cols-2">
          {/* Property Capitalization */}
          <div className="rounded-3xl border border-slate-200/90 p-6 bg-slate-50/30">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
              <FileText size={16} className="text-[#0E7490]" />
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#0A1128]">
                Capitalization & Debt Profile
              </h3>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Contract Acquisition Price</span>
                <span className="font-semibold text-[#0A1128]">{formatCurrency(metrics.purchase_price)}</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Initial Down Payment</span>
                <span className="font-semibold text-[#0A1128]">{formatCurrency(metrics.down_payment)}</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Senior Debt Principal</span>
                <span className="font-semibold text-[#0A1128]">{formatCurrency(metrics.loan_amount)}</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Cumulative Interest Payable</span>
                <span className="font-semibold text-slate-700">{formatCurrency(metrics.total_interest_payable)}</span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-[#0A1128] font-bold">Total Cost of Senior Borrowing</span>
                <span className="font-extrabold text-[#0A1128]">{formatCurrency(metrics.total_loan_repayment)}</span>
              </div>
            </div>
          </div>

          {/* Operating Income & Expenses */}
          <div className="rounded-3xl border border-slate-200/90 p-6 bg-slate-50/30">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
              <Compass size={16} className="text-[#0E7490]" />
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#0A1128]">
                Annualized Operating Pro-Forma
              </h3>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Gross Scheduled Rent (GSR)</span>
                <span className="font-semibold text-[#0A1128]">{formatCurrency(metrics.annual_gross_income)}</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Economic Vacancy Allowance ({formatNumber(metrics.vacancy_rate)}%)</span>
                <span className="font-semibold text-rose-600">
                  -{formatCurrency((metrics.annual_gross_income * (metrics.vacancy_rate || 5)) / 100)}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Operating Expenses & Maintenance</span>
                <span className="font-semibold text-slate-700">{formatCurrency(metrics.annual_operating_expenses)}</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-[#0E7490] font-bold">Net Operating Income (NOI)</span>
                <span className="font-extrabold text-[#0E7490]">{formatCurrency(metrics.net_operating_income)}</span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-[#0A1128] font-bold">Annual Senior Debt Service</span>
                <span className="font-semibold text-[#0A1128]">{formatCurrency(metrics.monthly_emi * 12)}</span>
              </div>
            </div>
          </div>
        </section>

        {/* 10-Year Projections Table */}
        <section className="mt-10">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500">
                Section 2 · 10-Year Wealth Compounding Forecast
              </h2>
            </div>
            <span className="text-[11px] text-slate-400">Assumes standard 5% capital appreciation & 3.5% rental escalation</span>
          </div>

          <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-[#0A1128] text-white font-semibold">
                <tr>
                  <th className="px-4 py-3 text-[#D4AF37]">Year</th>
                  <th className="px-4 py-3">Property Value</th>
                  <th className="px-4 py-3">Gross Rent</th>
                  <th className="px-4 py-3">Annual NOI</th>
                  <th className="px-4 py-3">Net Cash Flow</th>
                  <th className="px-4 py-3">Remaining Debt</th>
                  <th className="px-4 py-3 text-teal-300">Total Equity</th>
                  <th className="px-4 py-3 text-right text-[#D4AF37]">Cumulative ROI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projections.map((p) => (
                  <tr key={p.year} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 font-bold text-[#0A1128]">Year {p.year}</td>
                    <td className="px-4 py-3 text-slate-800 font-semibold">{formatCurrency(p.property_value)}</td>
                    <td className="px-4 py-3 text-slate-600">{formatCurrency(p.annual_gross_rent)}</td>
                    <td className="px-4 py-3 text-[#0E7490] font-medium">{formatCurrency(p.net_operating_income)}</td>
                    <td className={`px-4 py-3 font-semibold ${p.annual_net_cash_flow >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
                      {formatCurrency(p.annual_net_cash_flow)}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{formatCurrency(p.remaining_loan_balance)}</td>
                    <td className="px-4 py-3 font-bold text-[#0E7490]">{formatCurrency(p.total_equity)}</td>
                    <td className="px-4 py-3 text-right font-extrabold text-[#0A1128]">
                      {formatNumber(p.total_roi_percentage)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Regulatory & Institutional Disclaimer */}
        <footer className="mt-12 rounded-2xl border border-slate-200 bg-slate-50/70 p-6 text-xs text-slate-500 leading-relaxed">
          <div className="flex items-center gap-2 mb-2 text-[#0A1128] font-bold uppercase tracking-wider text-[11px]">
            <BadgeCheck size={16} className="text-[#0E7490]" />
            Institutional Due Diligence Notice & Advisory Disclaimer
          </div>
          <p>
            This memorandum is compiled programmatically by EstateIQ – Real Estate Investment Advisor for analytical decision-support and portfolio planning purposes. Quantitative projections, including capitalization rates, yields, net operating income, debt amortization schedules, and AI assessments, are computed on algorithmic formulas and investor-provided parameters. They do not constitute licensed appraisals, tax opinions, legal advice, or guaranteed financial returns. Real estate investments carry risk of capital loss, tenant vacancy, interest rate volatility, and regulatory variation. Investors should conduct independent due diligence with certified real estate advisors and chartered accountants prior to allocating capital.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between border-t border-slate-200 pt-3 text-[11px] text-slate-400">
            <span>EstateIQ Real Estate Analytics Engine v0.5.0</span>
            <span>Generated on {new Date(report.generated_at).toLocaleString()}</span>
          </div>
        </footer>

      </div>
    </main>
  );
}
