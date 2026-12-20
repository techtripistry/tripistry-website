"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTripistry } from "@/context/TripistryProvider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function LoginPage() {
  const router = useRouter();
  const { signInDemo } = useTripistry();
  const [email, setEmail] = useState("aarav.naik@tripistry.in");
  const [password, setPassword] = useState("demo-password");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    signInDemo({ email });
    router.push("/account");
  }

  return (
    <section className="py-14 md:py-20 bg-[#FAF9F5]">
      <div className="tripistry-container max-w-md">
        <div className="rounded-[18px] border border-[#E8E7E2] bg-white p-7 sm:p-8 shadow-[0_10px_28px_rgba(0,0,0,0.05)] space-y-6">
          <div className="text-center space-y-2">
            <Image
              src="/images/logo.png"
              alt="Tripistry Private Limited"
              width={160}
              height={50}
              className="mx-auto h-10 w-auto object-contain"
            />
            <h1 className="pt-2 text-[26px] font-bold text-[#171717]">
              Sign In to Tripistry
            </h1>
            <p className="text-[14px] text-[#666666]">
              Static preview session — access your saved Goa villas &amp;
              bookings in this browser.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button type="submit" variant="primary" size="lg" fullWidth>
              Sign In (Demo)
            </Button>
          </form>

          <p className="text-center text-[13px] text-[#666666]">
            New to Tripistry Goa?{" "}
            <Link
              href="/register"
              className="font-semibold text-[#056CB9] hover:underline"
            >
              Create a demo account
            </Link>
          </p>

          <p className="text-center text-[12px] text-[#666666]">
            <Link href="/privacy-policy" className="hover:text-[#056CB9] hover:underline">
              Privacy Policy
            </Link>
            {" · "}
            <Link href="/terms" className="hover:text-[#056CB9] hover:underline">
              Terms &amp; Conditions
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
