import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { CMS_TAGS } from "@/lib/cms/tags";
import { withHostTransaction } from "@/lib/host-db";
import { requireSuperAdminSession } from "@/lib/host-auth";
import {
  sendHostListingApprovedEmail,
  sendHostListingRejectedEmail,
} from "@/lib/host-emails";

const decisionSchema = z
  .object({
    decision: z.enum(["approve", "reject"]),
    rejectionReason: z.string().trim().optional(),
  })
  .superRefine((val, ctx) => {
    if (
      val.decision === "reject" &&
      (!val.rejectionReason || val.rejectionReason.trim().length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["rejectionReason"],
        message:
          "Please provide a clear rejection reason (at least 5 characters) before rejecting.",
      });
    }
  });

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireSuperAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Only authorized Super Admin accounts can approve or reject listings." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid decision payload." },
      { status: 400 }
    );
  }

  const { decision, rejectionReason } = parsed.data;
  const nextStatus = decision === "approve" ? "approved" : "rejected";

  try {
    const updated = await withHostTransaction(async (client) => {
      const res = await client.query<{
        id: string;
        listing_type: "stay" | "experience" | "rental";
        title: string;
        slug: string;
        host_user_id: string;
        host_profile_id: string;
        host_name: string;
        host_email: string;
      }>(
        `SELECT l.id, l.listing_type, l.title, l.slug, l.host_user_id, l.host_profile_id,
                p.full_name AS host_name, p.email AS host_email
         FROM host_listings l
         JOIN host_profiles p ON p.id = l.host_profile_id
         WHERE l.id = $1
         LIMIT 1`,
        [id]
      );

      const row = res.rows[0];
      if (!row) {
        throw new Error("NOT_FOUND");
      }

      await client.query(
        `UPDATE host_listings
         SET status = $1,
             rejection_reason = $2,
             reviewed_by_email = $3,
             reviewed_at = NOW(),
             updated_at = NOW()
         WHERE id = $4`,
        [
          nextStatus,
          decision === "reject" ? rejectionReason?.trim() || null : null,
          session.email,
          id,
        ]
      );

      if (decision === "approve") {
        await client.query(
          `UPDATE host_profiles
           SET status = 'approved', updated_at = NOW()
           WHERE id = $1 AND status = 'pending_review'`,
          [row.host_profile_id]
        );
        await client.query(
          `UPDATE app_users
           SET account_status = 'approved', updated_at = NOW()
           WHERE id = $1 AND account_status = 'pending_review'`,
          [row.host_user_id]
        );
      }

      return row;
    });

    const tag =
      updated.listing_type === "stay"
        ? CMS_TAGS.stays
        : updated.listing_type === "rental"
        ? CMS_TAGS.rentals
        : CMS_TAGS.experiences;
    revalidateTag(tag, "max");
    revalidateTag(CMS_TAGS.hosts, "max");
    revalidatePath("/");
    revalidatePath("/stays");
    revalidatePath("/experiences");
    revalidatePath("/rentals");
    revalidatePath(`/stays/${updated.slug}`);
    revalidatePath(`/experiences/${updated.slug}`);
    revalidatePath(`/rentals/${updated.slug}`);

    const decisionStamp = String(Date.now());
    if (decision === "approve") {
      await sendHostListingApprovedEmail({
        listingId: updated.id,
        hostEmail: updated.host_email,
        hostName: updated.host_name,
        listingTitle: updated.title,
        listingType: updated.listing_type,
        slug: updated.slug,
        decisionStamp,
      });
    } else {
      await sendHostListingRejectedEmail({
        listingId: updated.id,
        hostEmail: updated.host_email,
        hostName: updated.host_name,
        listingTitle: updated.title,
        rejectionReason: rejectionReason!.trim(),
        decisionStamp,
      });
    }

    return NextResponse.json({
      ok: true,
      id: updated.id,
      status: nextStatus,
      rejectionReason: decision === "reject" ? rejectionReason!.trim() : null,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }
    console.error("Super Admin listing decision error:", err);
    return NextResponse.json(
      { error: "Unable to process listing decision." },
      { status: 500 }
    );
  }
}
