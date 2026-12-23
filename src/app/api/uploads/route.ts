import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/host-auth";

const IMAGE_TYPES = new Map<string, string>([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

const VIDEO_TYPES = new Map<string, string>([
  ["video/mp4", ".mp4"],
  ["video/webm", ".webm"],
  ["video/quicktime", ".mov"],
]);

const DOC_TYPES = new Map<string, string>([
  ["application/pdf", ".pdf"],
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB
const MAX_DOC_BYTES = 8 * 1024 * 1024; // 8 MB

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session || (session.role !== "HOST" && session.role !== "ADMIN")) {
    return NextResponse.json(
      { error: "Please sign in as a host or admin to upload files." },
      { status: 401 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form data." },
      { status: 400 }
    );
  }

  const rawKind = formData.get("kind");
  const customTitle = String(formData.get("title") || "").trim();
  const kind: "image" | "video" | "document" =
    rawKind === "document"
      ? "document"
      : rawKind === "video"
      ? "video"
      : "image";

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  }

  const allowedMap =
    kind === "document"
      ? DOC_TYPES
      : kind === "video"
      ? VIDEO_TYPES
      : IMAGE_TYPES;
  const ext = allowedMap.get(file.type);
  if (!ext) {
    return NextResponse.json(
      {
        error:
          kind === "document"
            ? "Supporting documents must be PDF, JPG, PNG, or WebP."
            : kind === "video"
            ? "Property videos must be MP4, WebM, or MOV."
            : "Property images must be JPG, PNG, or WebP.",
      },
      { status: 400 }
    );
  }

  const maxSizeBytes =
    kind === "document"
      ? MAX_DOC_BYTES
      : kind === "video"
      ? MAX_VIDEO_BYTES
      : MAX_IMAGE_BYTES;

  if (file.size > maxSizeBytes) {
    return NextResponse.json(
      {
        error:
          kind === "document"
            ? "Document file size must be 8 MB or smaller."
            : kind === "video"
            ? "Video file size must be 50 MB or smaller."
            : "Image file size must be 10 MB or smaller.",
      },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  if (kind === "document") {
    // Prefix with userId hash so ownership is verified on authenticated download
    const ownerTag = crypto
      .createHash("sha256")
      .update(session.userId)
      .digest("hex")
      .slice(0, 12);
    const fileName = `${ownerTag}-${Date.now()}-${crypto
      .randomBytes(6)
      .toString("hex")}${ext}`;
    const folder = path.join(process.cwd(), "storage", "host-docs");
    await fs.mkdir(folder, { recursive: true });
    await fs.writeFile(path.join(folder, fileName), buffer);

    return NextResponse.json({
      url: `/api/uploads/doc/${fileName}`,
      title: customTitle || file.name,
      name: file.name,
      type: file.type,
      size: file.size,
    });
  }

  const fileName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  const folder = path.join(process.cwd(), "public", "uploads", "host-listings");
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, fileName), buffer);

  return NextResponse.json({
    url: `/uploads/host-listings/${fileName}`,
    title: customTitle || file.name,
    name: file.name,
    type: file.type,
    size: file.size,
  });
}
