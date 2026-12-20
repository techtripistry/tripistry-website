import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { getServerEnv } from "@/lib/env";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get("secret");
  const rawPath = searchParams.get("path") || "/";
  const disable = searchParams.get("disable") === "true";

  const draft = await draftMode();

  if (disable) {
    draft.disable();
    redirect(rawPath.startsWith("/") ? rawPath : "/");
  }

  const env = getServerEnv();
  if (!env.PREVIEW_SECRET || secret !== env.PREVIEW_SECRET) {
    return new Response("Invalid preview token", { status: 401 });
  }

  // Only allow safe internal relative paths to prevent open redirects
  if (!rawPath.startsWith("/") || rawPath.startsWith("//")) {
    return new Response("Invalid preview path", { status: 400 });
  }

  draft.enable();
  redirect(rawPath);
}
