"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Bot,
  TrendingUp,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  Trash2,
  Send,
  Scale,
  Award,
  Check,
  ChevronRight,
  ArrowUpRight,
} from "lucide-react";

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

interface AIStatus {
  active_provider: string;
  model: string;
  gemini_configured: boolean;
  openai_configured: boolean;
}

interface EvaluationData {
  id: number;
  property_id: number;
  verdict: string;
  attractiveness_score: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  risks: string[];
  missing_information: string[];
  suggested_next_steps: string[];
  provider: string;
  financial_metrics: Record<string, number>;
  created_at: string;
}

interface ComparisonRanking {
  property_id: number;
  property_title: string;
  rank: number;
  score: number;
  pros: string[];
  cons: string[];
}

interface ComparisonData {
  id: number;
  property_ids: number[];
  winner_property_id: number | null;
  comparison_summary: string;
  property_rankings: ComparisonRanking[];
  key_takeaways: string[];
  provider: string;
  created_at: string;
}

interface ChatMessage {
  id?: number;
  question: string;
  answer: string;
  provider: string;
  property_id?: number | null;
  created_at?: string;
}

export default function AdvisorPage() {
  const router = useRouter();

  // Active Tab: "evaluate" | "compare" | "chat"
  const [activeTab, setActiveTab] = useState<"evaluate" | "compare" | "chat">("evaluate");

  // Core Data
  const [properties, setProperties] = useState<Property[]>([]);
  const [aiStatus, setAiStatus] = useState<AIStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Tab 1: Evaluate State
  const [selectedPropId, setSelectedPropId] = useState<number | null>(null);
  const [userNotes, setUserNotes] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [currentEvaluation, setCurrentEvaluation] = useState<EvaluationData | null>(null);
  const [savedEvaluations, setSavedEvaluations] = useState<EvaluationData[]>([]);

  // Tab 2: Compare State
  const [selectedCompareIds, setSelectedCompareIds] = useState<number[]>([]);
  const [comparing, setComparing] = useState(false);
  const [currentComparison, setCurrentComparison] = useState<ComparisonData | null>(null);

  // Tab 3: Chat Assistant State
  const [chatPropertyId, setChatPropertyId] = useState<number | null>(null);
  const [chatQuestion, setChatQuestion] = useState("");
  const [chatSending, setChatSending] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const formatINR = (val?: number) => {
    if (val === undefined || isNaN(val)) return "₹0";
    return "₹" + Math.round(val).toLocaleString("en-IN");
  };

  // Load initial data
  const loadInitialData = useCallback(async () => {
    setLoading(true);
    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      const [propsData, statusData, evalsData, historyData] = await Promise.all([
        apiFetch<Property[]>("/api/properties/", { cache: "no-store" }),
        apiFetch<AIStatus>("/api/ai/status", { cache: "no-store" }).catch(() => null),
        apiFetch<EvaluationData[]>("/api/ai/evaluations", { cache: "no-store" }),
        apiFetch<ChatMessage[]>("/api/ai/chat/history", { cache: "no-store" }).catch(() => []),
      ]);

      const validProps = Array.isArray(propsData) ? propsData : [];
      setProperties(validProps);
      setAiStatus(statusData);
      setSavedEvaluations(Array.isArray(evalsData) ? evalsData : []);
      setChatMessages(Array.isArray(historyData) ? historyData.reverse() : []);

      // Check URL params
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const pidStr = params.get("property_id");
        const tabParam = params.get("tab");

        if (tabParam === "compare" || tabParam === "chat") {
          setActiveTab(tabParam);
        }

        if (pidStr) {
          const pid = parseInt(pidStr, 10);
          if (validProps.some((p) => p.id === pid)) {
            setSelectedPropId(pid);
            setChatPropertyId(pid);
          }
        } else if (validProps.length > 0) {
          setSelectedPropId(validProps[0].id);
        }

        // Initialize compare selection with first 2 properties
        if (validProps.length >= 2) {
          setSelectedCompareIds([validProps[0].id, validProps[1].id]);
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
        text: err instanceof Error ? err.message : "Failed to load advisor data.",
      });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Request Evaluation
  async function handleEvaluate() {
    if (!selectedPropId) {
      setNotification({ type: "error", text: "Please select a property to evaluate." });
      return;
    }

    setEvaluating(true);
    setNotification(null);

    try {
      const result = await apiFetch<EvaluationData>("/api/ai/evaluate", {
        method: "POST",
        body: JSON.stringify({
          property_id: selectedPropId,
          user_notes: userNotes.trim() || undefined,
        }),
      });

      setCurrentEvaluation(result);
      setSavedEvaluations((prev) => [result, ...prev]);
      setNotification({ type: "success", text: "AI Investment Evaluation completed successfully!" });
      setTimeout(() => setNotification(null), 4000);
    } catch (err) {
      setNotification({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to generate AI evaluation.",
      });
    } finally {
      setEvaluating(false);
    }
  }

  // Request Property Comparison
  async function handleCompare() {
    if (selectedCompareIds.length < 2) {
      setNotification({ type: "error", text: "Select at least 2 properties to compare." });
      return;
    }

    setComparing(true);
    setNotification(null);

    try {
      const result = await apiFetch<ComparisonData>("/api/ai/compare", {
        method: "POST",
        body: JSON.stringify({
          property_ids: selectedCompareIds,
        }),
      });

      setCurrentComparison(result);
    } catch (err) {
      setNotification({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to run comparison.",
      });
    } finally {
      setComparing(false);
    }
  }

  // Send Chat message
  async function handleSendMessage(customPrompt?: string) {
    const q = (customPrompt || chatQuestion).trim();
    if (!q || chatSending) return;

    setChatSending(true);
    setChatQuestion("");

    const optimisticMessage: ChatMessage = {
      question: q,
      answer: "Analyzing property portfolio and financial model...",
      provider: aiStatus?.active_provider || "AI Advisor",
      property_id: chatPropertyId,
    };
    setChatMessages((prev) => [...prev, optimisticMessage]);

    try {
      const response = await apiFetch<ChatMessage>("/api/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          question: q,
          property_id: chatPropertyId || undefined,
        }),
      });

      setChatMessages((prev) => [
        ...prev.slice(0, -1),
        response,
      ]);
    } catch (err) {
      setChatMessages((prev) => [
        ...prev.slice(0, -1),
        {
          question: q,
          answer: `Error: ${err instanceof Error ? err.message : "Failed to get response."}`,
          provider: "System Error",
        },
      ]);
    } finally {
      setChatSending(false);
    }
  }

  // Delete saved evaluation
  async function handleDeleteEvaluation(id: number) {
    try {
      await apiFetch(`/api/ai/evaluations/${id}`, { method: "DELETE" });
      setSavedEvaluations((prev) => prev.filter((e) => e.id !== id));
      if (currentEvaluation?.id === id) {
        setCurrentEvaluation(null);
      }
    } catch (err) {
      setNotification({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete evaluation.",
      });
    }
  }

  const getVerdictBadgeColor = (verdict: string) => {
    switch (verdict) {
      case "Potentially Attractive":
        return "bg-emerald-50 text-emerald-800 border-emerald-200";
      case "Requires Further Investigation":
        return "bg-amber-50 text-amber-800 border-amber-200";
      case "Financially Risky":
        return "bg-rose-50 text-rose-800 border-rose-200";
      default:
        return "bg-slate-100 text-slate-800 border-slate-200";
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0A1128] text-[#D4AF37] shadow-lg animate-pulse mb-4">
            <RefreshCw className="animate-spin" size={26} />
          </div>
          <p className="text-sm font-semibold text-[#0A1128]">Initializing AI Deal Room...</p>
          <p className="text-xs text-slate-500 mt-1">Grounding investment models and portfolio parameters</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-24 text-slate-800">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8">

        {/* Page Header */}
        <section className="flex flex-wrap items-center justify-between gap-5 border-b border-slate-200 pb-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-[#0E7490]">
                <Sparkles size={16} />
              </span>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0E7490]">
                Institutional Intelligence Suite
              </p>
            </div>

            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1128]">
              AI Real Estate Advisor
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Grounded property evaluations, downside risk audits, multi-asset comparative ranking, and portfolio advisory chat.
            </p>
          </div>

          {/* AI Engine Status Pill */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs">
              <span className={`h-2.5 w-2.5 rounded-full ${aiStatus?.gemini_configured ? "bg-emerald-500 animate-pulse" : "bg-[#0E7490]"}`} />
              <span className="font-bold text-[#0A1128]">
                Intelligence Provider: {aiStatus?.active_provider || "Deterministic Financial Engine"}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {aiStatus?.gemini_configured
                ? "Grounded Generative Gemini 1.5 Active"
                : "Deterministic rules active (Configure GEMINI_API_KEY in backend/.env for generative analysis)"}
            </p>
          </div>
        </section>

        {/* Notification Alert */}
        {notification && (
          <div
            className={`mt-6 flex items-center justify-between rounded-2xl border p-4 text-xs font-medium shadow-2xs ${
              notification.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {notification.type === "success" ? <CheckCircle2 size={16} className="text-emerald-600 shrink-0" /> : <AlertCircle size={16} className="text-rose-600 shrink-0" />}
              <span>{notification.text}</span>
            </div>
            <button onClick={() => setNotification(null)} className="font-semibold text-slate-500 hover:text-slate-800">
              Dismiss
            </button>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="mt-8 flex gap-2 border-b border-slate-200 pb-px overflow-x-auto">
          <button
            onClick={() => setActiveTab("evaluate")}
            className={`flex items-center gap-2 border-b-2 px-5 py-3 text-xs sm:text-sm font-bold transition whitespace-nowrap ${
              activeTab === "evaluate"
                ? "border-[#0A1128] text-[#0A1128]"
                : "border-transparent text-slate-500 hover:text-[#0A1128]"
            }`}
          >
            <Sparkles size={16} className={activeTab === "evaluate" ? "text-[#0E7490]" : ""} />
            Property Audit & Score
          </button>

          <button
            onClick={() => setActiveTab("compare")}
            className={`flex items-center gap-2 border-b-2 px-5 py-3 text-xs sm:text-sm font-bold transition whitespace-nowrap ${
              activeTab === "compare"
                ? "border-[#0A1128] text-[#0A1128]"
                : "border-transparent text-slate-500 hover:text-[#0A1128]"
            }`}
          >
            <Scale size={16} className={activeTab === "compare" ? "text-[#0E7490]" : ""} />
            Multi-Property Comparison
          </button>

          <button
            onClick={() => setActiveTab("chat")}
            className={`flex items-center gap-2 border-b-2 px-5 py-3 text-xs sm:text-sm font-bold transition whitespace-nowrap ${
              activeTab === "chat"
                ? "border-[#0A1128] text-[#0A1128]"
                : "border-transparent text-slate-500 hover:text-[#0A1128]"
            }`}
          >
            <Bot size={16} className={activeTab === "chat" ? "text-[#0E7490]" : ""} />
            Grounded Investor Assistant
          </button>
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: PROPERTY EVALUATION & RISK AUDIT */}
        {/* ========================================================================= */}
        {activeTab === "evaluate" && (
          <div className="mt-8 space-y-8">

            {/* Selection Toolbar */}
            <div className="rounded-3xl border border-slate-200/90 bg-white p-7 shadow-sm">
              <h2 className="text-base font-bold text-[#0A1128]">Select Property for AI Deal Evaluation</h2>

              <div className="mt-4 grid gap-4 md:grid-cols-12 items-end">
                <div className="md:col-span-5">
                  <label className="text-xs font-semibold text-slate-700">Portfolio Asset:</label>
                  {properties.length > 0 ? (
                    <select
                      value={selectedPropId || ""}
                      onChange={(e) => setSelectedPropId(Number(e.target.value))}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 outline-none transition focus:border-[#0E7490] focus:bg-white focus:ring-2 focus:ring-teal-100"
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
                      className="mt-1.5 inline-block text-xs font-semibold text-[#0E7490]"
                    >
                      Add a property to start evaluating →
                    </Link>
                  )}
                </div>

                <div className="md:col-span-5">
                  <label className="text-xs font-semibold text-slate-700">
                    Micro-Market Notes / Local Intel (Optional):
                  </label>
                  <input
                    type="text"
                    value={userNotes}
                    onChange={(e) => setUserNotes(e.target.value)}
                    placeholder="e.g. Near transit line, anticipated metro expansion, older facade..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs sm:text-sm outline-none transition focus:border-[#0E7490] focus:bg-white focus:ring-2 focus:ring-teal-100"
                  />
                </div>

                <div className="md:col-span-2">
                  <button
                    onClick={handleEvaluate}
                    disabled={evaluating || !selectedPropId}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0A1128] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#D4AF37] hover:bg-[#101B3B] disabled:opacity-50 transition shadow-2xs"
                  >
                    {evaluating ? <RefreshCw size={15} className="animate-spin" /> : <Sparkles size={15} />}
                    {evaluating ? "Auditing..." : "Evaluate Deal"}
                  </button>
                </div>
              </div>
            </div>

            {/* Evaluation Results Card */}
            {currentEvaluation && (
              <div className="space-y-6">

                {/* Verdict & Score Banner */}
                <div className="rounded-3xl border border-teal-200/80 bg-white p-7 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                        AI Investment Recommendation & Attestation
                      </span>
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <span
                          className={`rounded-xl border px-3.5 py-1.5 text-xs font-bold ${getVerdictBadgeColor(
                            currentEvaluation.verdict
                          )}`}
                        >
                          {currentEvaluation.verdict}
                        </span>
                        <span className="text-xs text-slate-400">
                          Compiled via {currentEvaluation.provider}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Attractiveness Score</p>
                        <p className="text-3xl font-extrabold text-[#0A1128] tracking-tight">
                          {currentEvaluation.attractiveness_score}
                          <span className="text-sm font-normal text-slate-400"> / 100</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Executive Thesis Summary */}
                  <div className="mt-6">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#0A1128]">
                      Executive Investment Thesis
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">
                      {currentEvaluation.summary}
                    </p>
                  </div>

                  {/* Financial Snapshot Matrix */}
                  <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 border-t border-slate-100 pt-5 text-xs">
                    <div className="rounded-2xl bg-slate-50 p-4">
                      <span className="text-slate-400 text-[11px] font-medium">Acquisition Price</span>
                      <p className="mt-1 font-bold text-[#0A1128] text-sm">
                        {formatINR(currentEvaluation.financial_metrics.purchase_price)}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-teal-50/50 p-4">
                      <span className="text-[#0E7490] text-[11px] font-medium">Gross Rental Yield</span>
                      <p className="mt-1 font-bold text-[#0E7490] text-sm">
                        {currentEvaluation.financial_metrics.gross_rental_yield}%
                      </p>
                    </div>

                    <div className="rounded-2xl bg-slate-50 p-4">
                      <span className="text-slate-400 text-[11px] font-medium">Net Operating Income (NOI)</span>
                      <p className="mt-1 font-bold text-emerald-700 text-sm">
                        {formatINR(currentEvaluation.financial_metrics.net_operating_income)}/yr
                      </p>
                    </div>

                    <div className="rounded-2xl bg-slate-50 p-4">
                      <span className="text-slate-400 text-[11px] font-medium">Monthly Net Cash Flow</span>
                      <p
                        className={`mt-1 font-bold text-sm ${
                          (currentEvaluation.financial_metrics.monthly_cash_flow || 0) >= 0
                            ? "text-emerald-700"
                            : "text-rose-600"
                        }`}
                      >
                        {formatINR(currentEvaluation.financial_metrics.monthly_cash_flow)}/mo
                      </p>
                    </div>
                  </div>
                </div>

                {/* Strengths & Weaknesses Grid */}
                <div className="grid gap-6 md:grid-cols-2">

                  {/* Strengths */}
                  <div className="rounded-3xl border border-emerald-200/80 bg-white p-6 shadow-2xs">
                    <div className="flex items-center gap-2 text-emerald-800">
                      <CheckCircle2 size={17} />
                      <h3 className="font-bold text-sm">Financial Strengths</h3>
                    </div>
                    <ul className="mt-4 space-y-2.5 text-xs text-slate-700">
                      {currentEvaluation.strengths.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Weaknesses */}
                  <div className="rounded-3xl border border-amber-200/80 bg-white p-6 shadow-2xs">
                    <div className="flex items-center gap-2 text-amber-800">
                      <AlertTriangle size={17} />
                      <h3 className="font-bold text-sm">Structural Weaknesses</h3>
                    </div>
                    <ul className="mt-4 space-y-2.5 text-xs text-slate-700">
                      {currentEvaluation.weaknesses.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1 h-1.5 w-1.5 rounded-full bg-amber-600 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                </div>

                {/* In-Depth Risk Analysis */}
                <div className="rounded-3xl border border-rose-200/80 bg-rose-50/30 p-6 shadow-2xs">
                  <div className="flex items-center gap-2 text-rose-800">
                    <ShieldAlert size={18} />
                    <h3 className="font-bold text-sm">Downside Risk Audit</h3>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {currentEvaluation.risks.map((risk, idx) => (
                      <div key={idx} className="rounded-2xl border border-rose-200/80 bg-white p-4 text-xs text-slate-800 shadow-2xs">
                        <span className="font-bold text-rose-700 block mb-1">Exposure Item #{idx + 1}</span>
                        {risk}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Missing Info & Actionable Next Steps */}
                <div className="grid gap-6 md:grid-cols-2">

                  <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-2xs">
                    <div className="flex items-center gap-2 text-slate-700">
                      <HelpCircle size={17} />
                      <h3 className="font-bold text-sm">Required Due Diligence Verification</h3>
                    </div>
                    <ul className="mt-4 space-y-2 text-xs text-slate-600">
                      {currentEvaluation.missing_information.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1 h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-2xs">
                    <div className="flex items-center gap-2 text-[#0E7490]">
                      <TrendingUp size={17} />
                      <h3 className="font-bold text-sm">Suggested Investor Next Steps</h3>
                    </div>
                    <ul className="mt-4 space-y-2 text-xs text-slate-700">
                      {currentEvaluation.suggested_next_steps.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <ChevronRight size={14} className="text-[#0E7490] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                </div>

              </div>
            )}

            {/* Saved Evaluations History */}
            {savedEvaluations.length > 0 && (
              <div className="mt-12">
                <h3 className="text-lg font-bold text-[#0A1128] border-b border-slate-200 pb-3">
                  Historical Evaluations Archive ({savedEvaluations.length})
                </h3>

                <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {savedEvaluations.map((ev) => (
                    <article
                      key={ev.id}
                      className="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs hover:shadow-md transition"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span
                            className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-bold ${getVerdictBadgeColor(
                              ev.verdict
                            )}`}
                          >
                            {ev.verdict}
                          </span>
                          <span className="text-xs font-bold text-[#0A1128]">
                            Score: {ev.attractiveness_score}/100
                          </span>
                        </div>

                        <p className="mt-3 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                          {ev.summary}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                        <button
                          onClick={() => {
                            setCurrentEvaluation(ev);
                            setSelectedPropId(ev.property_id);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-[#0E7490] hover:text-[#0891B2]"
                        >
                          View Full Audit <ArrowUpRight size={13} />
                        </button>

                        <button
                          onClick={() => handleDeleteEvaluation(ev.id)}
                          className="text-rose-600 hover:text-rose-800"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: PROPERTY COMPARISON */}
        {/* ========================================================================= */}
        {activeTab === "compare" && (
          <div className="mt-8 space-y-8">
            <div className="rounded-3xl border border-slate-200/90 bg-white p-7 shadow-sm">
              <h2 className="text-base font-bold text-[#0A1128]">Compare Investment Opportunities</h2>
              <p className="text-xs text-slate-500 mt-1">
                Select 2 to 5 portfolio properties to benchmark rental yield, NOI, cash flows, and risk profiles.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {properties.map((p) => {
                  const isSelected = selectedCompareIds.includes(p.id);
                  return (
                    <div
                      key={p.id}
                      onClick={() => {
                        setSelectedCompareIds((prev) =>
                          isSelected ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                        );
                      }}
                      className={`cursor-pointer rounded-2xl border p-4 transition ${
                        isSelected
                          ? "border-[#0E7490] bg-teal-50/40 shadow-xs"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs sm:text-sm text-[#0A1128] truncate">{p.title}</span>
                        <div
                          className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                            isSelected ? "border-[#0E7490] bg-[#0E7490] text-white" : "border-slate-300"
                          }`}
                        >
                          {isSelected && <Check size={12} />}
                        </div>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{p.city} · {p.property_type}</p>
                      <p className="mt-2 text-xs font-semibold text-slate-900">{formatINR(p.price)}</p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={handleCompare}
                  disabled={comparing || selectedCompareIds.length < 2}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0A1128] px-6 py-2.5 text-xs sm:text-sm font-semibold text-[#D4AF37] hover:bg-[#101B3B] disabled:opacity-50 transition shadow-2xs"
                >
                  {comparing ? <RefreshCw size={15} className="animate-spin" /> : <Scale size={15} />}
                  Run Comparative Benchmark ({selectedCompareIds.length})
                </button>
              </div>
            </div>

            {/* Comparison Results */}
            {currentComparison && (
              <div className="space-y-6">

                {/* Winner Card */}
                {currentComparison.winner_property_id && (
                  <div className="rounded-3xl border border-amber-200/90 bg-amber-50/40 p-7 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0A1128] text-[#D4AF37]">
                        <Award size={22} />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                          Highest Relative Opportunity Score
                        </span>
                        <h3 className="text-xl font-extrabold text-[#0A1128]">
                          Property #{currentComparison.winner_property_id}
                        </h3>
                      </div>
                    </div>

                    <p className="mt-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {currentComparison.comparison_summary}
                    </p>
                  </div>
                )}

                {/* Ranked Properties Breakdown */}
                <div className="grid gap-6 md:grid-cols-2">
                  {currentComparison.property_rankings.map((rankItem) => (
                    <article
                      key={rankItem.property_id}
                      className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0A1128] text-xs font-bold text-[#D4AF37]">
                            #{rankItem.rank}
                          </span>
                          <h4 className="font-bold text-[#0A1128]">{rankItem.property_title}</h4>
                        </div>
                        <span className="text-xs font-bold text-[#0E7490]">
                          Score: {rankItem.score}/100
                        </span>
                      </div>

                      <div className="mt-4 space-y-3">
                        <div>
                          <p className="text-xs font-bold text-emerald-800">Advantages:</p>
                          <ul className="mt-1 space-y-1 text-xs text-slate-600">
                            {rankItem.pros.map((p, i) => (
                              <li key={i}>• {p}</li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <p className="text-xs font-bold text-amber-800">Liabilities & Downside:</p>
                          <ul className="mt-1 space-y-1 text-xs text-slate-600">
                            {rankItem.cons.map((c, i) => (
                              <li key={i}>• {c}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                {/* Key Takeaways */}
                <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#0A1128]">Core Investor Takeaways</h4>
                  <ul className="mt-3 space-y-2 text-xs text-slate-700">
                    {currentComparison.key_takeaways.map((takeaway, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 size={15} className="text-[#0E7490] shrink-0 mt-0.5" />
                        <span>{takeaway}</span>
                      </li>
                    ))}
                  </ul>
                </div>

              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: AI INVESTMENT ASSISTANT CHAT */}
        {/* ========================================================================= */}
        {activeTab === "chat" && (
          <div className="mt-8 space-y-6">

            {/* Context Selector */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 text-xs shadow-2xs">
              <div className="flex items-center gap-2">
                <Bot size={18} className="text-[#0E7490]" />
                <span className="font-semibold text-[#0A1128]">Grounded Property Context:</span>
              </div>

              <select
                value={chatPropertyId || ""}
                onChange={(e) => setChatPropertyId(e.target.value ? Number(e.target.value) : null)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 outline-none text-xs"
              >
                <option value="">Entire Portfolio (Macro Perspective)</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    Property #{p.id}: {p.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Conversation Window */}
            <div className="rounded-3xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
              <div className="p-6 h-[480px] overflow-y-auto space-y-5 bg-[#F8FAFC]/50">
                {chatMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-8">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0A1128] text-[#D4AF37] shadow-sm mb-4">
                      <Bot size={28} />
                    </div>
                    <h3 className="font-bold text-[#0A1128]">EstateIQ Grounded Advisory Terminal</h3>
                    <p className="mt-1 max-w-md text-xs text-slate-500">
                      Query your real property cash flows, cap rates, debt sensitivity, and downside risk models.
                    </p>

                    {/* Quick prompts */}
                    <div className="mt-6 flex flex-wrap justify-center gap-2 max-w-lg">
                      {[
                        "What is the net rental yield and cash flow of my property?",
                        "What are the primary downside risks with current financing?",
                        "How can I turn negative monthly cash flow into positive yield?",
                        "Explain Cap Rate vs. Cash-on-Cash Return for this deal.",
                      ].map((prompt, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSendMessage(prompt)}
                          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 hover:border-[#0E7490] hover:text-[#0E7490] transition shadow-2xs"
                        >
                          &quot;{prompt}&quot;
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  chatMessages.map((msg, i) => (
                    <div key={i} className="space-y-3">
                      {/* User Question */}
                      <div className="flex justify-end">
                        <div className="max-w-xl rounded-2xl bg-[#0A1128] px-4 py-3 text-xs sm:text-sm text-white shadow-sm">
                          {msg.question}
                        </div>
                      </div>

                      {/* AI Answer */}
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-[#0E7490] shrink-0 border border-teal-100">
                          <Bot size={16} />
                        </div>
                        <div className="max-w-2xl rounded-2xl border border-slate-200/90 bg-white px-4 py-3 text-xs sm:text-sm text-slate-800 leading-relaxed shadow-2xs">
                          <p className="whitespace-pre-line">{msg.answer}</p>
                          <span className="mt-2 block text-[10px] text-slate-400">
                            {msg.provider}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Chat Input */}
              <div className="border-t border-slate-100 p-4 bg-white">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={chatQuestion}
                    onChange={(e) => setChatQuestion(e.target.value)}
                    placeholder="Ask about rental yields, cash flow, debt service, or property risks..."
                    className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-xs sm:text-sm outline-none transition focus:border-[#0E7490] focus:ring-2 focus:ring-teal-100"
                    disabled={chatSending}
                  />
                  <button
                    type="submit"
                    disabled={chatSending || !chatQuestion.trim()}
                    className="flex items-center gap-1.5 rounded-xl bg-[#0A1128] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#D4AF37] hover:bg-[#101B3B] disabled:opacity-50 transition shadow-2xs"
                  >
                    {chatSending ? <RefreshCw size={14} className="animate-spin" /> : <Send size={14} />}
                    Ask
                  </button>
                </form>
              </div>
            </div>

          </div>
        )}

        {/* Footer */}
        <footer className="mt-16 border-t border-slate-200 py-6 text-center text-xs text-slate-400">
          © 2026 EstateIQ · Real Estate Investment Advisor · AI evaluations are informational decision-support estimates and do not constitute financial advice or guarantee returns.
        </footer>

      </div>
    </main>
  );
}
