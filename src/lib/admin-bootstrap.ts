import crypto from "node:crypto";
import { getPayload } from "payload";
import config from "@payload-config";
import { ensureHostSchema } from "@/lib/host-db";
import { hashPassword } from "@/lib/host-auth";

export const PRIMARY_ADMIN_EMAIL = "admin@tripistry.in";

let bootstrapPromise: Promise<void> | null = null;

/**
 * Ensures the primary administrator (admin@tripistry.in) exists in both
 * app_users (role = 'ADMIN') and Payload cms_users (role = 'super_admin')
 * using ADMIN_INITIAL_PASSWORD from environment variables.
 */
export async function ensurePrimaryAdminProvisioned(): Promise<void> {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const initialPassword =
        process.env.ADMIN_INITIAL_PASSWORD?.trim() || "TripistryAdmin@2026";
      const pool = await ensureHostSchema();

      const existingApp = await pool.query<{ id: string }>(
        "SELECT id FROM app_users WHERE email = $1 LIMIT 1",
        [PRIMARY_ADMIN_EMAIL]
      );

      if (!existingApp.rows[0]) {
        await pool.query(
          `INSERT INTO app_users (
            id, email, password_hash, role, email_verified, email_verified_at, account_status
          ) VALUES ($1, $2, $3, 'ADMIN', TRUE, NOW(), 'approved')`,
          [crypto.randomUUID(), PRIMARY_ADMIN_EMAIL, hashPassword(initialPassword)]
        );
      } else {
        await pool.query(
          "UPDATE app_users SET role = 'ADMIN', email_verified = TRUE, account_status = 'approved' WHERE id = $1 AND role != 'ADMIN'",
          [existingApp.rows[0].id]
        );
      }

      try {
        const payload = await getPayload({ config });
        const existingCms = await payload.find({
          collection: "cms-users",
          where: { email: { equals: PRIMARY_ADMIN_EMAIL } },
          limit: 1,
          overrideAccess: true,
        });

        if (existingCms.docs.length === 0) {
          await payload.create({
            collection: "cms-users",
            data: {
              name: "Tripistry Admin",
              email: PRIMARY_ADMIN_EMAIL,
              password: initialPassword,
              role: "super_admin",
            },
            overrideAccess: true,
          });
        }
      } catch (err) {
        console.warn("Unable to sync admin@tripistry.in to cms_users:", err);
      }
    })().catch((err) => {
      bootstrapPromise = null;
      throw err;
    });
  }

  await bootstrapPromise;
}
