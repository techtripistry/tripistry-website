"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface MultiSelectDropdownProps {
  label: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  helperText?: string;
}

export function MultiSelectDropdown({
  label,
  options,
  selected,
  onChange,
  placeholder = "Select options...",
  helperText,
}: MultiSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  // Merge predefined options with any previously saved custom values
  const allOptions = useMemo(() => {
    const set = new Set<string>(options);
    for (const s of selected) set.add(s);
    return Array.from(set);
  }, [options, selected]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allOptions;
    return allOptions.filter((opt) => opt.toLowerCase().includes(q));
  }, [allOptions, query]);

  function toggleOption(opt: string) {
    if (selected.includes(opt)) {
      onChange(selected.filter((item) => item !== opt));
    } else {
      onChange([...selected, opt]);
    }
  }

  return (
    <div className="space-y-2">
      <label className="block text-[13px] font-semibold text-[#171717]">
        {label}
      </label>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              "flex min-h-11 w-full items-center justify-between gap-2 rounded-[10px] border border-[#E8E7E2] bg-white px-3.5 py-2 text-left text-[14px] transition-colors hover:border-[#056CB9]/50 focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15 cursor-pointer",
              selected.length === 0 ? "text-[#929292]" : "text-[#171717]"
            )}
          >
            <span className="truncate">
              {selected.length === 0
                ? placeholder
                : `${selected.length} selected (${selected.slice(0, 2).join(", ")}${
                    selected.length > 2 ? "..." : ""
                  })`}
            </span>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-[#666666] transition-transform",
                open && "rotate-180 text-[#056CB9]"
              )}
            />
          </button>
        </PopoverTrigger>

        <PopoverContent
          align="start"
          className="w-[var(--radix-popover-trigger-width)] min-w-[260px] p-2.5 space-y-2"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#929292]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search options..."
              className="h-9 w-full rounded-[8px] border border-[#E8E7E2] bg-[#FAF9F5] pr-3 pl-8 text-[13px] text-[#171717] placeholder:text-[#929292] focus:border-[#056CB9] focus:outline-none"
            />
          </div>

          <div className="max-h-56 overflow-y-auto space-y-0.5 pr-0.5">
            {filteredOptions.length === 0 ? (
              <p className="py-4 text-center text-[12px] text-[#666666]">
                No matching options found.
              </p>
            ) : (
              filteredOptions.map((opt) => {
                const checked = selected.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleOption(opt)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-[13px] transition-colors cursor-pointer",
                      checked
                        ? "bg-[#EAF4FB] font-semibold text-[#056CB9]"
                        : "text-[#171717] hover:bg-[#FAF9F5]"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border",
                        checked
                          ? "border-[#056CB9] bg-[#056CB9] text-white"
                          : "border-[#D1D0CA] bg-white"
                      )}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <span className="truncate">{opt}</span>
                  </button>
                );
              })
            )}
          </div>

          {selected.length > 0 && (
            <div className="flex items-center justify-between border-t border-[#E8E7E2] pt-2 text-[11px]">
              <span className="text-[#666666]">
                {selected.length} option(s) selected
              </span>
              <button
                type="button"
                onClick={() => onChange([])}
                className="font-semibold text-[#D64545] hover:underline cursor-pointer"
              >
                Clear all
              </button>
            </div>
          )}
        </PopoverContent>
      </Popover>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {selected.map((opt) => (
            <span
              key={opt}
              className="inline-flex items-center gap-1 rounded-full border border-[#056CB9]/25 bg-[#EAF4FB] px-2.5 py-1 text-[12px] font-medium text-[#056CB9]"
            >
              <span>{opt}</span>
              <button
                type="button"
                onClick={() => toggleOption(opt)}
                aria-label={`Remove ${opt}`}
                className="rounded-full p-0.5 hover:bg-[#056CB9]/15 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {helperText && (
        <p className="text-[11px] text-[#666666]">{helperText}</p>
      )}
    </div>
  );
}
