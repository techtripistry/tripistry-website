import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#056CB9] text-white hover:bg-[#034F88] active:bg-[#034F88] shadow-xs disabled:bg-[#056CB9]/45",
  secondary:
    "bg-[#FAF9F5] text-[#171717] border border-[#E8E7E2] hover:bg-[#EAF4FB] hover:border-[#056CB9]/30 disabled:opacity-50",
  outline:
    "bg-transparent text-[#056CB9] border border-[#056CB9] hover:bg-[#EAF4FB] disabled:opacity-50",
  ghost:
    "bg-transparent text-[#171717] hover:bg-[#FAF9F5] hover:text-[#056CB9] disabled:opacity-50",
  danger:
    "bg-[#D64545] text-white hover:bg-[#b83737] disabled:opacity-50",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-sm rounded-[8px]",
  md: "h-11 px-5 text-[15px] rounded-[8px]",
  lg: "h-12 px-6 text-[15px] rounded-[8px]",
};

export function buttonStyles({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
} = {}): string {
  return cn(
    "inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] disabled:active:scale-100 cursor-pointer disabled:cursor-not-allowed select-none whitespace-nowrap",
    variantClasses[variant],
    sizeClasses[size],
    fullWidth && "w-full",
    className
  );
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      suppressHydrationWarning
      className={buttonStyles({ variant, size, fullWidth, className })}
      {...props}
    >
      {children}
    </button>
  );
}
