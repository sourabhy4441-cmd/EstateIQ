import React from "react";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  variant?: "navy" | "teal" | "gold" | "slate";
  badge?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = "slate",
  badge,
}: StatCardProps) {
  const variantStyles = {
    navy: "border-slate-200/90 bg-white shadow-xs hover:border-slate-300",
    teal: "border-teal-200/80 bg-teal-50/30 shadow-xs hover:border-teal-300",
    gold: "border-amber-200/80 bg-amber-50/20 shadow-xs hover:border-amber-300",
    slate: "border-slate-200/90 bg-white shadow-xs hover:border-slate-300",
  };

  const iconStyles = {
    navy: "bg-[#0A1128] text-white",
    teal: "bg-teal-700 text-white",
    gold: "bg-[#0A1128] text-[#D4AF37]",
    slate: "bg-slate-100 text-slate-700",
  };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-5 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md ${variantStyles[variant]}`}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {title}
        </p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-2xs ${iconStyles[variant]}`}>
          <Icon size={18} />
        </span>
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-2">
        <h3 className="text-2xl font-extrabold tracking-tight text-[#0A1128]">
          {value}
        </h3>
        {badge && (
          <span className="rounded-full bg-teal-50 border border-teal-200/70 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
            {badge}
          </span>
        )}
      </div>

      {subtitle && (
        <p className="mt-1.5 text-xs font-medium text-slate-500">
          {subtitle}
        </p>
      )}
    </div>
  );
}
