"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiFetch, ApiError } from "@/lib/api";
import {
  Building2,
  ArrowLeft,
  MapPin,
  IndianRupee,
  Ruler,
  AlertCircle,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from "lucide-react";

import Navbar from "../../components/navbar";

export default function AddPropertyPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    title: "",
    city: "",
    property_type: "Apartment",
    price: "",
    area: "",
    expected_rent: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    if (!token) {
      router.replace("/login");
    }
  }, [router]);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = e.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Real-time live gross yield estimation
  const numPrice = Number(form.price);
  const numRent = Number(form.expected_rent);
  const estimatedYield =
    numPrice > 0 && numRent > 0
      ? (((numRent * 12) / numPrice) * 100).toFixed(2)
      : null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const title = form.title.trim();
    const city = form.city.trim();
    const price = Number(form.price);
    const area = Number(form.area);
    const expectedRent = form.expected_rent === "" ? 0 : Number(form.expected_rent);

    if (title.length < 3 || title.length > 200) {
      setError("Property title must be between 3 and 200 characters.");
      return;
    }

    if (city.length < 2 || city.length > 100) {
      setError("City name must be between 2 and 100 characters.");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      setError("Please enter a valid positive property price.");
      return;
    }

    if (!Number.isFinite(area) || area <= 0) {
      setError("Please enter a valid positive area in square feet.");
      return;
    }

    if (!Number.isFinite(expectedRent) || expectedRent < 0) {
      setError("Expected monthly rent must be zero or a positive amount.");
      return;
    }

    setLoading(true);

    try {
      await apiFetch("/api/properties/", {
        method: "POST",
        body: JSON.stringify({
          title,
          city,
          property_type: form.property_type,
          price,
          area,
          expected_rent: expectedRent,
        }),
      });

      router.push("/properties");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("access_token");
        }
        router.replace("/login");
        return;
      }
      setError(
        err instanceof Error ? err.message : "Something went wrong saving property."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs sm:text-sm text-[#0A1128] font-medium outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-100 placeholder:text-slate-400";

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      <Navbar />

      <main className="mx-auto max-w-4xl px-5 pt-8 sm:px-6">
        
        {/* Back Navigation */}
        <Link
          href="/properties"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-teal-700 transition mb-6 group"
        >
          <ArrowLeft size={14} className="transition-transform group-hover:-translate-x-1" />
          Back to Properties Directory
        </Link>

        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0A1128] text-[#D4AF37] shadow-sm ring-1 ring-white/20">
              <Building2 size={22} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0A1128]">
                  Onboard Real Estate Deal
                </h1>
                <span className="rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                  Deal Entry
                </span>
              </div>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                Enter acquisition parameters to run cash flow projections and generate AI investment evaluations.
              </p>
            </div>
          </div>
        </div>

        {/* Form Canvas */}
        <form
          onSubmit={handleSubmit}
          className="mt-8 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-[#0A1128]">
                Asset Particulars
              </h2>
              <p className="text-xs text-slate-500">
                Provide accurate baseline values. All figures remain strictly private to your account.
              </p>
            </div>

            {estimatedYield && (
              <div className="flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-900">
                <TrendingUp size={14} className="text-teal-700" />
                <span>Estimated Yield: {estimatedYield}%</span>
              </div>
            )}
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/80 p-3.5 text-xs font-medium text-rose-900">
              <AlertCircle size={16} className="shrink-0 text-rose-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6 space-y-5">
            {/* Title */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                Property Title *
              </label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. Indiranagar Luxury 3BHK Penthouse"
                className={inputClass}
                maxLength={200}
                required
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Descriptive name for quick identification across comparisons and reports.
              </p>
            </div>

            {/* City & Property Type */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  City / Location *
                </label>
                <div className="relative">
                  <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="e.g. Bengaluru"
                    className={`${inputClass} pl-10`}
                    maxLength={100}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Asset Classification *
                </label>
                <select
                  name="property_type"
                  value={form.property_type}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="Apartment">Apartment</option>
                  <option value="Villa">Villa</option>
                  <option value="Independent House">Independent House</option>
                  <option value="Plot">Plot</option>
                  <option value="Commercial">Commercial</option>
                </select>
              </div>
            </div>

            {/* Price & Area */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Acquisition Price (₹) *
                </label>
                <div className="relative">
                  <IndianRupee size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="number"
                    name="price"
                    value={form.price}
                    onChange={handleChange}
                    placeholder="8500000"
                    className={`${inputClass} pl-10`}
                    min="1"
                    step="any"
                    required
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Agreed purchase price before closing costs.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Super Built-up Area (sq.ft.) *
                </label>
                <div className="relative">
                  <Ruler size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="number"
                    name="area"
                    value={form.area}
                    onChange={handleChange}
                    placeholder="1450"
                    className={`${inputClass} pl-10`}
                    min="1"
                    step="any"
                    required
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Used to benchmark rate per square foot against city averages.
                </p>
              </div>
            </div>

            {/* Expected Rent */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                Expected Monthly Rental Income (₹)
              </label>
              <div className="relative">
                <IndianRupee size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="number"
                  name="expected_rent"
                  value={form.expected_rent}
                  onChange={handleChange}
                  placeholder="38000"
                  className={`${inputClass} pl-10`}
                  min="0"
                  step="any"
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Estimated monthly rental income based on prevailing local rental listings.
              </p>
            </div>
          </div>

          {/* Form Actions Footer */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <Link
              href="/properties"
              className="text-xs font-bold text-slate-500 hover:text-slate-800 transition"
            >
              Cancel and Return
            </Link>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0A1128] px-6 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-[#101B3B] hover:ring-2 hover:ring-[#D4AF37]/50 disabled:opacity-50 transition"
            >
              {loading ? (
                <>
                  <RefreshCw size={15} className="animate-spin" />
                  Saving Property Deal...
                </>
              ) : (
                <>
                  <Sparkles size={15} className="text-[#D4AF37]" />
                  Save Deal & Open Analytics
                </>
              )}
            </button>
          </div>
        </form>

      </main>
    </div>
  );
}
