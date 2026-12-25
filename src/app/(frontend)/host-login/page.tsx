"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Lock, Mail } from "lucide-react";
import { useTripistry } from "@/context/TripistryProvider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";

export default function HostLoginPage() {
  const router = useRouter();
  const { refreshSession } = useTripistry();
  const [mode, setMode] = useState<"login" | "forgot" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("resetToken");
    if (!token) return;
    const rafId = window.requestAnimationFrame(() => {
      setResetToken(token);
      setMode("reset");
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const res = await fetch("/api/host/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid email or password.");
        return;
      }
      await refreshSession();
      router.push("/host-dashboard");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const res = await fetch("/api/host/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send reset link.");
        return;
      }
      setMessage(
        data.message ||
          "If an account exists for that email, a password reset link has been sent."
      );
    } catch {
      setError("Network error while requesting reset link.");
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/host/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: resetToken, password, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to update password.");
        return;
      }
      setMessage("Password updated successfully. You can now sign in.");
      setMode("login");
      setPassword("");
      setConfirmPassword("");
    } catch {
      setError("Network error while updating password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="py-14 md:py-20 bg-[#FAF9F5] min-h-[75vh]">
      <div className="tripistry-container max-w-md">
        <div className="rounded-[18px] border border-[#E8E7E2] bg-white p-7 sm:p-8 shadow-[0_10px_28px_rgba(0,0,0,0.05)] space-y-6">
          <div className="space-y-2">
            <Badge tone="blue">Tripistry Earners Club</Badge>
            <h1 className="text-[28px] font-bold tracking-tight text-[#171717]">
              {mode === "login"
                ? "Host Dashboard Sign In"
                : mode === "forgot"
                ? "Reset Host Password"
                : "Create New Password"}
            </h1>
            <p className="text-[14px] text-[#666666]">
              {mode === "login"
                ? "Sign in with your verified host email and password to manage your Goa properties and services."
                : mode === "forgot"
                ? "Enter your registered host email to receive a password reset link."
                : "Enter and confirm a strong new password for your host account."}
            </p>
          </div>

          {error && (
            <div className="rounded-[8px] border border-[#D64545]/30 bg-[#D64545]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#D64545]">
              {error}
            </div>
          )}
          {message && (
            <div className="rounded-[8px] border border-[#23865A]/30 bg-[#23865A]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#23865A]">
              {message}
            </div>
          )}

          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <Input
                label="Registered Host Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="host@example.com"
                required
              />
              <Input
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setMessage("");
                    setMode("forgot");
                  }}
                  className="text-[12px] font-semibold text-[#056CB9] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={loading}
              >
                <Lock className="h-4 w-4" />
                {loading ? "Signing In..." : "Sign In to Host Dashboard"}
              </Button>
            </form>
          )}

          {mode === "forgot" && (
            <form onSubmit={handleForgot} className="space-y-4">
              <Input
                label="Registered Host Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="host@example.com"
                required
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={loading}
              >
                <Mail className="h-4 w-4" />
                {loading ? "Sending Link..." : "Send Reset Link"}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setMessage("");
                  setMode("login");
                }}
                className="w-full text-center text-[13px] font-medium text-[#666666] hover:text-[#056CB9] cursor-pointer"
              >
                Back to Sign In
              </button>
            </form>
          )}

          {mode === "reset" && (
            <form onSubmit={handleReset} className="space-y-4">
              <Input
                label="New Password (min 8 chars)"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new password"
                required
              />
              <Input
                label="Confirm New Password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                required
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={loading}
              >
                <KeyRound className="h-4 w-4" />
                {loading ? "Updating..." : "Save New Password"}
              </Button>
            </form>
          )}

          <div className="border-t border-[#E8E7E2] pt-4 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#666666]">
            <span>New to Tripistry?</span>
            <Link
              href="/become-a-host"
              className="inline-flex items-center gap-1 font-semibold text-[#056CB9] hover:underline"
            >
              Register as a Host
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
