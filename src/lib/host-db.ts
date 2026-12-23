import { Pool, type PoolClient } from "pg";

declare global {
  var __tripistryHostPool: Pool | undefined;
  var __tripistryHostSchemaPromise: Promise<void> | undefined;
}

export function getHostDbPool(): Pool {
  const connectionString =
    process.env.DATABASE_URL || process.env.DATABASE_URI;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }
  if (!globalThis.__tripistryHostPool) {
    globalThis.__tripistryHostPool = new Pool({
      connectionString,
      max: 10,
    });
  }
  return globalThis.__tripistryHostPool;
}

export async function ensureHostSchema(): Promise<Pool> {
  const pool = getHostDbPool();
  if (!globalThis.__tripistryHostSchemaPromise) {
    globalThis.__tripistryHostSchemaPromise = (async () => {
      const client = await pool.connect();
      try {
        await client.query("SELECT pg_advisory_lock(88421001)");
        await client.query(`
          CREATE TABLE IF NOT EXISTS app_users (
            id UUID PRIMARY KEY,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'host',
            email_verified BOOLEAN NOT NULL DEFAULT FALSE,
            email_verified_at TIMESTAMPTZ,
            account_status TEXT NOT NULL DEFAULT 'pending_review' CHECK (account_status IN ('pending_review', 'approved', 'suspended', 'active')),
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          ALTER TABLE app_users DROP CONSTRAINT IF EXISTS app_users_role_check;
          UPDATE app_users SET role = 'CUSTOMER' WHERE role = 'customer';
          UPDATE app_users SET role = 'HOST' WHERE role = 'host';
          UPDATE app_users SET role = 'ADMIN' WHERE role = 'super_admin';
          ALTER TABLE app_users ADD CONSTRAINT app_users_role_check CHECK (role IN ('CUSTOMER', 'HOST', 'ADMIN'));

          CREATE TABLE IF NOT EXISTS customer_profiles (
            id UUID PRIMARY KEY,
            user_id UUID NOT NULL UNIQUE REFERENCES app_users(id) ON DELETE CASCADE,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT NOT NULL,
            city TEXT NOT NULL DEFAULT 'Goa',
            accepted_policies BOOLEAN NOT NULL DEFAULT TRUE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE TABLE IF NOT EXISTS customer_bookings (
            id UUID PRIMARY KEY,
            user_id UUID REFERENCES app_users(id) ON DELETE SET NULL,
            reference_code TEXT NOT NULL UNIQUE,
            status TEXT NOT NULL DEFAULT 'Confirmed',
            customer_name TEXT NOT NULL,
            customer_email TEXT NOT NULL,
            customer_phone TEXT NOT NULL,
            items JSONB NOT NULL DEFAULT '[]'::jsonb,
            subtotal INTEGER NOT NULL,
            service_fee INTEGER NOT NULL,
            total INTEGER NOT NULL,
            notes TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          ALTER TABLE customer_bookings DROP CONSTRAINT IF EXISTS customer_bookings_status_check;
          ALTER TABLE customer_bookings ADD CONSTRAINT customer_bookings_status_check CHECK (status IN ('Pending Payment', 'Confirmed', 'Upcoming', 'Completed', 'Cancelled'));
          ALTER TABLE customer_bookings ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'paid';
          ALTER TABLE customer_bookings DROP CONSTRAINT IF EXISTS customer_bookings_payment_status_check;
          ALTER TABLE customer_bookings ADD CONSTRAINT customer_bookings_payment_status_check CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded', 'partially_refunded'));
          ALTER TABLE customer_bookings ADD COLUMN IF NOT EXISTS payment_provider TEXT;

          CREATE INDEX IF NOT EXISTS idx_customer_bookings_user
            ON customer_bookings (user_id, created_at DESC);

          ALTER TABLE customer_bookings ADD COLUMN IF NOT EXISTS total_commission INTEGER NOT NULL DEFAULT 0;
          ALTER TABLE customer_bookings ADD COLUMN IF NOT EXISTS total_host_payout INTEGER NOT NULL DEFAULT 0;

          CREATE TABLE IF NOT EXISTS user_favorites (
            id UUID PRIMARY KEY,
            user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
            slug TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            UNIQUE (user_id, slug)
          );

          CREATE INDEX IF NOT EXISTS idx_user_favorites_user
            ON user_favorites (user_id, created_at DESC);

          CREATE TABLE IF NOT EXISTS commission_rules (
            id UUID PRIMARY KEY,
            service_type TEXT NOT NULL UNIQUE CHECK (service_type IN ('stay', 'experience', 'rental', 'store')),
            commission_percent NUMERIC(5,2) NOT NULL CHECK (commission_percent >= 0 AND commission_percent <= 100),
            description TEXT,
            is_active BOOLEAN NOT NULL DEFAULT TRUE,
            updated_by_email TEXT,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE TABLE IF NOT EXISTS host_listing_blackouts (
            id UUID PRIMARY KEY,
            listing_id UUID NOT NULL REFERENCES host_listings(id) ON DELETE CASCADE,
            host_user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
            blocked_date DATE NOT NULL,
            reason TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            UNIQUE (listing_id, blocked_date)
          );

          CREATE TABLE IF NOT EXISTS contact_inquiries (
            id UUID PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            topic TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE TABLE IF NOT EXISTS host_profiles (
            id UUID PRIMARY KEY,
            user_id UUID NOT NULL UNIQUE REFERENCES app_users(id) ON DELETE CASCADE,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT NOT NULL,
            profile_image TEXT,
            offering_categories JSONB NOT NULL DEFAULT '[]'::jsonb,
            location TEXT NOT NULL,
            lat DOUBLE PRECISION,
            lng DOUBLE PRECISION,
            listing_title TEXT NOT NULL,
            description TEXT NOT NULL,
            accepted_policies BOOLEAN NOT NULL DEFAULT FALSE,
            status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'approved', 'rejected')),
            rejection_reason TEXT,
            reviewed_by_email TEXT,
            reviewed_at TIMESTAMPTZ,
            documents JSONB NOT NULL DEFAULT '[]'::jsonb,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          ALTER TABLE host_profiles ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
          ALTER TABLE host_profiles ADD COLUMN IF NOT EXISTS reviewed_by_email TEXT;
          ALTER TABLE host_profiles ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
          ALTER TABLE host_profiles ADD COLUMN IF NOT EXISTS documents JSONB NOT NULL DEFAULT '[]'::jsonb;

          CREATE TABLE IF NOT EXISTS host_listings (
            id UUID PRIMARY KEY,
            host_user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
            host_profile_id UUID REFERENCES host_profiles(id) ON DELETE SET NULL,
            owner_type TEXT NOT NULL DEFAULT 'external' CHECK (owner_type IN ('internal', 'external')),
            listing_type TEXT NOT NULL CHECK (listing_type IN ('stay', 'experience', 'rental')),
            category TEXT NOT NULL,
            title TEXT NOT NULL,
            slug TEXT NOT NULL UNIQUE,
            location TEXT NOT NULL,
            region TEXT NOT NULL,
            price INTEGER NOT NULL CHECK (price >= 0),
            price_unit TEXT NOT NULL DEFAULT 'night',
            max_guests INTEGER NOT NULL DEFAULT 4,
            duration TEXT,
            description TEXT NOT NULL,
            highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
            inclusions JSONB NOT NULL DEFAULT '[]'::jsonb,
            images JSONB NOT NULL DEFAULT '[]'::jsonb,
            videos JSONB NOT NULL DEFAULT '[]'::jsonb,
            documents JSONB NOT NULL DEFAULT '[]'::jsonb,
            lat DOUBLE PRECISION NOT NULL DEFAULT 15.5819,
            lng DOUBLE PRECISION NOT NULL DEFAULT 73.7449,
            status TEXT NOT NULL DEFAULT 'pending_approval' CHECK (status IN ('pending_approval', 'approved', 'rejected')),
            rejection_reason TEXT,
            reviewed_by_email TEXT,
            reviewed_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE INDEX IF NOT EXISTS idx_host_listings_host_user
            ON host_listings (host_user_id, created_at DESC);
          CREATE INDEX IF NOT EXISTS idx_host_listings_status
            ON host_listings (status, created_at DESC);

          ALTER TABLE host_listings ADD COLUMN IF NOT EXISTS videos JSONB NOT NULL DEFAULT '[]'::jsonb;
          ALTER TABLE host_listings ADD COLUMN IF NOT EXISTS file_titles JSONB NOT NULL DEFAULT '{}'::jsonb;
          ALTER TABLE host_listings ALTER COLUMN host_profile_id DROP NOT NULL;
          ALTER TABLE host_listings ADD COLUMN IF NOT EXISTS owner_type TEXT NOT NULL DEFAULT 'external';
          ALTER TABLE host_listings DROP CONSTRAINT IF EXISTS host_listings_owner_type_check;
          ALTER TABLE host_listings ADD CONSTRAINT host_listings_owner_type_check CHECK (owner_type IN ('internal', 'external'));

          CREATE TABLE IF NOT EXISTS auth_email_tokens (
            id UUID PRIMARY KEY,
            email TEXT NOT NULL,
            user_id UUID REFERENCES app_users(id) ON DELETE CASCADE,
            purpose TEXT NOT NULL CHECK (purpose IN ('host_verify', 'password_reset')),
            token_hash TEXT NOT NULL UNIQUE,
            expires_at TIMESTAMPTZ NOT NULL,
            used_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE INDEX IF NOT EXISTS idx_auth_email_tokens_lookup
            ON auth_email_tokens (email, purpose, expires_at DESC);

          CREATE TABLE IF NOT EXISTS email_notification_logs (
            id UUID PRIMARY KEY,
            event_key TEXT NOT NULL UNIQUE,
            recipient_email TEXT NOT NULL,
            subject TEXT NOT NULL,
            status TEXT NOT NULL CHECK (status IN ('sent', 'failed')),
            error_message TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          INSERT INTO commission_rules (id, service_type, commission_percent, description, is_active, updated_by_email)
          VALUES
            ('11111111-1111-4111-8111-111111111101', 'stay', 12.00, 'Commission on external host villas, hotels & stays', TRUE, 'admin@tripistry.in'),
            ('11111111-1111-4111-8111-111111111102', 'experience', 15.00, 'Commission on external host tours, water sports & experiences', TRUE, 'admin@tripistry.in'),
            ('11111111-1111-4111-8111-111111111103', 'rental', 10.00, 'Commission on external host bikes, cars & yacht charters', TRUE, 'admin@tripistry.in'),
            ('11111111-1111-4111-8111-111111111104', 'store', 10.00, 'Commission on external Goan store products', TRUE, 'admin@tripistry.in')
          ON CONFLICT (service_type) DO NOTHING;

          CREATE TABLE IF NOT EXISTS payment_transactions (
            id UUID PRIMARY KEY,
            booking_id UUID REFERENCES customer_bookings(id) ON DELETE CASCADE,
            provider TEXT NOT NULL,
            mode TEXT NOT NULL CHECK (mode IN ('TEST', 'LIVE')),
            idempotency_key TEXT NOT NULL UNIQUE,
            provider_order_id TEXT UNIQUE,
            provider_payment_id TEXT,
            amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
            currency TEXT NOT NULL DEFAULT 'INR',
            status TEXT NOT NULL CHECK (status IN ('created', 'authorized', 'captured', 'failed', 'refunded', 'partially_refunded')),
            raw_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
            error_message TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE INDEX IF NOT EXISTS idx_payment_transactions_booking
            ON payment_transactions (booking_id, created_at DESC);

          CREATE TABLE IF NOT EXISTS payment_refunds (
            id UUID PRIMARY KEY,
            transaction_id UUID NOT NULL REFERENCES payment_transactions(id) ON DELETE CASCADE,
            provider_refund_id TEXT UNIQUE,
            amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
            reason TEXT,
            status TEXT NOT NULL,
            initiated_by_email TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE TABLE IF NOT EXISTS payment_webhook_events (
            id UUID PRIMARY KEY,
            provider TEXT NOT NULL,
            event_id TEXT NOT NULL UNIQUE,
            event_type TEXT NOT NULL,
            processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE TABLE IF NOT EXISTS host_payout_accounts (
            id UUID PRIMARY KEY,
            host_user_id UUID NOT NULL UNIQUE REFERENCES app_users(id) ON DELETE CASCADE,
            account_holder_name TEXT NOT NULL,
            bank_name TEXT NOT NULL,
            account_type TEXT NOT NULL DEFAULT 'savings' CHECK (account_type IN ('savings', 'current')),
            account_number_encrypted TEXT NOT NULL,
            account_number_last4 TEXT NOT NULL,
            ifsc_code TEXT NOT NULL,
            upi_id_encrypted TEXT,
            upi_id_masked TEXT,
            pan_encrypted TEXT NOT NULL,
            pan_masked TEXT NOT NULL,
            gstin TEXT,
            kyc_document_url TEXT,
            razorpay_account_id TEXT,
            verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
            consent_accepted BOOLEAN NOT NULL DEFAULT FALSE,
            consent_accepted_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE TABLE IF NOT EXISTS listing_option_presets (
            id UUID PRIMARY KEY,
            listing_type TEXT NOT NULL CHECK (listing_type IN ('stay', 'experience', 'rental')),
            option_kind TEXT NOT NULL CHECK (option_kind IN ('highlight', 'inclusion')),
            label TEXT NOT NULL,
            is_active BOOLEAN NOT NULL DEFAULT TRUE,
            sort_order INTEGER NOT NULL DEFAULT 0,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            UNIQUE (listing_type, option_kind, label)
          );

          INSERT INTO listing_option_presets (id, listing_type, option_kind, label, sort_order)
          VALUES
            -- STAY HIGHLIGHTS
            ('22222222-2222-4222-8222-222222220101', 'stay', 'highlight', 'Private Infinity Pool', 1),
            ('22222222-2222-4222-8222-222222220102', 'stay', 'highlight', 'Beachfront / Sea View', 2),
            ('22222222-2222-4222-8222-222222220103', 'stay', 'highlight', 'Heritage Portuguese Architecture', 3),
            ('22222222-2222-4222-8222-222222220104', 'stay', 'highlight', 'Chef on Call', 4),
            ('22222222-2222-4222-8222-222222220105', 'stay', 'highlight', 'Riverfront Lawn & Deck', 5),
            ('22222222-2222-4222-8222-222222220106', 'stay', 'highlight', 'Pet-Friendly Estate', 6),
            -- STAY INCLUSIONS / AMENITIES
            ('22222222-2222-4222-8222-222222220201', 'stay', 'inclusion', 'High-Speed Wi-Fi', 1),
            ('22222222-2222-4222-8222-222222220202', 'stay', 'inclusion', 'Complimentary Breakfast', 2),
            ('22222222-2222-4222-8222-222222220203', 'stay', 'inclusion', 'Daily Housekeeping', 3),
            ('22222222-2222-4222-8222-222222220204', 'stay', 'inclusion', 'Air Conditioning', 4),
            ('22222222-2222-4222-8222-222222220205', 'stay', 'inclusion', 'Private Parking', 5),
            ('22222222-2222-4222-8222-222222220206', 'stay', 'inclusion', '24/7 Caretaker & Power Backup', 6),
            -- EXPERIENCE HIGHLIGHTS
            ('22222222-2222-4222-8222-222222220301', 'experience', 'highlight', 'PADI Certified Instructors', 1),
            ('22222222-2222-4222-8222-222222220302', 'experience', 'highlight', 'Sunset Golden Hour Slot', 2),
            ('22222222-2222-4222-8222-222222220303', 'experience', 'highlight', 'Small Curated Group', 3),
            ('22222222-2222-4222-8222-222222220304', 'experience', 'highlight', 'Complimentary GoPro / Drone Photos', 4),
            ('22222222-2222-4222-8222-222222220305', 'experience', 'highlight', 'Local Goan Storyteller Guide', 5),
            -- EXPERIENCE INCLUSIONS
            ('22222222-2222-4222-8222-222222220401', 'experience', 'inclusion', 'Safety Gear & Life Jackets', 1),
            ('22222222-2222-4222-8222-222222220402', 'experience', 'inclusion', 'Hotel Pickup & Drop', 2),
            ('22222222-2222-4222-8222-222222220403', 'experience', 'inclusion', 'Refreshments & Goan Snacks', 3),
            ('22222222-2222-4222-8222-222222220404', 'experience', 'inclusion', 'All Entry Permits & Fees', 4),
            ('22222222-2222-4222-8222-222222220405', 'experience', 'inclusion', 'Certified Guide Briefing', 5),
            -- RENTAL HIGHLIGHTS
            ('22222222-2222-4222-8222-222222220501', 'rental', 'highlight', 'Private Captain & Crew', 1),
            ('22222222-2222-4222-8222-222222220502', 'rental', 'highlight', 'Airport & Hotel Delivery', 2),
            ('22222222-2222-4222-8222-222222220503', 'rental', 'highlight', 'Unlimited Kilometers', 3),
            ('22222222-2222-4222-8222-222222220504', 'rental', 'highlight', 'Bluetooth Sound & Sunset Deck', 4),
            ('22222222-2222-4222-8222-222222220505', 'rental', 'highlight', '2025/2026 Well-Maintained Fleet', 5),
            -- RENTAL INCLUSIONS
            ('22222222-2222-4222-8222-222222220601', 'rental', 'inclusion', '2 Helmets Included', 1),
            ('22222222-2222-4222-8222-222222220602', 'rental', 'inclusion', 'Comprehensive Insurance', 2),
            ('22222222-2222-4222-8222-222222220603', 'rental', 'inclusion', 'Fuel & Jetty Charges', 3),
            ('22222222-2222-4222-8222-222222220604', 'rental', 'inclusion', '24/7 Roadside Assistance', 4),
            ('22222222-2222-4222-8222-222222220605', 'rental', 'inclusion', 'Ice Box & Soft Drinks', 5)
          ON CONFLICT (listing_type, option_kind, label) DO NOTHING;

          ALTER TABLE customer_bookings ADD COLUMN IF NOT EXISTS discount_amount INTEGER NOT NULL DEFAULT 0;
          ALTER TABLE customer_bookings ADD COLUMN IF NOT EXISTS tax_amount INTEGER NOT NULL DEFAULT 0;
          ALTER TABLE customer_bookings ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;
          ALTER TABLE customer_bookings ADD COLUMN IF NOT EXISTS cancellation_notes TEXT;
          ALTER TABLE customer_bookings ADD COLUMN IF NOT EXISTS cancelled_by TEXT;
          ALTER TABLE customer_bookings ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;
          ALTER TABLE customer_bookings ADD COLUMN IF NOT EXISTS refund_eligible_amount INTEGER NOT NULL DEFAULT 0;

          CREATE TABLE IF NOT EXISTS listing_reviews (
            id UUID PRIMARY KEY,
            booking_id UUID NOT NULL REFERENCES customer_bookings(id) ON DELETE CASCADE,
            user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
            listing_slug TEXT NOT NULL,
            listing_kind TEXT NOT NULL CHECK (listing_kind IN ('stay', 'experience', 'rental', 'store')),
            customer_name TEXT NOT NULL,
            rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
            title TEXT,
            comment TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected')),
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            UNIQUE (booking_id, listing_slug)
          );

          CREATE INDEX IF NOT EXISTS idx_listing_reviews_slug
            ON listing_reviews (listing_slug, status, created_at DESC);

          CREATE TABLE IF NOT EXISTS user_notifications (
            id UUID PRIMARY KEY,
            user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
            event_key TEXT NOT NULL UNIQUE,
            type TEXT NOT NULL,
            title TEXT NOT NULL,
            message TEXT NOT NULL,
            link TEXT,
            is_read BOOLEAN NOT NULL DEFAULT FALSE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE INDEX IF NOT EXISTS idx_user_notifications_user
            ON user_notifications (user_id, is_read, created_at DESC);
        `);
      } catch (err) {
        globalThis.__tripistryHostSchemaPromise = undefined;
        throw err;
      } finally {
        await client
          .query("SELECT pg_advisory_unlock(88421001)")
          .catch(() => {});
        client.release();
      }
    })();
  }
  await globalThis.__tripistryHostSchemaPromise;
  return pool;
}

export async function withHostTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const pool = await ensureHostSchema();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function getSuperAdminRecipients(): Promise<string[]> {
  const envEmail = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const recipients = new Set<string>();
  if (envEmail) recipients.add(envEmail);

  try {
    const pool = await ensureHostSchema();
    const appAdmins = await pool.query<{ email: string }>(
      "SELECT email FROM app_users WHERE role = 'ADMIN' AND account_status != 'suspended'"
    );
    for (const row of appAdmins.rows) {
      if (row.email) recipients.add(row.email.toLowerCase());
    }

    const cmsAdmins = await pool.query<{ email: string }>(
      "SELECT email FROM cms_users WHERE role = 'super_admin'"
    );
    for (const row of cmsAdmins.rows) {
      if (row.email) recipients.add(row.email.toLowerCase());
    }
  } catch {
    // Fallback if cms_users table is absent
  }

  recipients.add("admin@tripistry.in");
  return Array.from(recipients);
}
