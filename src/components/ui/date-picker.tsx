"use client";

import * as React from "react";
import { format, isValid, parse, startOfDay } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface DatePickerProps {
  value: string;
  onChange: (isoDate: string) => void;
  label?: string;
  labelClassName?: string;
  id?: string;
  placeholder?: string;
  minDate?: Date;
  displayFormat?: string;
  className?: string;
}

function parseIsoDate(value: string): Date | undefined {
  if (!value) return undefined;
  const parsed = parse(value, "yyyy-MM-dd", new Date());
  return isValid(parsed) ? parsed : undefined;
}

export function DatePicker({
  value,
  onChange,
  label,
  labelClassName,
  id,
  placeholder = "Select date",
  minDate,
  displayFormat = "dd MMM yyyy",
  className,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const selected = parseIsoDate(value);
  const normalizedMin = minDate ? startOfDay(minDate) : undefined;

  function handleSelect(day: Date | undefined) {
    if (!day) return;
    onChange(format(day, "yyyy-MM-dd"));
    setOpen(false);
  }

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className={cn(
            "block text-[13px] font-medium text-[#171717]",
            labelClassName
          )}
        >
          {label}
        </label>
      )}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            aria-label={label ? `${label}: ${selected ? format(selected, displayFormat) : placeholder}` : placeholder}
            className={cn(
              "flex h-12 w-full items-center gap-2.5 rounded-[8px] border border-[#E8E7E2] bg-white px-3.5 text-left text-[14px] transition-colors duration-150 hover:border-[#056CB9]/50 focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15 cursor-pointer",
              selected ? "text-[#171717]" : "text-[#929292]",
              open && "border-[#056CB9] ring-2 ring-[#056CB9]/15",
              className
            )}
          >
            <CalendarIcon className="h-4 w-4 shrink-0 text-[#056CB9]" />
            <span className="truncate font-medium">
              {selected ? format(selected, displayFormat) : placeholder}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="max-w-[calc(100vw-2rem)]">
          <Calendar
            mode="single"
            selected={selected}
            defaultMonth={selected || normalizedMin || new Date()}
            onSelect={handleSelect}
            disabled={normalizedMin ? { before: normalizedMin } : undefined}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
