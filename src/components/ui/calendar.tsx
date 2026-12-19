"use client";

import * as React from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
} from "lucide-react";
import { DayPicker, type DayPickerProps } from "react-day-picker";
import { cn } from "@/lib/utils";

export type CalendarProps = DayPickerProps;

export function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("p-3.5", className)}
      classNames={{
        months: "flex flex-col sm:flex-row gap-4 relative",
        month: "space-y-3",
        month_caption: "flex justify-center pt-0.5 relative items-center h-8",
        caption_label: "text-[14px] font-semibold text-[#171717]",
        nav: "flex items-center justify-between absolute inset-x-0 top-0.5 z-10 px-1",
        button_previous:
          "inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#E8E7E2] bg-white text-[#666666] transition-colors hover:bg-[#EAF4FB] hover:text-[#056CB9] hover:border-[#056CB9]/30 cursor-pointer disabled:opacity-40",
        button_next:
          "inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#E8E7E2] bg-white text-[#666666] transition-colors hover:bg-[#EAF4FB] hover:text-[#056CB9] hover:border-[#056CB9]/30 cursor-pointer disabled:opacity-40",
        month_grid: "w-full border-collapse",
        weekdays: "flex",
        weekday:
          "text-[#929292] rounded-[6px] w-9 font-medium text-[12px] text-center py-1",
        weeks: "mt-1 space-y-1",
        week: "flex w-full",
        day: "h-9 w-9 p-0 text-center text-[13px] relative",
        day_button:
          "inline-flex h-9 w-9 items-center justify-center rounded-[8px] font-medium text-[#171717] transition-colors hover:bg-[#EAF4FB] hover:text-[#056CB9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#056CB9] cursor-pointer aria-selected:bg-[#056CB9] aria-selected:text-white aria-selected:hover:bg-[#034F88] aria-selected:hover:text-white",
        selected:
          "[&>button]:bg-[#056CB9] [&>button]:text-white [&>button]:hover:bg-[#034F88] [&>button]:hover:text-white",
        today:
          "[&>button]:bg-[#EAF4FB] [&>button]:text-[#056CB9] [&>button]:font-semibold",
        outside: "[&>button]:text-[#929292]/70",
        disabled:
          "[&>button]:text-[#929292]/45 [&>button]:cursor-not-allowed [&>button]:hover:bg-transparent",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: iconClass }) => {
          if (orientation === "left") {
            return <ChevronLeft className={cn("h-4 w-4", iconClass)} />;
          }
          if (orientation === "right") {
            return <ChevronRight className={cn("h-4 w-4", iconClass)} />;
          }
          if (orientation === "up") {
            return <ChevronUp className={cn("h-4 w-4", iconClass)} />;
          }
          return <ChevronDown className={cn("h-4 w-4", iconClass)} />;
        },
      }}
      {...props}
    />
  );
}
