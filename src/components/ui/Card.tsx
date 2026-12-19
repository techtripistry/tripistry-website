import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface CardProps {
  className?: string;
  hoverable?: boolean;
  children: ReactNode;
}

export function Card({ className, hoverable = true, children }: CardProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[15px] border border-[#E8E7E2] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.05)]",
        hoverable &&
          "transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#056CB9]/30 hover:shadow-[0_10px_28px_rgba(5,108,185,0.08),0_4px_12px_rgba(0,0,0,0.05)]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-[10px] bg-[#E8E7E2]/70", className)}
    />
  );
}
