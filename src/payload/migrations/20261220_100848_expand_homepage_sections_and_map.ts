import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_homepage_config_how_it_works_steps_icon_name" AS ENUM('Compass', 'KeyRound', 'ShieldCheck');
  CREATE TABLE "site_settings_social_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL
  );
  
  CREATE TABLE "homepage_config_how_it_works_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"step" varchar NOT NULL,
  	"icon_name" "enum_homepage_config_how_it_works_steps_icon_name" DEFAULT 'Compass',
  	"title" varchar NOT NULL,
  	"body" varchar NOT NULL
  );
  
  ALTER TABLE "homepage_config" ALTER COLUMN "hero_title" SET DEFAULT 'Curated Goa Stays, Yachts & Local Experiences';
  ALTER TABLE "homepage_config" ALTER COLUMN "hero_subtitle" SET DEFAULT 'Handpicked private-pool villas, Grand Island scuba adventures, cliffside sundowners, self-drive rides, and authentic Goan hospitality—all in one trusted marketplace.';
  ALTER TABLE "rentals" ADD COLUMN "geo_lat" numeric;
  ALTER TABLE "rentals" ADD COLUMN "geo_lng" numeric;
  ALTER TABLE "_rentals_v" ADD COLUMN "version_geo_lat" numeric;
  ALTER TABLE "_rentals_v" ADD COLUMN "version_geo_lng" numeric;
  ALTER TABLE "pages" ADD COLUMN "hero_eyebrow" varchar;
  ALTER TABLE "_pages_v" ADD COLUMN "version_hero_eyebrow" varchar;
  ALTER TABLE "footer_navigation" ADD COLUMN "explore_heading" varchar DEFAULT 'Explore Goa';
  ALTER TABLE "footer_navigation" ADD COLUMN "blog_heading" varchar DEFAULT 'Travel Journal';
  ALTER TABLE "footer_navigation" ADD COLUMN "company_heading" varchar DEFAULT 'Company & Support';
  ALTER TABLE "homepage_config" ADD COLUMN "hero_badge" varchar DEFAULT 'Anjuna · Vagator · Assagao · South Goa';
  ALTER TABLE "homepage_config" ADD COLUMN "reels_button_label" varchar DEFAULT 'Watch Goa Reels';
  ALTER TABLE "homepage_config" ADD COLUMN "explore_section_enabled" boolean DEFAULT true;
  ALTER TABLE "homepage_config" ADD COLUMN "explore_section_eyebrow" varchar DEFAULT '';
  ALTER TABLE "homepage_config" ADD COLUMN "explore_section_title" varchar DEFAULT 'Explore Goa Experiences' NOT NULL;
  ALTER TABLE "homepage_config" ADD COLUMN "explore_section_description" varchar DEFAULT 'Jump straight into Goa''s most popular bookings—from river cruises, private yachts, and water sports to luxury villas, rentals, and guided tours.';
  ALTER TABLE "homepage_config" ADD COLUMN "explore_section_action_label" varchar DEFAULT 'Browse All Experiences';
  ALTER TABLE "homepage_config" ADD COLUMN "explore_section_action_href" varchar DEFAULT '/experiences';
  ALTER TABLE "homepage_config" ADD COLUMN "reels_section_enabled" boolean DEFAULT true;
  ALTER TABLE "homepage_config" ADD COLUMN "reels_section_eyebrow" varchar DEFAULT 'Tripistry Goa Shorts';
  ALTER TABLE "homepage_config" ADD COLUMN "reels_section_title" varchar DEFAULT 'Watch Goa in Motion' NOT NULL;
  ALTER TABLE "homepage_config" ADD COLUMN "reels_section_description" varchar DEFAULT 'Swipe through vertical Goa reels—from Mandovi yacht sunsets and Assagao pool villas to Grand Island reefs and Dudhsagar trails.';
  ALTER TABLE "homepage_config" ADD COLUMN "reels_section_action_label" varchar DEFAULT 'Open Shorts Feed';
  ALTER TABLE "homepage_config" ADD COLUMN "reels_section_action_href" varchar DEFAULT '';
  ALTER TABLE "homepage_config" ADD COLUMN "categories_section_enabled" boolean DEFAULT true;
  ALTER TABLE "homepage_config" ADD COLUMN "categories_section_eyebrow" varchar DEFAULT 'Goa By Mood';
  ALTER TABLE "homepage_config" ADD COLUMN "categories_section_title" varchar DEFAULT 'Explore Goa Experience Categories' NOT NULL;
  ALTER TABLE "homepage_config" ADD COLUMN "categories_section_description" varchar DEFAULT 'From private-pool heritage villas in Assagao to Grand Island reefs, cliffside sundowners, and Fontainhas heritage trails.';
  ALTER TABLE "homepage_config" ADD COLUMN "categories_section_action_label" varchar DEFAULT 'All Experiences';
  ALTER TABLE "homepage_config" ADD COLUMN "categories_section_action_href" varchar DEFAULT '/experiences';
  ALTER TABLE "homepage_config" ADD COLUMN "collections_section_enabled" boolean DEFAULT true;
  ALTER TABLE "homepage_config" ADD COLUMN "collections_section_eyebrow" varchar DEFAULT 'Tripistry Ecosystem';
  ALTER TABLE "homepage_config" ADD COLUMN "collections_section_title" varchar DEFAULT 'Curated Collections' NOT NULL;
  ALTER TABLE "homepage_config" ADD COLUMN "collections_section_description" varchar DEFAULT 'Every layer of your Goa trip under one roof—experiences, local artisanal goods, and verified coastal mobility.';
  ALTER TABLE "homepage_config" ADD COLUMN "stays_section_enabled" boolean DEFAULT true;
  ALTER TABLE "homepage_config" ADD COLUMN "stays_section_eyebrow" varchar DEFAULT 'Handpicked Inventory';
  ALTER TABLE "homepage_config" ADD COLUMN "stays_section_title" varchar DEFAULT 'Exclusive Luxury Villas & Stays' NOT NULL;
  ALTER TABLE "homepage_config" ADD COLUMN "stays_section_description" varchar DEFAULT 'Verified private-pool villas, restored Indo-Portuguese manors, and beachfront South Goa retreats vetted by our Anjuna team.';
  ALTER TABLE "homepage_config" ADD COLUMN "stays_section_action_label" varchar DEFAULT 'Browse All Stays';
  ALTER TABLE "homepage_config" ADD COLUMN "stays_section_action_href" varchar DEFAULT '/stays';
  ALTER TABLE "homepage_config" ADD COLUMN "experiences_section_enabled" boolean DEFAULT true;
  ALTER TABLE "homepage_config" ADD COLUMN "experiences_section_eyebrow" varchar DEFAULT 'Local Adventures & Dining';
  ALTER TABLE "homepage_config" ADD COLUMN "experiences_section_title" varchar DEFAULT 'Curated Goa Experiences' NOT NULL;
  ALTER TABLE "homepage_config" ADD COLUMN "experiences_section_description" varchar DEFAULT 'Book Grand Island scuba combos, Dudhsagar 4x4 safaris, cliffside sundowner tables, and Fontainhas heritage walks with transparent pricing.';
  ALTER TABLE "homepage_config" ADD COLUMN "experiences_section_action_label" varchar DEFAULT 'View All Experiences';
  ALTER TABLE "homepage_config" ADD COLUMN "experiences_section_action_href" varchar DEFAULT '/experiences';
  ALTER TABLE "homepage_config" ADD COLUMN "packages_section_enabled" boolean DEFAULT true;
  ALTER TABLE "homepage_config" ADD COLUMN "packages_section_eyebrow" varchar DEFAULT '';
  ALTER TABLE "homepage_config" ADD COLUMN "packages_section_title" varchar DEFAULT 'Multi-Day Goa Tour Packages' NOT NULL;
  ALTER TABLE "homepage_config" ADD COLUMN "packages_section_description" varchar DEFAULT 'Complete 3-day to 7-day curated Goa itineraries bundling handpicked stays, private transfers, and signature coastal experiences.';
  ALTER TABLE "homepage_config" ADD COLUMN "packages_section_action_label" varchar DEFAULT 'View All Packages';
  ALTER TABLE "homepage_config" ADD COLUMN "packages_section_action_href" varchar DEFAULT '/experiences/?category=Sightseeing+%26+Tours';
  ALTER TABLE "homepage_config" ADD COLUMN "how_it_works_section_enabled" boolean DEFAULT true;
  ALTER TABLE "homepage_config" ADD COLUMN "how_it_works_section_eyebrow" varchar DEFAULT 'Simple & Transparent';
  ALTER TABLE "homepage_config" ADD COLUMN "how_it_works_section_title" varchar DEFAULT 'How Tripistry Works' NOT NULL;
  ALTER TABLE "homepage_config" ADD COLUMN "how_it_works_section_description" varchar DEFAULT 'Plan, bundle, and enjoy Goa without fragmented WhatsApp threads or last-minute surprises.';
  ALTER TABLE "homepage_config" ADD COLUMN "hosts_section_enabled" boolean DEFAULT true;
  ALTER TABLE "homepage_config" ADD COLUMN "hosts_section_eyebrow" varchar DEFAULT 'Trusted Local Community';
  ALTER TABLE "homepage_config" ADD COLUMN "hosts_section_title" varchar DEFAULT 'Meet Our Goa Hosts' NOT NULL;
  ALTER TABLE "homepage_config" ADD COLUMN "hosts_section_description" varchar DEFAULT 'Property curators, licensed yacht skippers, and Panjim heritage storytellers bringing authentic Goan warmth to every booking.';
  ALTER TABLE "homepage_config" ADD COLUMN "hosts_section_action_label" varchar DEFAULT 'Meet All Hosts';
  ALTER TABLE "homepage_config" ADD COLUMN "hosts_section_action_href" varchar DEFAULT '/hosts';
  ALTER TABLE "homepage_config" ADD COLUMN "blog_section_enabled" boolean DEFAULT true;
  ALTER TABLE "homepage_config" ADD COLUMN "blog_section_eyebrow" varchar DEFAULT 'Goa Journal';
  ALTER TABLE "homepage_config" ADD COLUMN "blog_section_title" varchar DEFAULT 'Local Stories, Itineraries & Guides' NOT NULL;
  ALTER TABLE "homepage_config" ADD COLUMN "blog_section_description" varchar DEFAULT 'Practical neighborhood breakdowns, yacht route guides, and hidden-gem itineraries written by Goa locals.';
  ALTER TABLE "homepage_config" ADD COLUMN "blog_section_action_label" varchar DEFAULT 'Read the Blog';
  ALTER TABLE "homepage_config" ADD COLUMN "blog_section_action_href" varchar DEFAULT '/blog';
  ALTER TABLE "homepage_config" ADD COLUMN "discovery_cta_enabled" boolean DEFAULT true;
  ALTER TABLE "homepage_config" ADD COLUMN "discovery_cta_badge" varchar DEFAULT 'Custom Goa Escapes';
  ALTER TABLE "homepage_config" ADD COLUMN "discovery_cta_title" varchar DEFAULT 'Ready for Private Yachts, Hidden Coves & Golden-Hour Goa?' NOT NULL;
  ALTER TABLE "homepage_config" ADD COLUMN "discovery_cta_description" varchar DEFAULT 'Whether you are planning a 4-day coastal itinerary, a sunset Mandovi yacht charter with drone coverage, or a self-drive expedition, browse our verified Goa fleet and experiences.';
  ALTER TABLE "homepage_config" ADD COLUMN "discovery_cta_primary_label" varchar DEFAULT 'Explore Yachts & Rentals';
  ALTER TABLE "homepage_config" ADD COLUMN "discovery_cta_primary_href" varchar DEFAULT '/rentals';
  ALTER TABLE "homepage_config" ADD COLUMN "discovery_cta_secondary_label" varchar DEFAULT 'View 4-Day Goa Package';
  ALTER TABLE "homepage_config" ADD COLUMN "discovery_cta_secondary_href" varchar DEFAULT '/experiences/goa-explorer-4-days-3-nights';
  ALTER TABLE "homepage_config" ADD COLUMN "discovery_cta_image_id" uuid;
  ALTER TABLE "homepage_config" ADD COLUMN "host_cta_enabled" boolean DEFAULT true;
  ALTER TABLE "homepage_config" ADD COLUMN "host_cta_eyebrow" varchar DEFAULT 'Tripistry Earners Club';
  ALTER TABLE "homepage_config" ADD COLUMN "host_cta_title" varchar DEFAULT 'Host Your Goa Villa, Experience, or Fleet on Tripistry' NOT NULL;
  ALTER TABLE "homepage_config" ADD COLUMN "host_cta_description" varchar DEFAULT 'Partner with our Anjuna concierge team to reach high-intent travelers seeking authentic Goan stays, water sports, culinary tables, and coastal rentals.';
  ALTER TABLE "homepage_config" ADD COLUMN "host_cta_action_label" varchar DEFAULT 'Join Earners Club';
  ALTER TABLE "homepage_config" ADD COLUMN "host_cta_action_href" varchar DEFAULT '/become-a-host';
  ALTER TABLE "site_settings_social_links" ADD CONSTRAINT "site_settings_social_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage_config_how_it_works_steps" ADD CONSTRAINT "homepage_config_how_it_works_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."homepage_config"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "site_settings_social_links_order_idx" ON "site_settings_social_links" USING btree ("_order");
  CREATE INDEX "site_settings_social_links_parent_id_idx" ON "site_settings_social_links" USING btree ("_parent_id");
  CREATE INDEX "homepage_config_how_it_works_steps_order_idx" ON "homepage_config_how_it_works_steps" USING btree ("_order");
  CREATE INDEX "homepage_config_how_it_works_steps_parent_id_idx" ON "homepage_config_how_it_works_steps" USING btree ("_parent_id");
  ALTER TABLE "homepage_config" ADD CONSTRAINT "homepage_config_discovery_cta_image_id_media_id_fk" FOREIGN KEY ("discovery_cta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "homepage_config_discovery_cta_discovery_cta_image_idx" ON "homepage_config" USING btree ("discovery_cta_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings_social_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "homepage_config_how_it_works_steps" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "site_settings_social_links" CASCADE;
  DROP TABLE "homepage_config_how_it_works_steps" CASCADE;
  ALTER TABLE "homepage_config" DROP CONSTRAINT "homepage_config_discovery_cta_image_id_media_id_fk";
  
  DROP INDEX "homepage_config_discovery_cta_discovery_cta_image_idx";
  ALTER TABLE "homepage_config" ALTER COLUMN "hero_title" DROP DEFAULT;
  ALTER TABLE "homepage_config" ALTER COLUMN "hero_subtitle" DROP DEFAULT;
  ALTER TABLE "rentals" DROP COLUMN "geo_lat";
  ALTER TABLE "rentals" DROP COLUMN "geo_lng";
  ALTER TABLE "_rentals_v" DROP COLUMN "version_geo_lat";
  ALTER TABLE "_rentals_v" DROP COLUMN "version_geo_lng";
  ALTER TABLE "pages" DROP COLUMN "hero_eyebrow";
  ALTER TABLE "_pages_v" DROP COLUMN "version_hero_eyebrow";
  ALTER TABLE "footer_navigation" DROP COLUMN "explore_heading";
  ALTER TABLE "footer_navigation" DROP COLUMN "blog_heading";
  ALTER TABLE "footer_navigation" DROP COLUMN "company_heading";
  ALTER TABLE "homepage_config" DROP COLUMN "hero_badge";
  ALTER TABLE "homepage_config" DROP COLUMN "reels_button_label";
  ALTER TABLE "homepage_config" DROP COLUMN "explore_section_enabled";
  ALTER TABLE "homepage_config" DROP COLUMN "explore_section_eyebrow";
  ALTER TABLE "homepage_config" DROP COLUMN "explore_section_title";
  ALTER TABLE "homepage_config" DROP COLUMN "explore_section_description";
  ALTER TABLE "homepage_config" DROP COLUMN "explore_section_action_label";
  ALTER TABLE "homepage_config" DROP COLUMN "explore_section_action_href";
  ALTER TABLE "homepage_config" DROP COLUMN "reels_section_enabled";
  ALTER TABLE "homepage_config" DROP COLUMN "reels_section_eyebrow";
  ALTER TABLE "homepage_config" DROP COLUMN "reels_section_title";
  ALTER TABLE "homepage_config" DROP COLUMN "reels_section_description";
  ALTER TABLE "homepage_config" DROP COLUMN "reels_section_action_label";
  ALTER TABLE "homepage_config" DROP COLUMN "reels_section_action_href";
  ALTER TABLE "homepage_config" DROP COLUMN "categories_section_enabled";
  ALTER TABLE "homepage_config" DROP COLUMN "categories_section_eyebrow";
  ALTER TABLE "homepage_config" DROP COLUMN "categories_section_title";
  ALTER TABLE "homepage_config" DROP COLUMN "categories_section_description";
  ALTER TABLE "homepage_config" DROP COLUMN "categories_section_action_label";
  ALTER TABLE "homepage_config" DROP COLUMN "categories_section_action_href";
  ALTER TABLE "homepage_config" DROP COLUMN "collections_section_enabled";
  ALTER TABLE "homepage_config" DROP COLUMN "collections_section_eyebrow";
  ALTER TABLE "homepage_config" DROP COLUMN "collections_section_title";
  ALTER TABLE "homepage_config" DROP COLUMN "collections_section_description";
  ALTER TABLE "homepage_config" DROP COLUMN "stays_section_enabled";
  ALTER TABLE "homepage_config" DROP COLUMN "stays_section_eyebrow";
  ALTER TABLE "homepage_config" DROP COLUMN "stays_section_title";
  ALTER TABLE "homepage_config" DROP COLUMN "stays_section_description";
  ALTER TABLE "homepage_config" DROP COLUMN "stays_section_action_label";
  ALTER TABLE "homepage_config" DROP COLUMN "stays_section_action_href";
  ALTER TABLE "homepage_config" DROP COLUMN "experiences_section_enabled";
  ALTER TABLE "homepage_config" DROP COLUMN "experiences_section_eyebrow";
  ALTER TABLE "homepage_config" DROP COLUMN "experiences_section_title";
  ALTER TABLE "homepage_config" DROP COLUMN "experiences_section_description";
  ALTER TABLE "homepage_config" DROP COLUMN "experiences_section_action_label";
  ALTER TABLE "homepage_config" DROP COLUMN "experiences_section_action_href";
  ALTER TABLE "homepage_config" DROP COLUMN "packages_section_enabled";
  ALTER TABLE "homepage_config" DROP COLUMN "packages_section_eyebrow";
  ALTER TABLE "homepage_config" DROP COLUMN "packages_section_title";
  ALTER TABLE "homepage_config" DROP COLUMN "packages_section_description";
  ALTER TABLE "homepage_config" DROP COLUMN "packages_section_action_label";
  ALTER TABLE "homepage_config" DROP COLUMN "packages_section_action_href";
  ALTER TABLE "homepage_config" DROP COLUMN "how_it_works_section_enabled";
  ALTER TABLE "homepage_config" DROP COLUMN "how_it_works_section_eyebrow";
  ALTER TABLE "homepage_config" DROP COLUMN "how_it_works_section_title";
  ALTER TABLE "homepage_config" DROP COLUMN "how_it_works_section_description";
  ALTER TABLE "homepage_config" DROP COLUMN "hosts_section_enabled";
  ALTER TABLE "homepage_config" DROP COLUMN "hosts_section_eyebrow";
  ALTER TABLE "homepage_config" DROP COLUMN "hosts_section_title";
  ALTER TABLE "homepage_config" DROP COLUMN "hosts_section_description";
  ALTER TABLE "homepage_config" DROP COLUMN "hosts_section_action_label";
  ALTER TABLE "homepage_config" DROP COLUMN "hosts_section_action_href";
  ALTER TABLE "homepage_config" DROP COLUMN "blog_section_enabled";
  ALTER TABLE "homepage_config" DROP COLUMN "blog_section_eyebrow";
  ALTER TABLE "homepage_config" DROP COLUMN "blog_section_title";
  ALTER TABLE "homepage_config" DROP COLUMN "blog_section_description";
  ALTER TABLE "homepage_config" DROP COLUMN "blog_section_action_label";
  ALTER TABLE "homepage_config" DROP COLUMN "blog_section_action_href";
  ALTER TABLE "homepage_config" DROP COLUMN "discovery_cta_enabled";
  ALTER TABLE "homepage_config" DROP COLUMN "discovery_cta_badge";
  ALTER TABLE "homepage_config" DROP COLUMN "discovery_cta_title";
  ALTER TABLE "homepage_config" DROP COLUMN "discovery_cta_description";
  ALTER TABLE "homepage_config" DROP COLUMN "discovery_cta_primary_label";
  ALTER TABLE "homepage_config" DROP COLUMN "discovery_cta_primary_href";
  ALTER TABLE "homepage_config" DROP COLUMN "discovery_cta_secondary_label";
  ALTER TABLE "homepage_config" DROP COLUMN "discovery_cta_secondary_href";
  ALTER TABLE "homepage_config" DROP COLUMN "discovery_cta_image_id";
  ALTER TABLE "homepage_config" DROP COLUMN "host_cta_enabled";
  ALTER TABLE "homepage_config" DROP COLUMN "host_cta_eyebrow";
  ALTER TABLE "homepage_config" DROP COLUMN "host_cta_title";
  ALTER TABLE "homepage_config" DROP COLUMN "host_cta_description";
  ALTER TABLE "homepage_config" DROP COLUMN "host_cta_action_label";
  ALTER TABLE "homepage_config" DROP COLUMN "host_cta_action_href";
  DROP TYPE "public"."enum_homepage_config_how_it_works_steps_icon_name";`)
}
