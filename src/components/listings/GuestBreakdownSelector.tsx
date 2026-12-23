"use client";

import { Minus, Plus } from "lucide-react";
import type { GuestBreakdown } from "@/types";
import { MAX_INFANTS, normalizeGuestBreakdown } from "@/lib/pricing";
import { cn } from "@/lib/utils";

interface GuestBreakdownSelectorProps {
  value: GuestBreakdown;
  onChange: (next: GuestBreakdown) => void;
  maxPayingGuests?: number;
  maxInfants?: number;
  compact?: boolean;
  className?: string;
}

export function GuestBreakdownSelector({
  value,
  onChange,
  maxPayingGuests = 16,
  maxInfants = MAX_INFANTS,
  compact = false,
  className,
}: GuestBreakdownSelectorProps) {
  const normalized = normalizeGuestBreakdown(value, maxPayingGuests);
  const payingCount = normalized.adults + normalized.children;

  function updateField(field: keyof GuestBreakdown, delta: number) {
    const next = {
      ...normalized,
      [field]: normalized[field] + delta,
    };
    onChange(normalizeGuestBreakdown(next, maxPayingGuests));
  }

  const rows: Array<{
    key: keyof GuestBreakdown;
    label: string;
    subtitle: string;
    count: number;
    canDecrease: boolean;
    canIncrease: boolean;
  }> = [
    {
      key: "adults",
      label: "Adults",
      subtitle: "Age 13+",
      count: normalized.adults,
      canDecrease: normalized.adults > 1,
      canIncrease: payingCount < maxPayingGuests,
    },
    {
      key: "children",
      label: "Children",
      subtitle: "Ages 2–12",
      count: normalized.children,
      canDecrease: normalized.children > 0,
      canIncrease: payingCount < maxPayingGuests,
    },
    {
      key: "infants",
      label: "Infants",
      subtitle: "Under 2 · Free",
      count: normalized.infants,
      canDecrease: normalized.infants > 0,
      canIncrease: normalized.infants < maxInfants,
    },
  ];

  return (
    <div
      className={cn(
        "rounded-[12px] border border-[#E8E7E2] bg-white divide-y divide-[#E8E7E2]",
        compact ? "px-3.5 py-1" : "px-4 py-1.5",
        className
      )}
    >
      {rows.map((row) => (
        <div
          key={row.key}
          className={cn(
            "flex items-center justify-between gap-3",
            compact ? "py-2.5" : "py-3.5"
          )}
        >
          <div className="min-w-0">
            <div
              className={cn(
                "font-semibold text-[#171717]",
                compact ? "text-[13px]" : "text-[14px]"
              )}
            >
              {row.label}
            </div>
            <div
              className={cn(
                "text-[#666666]",
                compact ? "text-[11px]" : "text-[12px]"
              )}
            >
              {row.subtitle}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={!row.canDecrease}
              onClick={() => updateField(row.key, -1)}
              aria-label={`Decrease ${row.label.toLowerCase()}`}
              className={cn(
                "flex items-center justify-center rounded-full border transition-all duration-150",
                compact ? "h-7 w-7" : "h-8 w-8",
                row.canDecrease
                  ? "border-[#D6D4CC] bg-[#FAF9F5] text-[#171717] hover:border-[#056CB9] hover:text-[#056CB9] active:scale-95 cursor-pointer"
                  : "border-[#E8E7E2] bg-[#FAF9F5]/60 text-[#C2C0B8] cursor-not-allowed"
              )}
            >
              <Minus className="h-3.5 w-3.5" />
            </button>

            <span
              className={cn(
                "w-5 text-center font-semibold text-[#171717] tabular-nums",
                compact ? "text-[13px]" : "text-[15px]"
              )}
            >
              {row.count}
            </span>

            <button
              type="button"
              disabled={!row.canIncrease}
              onClick={() => updateField(row.key, 1)}
              aria-label={`Increase ${row.label.toLowerCase()}`}
              className={cn(
                "flex items-center justify-center rounded-full border transition-all duration-150",
                compact ? "h-7 w-7" : "h-8 w-8",
                row.canIncrease
                  ? "border-[#D6D4CC] bg-[#FAF9F5] text-[#171717] hover:border-[#056CB9] hover:text-[#056CB9] active:scale-95 cursor-pointer"
                  : "border-[#E8E7E2] bg-[#FAF9F5]/60 text-[#C2C0B8] cursor-not-allowed"
              )}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
