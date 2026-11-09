import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  Calculator,
  ShieldCheck,
  Sparkles,
  Layers,
  FileDown,
  Heart,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

import Navbar from "./components/navbar";

const pillars = [
  {
    icon: Sparkles,
    badge: "AI Powered",
    tag: "Decision Support",
    title: "AI Investment Advisor",
    description:
      "Automated ground-truth property evaluation, deal attractiveness scoring (0–100), downside risk discovery, and context-grounded portfolio Q&A.",
    highlight: true,
  },
  {
    icon: Calculator,
    badge: "Quant Engine",
    tag: "Amortization & Cash Flow",
    title: "Institutional Financial Modeling",
    description:
      "Precise computation of Gross & Net Rental Yields, Capitalization Rates, Net Operating Income (NOI), Monthly Debt Service (EMI), and Cash-on-Cash returns.",
  },
  {
    icon: Layers,
    badge: "Comparative Matrix",
    tag: "2 to 5 Properties",
    title: "Side-by-Side Asset Matrix",
    description:
      "Directly benchmark competing acquisitions across acquisition price, rental yields, monthly cash flows, and debt obligations with dynamic leader badges.",
  },
  {
    icon: FileDown,
    badge: "Publication Grade",
    tag: "PDF Export",
    title: "Investor Due Diligence Reports",
    description:
      "Generate clean, presentation-ready investment prospectuses with 10-year wealth projections, operating budgets, and formal financial disclaimers.",
  },
  {
    icon: Heart,
    badge: "Portfolio Tracker",
    tag: "Due Diligence",
    title: "Watchlists & Due Diligence Notes",
    description:
      "Bookmark target properties with single-click heart toggles, log broker inspection notes, and track potential yields across target micro-markets.",
  },
  {
    icon: ShieldCheck,
    badge: "Deterministic Math",
    tag: "Transparent",
    title: "Zero Hallucination Guarantee",
    description:
      "Every financial calculation is computed deterministically using standard banking formulas. AI analysis interprets verified ground-truth data.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Global Navbar */}
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
        {/* Subtle decorative background gradient */}
        <div className="absolute top-0 left-1/2 -z-10 h-[600px] w-full max-w-7xl -translate-x-1/2 opacity-40 blur-3xl pointer-events-none">
          <div className="h-full w-full bg-gradient-to-br from-teal-100 via-amber-50 to-transparent" />
        </div>

        <div className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            
            {/* Left Hero Narrative */}
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-200/80 bg-teal-50/80 px-3.5 py-1.5 text-xs font-bold text-teal-900 shadow-2xs">
                <span className="flex h-2 w-2 rounded-full bg-teal-600 animate-pulse" />
                <span>Institutional Real Estate Intelligence</span>
                <span className="rounded-md bg-teal-200/60 px-1.5 py-0.2 text-[10px] text-teal-900">v1.0</span>
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-[#0A1128] sm:text-5xl lg:text-6xl leading-[1.08]">
                Real estate investing,{" "}
                <span className="text-teal-700 underline decoration-[#D4AF37] decoration-4 underline-offset-8">
                  quantified.
                </span>
              </h1>

              <p className="mt-6 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                EstateIQ eliminates guesswork from property acquisitions. Pair high-precision quantitative financial modeling with grounded AI advisory intelligence to forecast returns, compare assets, and download investor prospectuses.
              </p>

              {/* CTAs */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0A1128] px-6 py-3.5 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-[#101B3B] hover:ring-2 hover:ring-[#D4AF37]/50 transition-all duration-150"
                >
                  Start Analyzing Deals
                  <ArrowRight size={16} className="text-[#D4AF37]" />
                </Link>

                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-xs sm:text-sm font-bold text-slate-800 shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition"
                >
                  Investor Sign In
                </Link>

                <a
                  href={`${process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"}/docs`}
                  target="_blank"
                  rel="noreferrer"
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-700 transition px-2 py-3.5"
                >
                  API Reference
                  <ArrowUpRight size={14} />
                </a>
              </div>

              {/* Institutional Assurance */}
              <div className="mt-10 flex flex-wrap items-center gap-6 border-t border-slate-200/80 pt-6 text-xs text-slate-500">
                <div className="flex items-center gap-2 font-medium">
                  <CheckCircle2 size={16} className="text-teal-600" />
                  <span>Ground-truth mathematical formulas</span>
                </div>
                <div className="flex items-center gap-2 font-medium">
                  <CheckCircle2 size={16} className="text-teal-600" />
                  <span>Strict cross-user data isolation</span>
                </div>
                <div className="flex items-center gap-2 font-medium">
                  <CheckCircle2 size={16} className="text-teal-600" />
                  <span>No proprietary black boxes</span>
                </div>
              </div>
            </div>

            {/* Right Hero Live Interactive Snapshot */}
            <div className="relative">
              {/* Outer Card Glow */}
              <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-teal-500/10 via-amber-500/10 to-teal-500/10 blur-xl" />

              <div className="relative rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-7">
                
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0A1128] text-[#D4AF37] shadow-sm">
                      <Building2 size={20} />
                    </span>
                    <div>
                      <h2 className="text-sm font-bold text-[#0A1128]">
                        Indiranagar Prime Suites
                      </h2>
                      <p className="text-xs text-slate-400">
                        Bengaluru • 1,550 sq.ft. Apartment
                      </p>
                    </div>
                  </div>

                  <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800">
                    Deal Score: 84/100
                  </span>
                </div>

                {/* Capital Card (Midnight Navy) */}
                <div className="mt-5 rounded-2xl bg-[#0A1128] p-5 text-white shadow-inner">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="uppercase tracking-wider font-semibold">Acquisition Price</span>
                    <span className="text-[#D4AF37] font-bold">20% Down Payment</span>
                  </div>
                  <p className="mt-1 text-3xl font-black tracking-tight text-white">
                    ₹95,00,000
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-3 border-t border-white/10 pt-3.5 text-center">
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-slate-400">Monthly Rent</p>
                      <p className="mt-0.5 text-sm font-bold text-teal-300">₹42,500</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-slate-400">Gross Yield</p>
                      <p className="mt-0.5 text-sm font-bold text-white">5.37%</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-slate-400">Net Cap Rate</p>
                      <p className="mt-0.5 text-sm font-bold text-[#D4AF37]">4.81%</p>
                    </div>
                  </div>
                </div>

                {/* Performance Pill Indicators */}
                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                    <p className="font-semibold text-slate-500">Monthly Net Cash Flow</p>
                    <p className="mt-1 font-bold text-teal-700 text-sm">+₹3,410 / mo</p>
                    <p className="text-[10px] text-slate-400">Positive after EMI & costs</p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                    <p className="font-semibold text-slate-500">10-Year Compounding</p>
                    <p className="mt-1 font-bold text-slate-900 text-sm">₹2.14 Cr Value</p>
                    <p className="text-[10px] text-slate-400">Assumes 5% appreciation</p>
                  </div>
                </div>

                {/* AI Grounded Verdict */}
                <div className="mt-4 rounded-xl border border-amber-200/70 bg-amber-50/40 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <Sparkles size={14} className="text-amber-600" />
                    <span>AI Verdict: Potentially Attractive</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Yield matches top-quartile Bengaluru residential benchmarks. Positive monthly liquidity provides emergency reserve safety.
                  </p>
                </div>

              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Institutional Benchmarks Strip */}
      <section className="border-y border-slate-200/80 bg-white py-8">
        <div className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 text-center">
            <div>
              <p className="text-2xl font-extrabold text-[#0A1128]">3.5% – 5.5%</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Target Residential Yield</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-teal-700">7.0% – 9.0%</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Target Commercial Cap Rate</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-[#0A1128]">10-Year</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Amortization Scenarios</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-[#D4AF37]">100% Grounded</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">AI Deal Audits</p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Pillars Grid */}
      <section className="py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
              Institutional Platform Features
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1128] sm:text-4xl">
              Engineered for precision, speed and clarity.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Every financial metric and risk indicator is completely transparent and audit-ready.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {pillars.map(({ icon: Icon, badge, tag, title, description, highlight }) => (
              <article
                key={title}
                className={`flex flex-col justify-between rounded-2xl border p-6 transition-all duration-150 hover:-translate-y-1 hover:shadow-lg ${
                  highlight
                    ? "border-teal-200/90 bg-white ring-1 ring-teal-500/20 shadow-xs"
                    : "border-slate-200/80 bg-white shadow-xs"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
                      <Icon size={20} className={highlight ? "text-teal-700" : "text-[#0A1128]"} />
                    </span>
                    <span className="rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                      {badge}
                    </span>
                  </div>

                  <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    {tag}
                  </p>

                  <h3 className="mt-1 text-lg font-bold text-[#0A1128]">
                    {title}
                  </h3>

                  <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Call to Action Banner */}
      <section className="mx-auto max-w-7xl px-5 sm:px-6 pb-20">
        <div className="rounded-3xl bg-[#0A1128] p-8 sm:p-12 text-white shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 -z-0 h-64 w-64 rounded-full bg-teal-500/10 blur-3xl" />
          
          <div className="relative z-10 max-w-2xl">
            <span className="rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-1 text-xs font-bold text-[#D4AF37]">
              Professional Investor Suite
            </span>
            <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl tracking-tight text-white">
              Start evaluating your real estate deals today.
            </h2>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Create a free account in 30 seconds. Calculate yields, analyze cash flows, and ask the AI advisor for deal insights.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3.5 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-teal-500 transition"
              >
                Create Free Account
                <ArrowRight size={16} />
              </Link>

              <Link
                href="/login"
                className="rounded-xl border border-white/20 px-5 py-3.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/10 transition"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Global Footer */}
      <footer className="border-t border-slate-200 bg-white py-10 text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0A1128] text-[#D4AF37]">
              <Building2 size={15} />
            </span>
            <span className="text-sm font-bold text-[#0A1128]">
              Estate<span className="text-teal-700">IQ</span>
            </span>
            <span className="text-slate-400 text-[11px] ml-2">© 2026 EstateIQ Technologies Inc.</span>
          </div>

          <p className="max-w-xl text-[11px] text-slate-400 leading-relaxed">
            EstateIQ provides decision-support calculations and artificial intelligence advisory tools for informational purposes. Projections do not constitute certified valuations, guaranteed earnings, or licensed financial, legal, tax, or architectural advice.
          </p>

          <span className="font-mono text-[11px] text-slate-400">Production Build v1.0.0</span>
        </div>
      </footer>
    </div>
  );
}
