"use client";

import {
  useState,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({
  label,
  error,
  hint,
  id,
  type,
  className,
  ...props
}: InputProps) {
  const inputId = id || props.name;
  const isPassword = type === "password";
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-[13px] font-medium text-[#171717]"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          type={isPassword && showPassword ? "text" : type}
          className={cn(
            "h-12 w-full rounded-[8px] border border-[#E8E7E2] bg-white px-3.5 text-[15px] text-[#171717] placeholder:text-[#929292] transition-colors duration-150 focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15 disabled:bg-[#FAF9F5] disabled:text-[#929292]",
            isPassword && "pr-11",
            error &&
              "border-[#D64545] focus:border-[#D64545] focus:ring-[#D64545]/15",
            className
          )}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            title={showPassword ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[6px] text-[#666666] transition-colors hover:bg-[#FAF9F5] hover:text-[#056CB9] cursor-pointer"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        )}
      </div>
      {error && <p className="text-[12px] font-medium text-[#D64545]">{error}</p>}
      {!error && hint && <p className="text-[12px] text-[#666666]">{hint}</p>}
    </div>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export function Select({
  label,
  error,
  id,
  className,
  children,
  ...props
}: SelectProps) {
  const selectId = id || props.name;
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className="block text-[13px] font-medium text-[#171717]"
        >
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={cn(
          "h-12 w-full rounded-[8px] border border-[#E8E7E2] bg-white px-3.5 text-[15px] text-[#171717] transition-colors duration-150 focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15",
          error && "border-[#D64545]",
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-[12px] font-medium text-[#D64545]">{error}</p>}
    </div>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export function Textarea({
  label,
  error,
  id,
  className,
  ...props
}: TextareaProps) {
  const textareaId = id || props.name;
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={textareaId}
          className="block text-[13px] font-medium text-[#171717]"
        >
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={4}
        className={cn(
          "w-full rounded-[8px] border border-[#E8E7E2] bg-white p-3.5 text-[15px] text-[#171717] placeholder:text-[#929292] transition-colors duration-150 focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15",
          error && "border-[#D64545]",
          className
        )}
        {...props}
      />
      {error && <p className="text-[12px] font-medium text-[#D64545]">{error}</p>}
    </div>
  );
}
