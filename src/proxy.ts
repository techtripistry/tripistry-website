import { NextResponse, type NextRequest } from "next/server";
import { getRedirectForPath } from "@/lib/cms/queries";

const redirectCache = new Map<
  string,
  { toPath: string | null; statusCode: 301 | 302; expiresAt: number }
>();

const CACHE_TTL_MS = 60_000;

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    !process.env.DATABASE_URL ||
    !process.env.PAYLOAD_SECRET ||
    pathname === "/" ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/images") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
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
