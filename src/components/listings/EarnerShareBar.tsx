"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, Link2, Lock, Share2 } from "lucide-react";
import { useTripistry } from "@/context/TripistryProvider";
import { Button } from "@/components/ui/Button";

interface EarnerShareBarProps {
  listingType: "stay" | "experience" | "rental" | "store";
  listingSlug: string;
  listingTitle: string;
}

export function EarnerShareBar({
  listingType,
  listingSlug,
  listingTitle,
}: EarnerShareBarProps) {
  const { hydrated, user } = useTripistry();
  const [statusLoading, setStatusLoading] = useState(false);
  const [earnerStatus, setEarnerStatus] = useState<string | null>(null);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [shortUrl, setShortUrl] = useState<string | null>(null);
  const [copying, setCopying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEarner = hydrated && user.signedIn && user.role === "EARNER";

  useEffect(() => {
    if (!isEarner) return;
    let active = true;
    setStatusLoading(true);
    setError(null);

    Promise.all([
      fetch("/api/earner/me", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
      fetch("/api/earner/links", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
    ])
      .then(([meData, linksData]) => {
        if (!active) return;
        if (meData?.profile) {
          setEarnerStatus(meData.profile.status);
          setReferralCode(meData.profile.referralCode);
        }
        if (Array.isArray(linksData?.links)) {
          const match = linksData.links.find(
            (l: { listingSlug: string; shortUrl: string | null }) =>
              l.listingSlug === listingSlug
          );
          if (match?.shortUrl) {
            setShortUrl(match.shortUrl);
          }
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setStatusLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isEarner, listingSlug]);

  if (!isEarner) return null;

  async function ensureAndCopyLink(shareWhatsApp = false) {
    setError(null);
    setCopying(true);
    try {
      let targetUrl = shortUrl;
      if (!targetUrl) {
        const res = await fetch("/api/earner/links", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            listingType,
            listingSlug,
          }),
        });
        const data = (await res.json()) as {
          error?: string;
          link?: { shortUrl?: string };
        };
        if (!res.ok || !data.link?.shortUrl) {
          setError(data.error || "Unable to generate referral link.");
          return;
        }
        targetUrl = data.link.shortUrl;
        setShortUrl(targetUrl);
      }

      if (shareWhatsApp) {
        const waUrl = targetUrl.includes("?") ? `${targetUrl}&src=whatsapp` : `${targetUrl}?src=whatsapp`;
        const msg = `Check out ${listingTitle} on Tripistry Goa: ${waUrl}`;
        window.open(
          `https://wa.me/?text=${encodeURIComponent(msg)}`,
          "_blank",
          "noopener,noreferrer"
        );
      } else {
        await navigator.clipboard.writeText(targetUrl).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      setError("Network error generating referral link.");
    } finally {
      setCopying(false);
    }
  }

  const isApproved = earnerStatus === "approved";

  return (
    <div className="mt-5 rounded-[14px] border border-[#056CB9]/25 bg-[#EAF4FB]/70 p-4 sm:px-5 sm:py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#056CB9] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
              <Share2 className="h-3 w-3" />
              Earner Affiliate
            </span>
            {referralCode && (
              <span className="font-mono text-[12px] font-semibold text-[#056CB9]">
                {referralCode}
              </span>
            )}
          </div>
          <p className="text-[13px] text-[#171717] font-medium truncate">
            {isApproved
              ? `Share "${listingTitle}" and earn commission on every confirmed booking.`
              : statusLoading
                ? "Checking your Earner affiliate status..."
                : "Your Earner account is pending Admin approval. Link copying unlocks once approved."}
          </p>
          {shortUrl && (
            <p className="font-mono text-[12px] text-[#056CB9] truncate">
              {shortUrl}
            </p>
          )}
          {error && <p className="text-[12px] font-medium text-[#D64545]">{error}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isApproved ? (
            <>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={copying}
                onClick={() => void ensureAndCopyLink(false)}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    {copying ? "Generating..." : "Copy Referral Link"}
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={copying}
                onClick={() => void ensureAndCopyLink(true)}
              >
                <Link2 className="h-4 w-4 text-[#056CB9]" />
                WhatsApp
              </Button>
            </>
          ) : (
            !statusLoading && (
              <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E8E7E2] bg-white px-3 py-1.5 text-[12px] font-medium text-[#666666]">
                <Lock className="h-3.5 w-3.5" />
                Approval Required
              </span>
            )
          )}
          <Link
            href="/earner-dashboard"
            className="text-[12px] font-semibold text-[#056CB9] hover:underline px-1.5"
          >
            Dashboard →
          </Link>
        </div>
      </div>
    </div>
  );
}
