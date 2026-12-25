import crypto from "node:crypto";
import { ensureHostSchema, withHostTransaction } from "../src/lib/host-db";

const CODE_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateCode(prefix: "TRP" | "ERN", length = 5): string {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += CODE_CHARSET[crypto.randomInt(0, CODE_CHARSET.length)];
  }
  return `${prefix}-${out}`;
}

async function main() {
  console.log("==> Running Tripistry Referral & Affiliate Migration / Cleanup...");
  const pool = await ensureHostSchema();

  const summary = await withHostTransaction(async (client) => {
    // 1. Normalize any legacy lowercase roles in app_users
    const rolesRes = await client.query(`
      UPDATE app_users
      SET role = CASE LOWER(role)
        WHEN 'customer' THEN 'CUSTOMER'
        WHEN 'host' THEN 'HOST'
        WHEN 'earner' THEN 'EARNER'
        WHEN 'super_admin' THEN 'ADMIN'
        ELSE UPPER(role)
      END
      WHERE role != UPPER(role)
    `);

    // 2. Backfill TRP-XXXXX referral codes for existing hosts missing or having invalid codes
    const hostsToFix = await client.query<{ id: string; email: string }>(
      `SELECT id, email
       FROM host_profiles
       WHERE referral_code IS NULL
          OR referral_code = ''
          OR referral_code !~ '^TRP-[A-Z0-9]{5}$'`
    );
    let hostCodesBackfilled = 0;
    for (const host of hostsToFix.rows) {
      for (let attempt = 0; attempt < 20; attempt += 1) {
        const code = generateCode("TRP", 5);
        try {
          const updated = await client.query(
            "UPDATE host_profiles SET referral_code = $1, updated_at = NOW() WHERE id = $2",
            [code, host.id]
          );
          if ((updated.rowCount ?? 0) > 0) {
            hostCodesBackfilled += 1;
            break;
          }
        } catch (err) {
          const pgErr = err as { code?: string };
          if (pgErr.code !== "23505") throw err;
        }
      }
    }

    // 3. Backfill ERN-XXXXX referral codes for any existing earners missing/invalid codes
    const earnersToFix = await client.query<{ id: string }>(
      `SELECT id
       FROM earner_profiles
       WHERE referral_code IS NULL
          OR referral_code = ''
          OR referral_code !~ '^ERN-[A-Z0-9]{5}$'`
    );
    let earnerCodesBackfilled = 0;
    for (const earner of earnersToFix.rows) {
      for (let attempt = 0; attempt < 20; attempt += 1) {
        const code = generateCode("ERN", 5);
        try {
          const updated = await client.query(
            "UPDATE earner_profiles SET referral_code = $1, updated_at = NOW() WHERE id = $2",
            [code, earner.id]
          );
          if ((updated.rowCount ?? 0) > 0) {
            earnerCodesBackfilled += 1;
            break;
          }
        } catch (err) {
          const pgErr = err as { code?: string };
          if (pgErr.code !== "23505") throw err;
        }
      }
    }

    // 4. Ensure all existing host_listings have affiliate_enabled explicitly set (default TRUE)
    const listingsRes = await client.query(
      "UPDATE host_listings SET affiliate_enabled = TRUE WHERE affiliate_enabled IS NULL"
    );

    // 5. Remove any legacy commission_ledger rows tied to unpaid bookings
    const unpaidLedgerRes = await client.query(
      `DELETE FROM commission_ledger cl
       USING customer_bookings cb
       WHERE cl.booking_id = cb.id
         AND cb.payment_status != 'paid'`
    );

    // 6. Ensure commission_ledger allows 'rejected' status
    await client.query(`
      ALTER TABLE commission_ledger
        DROP CONSTRAINT IF EXISTS commission_ledger_status_check
    `);
    await client.query(`
      ALTER TABLE commission_ledger
        ADD CONSTRAINT commission_ledger_status_check
        CHECK (status IN ('pending', 'eligible', 'approved', 'paid', 'rejected', 'reversed', 'voided'))
    `);

    // 7. Count totals sequentially (avoids pg client concurrent query warning)
    const hostTotal = await client.query<{ c: string }>("SELECT COUNT(*)::text AS c FROM host_profiles");
    const listingTotal = await client.query<{ c: string }>("SELECT COUNT(*)::text AS c FROM host_listings");
    const hostRuleTotal = await client.query<{ c: string }>("SELECT COUNT(*)::text AS c FROM commission_rules WHERE rule_kind = 'host_platform_fee'");
    const earnerRuleTotal = await client.query<{ c: string }>("SELECT COUNT(*)::text AS c FROM commission_rules WHERE rule_kind = 'earner_affiliate'");
    const totalRules = await client.query<{ c: string }>("SELECT COUNT(*)::text AS c FROM commission_rules");
    const settingsTotal = await client.query<{ c: string }>("SELECT COUNT(*)::text AS c FROM referral_settings");

    return {
      rolesNormalized: rolesRes.rowCount ?? 0,
      hostCodesBackfilled,
      earnerCodesBackfilled,
      listingsUpdated: listingsRes.rowCount ?? 0,
      unpaidLedgerRowsCleaned: unpaidLedgerRes.rowCount ?? 0,
      commissionLedgerConstraintUpdated: true,
      totalHosts: Number(hostTotal.rows[0]?.c || 0),
      totalListings: Number(listingTotal.rows[0]?.c || 0),
      hostPlatformRulesCount: Number(hostRuleTotal.rows[0]?.c || 0),
      earnerAffiliateRulesCount: Number(earnerRuleTotal.rows[0]?.c || 0),
      totalCommissionRules: Number(totalRules.rows[0]?.c || 0),
      referralSettingsRows: Number(settingsTotal.rows[0]?.c || 0),
    };
  });

  // Update CMS Header Navigation "Earners Club" link outside transaction in case table is absent
  const navRes = await pool
    .query(
      `UPDATE header_navigation_items
       SET href = '/become-an-earner/'
       WHERE LOWER(label) LIKE '%earner%club%'
         AND href IN ('/become-a-host', '/become-a-host/')`
    )
    .catch(() => ({ rowCount: 0 }));

  console.log("==> Migration completed successfully:");
  console.table({ ...summary, headerNavUpdated: navRes.rowCount ?? 0 });
  await pool.end();
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
