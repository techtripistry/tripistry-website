import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }

  const pool = await ensureHostSchema();
  const res = await pool.query<{
    id: string;
    event_key: string;
    type: string;
    title: string;
    message: string;
    link: string | null;
    is_read: boolean;
    created_at: Date;
  }>(
    `SELECT id, event_key, type, title, message, link, is_read, created_at
     FROM user_notifications
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 30`,
    [session.userId]
  );

  const notifications = res.rows.map((n) => ({
    id: n.id,
    eventKey: n.event_key,
    type: n.type,
    title: n.title,
    message: n.message,
    link: n.link || undefined,
    isRead: n.is_read,
    createdAt: n.created_at,
  }));

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  return NextResponse.json({ notifications, unreadCount });
}

const markSchema = z.object({
  id: z.string().uuid().optional(),
  markAll: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = markSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const pool = await ensureHostSchema();
  if (parsed.data.markAll) {
    await pool.query(
      "UPDATE user_notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE",
      [session.userId]
    );
  } else if (parsed.data.id) {
    await pool.query(
      "UPDATE user_notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2",
      [parsed.data.id, session.userId]
    );
  }

  return NextResponse.json({ ok: true });
}
