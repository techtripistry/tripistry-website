"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface CountryOption {
  code: string;
  name: string;
  short: string;
}

const COUNTRIES: CountryOption[] = [
  { code: "+91", name: "India", short: "IN" },
  { code: "+971", name: "United Arab Emirates", short: "AE" },
  { code: "+44", name: "United Kingdom", short: "UK" },
  { code: "+1", name: "United States / Canada", short: "US" },
  { code: "+65", name: "Singapore", short: "SG" },
  { code: "+61", name: "Australia", short: "AU" },
  { code: "+49", name: "Germany", short: "DE" },
  { code: "+33", name: "France", short: "FR" },
  { code: "+31", name: "Netherlands", short: "NL" },
  { code: "+41", name: "Switzerland", short: "CH" },
  { code: "+81", name: "Japan", short: "JP" },
  { code: "+974", name: "Qatar", short: "QA" },
  { code: "+966", name: "Saudi Arabia", short: "SA" },
  { code: "+968", name: "Oman", short: "OM" },
  { code: "+66", name: "Thailand", short: "TH" },
  { code: "+60", name: "Malaysia", short: "MY" },
  { code: "+64", name: "New Zealand", short: "NZ" },
  { code: "+94", name: "Sri Lanka", short: "LK" },
  { code: "+977", name: "Nepal", short: "NP" },
  { code: "+39", name: "Italy", short: "IT" },
  { code: "+34", name: "Spain", short: "ES" },
  { code: "+351", name: "Portugal", short: "PT" },
];

function parseInitialPhone(raw: string): { code: string; local: string } {
  const trimmed = raw.trim();
  const matched = COUNTRIES.find((c) => trimmed.startsWith(c.code));
  if (matched) {
    return {
      code: matched.code,
      local: trimmed.slice(matched.code.length).trim(),
    };
  }
  return { code: "+91", local: trimmed };
}

export function PhoneWithCountryCodeInput({
  label = "Mobile Number *",
  value,
  onChange,
  placeholder = "98220 11223",
  required = true,
}: {
  label?: string;
  value: string;
  onChange: (fullPhone: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  const parsed = useMemo(() => parseInitialPhone(value), [value]);
  const [countryCode, setCountryCode] = useState(parsed.code);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const activeCountry =
    COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.includes(q) ||
        c.short.toLowerCase().includes(q)
    );
  }, [search]);

  function handleCountrySelect(code: string) {
    setCountryCode(code);
    setOpen(false);
    setSearch("");
    const localDigits = parsed.local.replace(/^\+\d+\s*/, "");
    onChange(localDigits ? `${code} ${localDigits}` : "");
  }

  function handleLocalChange(nextLocal: string) {
    const cleaned = nextLocal.replace(/[^\d\s-]/g, "");
    onChange(cleaned ? `${countryCode} ${cleaned}` : "");
  }

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label className="block text-[13px] font-medium text-[#171717]">
          {label}
        </label>
      )}
      <div className="flex gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Select country code"
              className="flex h-12 shrink-0 items-center gap-1.5 rounded-[8px] border border-[#E8E7E2] bg-white px-3 text-[14px] font-semibold text-[#171717] transition-colors hover:border-[#056CB9]/50 focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15 cursor-pointer"
            >
              <span className="text-[11px] font-bold text-[#056CB9]">
                {activeCountry.short}
              </span>
              <span>{activeCountry.code}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#666666]" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64 p-2 space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#929292]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country or +code..."
                className="h-9 w-full rounded-[8px] border border-[#E8E7E2] bg-[#FAF9F5] pr-2.5 pl-8 text-[13px] text-[#171717] focus:border-[#056CB9] focus:outline-none"
              />
            </div>
            <div className="max-h-52 overflow-y-auto space-y-0.5">
              {filtered.length === 0 ? (
                <p className="py-3 text-center text-[12px] text-[#666666]">
                  No country found
                </p>
              ) : (
                filtered.map((c) => (
                  <button
                    key={`${c.short}-${c.code}`}
                    type="button"
                    onClick={() => handleCountrySelect(c.code)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-[8px] px-2.5 py-2 text-left text-[13px] transition-colors cursor-pointer",
                      c.code === countryCode
                        ? "bg-[#EAF4FB] font-semibold text-[#056CB9]"
                        : "text-[#171717] hover:bg-[#FAF9F5]"
                    )}
                  >
                    <span className="truncate">
                      <span className="mr-1.5 text-[11px] font-bold text-[#666666]">
                        {c.short}
                      </span>
                      {c.name}
                    </span>
                    <span className="flex items-center gap-1 shrink-0 font-semibold">
                      {c.code}
                      {c.code === countryCode && <Check className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                ))
              )}
            </div>
          </PopoverContent>
        </Popover>

        <input
          type="tel"
          value={parsed.local}
          onChange={(e) => handleLocalChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          className="h-12 w-full rounded-[8px] border border-[#E8E7E2] bg-white px-3.5 text-[15px] text-[#171717] placeholder:text-[#929292] transition-colors duration-150 focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15"
        />
      </div>
    </div>
  );
}
