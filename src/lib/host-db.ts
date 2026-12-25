import crypto from "node:crypto";
import { Pool, type PoolClient } from "pg";

const REFERRAL_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomCodePart(length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += REFERRAL_CHARSET[crypto.randomInt(0, REFERRAL_CHARSET.length)];
  }
  return out;
}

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
          UPDATE app_users SET role = 'EARNER' WHERE role = 'earner';
          UPDATE app_users SET role = 'ADMIN' WHERE role = 'super_admin';
          ALTER TABLE app_users ADD CONSTRAINT app_users_role_check CHECK (role IN ('CUSTOMER', 'HOST', 'EARNER', 'ADMIN'));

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
          ALTER TABLE customer_bookings ADD CONSTRAINT customer_bookings_status_check CHECK (status IN ('Pending Payment', 'Confirmed', 'Upcoming', 'Checked In', 'Completed', 'Cancelled'));
          ALTER TABLE customer_bookings ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMPTZ;
          ALTER TABLE customer_bookings ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;
          ALTER TABLE customer_bookings ADD COLUMN IF NOT EXISTS total_earner_commission INTEGER NOT NULL DEFAULT 0;
          ALTER TABLE customer_bookings ADD COLUMN IF NOT EXISTS total_host_referral_reward INTEGER NOT NULL DEFAULT 0;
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
          ON CONFLICT DO NOTHING;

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

          -- ============================================================
          -- Host Referral (TRP-XXXXX), Earner Affiliate (ERN-XXXXX) & Manual Payout Schema
          -- ============================================================
          ALTER TABLE host_profiles ADD COLUMN IF NOT EXISTS referral_code TEXT;
          ALTER TABLE host_profiles ADD COLUMN IF NOT EXISTS referred_by_host_user_id UUID REFERENCES app_users(id) ON DELETE SET NULL;
          ALTER TABLE host_profiles ADD COLUMN IF NOT EXISTS referred_by_host_code TEXT;

          CREATE UNIQUE INDEX IF NOT EXISTS idx_host_profiles_referral_code
            ON host_profiles (referral_code)
            WHERE referral_code IS NOT NULL;

          ALTER TABLE host_listings ADD COLUMN IF NOT EXISTS affiliate_enabled BOOLEAN NOT NULL DEFAULT TRUE;

          -- Simplify commission_rules strictly to Host Platform Fee and Earner Affiliate % per Service Type
          ALTER TABLE commission_rules DROP CONSTRAINT IF EXISTS commission_rules_service_type_key;
          ALTER TABLE commission_rules ADD COLUMN IF NOT EXISTS rule_kind TEXT NOT NULL DEFAULT 'host_platform_fee';
          ALTER TABLE commission_rules ADD COLUMN IF NOT EXISTS recipient_role TEXT NOT NULL DEFAULT 'HOST';

          -- Cleanup unused/duplicate rules from earlier expanded schema
          DELETE FROM commission_rules
          WHERE rule_kind NOT IN ('host_platform_fee', 'earner_affiliate');

          DO $$
          BEGIN
            IF EXISTS (
              SELECT 1 FROM information_schema.columns
              WHERE table_name = 'commission_rules' AND column_name = 'category'
            ) THEN
              DELETE FROM commission_rules WHERE category IS NOT NULL;
            END IF;
            IF EXISTS (
              SELECT 1 FROM information_schema.columns
              WHERE table_name = 'commission_rules' AND column_name = 'owner_scope'
            ) THEN
              DELETE FROM commission_rules
              WHERE rule_kind = 'earner_affiliate'
                AND owner_scope = 'internal'
                AND EXISTS (
                  SELECT 1 FROM commission_rules cr2
                  WHERE cr2.rule_kind = 'earner_affiliate'
                    AND cr2.service_type = commission_rules.service_type
                    AND cr2.owner_scope != 'internal'
                );
            END IF;
          END $$;

          -- Deduplicate any remaining same (rule_kind, service_type) pairs keeping oldest/canonical row
          DELETE FROM commission_rules a
          USING commission_rules b
          WHERE a.rule_kind = b.rule_kind
            AND a.service_type = b.service_type
            AND a.id::text > b.id::text;

          DROP INDEX IF EXISTS idx_commission_rules_composite;
          ALTER TABLE commission_rules DROP CONSTRAINT IF EXISTS commission_rules_rule_kind_check;
          ALTER TABLE commission_rules ADD CONSTRAINT commission_rules_rule_kind_check
            CHECK (rule_kind IN ('host_platform_fee', 'earner_affiliate'));

          ALTER TABLE commission_rules DROP CONSTRAINT IF EXISTS commission_rules_recipient_role_check;
          ALTER TABLE commission_rules ADD CONSTRAINT commission_rules_recipient_role_check
            CHECK (recipient_role IN ('HOST', 'EARNER'));

          ALTER TABLE commission_rules DROP CONSTRAINT IF EXISTS commission_rules_owner_scope_check;
          ALTER TABLE commission_rules DROP CONSTRAINT IF EXISTS commission_rules_calculation_type_check;
          ALTER TABLE commission_rules DROP COLUMN IF EXISTS owner_scope;
          ALTER TABLE commission_rules DROP COLUMN IF EXISTS category;
          ALTER TABLE commission_rules DROP COLUMN IF EXISTS calculation_type;
          ALTER TABLE commission_rules DROP COLUMN IF EXISTS fixed_amount;
          ALTER TABLE commission_rules DROP COLUMN IF EXISTS affiliate_enabled;

          CREATE UNIQUE INDEX IF NOT EXISTS idx_commission_rules_kind_service
            ON commission_rules (rule_kind, service_type);

          INSERT INTO commission_rules (
            id, rule_kind, recipient_role, service_type,
            commission_percent, description, is_active, updated_by_email
          )
          VALUES
            -- Default 8% Earner affiliate commission by Service Type
            ('33333333-3333-4333-8333-333333330101', 'earner_affiliate', 'EARNER', 'stay', 8.00, 'Earner referral commission for stays', TRUE, 'admin@tripistry.in'),
            ('33333333-3333-4333-8333-333333330103', 'earner_affiliate', 'EARNER', 'experience', 8.00, 'Earner referral commission for experiences & tours', TRUE, 'admin@tripistry.in'),
            ('33333333-3333-4333-8333-333333330105', 'earner_affiliate', 'EARNER', 'rental', 8.00, 'Earner referral commission for rentals & yachts', TRUE, 'admin@tripistry.in'),
            ('33333333-3333-4333-8333-333333330107', 'earner_affiliate', 'EARNER', 'store', 8.00, 'Earner referral commission for store products', TRUE, 'admin@tripistry.in')
          ON CONFLICT DO NOTHING;

          CREATE TABLE IF NOT EXISTS referral_settings (
            id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
            cookie_duration_days INTEGER NOT NULL DEFAULT 30 CHECK (cookie_duration_days BETWEEN 1 AND 365),
            attribution_model TEXT NOT NULL DEFAULT 'last_click' CHECK (attribution_model IN ('last_click', 'first_click')),
            validation_period_days INTEGER NOT NULL DEFAULT 7 CHECK (validation_period_days BETWEEN 0 AND 90),
            allow_self_referral BOOLEAN NOT NULL DEFAULT FALSE,
            earner_auto_approve BOOLEAN NOT NULL DEFAULT FALSE,
            min_payout_amount INTEGER NOT NULL DEFAULT 500 CHECK (min_payout_amount >= 0),
            updated_by_email TEXT,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          ALTER TABLE referral_settings DROP COLUMN IF EXISTS default_tds_percent;

          INSERT INTO referral_settings (id, cookie_duration_days, attribution_model, validation_period_days, allow_self_referral, earner_auto_approve, min_payout_amount, updated_by_email)
          VALUES (1, 30, 'last_click', 7, FALSE, FALSE, 500, 'admin@tripistry.in')
          ON CONFLICT (id) DO NOTHING;

          CREATE TABLE IF NOT EXISTS earner_profiles (
            id UUID PRIMARY KEY,
            user_id UUID NOT NULL UNIQUE REFERENCES app_users(id) ON DELETE CASCADE,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT NOT NULL,
            city TEXT NOT NULL DEFAULT 'Goa',
            bio TEXT NOT NULL DEFAULT '',
            social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
            referral_code TEXT NOT NULL UNIQUE,
            status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'approved', 'rejected', 'suspended')),
            rejection_reason TEXT,
            reviewed_by_email TEXT,
            reviewed_at TIMESTAMPTZ,
            accepted_policies BOOLEAN NOT NULL DEFAULT TRUE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE INDEX IF NOT EXISTS idx_earner_profiles_status
            ON earner_profiles (status, created_at DESC);

          CREATE TABLE IF NOT EXISTS earner_payout_accounts (
            id UUID PRIMARY KEY,
            earner_user_id UUID NOT NULL UNIQUE REFERENCES app_users(id) ON DELETE CASCADE,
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
            verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
            consent_accepted BOOLEAN NOT NULL DEFAULT FALSE,
            consent_accepted_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE TABLE IF NOT EXISTS affiliate_links (
            id UUID PRIMARY KEY,
            link_code TEXT NOT NULL UNIQUE,
            earner_user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
            host_user_id UUID REFERENCES app_users(id) ON DELETE SET NULL,
            host_profile_id UUID REFERENCES host_profiles(id) ON DELETE SET NULL,
            host_referral_code TEXT,
            owner_type TEXT NOT NULL DEFAULT 'external' CHECK (owner_type IN ('internal', 'external')),
            listing_id UUID REFERENCES host_listings(id) ON DELETE SET NULL,
            listing_type TEXT NOT NULL CHECK (listing_type IN ('stay', 'experience', 'rental', 'store')),
            listing_category TEXT,
            listing_title TEXT NOT NULL,
            listing_slug TEXT NOT NULL,
            target_path TEXT NOT NULL,
            default_source TEXT,
            campaign_tag TEXT,
            is_active BOOLEAN NOT NULL DEFAULT TRUE,
            clicks_count INTEGER NOT NULL DEFAULT 0,
            leads_count INTEGER NOT NULL DEFAULT 0,
            conversions_count INTEGER NOT NULL DEFAULT 0,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            UNIQUE (earner_user_id, listing_slug)
          );

          CREATE INDEX IF NOT EXISTS idx_affiliate_links_earner
            ON affiliate_links (earner_user_id, created_at DESC);
          CREATE INDEX IF NOT EXISTS idx_affiliate_links_host
            ON affiliate_links (host_user_id, created_at DESC);
          CREATE INDEX IF NOT EXISTS idx_affiliate_links_slug
            ON affiliate_links (listing_slug, is_active);

          CREATE TABLE IF NOT EXISTS affiliate_clicks (
            id UUID PRIMARY KEY,
            affiliate_link_id UUID REFERENCES affiliate_links(id) ON DELETE CASCADE,
            referral_source TEXT NOT NULL CHECK (referral_source IN ('earner_affiliate_link', 'host_property_referral')),
            channel TEXT,
            earner_user_id UUID REFERENCES app_users(id) ON DELETE SET NULL,
            host_user_id UUID REFERENCES app_users(id) ON DELETE SET NULL,
            host_referral_code TEXT,
            listing_slug TEXT NOT NULL,
            visitor_hash TEXT,
            referer TEXT,
            user_agent TEXT,
            converted_booking_id UUID REFERENCES customer_bookings(id) ON DELETE SET NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_link
            ON affiliate_clicks (affiliate_link_id, created_at DESC);
          CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_earner
            ON affiliate_clicks (earner_user_id, created_at DESC);
          CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_host
            ON affiliate_clicks (host_user_id, created_at DESC);
          CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_dedupe
            ON affiliate_clicks (listing_slug, visitor_hash, created_at DESC);

          CREATE TABLE IF NOT EXISTS host_recruitment_referrals (
            id UUID PRIMARY KEY,
            referrer_host_user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
            referrer_code TEXT NOT NULL,
            referred_host_user_id UUID NOT NULL UNIQUE REFERENCES app_users(id) ON DELETE CASCADE,
            status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'eligible', 'approved', 'paid', 'cancelled')),
            qualification_note TEXT,
            reward_amount INTEGER NOT NULL DEFAULT 0,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE INDEX IF NOT EXISTS idx_host_recruitment_referrer
            ON host_recruitment_referrals (referrer_host_user_id, created_at DESC);

          CREATE TABLE IF NOT EXISTS payout_requests (
            id UUID PRIMARY KEY,
            request_code TEXT NOT NULL UNIQUE,
            recipient_role TEXT NOT NULL CHECK (recipient_role IN ('HOST', 'EARNER')),
            recipient_user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE RESTRICT,
            gross_requested_amount INTEGER NOT NULL CHECK (gross_requested_amount > 0),
            status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'paid', 'cancelled')),
            payout_snapshot JSONB,
            recipient_note TEXT,
            admin_note TEXT,
            rejection_reason TEXT,
            reviewed_by_email TEXT,
            reviewed_at TIMESTAMPTZ,
            paid_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE INDEX IF NOT EXISTS idx_payout_requests_recipient
            ON payout_requests (recipient_user_id, status, created_at DESC);

          CREATE TABLE IF NOT EXISTS manual_payout_records (
            id UUID PRIMARY KEY,
            payout_request_id UUID REFERENCES payout_requests(id) ON DELETE SET NULL,
            recipient_role TEXT NOT NULL CHECK (recipient_role IN ('HOST', 'EARNER')),
            recipient_user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE RESTRICT,
            gross_amount INTEGER NOT NULL CHECK (gross_amount > 0),
            other_deductions INTEGER NOT NULL DEFAULT 0 CHECK (other_deductions >= 0),
            other_deduction_notes TEXT,
            net_payable_amount INTEGER NOT NULL CHECK (net_payable_amount >= 0),
            gst_applicable BOOLEAN NOT NULL DEFAULT FALSE,
            gst_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (gst_percent >= 0 AND gst_percent <= 100),
            gst_amount INTEGER NOT NULL DEFAULT 0 CHECK (gst_amount >= 0),
            recipient_gstin TEXT,
            payment_date DATE NOT NULL,
            payment_method TEXT NOT NULL CHECK (payment_method IN ('bank_transfer', 'upi', 'neft', 'rtgs', 'imps', 'cheque', 'cash', 'other')),
            transaction_reference TEXT NOT NULL,
            admin_notes TEXT,
            processed_by_email TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE INDEX IF NOT EXISTS idx_manual_payout_records_recipient
            ON manual_payout_records (recipient_user_id, created_at DESC);

          ALTER TABLE manual_payout_records DROP COLUMN IF EXISTS tds_percent;
          ALTER TABLE manual_payout_records DROP COLUMN IF EXISTS tds_amount;

          CREATE TABLE IF NOT EXISTS commission_ledger (
            id UUID PRIMARY KEY,
            commission_type TEXT NOT NULL CHECK (commission_type IN ('host_platform_fee', 'earner_affiliate', 'host_property_referral', 'host_recruitment')),
            commission_source TEXT NOT NULL,
            source_channel TEXT,
            booking_id UUID REFERENCES customer_bookings(id) ON DELETE CASCADE,
            booking_reference TEXT,
            listing_slug TEXT,
            listing_title TEXT,
            owner_type TEXT CHECK (owner_type IN ('internal', 'external')),
            service_type TEXT CHECK (service_type IN ('stay', 'experience', 'rental', 'store')),
            category TEXT,
            recipient_role TEXT NOT NULL CHECK (recipient_role IN ('HOST', 'EARNER')),
            recipient_user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE RESTRICT,
            affiliate_link_id UUID REFERENCES affiliate_links(id) ON DELETE SET NULL,
            host_referral_code TEXT,
            host_recruitment_id UUID REFERENCES host_recruitment_referrals(id) ON DELETE SET NULL,
            gross_item_amount INTEGER NOT NULL DEFAULT 0,
            rule_calculation_type TEXT NOT NULL CHECK (rule_calculation_type IN ('percentage', 'fixed')),
            rule_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
            rule_fixed_amount INTEGER NOT NULL DEFAULT 0,
            commission_amount INTEGER NOT NULL CHECK (commission_amount >= 0),
            net_payout_amount INTEGER NOT NULL CHECK (net_payout_amount >= 0),
            status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'eligible', 'approved', 'paid', 'rejected', 'reversed', 'voided')),
            eligible_at TIMESTAMPTZ,
            payout_request_id UUID REFERENCES payout_requests(id) ON DELETE SET NULL,
            payout_record_id UUID REFERENCES manual_payout_records(id) ON DELETE SET NULL,
            reversal_reason TEXT,
            notes TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          ALTER TABLE commission_ledger
            DROP CONSTRAINT IF EXISTS commission_ledger_status_check;
          ALTER TABLE commission_ledger
            ADD CONSTRAINT commission_ledger_status_check
            CHECK (status IN ('pending', 'eligible', 'approved', 'paid', 'rejected', 'reversed', 'voided'));

          CREATE UNIQUE INDEX IF NOT EXISTS idx_commission_ledger_booking_unique
            ON commission_ledger (booking_id, COALESCE(listing_slug, ''), commission_type, recipient_user_id)
            WHERE booking_id IS NOT NULL;

          CREATE UNIQUE INDEX IF NOT EXISTS idx_commission_ledger_recruitment_unique
            ON commission_ledger (host_recruitment_id, commission_type, recipient_user_id)
            WHERE host_recruitment_id IS NOT NULL;

          CREATE INDEX IF NOT EXISTS idx_commission_ledger_recipient
            ON commission_ledger (recipient_user_id, recipient_role, status, created_at DESC);
          CREATE INDEX IF NOT EXISTS idx_commission_ledger_booking
            ON commission_ledger (booking_id);
        `);

        // Ensure CMS header navigation "Earners Club" points to /become-an-earner/ instead of /become-a-host/
        await client
          .query(
            `UPDATE header_navigation_items
             SET href = '/become-an-earner/'
             WHERE LOWER(label) LIKE '%earner%club%'
               AND href IN ('/become-a-host', '/become-a-host/')`
          )
          .catch(() => {});

        // Backfill TRP-XXXXX referral codes for any existing hosts missing one
        const missingCodes = await client.query<{ id: string }>(
          "SELECT id FROM host_profiles WHERE referral_code IS NULL"
        );
        for (const row of missingCodes.rows) {
          for (let attempt = 0; attempt < 15; attempt += 1) {
            const code = `TRP-${randomCodePart(5)}`;
            try {
              const updated = await client.query(
                "UPDATE host_profiles SET referral_code = $1 WHERE id = $2 AND referral_code IS NULL",
                [code, row.id]
              );
              if ((updated.rowCount ?? 0) > 0) break;
            } catch (codeErr) {
              const pgErr = codeErr as { code?: string };
              if (pgErr.code !== "23505") throw codeErr;
            }
          }
        }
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
