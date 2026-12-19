import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type BadgeTone = "neutral" | "blue" | "success" | "sand" | "danger";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-[#FAF9F5] text-[#666666] border-[#E8E7E2]",
  blue: "bg-[#EAF4FB] text-[#056CB9] border-[#056CB9]/15",
  success: "bg-[#23865A]/10 text-[#23865A] border-[#23865A]/20",
  sand: "bg-white/95 text-[#171717] border-[#E8E7E2]",
  danger: "bg-[#D64545]/10 text-[#D64545] border-[#D64545]/20",
};

interface BadgeProps {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}

export function Badge({ tone = "neutral", className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[12px] font-medium tracking-tight",
        toneClasses[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
