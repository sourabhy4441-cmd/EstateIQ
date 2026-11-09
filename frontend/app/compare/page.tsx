"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Calculator,
  FileDown,
  Check,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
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
}

interface CalculatedMetrics {
  purchase_price: number;
  down_payment: number;
  loan_amount: number;
  interest_rate: number;
  loan_tenure_years: number;
  monthly_rent: number;
  annual_gross_income: number;
  annual_operating_expenses: number;
  net_operating_income: number;
  gross_rental_yield: number;
  net_rental_yield: number;
  cap_rate: number;
  monthly_emi: number;
  total_interest_payable: number;
  monthly_cash_flow: number;
  annual_cash_flow: number;
  cash_on_cash_return: number;
  roi: number;
}

interface ComparisonItem {
  property: Property;
  metrics: CalculatedMetrics;
}

export default function ComparePage() {
  const router = useRouter();

  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [comparedData, setComparedData] = useState<ComparisonItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [notification, setNotification] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const formatINR = (val?: number) => {
    if (val === undefined || isNaN(val)) return "₹0";
    return "₹" + Math.round(val).toLocaleString("en-IN");
  };

  const loadProperties = useCallback(async () => {
    setLoading(true);
    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      const data = await apiFetch<Property[]>("/api/properties/", { cache: "no-store" });
      const validProps = Array.isArray(data) ? data : [];
      setProperties(validProps);

      if (validProps.length >= 2) {
        setSelectedIds([validProps[0].id, validProps[1].id]);
      } else if (validProps.length === 1) {
        setSelectedIds([validProps[0].id]);
      }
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
        text: err instanceof Error ? err.message : "Failed to load properties.",
      });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadProperties();
  }, [loadProperties]);

  const runComparison = useCallback(async () => {
    if (selectedIds.length === 0) {
      setComparedData([]);
      return;
    }

    setComparing(true);
    try {
      const results: ComparisonItem[] = [];

      for (const id of selectedIds) {
        const prop = properties.find((p) => p.id === id);
        if (!prop) continue;

        const metrics = await apiFetch<CalculatedMetrics>("/api/analyses/calculate", {
          method: "POST",
          body: JSON.stringify({
            purchase_price: prop.price,
            down_payment: Math.round(prop.price * 0.2),
            interest_rate: 8.5,
            loan_tenure_years: 20,
            monthly_rent: prop.expected_rent || prop.price * 0.0035,
            vacancy_rate: 5.0,
            maintenance_monthly: Math.max(1000, prop.price * 0.0003),
            property_tax_annual: Math.max(5000, prop.price * 0.0015),
            insurance_annual: Math.max(3000, prop.price * 0.0008),
            other_expenses_monthly: 500,
          }),
        });

        results.push({
          property: prop,
          metrics,
        });
      }

      setComparedData(results);
    } catch (err) {
      setNotification({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to compute comparison matrix.",
      });
    } finally {
      setComparing(false);
    }
  }, [selectedIds, properties]);

  useEffect(() => {
    if (selectedIds.length > 0 && properties.length > 0) {
      runComparison();
    }
  }, [selectedIds, properties, runComparison]);

  function toggleProperty(id: number) {
    if (selectedIds.includes(id)) {
      if (selectedIds.length <= 1) {
        setNotification({ type: "error", text: "Select at least 1 property to view analysis." });
        return;
      }
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      if (selectedIds.length >= 5) {
        setNotification({ type: "error", text: "You can compare up to 5 properties simultaneously." });
        return;
      }
      setSelectedIds([...selectedIds, id]);
    }
  }

  const bestMetrics = useMemo(() => {
    if (comparedData.length === 0) return {};
    const maxYield = Math.max(...comparedData.map((d) => d.metrics.gross_rental_yield));
    const maxNetYield = Math.max(...comparedData.map((d) => d.metrics.net_rental_yield));
    const maxCashFlow = Math.max(...comparedData.map((d) => d.metrics.monthly_cash_flow));
    const maxCoC = Math.max(...comparedData.map((d) => d.metrics.cash_on_cash_return));
    const minPrice = Math.min(...comparedData.map((d) => d.metrics.purchase_price));

    return { maxYield, maxNetYield, maxCashFlow, maxCoC, minPrice };
  }, [comparedData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <Navbar />
        <div className="flex h-[70vh] flex-col items-center justify-center">
          <RefreshCw className="animate-spin text-teal-700 mb-3" size={32} />
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Initializing Comparison Engine...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      <Navbar />

      <main className="mx-auto max-w-7xl px-5 pt-8 sm:px-6">
        
        {/* Header */}
        <section className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-teal-600 animate-pulse" />
              <p className="text-xs font-bold uppercase tracking-widest text-teal-800">
                Institutional Comparative Matrix
              </p>
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0A1128]">
              Multi-Asset Deal Comparison
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
              Benchmark capital requirements, yields, debt structures, and monthly liquidity side-by-side across 2 to 5 properties.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/advisor"
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-bold text-teal-900 hover:bg-teal-100 transition shadow-2xs"
            >
              <Sparkles size={14} className="text-[#D4AF37]" />
              AI Deal Room
            </Link>
          </div>
        </section>

        {/* Alerts */}
        {notification && (
          <div
            className={`mt-6 flex items-center justify-between rounded-2xl border p-4 text-xs font-semibold shadow-2xs ${
              notification.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-900"
            }`}
          >
            <div className="flex items-center gap-2">
              {notification.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              <span>{notification.text}</span>
            </div>
            <button onClick={() => setNotification(null)} className="font-bold underline hover:opacity-80">
              Dismiss
            </button>
          </div>
        )}

        {/* Property Selector Chips */}
        <section className="mt-8 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#0A1128]">
              Select Assets to Compare ({selectedIds.length} of 5 selected)
            </h2>
            {comparing && (
              <span className="flex items-center gap-1.5 text-xs font-bold text-teal-700">
                <RefreshCw size={12} className="animate-spin" /> Recalculating Matrix...
              </span>
            )}
          </div>

          <div className="mt-3.5 flex flex-wrap gap-2">
            {properties.map((p) => {
              const active = selectedIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => toggleProperty(p.id)}
                  className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition shadow-2xs ${
                    active
                      ? "border-[#0A1128] bg-[#0A1128] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div
                    className={`flex h-4 w-4 items-center justify-center rounded-md border ${
                      active ? "border-[#D4AF37] bg-[#D4AF37] text-[#0A1128]" : "border-slate-300"
                    }`}
                  >
                    {active && <Check size={11} className="stroke-[3]" />}
                  </div>
                  <span>{p.title} ({p.city}) - {formatINR(p.price)}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Comparative Matrix Table */}
        {comparedData.length > 0 && (
          <section className="mt-8 overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    <th className="p-5 font-bold text-[11px] uppercase tracking-wider text-slate-500 w-60 sticky left-0 bg-slate-50 z-10">
                      Metric / Property
                    </th>
                    {comparedData.map((d) => (
                      <th key={d.property.id} className="p-5 min-w-[240px] text-[#0A1128] border-l border-slate-100">
                        <div className="flex items-center justify-between">
                          <span className="rounded-lg border border-teal-200/70 bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                            {d.property.property_type}
                          </span>
                          <span className="font-mono text-xs text-slate-400">#{d.property.id}</span>
                        </div>
                        <h3 className="mt-2 text-base font-bold text-[#0A1128] truncate" title={d.property.title}>
                          {d.property.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">{d.property.city}</p>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {/* Purchase Price */}
                  <tr className="hover:bg-slate-50/50">
                    <td className="p-4 font-bold text-slate-700 sticky left-0 bg-white">Acquisition Price</td>
                    {comparedData.map((d) => {
                      const isMin = d.metrics.purchase_price === bestMetrics.minPrice;
                      return (
                        <td key={d.property.id} className="p-4 border-l border-slate-100">
                          <span className="font-extrabold text-sm text-[#0A1128]">{formatINR(d.metrics.purchase_price)}</span>
                          {isMin && comparedData.length > 1 && (
                            <span className="ml-2 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                              Lowest Capital
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  {/* Built-up Area */}
                  <tr className="hover:bg-slate-50/50">
                    <td className="p-4 font-semibold text-slate-600 sticky left-0 bg-white">Super Built-up Area</td>
                    {comparedData.map((d) => (
                      <td key={d.property.id} className="p-4 border-l border-slate-100 font-medium">
                        {d.property.area} sq.ft.
                      </td>
                    ))}
                  </tr>

                  {/* Monthly Rent */}
                  <tr className="hover:bg-slate-50/50">
                    <td className="p-4 font-semibold text-slate-600 sticky left-0 bg-white">Expected Rent</td>
                    {comparedData.map((d) => (
                      <td key={d.property.id} className="p-4 border-l border-slate-100 font-bold text-teal-700">
                        {formatINR(d.metrics.monthly_rent)}/mo
                      </td>
                    ))}
                  </tr>

                  {/* Gross Rental Yield */}
                  <tr className="bg-amber-50/20 hover:bg-amber-50/40">
                    <td className="p-4 font-bold text-amber-950 sticky left-0 bg-amber-50/20">Gross Rental Yield</td>
                    {comparedData.map((d) => {
                      const isMax = d.metrics.gross_rental_yield === bestMetrics.maxYield;
                      return (
                        <td key={d.property.id} className="p-4 border-l border-slate-100">
                          <span className="text-sm font-extrabold text-[#0A1128]">{d.metrics.gross_rental_yield}%</span>
                          {isMax && comparedData.length > 1 && (
                            <span className="ml-2 rounded-full border border-amber-300 bg-amber-100/70 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                              ★ Top Yield
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  {/* Net Rental Yield */}
                  <tr className="hover:bg-slate-50/50">
                    <td className="p-4 font-semibold text-slate-600 sticky left-0 bg-white">Net Rental Yield (NOI)</td>
                    {comparedData.map((d) => {
                      const isMax = d.metrics.net_rental_yield === bestMetrics.maxNetYield;
                      return (
                        <td key={d.property.id} className="p-4 border-l border-slate-100 font-bold text-teal-800">
                          {d.metrics.net_rental_yield}%
                          {isMax && comparedData.length > 1 && (
                            <span className="ml-2 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                              Best NOI
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  {/* Capitalization Rate */}
                  <tr className="hover:bg-slate-50/50">
                    <td className="p-4 font-semibold text-slate-600 sticky left-0 bg-white">Capitalization Rate</td>
                    {comparedData.map((d) => (
                      <td key={d.property.id} className="p-4 border-l border-slate-100 font-bold text-[#0A1128]">
                        {d.metrics.cap_rate}%
                      </td>
                    ))}
                  </tr>

                  {/* Monthly Loan EMI */}
                  <tr className="hover:bg-slate-50/50">
                    <td className="p-4 font-semibold text-slate-600 sticky left-0 bg-white">Monthly Debt Service (EMI)</td>
                    {comparedData.map((d) => (
                      <td key={d.property.id} className="p-4 border-l border-slate-100 text-slate-700">
                        {formatINR(d.metrics.monthly_emi)}/mo
                      </td>
                    ))}
                  </tr>

                  {/* Monthly Pre-tax Cash Flow */}
                  <tr className="bg-slate-50/60 hover:bg-slate-50">
                    <td className="p-4 font-bold text-slate-800 sticky left-0 bg-slate-50">Monthly Net Cash Flow</td>
                    {comparedData.map((d) => {
                      const isPositive = d.metrics.monthly_cash_flow >= 0;
                      const isMax = d.metrics.monthly_cash_flow === bestMetrics.maxCashFlow;
                      return (
                        <td key={d.property.id} className="p-4 border-l border-slate-100">
                          <span className={`text-sm font-extrabold ${isPositive ? "text-teal-700" : "text-rose-600"}`}>
                            {formatINR(d.metrics.monthly_cash_flow)}/mo
                          </span>
                          {isMax && comparedData.length > 1 && (
                            <span className="ml-2 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                              Top Cash Flow
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  {/* Cash on Cash Return */}
                  <tr className="hover:bg-slate-50/50">
                    <td className="p-4 font-semibold text-slate-600 sticky left-0 bg-white">Cash-on-Cash Return</td>
                    {comparedData.map((d) => (
                      <td key={d.property.id} className="p-4 border-l border-slate-100 font-bold text-purple-700">
                        {d.metrics.cash_on_cash_return}%
                      </td>
                    ))}
                  </tr>

                  {/* Actions Row */}
                  <tr className="bg-slate-50/80">
                    <td className="p-4 font-bold text-slate-700 sticky left-0 bg-slate-100">Actions & Export</td>
                    {comparedData.map((d) => (
                      <td key={d.property.id} className="p-4 border-l border-slate-100">
                        <div className="flex flex-wrap gap-1.5">
                          <Link
                            href={`/reports/${d.property.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                          >
                            <FileDown size={12} className="text-teal-700" />
                            Report
                          </Link>

                          <Link
                            href={`/analytics?property_id=${d.property.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-teal-200/70 bg-teal-50 px-2.5 py-1.5 text-[11px] font-bold text-teal-900 hover:bg-teal-100 transition shadow-2xs"
                          >
                            <Calculator size={12} />
                            Analyze
                          </Link>

                          <Link
                            href={`/advisor?property_id=${d.property.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-200/70 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-900 hover:bg-amber-100 transition shadow-2xs"
                          >
                            <Sparkles size={12} className="text-[#D4AF37]" />
                            AI Audit
                          </Link>
                        </div>
                      </td>
                    ))}
                  </tr>

                </tbody>
              </table>
            </div>
          </section>
        )}

      </main>
    </div>
  );
}
