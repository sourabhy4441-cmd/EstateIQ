"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  UserCircle,
  LogOut,
  ChevronDown,
  Menu,
  X,
  Sparkles,
  Calculator,
  Layers,
  Heart,
  LayoutDashboard,
  ShieldCheck,
  Plus,
} from "lucide-react";

import { apiFetch } from "@/lib/api";

type User = {
  id: number;
  email: string;
};

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function fetchUser() {
      const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const data = await apiFetch<User>("/api/auth/me");
        setUser(data);
      } catch {
        if (typeof window !== "undefined") {
          localStorage.removeItem("access_token");
        }
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    fetchUser();
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuOpen]);

  function handleLogout() {
    localStorage.removeItem("access_token");
    setUser(null);
    setMenuOpen(false);
    setMobileMenuOpen(false);
    router.push("/");
    router.refresh();
  }

  const navLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/properties", label: "Properties", icon: Building2 },
    { href: "/analytics", label: "Analytics", icon: Calculator },
    { href: "/advisor", label: "AI Advisor", icon: Sparkles, highlight: true },
    { href: "/compare", label: "Compare", icon: Layers },
    { href: "/favorites", label: "Favorites", icon: Heart },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md transition-all">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-6">
        
        {/* Brand Logo */}
        <Link href="/" className="group flex items-center gap-2.5 transition">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0A1128] text-[#D4AF37] shadow-sm ring-1 ring-white/20 transition group-hover:scale-105 group-hover:shadow-md">
            <Building2 size={19} className="stroke-[2.2]" />
          </span>
          <span className="text-xl font-extrabold tracking-tight text-[#0A1128]">
            Estate<span className="text-teal-700">IQ</span>
          </span>
          <span className="hidden sm:inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase text-slate-500">
            PRO
          </span>
        </Link>

        {/* Desktop Navigation Links (Authenticated) */}
        {user && (
          <nav className="hidden lg:flex items-center gap-1 rounded-full border border-slate-200/70 bg-slate-50/80 p-1 shadow-xs">
            {navLinks.map(({ href, label, icon: Icon, highlight }) => {
              const isActive = pathname === href || pathname?.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-[#0A1128] text-white shadow-xs"
                      : highlight
                      ? "text-teal-800 hover:bg-teal-50"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white"
                  }`}
                >
                  <Icon
                    size={14}
                    className={
                      isActive
                        ? highlight
                          ? "text-[#D4AF37]"
                          : "text-teal-400"
                        : highlight
                        ? "text-teal-600"
                        : "text-slate-400"
                    }
                  />
                  {label}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Right Section Actions & User Menu */}
        <div className="flex items-center gap-3">
          {loading ? (
            <div className="h-9 w-28 animate-pulse rounded-xl bg-slate-100" />
          ) : user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/properties/new"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/60 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100/70 transition shadow-2xs"
              >
                <Plus size={14} />
                Add Deal
              </Link>

              {/* User Dropdown */}
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-2xs hover:bg-slate-50 transition"
                  aria-expanded={menuOpen}
                  aria-label="User navigation menu"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 font-bold text-xs text-slate-700">
                    {user.email.charAt(0).toUpperCase()}
                  </span>
                  <span className="max-w-28 truncate text-xs font-semibold text-slate-800 sm:max-w-36">
                    {user.email}
                  </span>
                  <ChevronDown size={14} className="text-slate-400" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-100">
                    <div className="border-b border-slate-100 px-3 py-2.5">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        Authenticated Account
                      </p>
                      <p className="mt-0.5 truncate text-xs font-bold text-slate-900">
                        {user.email}
                      </p>
                      <div className="mt-1 flex items-center gap-1 text-[11px] text-teal-700">
                        <ShieldCheck size={13} />
                        <span>Encrypted Session</span>
                      </div>
                    </div>

                    <div className="py-1">
                      <Link
                        href="/profile"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                      >
                        <UserCircle size={15} className="text-slate-400" />
                        Account & Security
                      </Link>

                      <Link
                        href="/dashboard"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                      >
                        <LayoutDashboard size={15} className="text-slate-400" />
                        Investor Dashboard
                      </Link>

                      <Link
                        href="/properties"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                      >
                        <Building2 size={15} className="text-slate-400" />
                        Properties Directory
                      </Link>

                      <Link
                        href="/advisor"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 transition"
                      >
                        <Sparkles size={15} className="text-[#D4AF37]" />
                        AI Advisor Deal Room
                      </Link>

                      <Link
                        href="/compare"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                      >
                        <Layers size={15} className="text-slate-400" />
                        Side-by-Side Comparison
                      </Link>

                      <Link
                        href="/favorites"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                      >
                        <Heart size={15} className="text-rose-500" />
                        Watchlist & Notes
                      </Link>
                    </div>

                    <div className="border-t border-slate-100 pt-1">
                      <button
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
                      >
                        <LogOut size={15} />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Mobile Menu Toggle Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                aria-label="Toggle mobile menu"
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-[#0A1128] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#101B3B] hover:ring-1 hover:ring-[#D4AF37]/50 transition"
              >
                Start Free
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer (Authenticated) */}
      {user && mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-5 py-4 lg:hidden animate-in slide-in-from-top-2 duration-150">
          <div className="grid gap-1">
            {navLinks.map(({ href, label, icon: Icon, highlight }) => {
              const isActive = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? "bg-[#0A1128] text-white"
                      : highlight
                      ? "text-teal-800 bg-teal-50/60"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Icon size={17} className={isActive ? "text-[#D4AF37]" : "text-slate-400"} />
                  {label}
                </Link>
              );
            })}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3">
            <Link
              href="/properties/new"
              onClick={() => setMobileMenuOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 py-2.5 text-xs font-bold text-white hover:bg-teal-800 transition"
            >
              <Plus size={15} /> Add New Deal
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
