"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Share2 } from "lucide-react";
import { useTripistry } from "@/context/TripistryProvider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function EarnerLoginPage() {
  const router = useRouter();
  const { refreshSession } = useTripistry();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/earner/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Invalid email or password.");
        return;
      }
      await refreshSession();
      router.push("/earner-dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-[#FAF9F5] py-16 px-4">
      <div className="mx-auto max-w-md rounded-2xl border border-[#E8E7E2] bg-white p-6 sm:p-8 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#EAF4FB] text-[#056CB9]">
            <Share2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#171717]">Earner Sign In</h1>
          <p className="mt-1 text-sm text-[#666666]">
            Access your affiliate links, referrals, and commission dashboard.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <Input
            label="Email Address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="earner@example.com"
          />
          <Input
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
          />

          <Button type="submit" variant="primary" size="lg" fullWidth disabled={loading}>
            {loading ? "Signing in..." : "Sign In to Earner Dashboard"}
            {!loading && <ArrowRight className="h-4 w-4" />}
          </Button>
        </form>

        <div className="mt-6 border-t border-[#E8E7E2] pt-4 text-center text-xs text-[#666666]">
          Don&apos;t have an Earner account?{" "}
          <Link href="/become-an-earner" className="font-semibold text-[#056CB9] hover:underline">
            Become an Earner
          </Link>
        </div>
      </div>
    </div>
  );
}
