import { NextResponse, type NextRequest } from "next/server";
import { getRedirectForPath } from "@/lib/cms/queries";

const redirectCache = new Map<
  string,
  { toPath: string | null; statusCode: 301 | 302; expiresAt: number }
>();

const CACHE_TTL_MS = 60_000;

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (
    !process.env.DATABASE_URL ||
    !process.env.PAYLOAD_SECRET ||
    pathname === "/" ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/r/") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/images") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Fallback tracking when someone opens a listing URL directly with ?aff=CODE or ?ref=TRP-XXXXX
  const affCode = searchParams.get("aff")?.trim();
  const refCode = searchParams.get("ref")?.trim();
  const srcParam = searchParams.get("src")?.trim() || searchParams.get("utm_source")?.trim();
  const listingMatch = pathname.match(/^\/(stays|experiences|rentals|store)\/([^/]+)\/?$/);
  if (listingMatch && (affCode || (refCode && /^TRP-/i.test(refCode)))) {
    const code = affCode || refCode!;
    const redirectUrl = new URL(`/r/${encodeURIComponent(code)}`, request.url);
    redirectUrl.searchParams.set("listing", listingMatch[2]);
    if (srcParam) redirectUrl.searchParams.set("src", srcParam);
    return NextResponse.redirect(redirectUrl, 302);
  }

  const now = Date.now();
  const cached = redirectCache.get(pathname);
  if (cached && cached.expiresAt > now) {
    if (cached.toPath) {
      return NextResponse.redirect(
        new URL(cached.toPath, request.url),
        cached.statusCode
      );
    }
    return NextResponse.next();
  }

  const match = await getRedirectForPath(pathname);
  redirectCache.set(pathname, {
    toPath: match?.toPath ?? null,
    statusCode: match?.statusCode ?? 301,
    expiresAt: now + CACHE_TTL_MS,
  });

  if (match?.toPath) {
    return NextResponse.redirect(
      new URL(match.toPath, request.url),
      match.statusCode
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|admin|_next/static|_next/image|favicon.ico|images/).*)"],
};
