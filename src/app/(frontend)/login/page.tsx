"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { useTripistry } from "@/context/TripistryProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function LoginPage() {
  const router = useRouter();
  const { refreshSession } = useTripistry();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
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
      if (String(data.user?.role || "").toUpperCase() === "HOST") {
        router.push("/host-dashboard");
      } else if (String(data.user?.role || "").toUpperCase() === "ADMIN") {
        router.push("/admin-portal");
      } else {
        router.push("/account");
      }
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="py-12 md:py-16 bg-[#FAF9F5]">
      <div className="tripistry-container max-w-lg space-y-6">
        {/* Top Role Switcher */}
        <div className="grid grid-cols-2 gap-2.5 rounded-[14px] border border-[#E8E7E2] bg-white p-1.5 shadow-xs">
          <Link
            href="/signup"
            className="rounded-[10px] px-3 py-2.5 text-center text-[#171717] transition-colors hover:bg-[#EAF4FB]/60"
          >
            <p className="text-[13px] font-bold">Sign Up as a Customer</p>
            <p className="text-[11px] text-[#666666]">For new customers</p>
          </Link>
          <div className="rounded-[10px] bg-[#056CB9] px-3 py-2.5 text-center text-white">
            <p className="text-[13px] font-bold">Login as a Customer</p>
            <p className="text-[11px] text-white/85">Already have an account</p>
          </div>
        </div>

        <div className="rounded-[18px] border border-[#E8E7E2] bg-white p-7 sm:p-8 shadow-[0_10px_28px_rgba(0,0,0,0.05)] space-y-6">
          <div className="text-center space-y-2">
            <Image
              src="/images/logo.png"
              alt="Tripistry Private Limited"
              width={160}
              height={50}
              className="mx-auto h-10 w-auto object-contain"
            />
            <div className="pt-1">
              <Badge tone="blue">Existing Customer Login</Badge>
            </div>
            <h1 className="text-[26px] font-bold text-[#171717]">
              Login as a Customer
            </h1>
            <p className="text-[14px] text-[#666666]">
              For existing customers who already have an account to view
              bookings, saved stays, and profile details.
            </p>
          </div>

          {error && (
            <div className="rounded-[8px] border border-[#D64545]/30 bg-[#D64545]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#D64545]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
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
              <Link
                href="/host-login"
                className="text-[12px] font-semibold text-[#056CB9] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={loading}
            >
              <LogIn className="h-4 w-4" />
              {loading ? "Signing In..." : "Login as a Customer"}
            </Button>
          </form>

          <div className="space-y-4 border-t border-[#E8E7E2] pt-4 text-center text-[13px] text-[#666666]">
            <p>
              New here?{" "}
              <Link
                href="/signup"
                className="font-semibold text-[#056CB9] hover:underline"
              >
                Create an account.
              </Link>
            </p>

            <div className="space-y-2 border-t border-[#E8E7E2]/70 pt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
                Partner &amp; Admin Portals
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Link
                  href="/host-login"
                  className="inline-flex items-center justify-center rounded-[8px] border border-[#E8E7E2] bg-[#FAF9F5] px-3 py-1.5 text-[12px] font-semibold text-[#171717] transition-colors hover:border-[#056CB9]/40 hover:bg-[#EAF4FB] hover:text-[#056CB9]"
                >
                  Host Login
                </Link>
                <Link
                  href="/earner-login"
                  className="inline-flex items-center justify-center rounded-[8px] border border-[#E8E7E2] bg-[#FAF9F5] px-3 py-1.5 text-[12px] font-semibold text-[#171717] transition-colors hover:border-[#056CB9]/40 hover:bg-[#EAF4FB] hover:text-[#056CB9]"
                >
                  Earner Login
                </Link>
                <Link
                  href="/become-an-earner"
                  className="inline-flex items-center justify-center rounded-[8px] border border-[#056CB9]/30 bg-[#EAF4FB] px-3 py-1.5 text-[12px] font-semibold text-[#056CB9] transition-colors hover:bg-[#056CB9] hover:text-white"
                >
                  Become an Earner
                </Link>
                <Link
                  href="/admin-portal/login"
                  className="inline-flex items-center justify-center rounded-[8px] border border-[#E8E7E2] bg-[#FAF9F5] px-3 py-1.5 text-[12px] font-semibold text-[#171717] transition-colors hover:border-[#056CB9]/40 hover:bg-[#EAF4FB] hover:text-[#056CB9]"
                >
                  Admin Portal Login
                </Link>
                <Link
                  href="/admin"
                  className="inline-flex items-center justify-center rounded-[8px] border border-[#E8E7E2] bg-[#FAF9F5] px-3 py-1.5 text-[12px] font-semibold text-[#171717] transition-colors hover:border-[#056CB9]/40 hover:bg-[#EAF4FB] hover:text-[#056CB9]"
                >
                  CMS Login
                </Link>
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-[#666666]">
              By signing in, you agree to our{" "}
              <Link href="/terms" className="text-[#056CB9] hover:underline">
                Terms &amp; Conditions
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy-policy"
                className="text-[#056CB9] hover:underline"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
