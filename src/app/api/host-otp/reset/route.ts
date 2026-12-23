import { NextResponse } from "next/server";
import {
  HOST_OTP_COOKIE,
  HOST_VERIFIED_COOKIE,
  cookieOptions,
} from "@/lib/otp";

export async function POST() {
  const res = NextResponse.json({ ok: true, reset: true });
  res.cookies.set(HOST_OTP_COOKIE, "", cookieOptions(0));
  res.cookies.set(HOST_VERIFIED_COOKIE, "", cookieOptions(0));
  return res;
}
