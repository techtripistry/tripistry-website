import { NextResponse } from "next/server";
import { isCmsDatabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isCmsDatabaseConfigured();

  if (!configured) {
    return NextResponse.json(
      {
        status: "degraded",
        cms: "unconfigured",
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  }

  try {
    const { getPayloadClient } = await import("@/lib/cms/client");
    const payload = await getPayloadClient();
    await payload.find({
      collection: "regions",
      limit: 1,
      depth: 0,
      overrideAccess: false,
    });

    return NextResponse.json(
      {
        status: "ok",
        cms: "connected",
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        status: "error",
        cms: "unreachable",
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
