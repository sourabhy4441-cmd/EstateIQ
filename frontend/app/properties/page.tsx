"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Plus,
  Pencil,
  Trash2,
  MapPin,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  X,
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  RotateCcw,
  Calculator,
  Sparkles,
  Heart,
  FileText,
  Layers,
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

const PROPERTY_TYPES = [
  "ALL",
  "Apartment",
  "Villa",
  "Independent House",
  "Plot",
  "Commercial",
] as const;

export default function PropertiesPage() {
  const router = useRouter();

  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Search, Filter & Sort State
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<string>("newest");

  // Edit State
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [editForm, setEditForm] = useState({
    title: "",
    city: "",
    property_type: "Apartment",
    price: "",
    area: "",
    expected_rent: "",
  });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete State
  const [deletingProperty, setDeletingProperty] = useState<Property | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Favorites state
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set());

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    setError("");

    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    if (!token) {
      router.replace("/login");
      setLoading(false);
      return;
    }

    try {
      const [data, favData] = await Promise.all([
        apiFetch<Property[]>("/api/properties/", { cache: "no-store" }),
        apiFetch<{ property_id: number }[]>("/api/favorites/", { cache: "no-store" }).catch(() => []),
      ]);
      setProperties(Array.isArray(data) ? data : []);
      if (Array.isArray(favData)) {
        setFavoriteIds(new Set(favData.map((f) => f.property_id)));
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("access_token");
        }
        router.replace("/login");
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to load properties.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  const toggleFavorite = async (propertyId: number) => {
    const isFav = favoriteIds.has(propertyId);
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (isFav) next.delete(propertyId);
      else next.add(propertyId);
      return next;
    });

    try {
      if (isFav) {
        await apiFetch(`/api/favorites/${propertyId}`, { method: "DELETE" });
        setSuccess("Removed from watchlist.");
      } else {
        await apiFetch("/api/favorites/", {
          method: "POST",
          body: JSON.stringify({ property_id: propertyId }),
        });
        setSuccess("Saved to watchlist!");
      }
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (isFav) next.add(propertyId);
        else next.delete(propertyId);
        return next;
      });
      setError(err instanceof Error ? err.message : "Failed to update favorite status.");
    }
  };

  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  // Filter and Sort properties
  const filteredProperties = useMemo(() => {
    return properties
      .filter((property) => {
        const query = searchQuery.toLowerCase().trim();
        const matchesSearch =
          query === "" ||
          property.title.toLowerCase().includes(query) ||
          property.city.toLowerCase().includes(query);

        const matchesType =
          typeFilter === "ALL" ||
          property.property_type.toLowerCase() === typeFilter.toLowerCase();

        return matchesSearch && matchesType;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case "price_asc":
            return Number(a.price) - Number(b.price);
          case "price_desc":
            return Number(b.price) - Number(a.price);
          case "rent_asc":
            return Number(a.expected_rent) - Number(b.expected_rent);
          case "rent_desc":
            return Number(b.expected_rent) - Number(a.expected_rent);
          case "area_desc":
            return Number(b.area) - Number(a.area);
          case "newest":
          default:
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
      });
  }, [properties, searchQuery, typeFilter, sortBy]);

  const hasActiveFilters = searchQuery !== "" || typeFilter !== "ALL" || sortBy !== "newest";

  function clearFilters() {
    setSearchQuery("");
    setTypeFilter("ALL");
    setSortBy("newest");
  }

  function startEdit(property: Property) {
    setEditingProperty(property);
    setEditForm({
      title: property.title,
      city: property.city,
      property_type: property.property_type,
      price: property.price.toString(),
      area: property.area.toString(),
      expected_rent: property.expected_rent.toString(),
    });
    setEditError("");
  }

  function handleEditChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleEditSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingProperty) return;

    setEditError("");

    const title = editForm.title.trim();
    const city = editForm.city.trim();
    const price = Number(editForm.price);
    const area = Number(editForm.area);
    const expectedRent = editForm.expected_rent === "" ? 0 : Number(editForm.expected_rent);

    if (title.length < 3 || title.length > 200) {
      setEditError("Title must be between 3 and 200 characters.");
      return;
    }

    if (city.length < 2 || city.length > 100) {
      setEditError("City must be between 2 and 100 characters.");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      setEditError("Price must be a positive number.");
      return;
    }

    if (!Number.isFinite(area) || area <= 0) {
      setEditError("Area must be a positive number.");
      return;
    }

    if (!Number.isFinite(expectedRent) || expectedRent < 0) {
      setEditError("Expected rent must be 0 or greater.");
      return;
    }

    setEditLoading(true);

    try {
      const updated = await apiFetch<Property>(`/api/properties/${editingProperty.id}`, {
        method: "PUT",
        body: JSON.stringify({
          title,
          city,
          property_type: editForm.property_type,
          price,
          area,
          expected_rent: expectedRent,
        }),
      });

      setProperties((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setEditingProperty(null);
      setSuccess("Property updated successfully!");
      setTimeout(() => setSuccess(""), 4000);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("access_token");
        }
        router.replace("/login");
        return;
      }
      setEditError(err instanceof Error ? err.message : "Failed to update property.");
    } finally {
      setEditLoading(false);
    }
  }

  async function handleDeleteConfirm() {
    if (!deletingProperty) return;

    setDeleteLoading(true);

    try {
      await apiFetch(`/api/properties/${deletingProperty.id}`, {
        method: "DELETE",
      });

      setProperties((prev) => prev.filter((item) => item.id !== deletingProperty.id));
      setDeletingProperty(null);
      setSuccess("Property deleted successfully.");
      setTimeout(() => setSuccess(""), 4000);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("access_token");
        }
        router.replace("/login");
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to delete property.");
      setDeletingProperty(null);
    } finally {
      setDeleteLoading(false);
    }
  }

  const formatCurrency = (val: number) =>
    "₹" + val.toLocaleString("en-IN");

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      <Navbar />

      <main className="mx-auto max-w-7xl px-5 pt-8 sm:px-6">
        
        {/* Executive Page Header */}
        <section className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-teal-600 animate-pulse" />
              <p className="text-xs font-bold uppercase tracking-widest text-teal-800">
                Property Portfolio Directory
              </p>
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0A1128]">
              Tracked Properties
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
              Manage your real estate deals, evaluate yields, and run comparative financial audits.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={fetchProperties}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition shadow-2xs"
              title="Refresh Properties"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            </button>

            <Link
              href="/favorites"
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100 transition shadow-2xs"
            >
              <Heart size={14} className="fill-rose-500 text-rose-500" />
              Watchlist
            </Link>

            <Link
              href="/compare"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
            >
              <Layers size={14} className="text-teal-700" />
              Compare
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

        {/* Alerts */}
        {success && (
          <div className="mt-6 flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-xs font-semibold text-emerald-900 shadow-2xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
              <span>{success}</span>
            </div>
            <button onClick={() => setSuccess("")} className="text-emerald-700 hover:text-emerald-950">
              <X size={15} />
            </button>
          </div>
        )}

        {error && (
          <div className="mt-6 flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-xs font-semibold text-rose-900 shadow-2xs">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError("")} className="text-rose-700 hover:text-rose-950">
              <X size={15} />
            </button>
          </div>
        )}

        {/* Search, Filter & Sort Toolbar */}
        {!loading && properties.length > 0 && (
          <div className="mt-8 rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto]">
              
              {/* Search Bar */}
              <div className="relative">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search title, city or locality..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#0A1128] outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-100 placeholder:text-slate-400"
                />
              </div>

              {/* Property Type Filter */}
              <div className="relative">
                <SlidersHorizontal size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-8 text-xs sm:text-sm text-[#0A1128] font-medium outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-100"
                >
                  {PROPERTY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type === "ALL" ? "All Asset Types" : type}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sort By Dropdown */}
              <div className="relative">
                <ArrowUpDown size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-8 text-xs sm:text-sm text-[#0A1128] font-medium outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-100"
                >
                  <option value="newest">Newest First</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rent_desc">Rent: High to Low</option>
                  <option value="area_desc">Area: Largest First</option>
                </select>
              </div>

              {/* Clear Filters Button */}
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
                  title="Reset filters"
                >
                  <RotateCcw size={14} />
                  Reset
                </button>
              )}

            </div>

            {/* Status Footer */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span>
                Displaying <strong className="text-slate-900 font-bold">{filteredProperties.length}</strong> of{" "}
                <strong className="text-slate-900 font-bold">{properties.length}</strong> tracked assets
              </span>
              {hasActiveFilters && (
                <span className="font-bold text-teal-800">
                  Filters Active
                </span>
              )}
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="mt-16 flex flex-col items-center justify-center text-center">
            <RefreshCw className="animate-spin text-teal-700 mb-3" size={32} />
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Retrieving Properties...
            </p>
          </div>
        )}

        {/* Absolute Empty State (No properties owned at all) */}
        {!loading && properties.length === 0 && !error && (
          <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-xs">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <Building2 size={28} />
            </div>
            <h2 className="mt-4 text-lg font-bold text-[#0A1128]">
              No properties in your portfolio
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 leading-relaxed">
              Add your first investment deal to start analyzing rental yields, cash flows, and AI evaluations.
            </p>
            <Link
              href="/properties/new"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0A1128] px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#101B3B] transition"
            >
              <Plus size={16} className="text-[#D4AF37]" />
              Add First Deal
            </Link>
          </div>
        )}

        {/* Filtered Empty State */}
        {!loading && properties.length > 0 && filteredProperties.length === 0 && (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-xs">
            <Search className="mx-auto text-slate-400" size={36} />
            <h3 className="mt-3 text-base font-bold text-[#0A1128]">No properties matched your criteria</h3>
            <p className="mt-1 text-xs text-slate-500">
              Try adjusting your search terms or property type filters.
            </p>
            <button
              onClick={clearFilters}
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 transition"
            >
              <RotateCcw size={14} /> Clear All Filters
            </button>
          </div>
        )}

        {/* Properties Grid */}
        {!loading && filteredProperties.length > 0 && (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredProperties.map((property) => {
              const yieldVal =
                property.price > 0 && property.expected_rent > 0
                  ? (((property.expected_rent * 12) / property.price) * 100).toFixed(2)
                  : "0.00";
              const isFav = favoriteIds.has(property.id);

              return (
                <article
                  key={property.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all duration-150 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="p-5 sm:p-6">
                    {/* Header Row */}
                    <div className="flex items-center justify-between">
                      <span className="rounded-lg border border-teal-200/70 bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
                        {property.property_type}
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleFavorite(property.id)}
                          className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                            isFav
                              ? "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                              : "border-slate-200 bg-white text-slate-400 hover:text-rose-500 hover:bg-slate-50"
                          }`}
                          title={isFav ? "Remove from watchlist" : "Save to watchlist"}
                        >
                          <Heart
                            size={15}
                            className={isFav ? "fill-rose-500 text-rose-500" : ""}
                          />
                        </button>
                        <span className="font-mono text-xs font-semibold text-slate-400">
                          #{property.id}
                        </span>
                      </div>
                    </div>

                    {/* Title & City */}
                    <h3 className="mt-3.5 text-lg font-bold text-[#0A1128] truncate">
                      {property.title}
                    </h3>

                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin size={13} className="text-slate-400" />
                      {property.city}
                    </p>

                    {/* Financial Metrics Card inside Property */}
                    <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 space-y-2.5 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Acquisition Price</span>
                        <span className="font-extrabold text-[#0A1128]">
                          {formatCurrency(Number(property.price))}
                        </span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Expected Rent</span>
                        <span className="font-bold text-teal-700">
                          {formatCurrency(Number(property.expected_rent))}/mo
                        </span>
                      </div>

                      <div className="flex justify-between items-center border-t border-slate-200/60 pt-2">
                        <span className="text-slate-500">Gross Rental Yield</span>
                        <span className="font-extrabold text-teal-800">
                          {yieldVal}%
                        </span>
                      </div>

                      <div className="flex justify-between items-center text-[11px] text-slate-400">
                        <span>Total Area</span>
                        <span>{Number(property.area).toLocaleString("en-IN")} sq.ft.</span>
                      </div>
                    </div>
                  </div>

                  {/* Two-Row Action Toolbar */}
                  <div className="space-y-1.5 border-t border-slate-100 bg-slate-50/60 p-3">
                    <div className="grid grid-cols-3 gap-1.5">
                      <Link
                        href={`/advisor?property_id=${property.id}`}
                        className="flex items-center justify-center gap-1 rounded-lg border border-teal-200/70 bg-white py-1.5 text-[11px] font-bold text-teal-900 hover:bg-teal-50 transition shadow-2xs"
                      >
                        <Sparkles size={12} className="text-[#D4AF37]" />
                        Advisor
                      </Link>

                      <Link
                        href={`/analytics?property_id=${property.id}`}
                        className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                      >
                        <Calculator size={12} className="text-teal-700" />
                        Analyze
                      </Link>

                      <Link
                        href={`/reports/${property.id}`}
                        className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                      >
                        <FileText size={12} className="text-slate-500" />
                        Report
                      </Link>
                    </div>

                    <div className="flex gap-1.5">
                      <button
                        onClick={() => startEdit(property)}
                        className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 transition"
                      >
                        <Pencil size={11} />
                        Edit
                      </button>

                      <button
                        onClick={() => setDeletingProperty(property)}
                        className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-rose-200 bg-white py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 transition"
                      >
                        <Trash2 size={11} />
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

      </main>

      {/* Edit Property Modal */}
      {editingProperty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs animate-in fade-in duration-100">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#0A1128]">Edit Property Details</h3>
                <p className="text-xs text-slate-500">Update particulars for #{editingProperty.id}</p>
              </div>
              <button
                onClick={() => setEditingProperty(null)}
                className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={16} />
              </button>
            </div>

            {editError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
                {editError}
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Property Title
                </label>
                <input
                  type="text"
                  name="title"
                  value={editForm.title}
                  onChange={handleEditChange}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-xs sm:text-sm text-[#0A1128] outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    City
                  </label>
                  <input
                    type="text"
                    name="city"
                    value={editForm.city}
                    onChange={handleEditChange}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-xs sm:text-sm text-[#0A1128] outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-100"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Asset Type
                  </label>
                  <select
                    name="property_type"
                    value={editForm.property_type}
                    onChange={handleEditChange}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-xs sm:text-sm text-[#0A1128] font-medium outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-100"
                  >
                    <option value="Apartment">Apartment</option>
                    <option value="Villa">Villa</option>
                    <option value="Independent House">Independent House</option>
                    <option value="Plot">Plot</option>
                    <option value="Commercial">Commercial</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={editForm.price}
                    onChange={handleEditChange}
                    required
                    min="1"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-xs sm:text-sm text-[#0A1128] outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-100"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Area (sq.ft.)
                  </label>
                  <input
                    type="number"
                    name="area"
                    value={editForm.area}
                    onChange={handleEditChange}
                    required
                    min="1"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-xs sm:text-sm text-[#0A1128] outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Expected Monthly Rent (₹)
                </label>
                <input
                  type="number"
                  name="expected_rent"
                  value={editForm.expected_rent}
                  onChange={handleEditChange}
                  min="0"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-xs sm:text-sm text-[#0A1128] outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div className="mt-6 flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingProperty(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1128] px-5 py-2 text-xs font-bold text-white hover:bg-[#101B3B] disabled:opacity-50"
                >
                  {editLoading ? <RefreshCw size={14} className="animate-spin" /> : null}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingProperty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs animate-in fade-in duration-100">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 mb-4">
              <Trash2 size={22} />
            </div>
            <h3 className="text-lg font-bold text-[#0A1128]">Delete Property Deal</h3>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              Are you sure you want to permanently delete <strong className="text-slate-800">{deletingProperty.title}</strong>? All associated financial analyses, AI evaluations, and watchlist records will be safely cleaned up.
            </p>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeletingProperty(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Keep Property
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleteLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleteLoading ? <RefreshCw size={14} className="animate-spin" /> : null}
                Confirm Deletion
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
