import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_cms_users_role" AS ENUM('super_admin', 'editor', 'author', 'viewer');
  CREATE TYPE "public"."enum_hosts_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__hosts_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_stays_category" AS ENUM('Luxury Villa', 'Heritage Portuguese Home', 'Boutique Hotel', 'Beachfront Cottage', 'Private Pool Estate');
  CREATE TYPE "public"."enum_stays_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__stays_v_version_category" AS ENUM('Luxury Villa', 'Heritage Portuguese Home', 'Boutique Hotel', 'Beachfront Cottage', 'Private Pool Estate');
  CREATE TYPE "public"."enum__stays_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_experiences_category" AS ENUM('Beaches & Water Sports', 'Adventure & Treks', 'Dining & Nightlife', 'Sightseeing & Tours', 'Culture & Hidden Gems');
  CREATE TYPE "public"."enum_experiences_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__experiences_v_version_category" AS ENUM('Beaches & Water Sports', 'Adventure & Treks', 'Dining & Nightlife', 'Sightseeing & Tours', 'Culture & Hidden Gems');
  CREATE TYPE "public"."enum__experiences_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_rentals_category" AS ENUM('Bike & Scooter', 'Self-Drive Car', 'Chauffeur Cab & Transfer', 'Private Yacht Charter');
  CREATE TYPE "public"."enum_rentals_price_unit" AS ENUM('day', 'hour', 'trip');
  CREATE TYPE "public"."enum_rentals_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__rentals_v_version_category" AS ENUM('Bike & Scooter', 'Self-Drive Car', 'Chauffeur Cab & Transfer', 'Private Yacht Charter');
  CREATE TYPE "public"."enum__rentals_v_version_price_unit" AS ENUM('day', 'hour', 'trip');
  CREATE TYPE "public"."enum__rentals_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_store_products_category" AS ENUM('Artisanal & Souvenirs', 'Wellness & Organics', 'Gourmet & Spices', 'Resort Fashion & Decor');
  CREATE TYPE "public"."enum_store_products_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__store_products_v_version_category" AS ENUM('Artisanal & Souvenirs', 'Wellness & Organics', 'Gourmet & Spices', 'Resort Fashion & Decor');
  CREATE TYPE "public"."enum__store_products_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_blog_posts_category" AS ENUM('Activities', 'Itinerary', 'Yacht', 'Stays');
  CREATE TYPE "public"."enum_blog_posts_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__blog_posts_v_version_category" AS ENUM('Activities', 'Itinerary', 'Yacht', 'Stays');
  CREATE TYPE "public"."enum__blog_posts_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_reels_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__reels_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_explore_categories_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__explore_categories_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_pages_template" AS ENUM('standard', 'legal');
  CREATE TYPE "public"."enum_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pages_v_version_template" AS ENUM('standard', 'legal');
  CREATE TYPE "public"."enum__pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_redirects_status_code" AS ENUM('301', '302');
  CREATE TABLE "cms_users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "cms_users" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"name" varchar NOT NULL,
  	"role" "enum_cms_users_role" DEFAULT 'editor' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "media" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"alt" varchar NOT NULL,
  	"caption" varchar,
  	"source_checksum" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_thumb_url" varchar,
  	"sizes_thumb_width" numeric,
  	"sizes_thumb_height" numeric,
  	"sizes_thumb_mime_type" varchar,
  	"sizes_thumb_filesize" numeric,
  	"sizes_thumb_filename" varchar,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar,
  	"sizes_hero_url" varchar,
  	"sizes_hero_width" numeric,
  	"sizes_hero_height" numeric,
  	"sizes_hero_mime_type" varchar,
  	"sizes_hero_filesize" numeric,
  	"sizes_hero_filename" varchar
  );
  
  CREATE TABLE "regions" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"active" boolean DEFAULT true,
  	"sort_order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "hosts_languages" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar
  );
  
  CREATE TABLE "hosts_specialties" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar
  );
  
  CREATE TABLE "hosts" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"name" varchar,
  	"slug" varchar,
  	"external_ref_id" varchar,
  	"role" varchar,
  	"location" varchar,
  	"member_since" varchar DEFAULT '2024',
  	"response_time" varchar DEFAULT 'Within 15 mins',
  	"verified" boolean DEFAULT true,
  	"avatar_id" uuid,
  	"cover_image_id" uuid,
  	"bio" varchar,
  	"editorial_metrics_rating_display" numeric DEFAULT 4.8,
  	"editorial_metrics_review_count_display" numeric DEFAULT 0,
  	"seo_meta_title" varchar,
  	"seo_meta_description" varchar,
  	"seo_og_image_id" uuid,
  	"seo_canonical_url" varchar,
  	"seo_no_index" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_hosts_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_hosts_v_version_languages" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"value" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_hosts_v_version_specialties" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"value" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_hosts_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_name" varchar,
  	"version_slug" varchar,
  	"version_external_ref_id" varchar,
  	"version_role" varchar,
  	"version_location" varchar,
  	"version_member_since" varchar DEFAULT '2024',
  	"version_response_time" varchar DEFAULT 'Within 15 mins',
  	"version_verified" boolean DEFAULT true,
  	"version_avatar_id" uuid,
  	"version_cover_image_id" uuid,
  	"version_bio" varchar,
  	"version_editorial_metrics_rating_display" numeric DEFAULT 4.8,
  	"version_editorial_metrics_review_count_display" numeric DEFAULT 0,
  	"version_seo_meta_title" varchar,
  	"version_seo_meta_description" varchar,
  	"version_seo_og_image_id" uuid,
  	"version_seo_canonical_url" varchar,
  	"version_seo_no_index" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__hosts_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "stays_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" uuid,
  	"caption" varchar
  );
  
  CREATE TABLE "stays_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar
  );
  
  CREATE TABLE "stays_amenities" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar
  );
  
  CREATE TABLE "stays" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"external_ref_id" varchar,
  	"category" "enum_stays_category",
  	"region_id" uuid,
  	"location" varchar,
  	"host_id" uuid,
  	"display_price_per_night" numeric,
  	"max_guests" numeric,
  	"bedrooms" numeric,
  	"bathrooms" numeric,
  	"featured" boolean DEFAULT false,
  	"instant_book_label" boolean DEFAULT true,
  	"cover_image_id" uuid,
  	"description" varchar,
  	"cancellation_policy" varchar,
  	"geo_lat" numeric,
  	"geo_lng" numeric,
  	"editorial_metrics_rating_display" numeric DEFAULT 4.8,
  	"editorial_metrics_review_count_display" numeric DEFAULT 0,
  	"seo_meta_title" varchar,
  	"seo_meta_description" varchar,
  	"seo_og_image_id" uuid,
  	"seo_canonical_url" varchar,
  	"seo_no_index" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_stays_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_stays_v_version_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"image_id" uuid,
  	"caption" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_stays_v_version_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"value" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_stays_v_version_amenities" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"value" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_stays_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_external_ref_id" varchar,
  	"version_category" "enum__stays_v_version_category",
  	"version_region_id" uuid,
  	"version_location" varchar,
  	"version_host_id" uuid,
  	"version_display_price_per_night" numeric,
  	"version_max_guests" numeric,
  	"version_bedrooms" numeric,
  	"version_bathrooms" numeric,
  	"version_featured" boolean DEFAULT false,
  	"version_instant_book_label" boolean DEFAULT true,
  	"version_cover_image_id" uuid,
  	"version_description" varchar,
  	"version_cancellation_policy" varchar,
  	"version_geo_lat" numeric,
  	"version_geo_lng" numeric,
  	"version_editorial_metrics_rating_display" numeric DEFAULT 4.8,
  	"version_editorial_metrics_review_count_display" numeric DEFAULT 0,
  	"version_seo_meta_title" varchar,
  	"version_seo_meta_description" varchar,
  	"version_seo_og_image_id" uuid,
  	"version_seo_canonical_url" varchar,
  	"version_seo_no_index" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__stays_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "experiences_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" uuid,
  	"caption" varchar
  );
  
  CREATE TABLE "experiences_time_slots" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar
  );
  
  CREATE TABLE "experiences_inclusions" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar
  );
  
  CREATE TABLE "experiences_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar
  );
  
  CREATE TABLE "experiences_itinerary" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"day" varchar,
  	"title" varchar,
  	"summary" varchar
  );
  
  CREATE TABLE "experiences" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"external_ref_id" varchar,
  	"category" "enum_experiences_category",
  	"region_id" uuid,
  	"location" varchar,
  	"host_id" uuid,
  	"display_price_per_person" numeric,
  	"duration" varchar,
  	"group_size" varchar,
  	"badge" varchar,
  	"featured" boolean DEFAULT false,
  	"cover_image_id" uuid,
  	"description" varchar,
  	"geo_lat" numeric,
  	"geo_lng" numeric,
  	"editorial_metrics_rating_display" numeric DEFAULT 4.8,
  	"editorial_metrics_review_count_display" numeric DEFAULT 0,
  	"seo_meta_title" varchar,
  	"seo_meta_description" varchar,
  	"seo_og_image_id" uuid,
  	"seo_canonical_url" varchar,
  	"seo_no_index" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_experiences_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_experiences_v_version_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"image_id" uuid,
  	"caption" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_experiences_v_version_time_slots" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"value" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_experiences_v_version_inclusions" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"value" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_experiences_v_version_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"value" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_experiences_v_version_itinerary" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"day" varchar,
  	"title" varchar,
  	"summary" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_experiences_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_external_ref_id" varchar,
  	"version_category" "enum__experiences_v_version_category",
  	"version_region_id" uuid,
  	"version_location" varchar,
  	"version_host_id" uuid,
  	"version_display_price_per_person" numeric,
  	"version_duration" varchar,
  	"version_group_size" varchar,
  	"version_badge" varchar,
  	"version_featured" boolean DEFAULT false,
  	"version_cover_image_id" uuid,
  	"version_description" varchar,
  	"version_geo_lat" numeric,
  	"version_geo_lng" numeric,
  	"version_editorial_metrics_rating_display" numeric DEFAULT 4.8,
  	"version_editorial_metrics_review_count_display" numeric DEFAULT 0,
  	"version_seo_meta_title" varchar,
  	"version_seo_meta_description" varchar,
  	"version_seo_og_image_id" uuid,
  	"version_seo_canonical_url" varchar,
  	"version_seo_no_index" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__experiences_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "rentals_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" uuid,
  	"caption" varchar
  );
  
  CREATE TABLE "rentals_specs" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar
  );
  
  CREATE TABLE "rentals_inclusions" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar
  );
  
  CREATE TABLE "rentals" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"external_ref_id" varchar,
  	"category" "enum_rentals_category",
  	"region_id" uuid,
  	"location" varchar,
  	"display_price" numeric,
  	"price_unit" "enum_rentals_price_unit" DEFAULT 'day',
  	"capacity" varchar,
  	"transmission" varchar,
  	"fuel_included" boolean DEFAULT false,
  	"driver_option" boolean DEFAULT false,
  	"badge" varchar,
  	"featured" boolean DEFAULT false,
  	"cover_image_id" uuid,
  	"description" varchar,
  	"editorial_metrics_rating_display" numeric DEFAULT 4.8,
  	"editorial_metrics_review_count_display" numeric DEFAULT 0,
  	"seo_meta_title" varchar,
  	"seo_meta_description" varchar,
  	"seo_og_image_id" uuid,
  	"seo_canonical_url" varchar,
  	"seo_no_index" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_rentals_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_rentals_v_version_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"image_id" uuid,
  	"caption" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rentals_v_version_specs" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"value" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rentals_v_version_inclusions" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"value" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rentals_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_external_ref_id" varchar,
  	"version_category" "enum__rentals_v_version_category",
  	"version_region_id" uuid,
  	"version_location" varchar,
  	"version_display_price" numeric,
  	"version_price_unit" "enum__rentals_v_version_price_unit" DEFAULT 'day',
  	"version_capacity" varchar,
  	"version_transmission" varchar,
  	"version_fuel_included" boolean DEFAULT false,
  	"version_driver_option" boolean DEFAULT false,
  	"version_badge" varchar,
  	"version_featured" boolean DEFAULT false,
  	"version_cover_image_id" uuid,
  	"version_description" varchar,
  	"version_editorial_metrics_rating_display" numeric DEFAULT 4.8,
  	"version_editorial_metrics_review_count_display" numeric DEFAULT 0,
  	"version_seo_meta_title" varchar,
  	"version_seo_meta_description" varchar,
  	"version_seo_og_image_id" uuid,
  	"version_seo_canonical_url" varchar,
  	"version_seo_no_index" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__rentals_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "store_products_details" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar
  );
  
  CREATE TABLE "store_products" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"external_ref_id" varchar,
  	"category" "enum_store_products_category",
  	"origin" varchar,
  	"display_price" numeric,
  	"compare_at_price" numeric,
  	"weight_or_size" varchar,
  	"badge" varchar,
  	"in_stock_label" boolean DEFAULT true,
  	"cover_image_id" uuid,
  	"description" varchar,
  	"editorial_metrics_rating_display" numeric DEFAULT 4.8,
  	"editorial_metrics_review_count_display" numeric DEFAULT 0,
  	"seo_meta_title" varchar,
  	"seo_meta_description" varchar,
  	"seo_og_image_id" uuid,
  	"seo_canonical_url" varchar,
  	"seo_no_index" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_store_products_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_store_products_v_version_details" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"value" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_store_products_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_external_ref_id" varchar,
  	"version_category" "enum__store_products_v_version_category",
  	"version_origin" varchar,
  	"version_display_price" numeric,
  	"version_compare_at_price" numeric,
  	"version_weight_or_size" varchar,
  	"version_badge" varchar,
  	"version_in_stock_label" boolean DEFAULT true,
  	"version_cover_image_id" uuid,
  	"version_description" varchar,
  	"version_editorial_metrics_rating_display" numeric DEFAULT 4.8,
  	"version_editorial_metrics_review_count_display" numeric DEFAULT 0,
  	"version_seo_meta_title" varchar,
  	"version_seo_meta_description" varchar,
  	"version_seo_og_image_id" uuid,
  	"version_seo_canonical_url" varchar,
  	"version_seo_no_index" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__store_products_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "blog_posts_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar
  );
  
  CREATE TABLE "blog_posts_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" varchar
  );
  
  CREATE TABLE "blog_posts" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"excerpt" varchar,
  	"category" "enum_blog_posts_category",
  	"published_at" timestamp(3) with time zone,
  	"read_time" varchar DEFAULT '5 min read',
  	"author" varchar,
  	"author_user_id" uuid,
  	"cover_image_id" uuid,
  	"content" jsonb,
  	"seo_meta_title" varchar,
  	"seo_meta_description" varchar,
  	"seo_og_image_id" uuid,
  	"seo_canonical_url" varchar,
  	"seo_no_index" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_blog_posts_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_blog_posts_v_version_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"value" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_blog_posts_v_version_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"heading" varchar,
  	"body" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_blog_posts_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_excerpt" varchar,
  	"version_category" "enum__blog_posts_v_version_category",
  	"version_published_at" timestamp(3) with time zone,
  	"version_read_time" varchar DEFAULT '5 min read',
  	"version_author" varchar,
  	"version_author_user_id" uuid,
  	"version_cover_image_id" uuid,
  	"version_content" jsonb,
  	"version_seo_meta_title" varchar,
  	"version_seo_meta_description" varchar,
  	"version_seo_og_image_id" uuid,
  	"version_seo_canonical_url" varchar,
  	"version_seo_no_index" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__blog_posts_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "reels" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"title" varchar,
  	"location" varchar,
  	"category" varchar,
  	"duration" varchar,
  	"views" varchar DEFAULT '0',
  	"likes" numeric DEFAULT 0,
  	"caption" varchar,
  	"image_id" uuid,
  	"video_url" varchar,
  	"cta_label" varchar,
  	"cta_href" varchar,
  	"sort_order" numeric DEFAULT 0,
  	"featured" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_reels_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_reels_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_title" varchar,
  	"version_location" varchar,
  	"version_category" varchar,
  	"version_duration" varchar,
  	"version_views" varchar DEFAULT '0',
  	"version_likes" numeric DEFAULT 0,
  	"version_caption" varchar,
  	"version_image_id" uuid,
  	"version_video_url" varchar,
  	"version_cta_label" varchar,
  	"version_cta_href" varchar,
  	"version_sort_order" numeric DEFAULT 0,
  	"version_featured" boolean DEFAULT true,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__reels_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "explore_categories" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"description" varchar,
  	"href" varchar,
  	"external" boolean DEFAULT false,
  	"sort_order" numeric DEFAULT 0,
  	"image_id" uuid,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_explore_categories_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_explore_categories_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_description" varchar,
  	"version_href" varchar,
  	"version_external" boolean DEFAULT false,
  	"version_sort_order" numeric DEFAULT 0,
  	"version_image_id" uuid,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__explore_categories_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "pages" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"template" "enum_pages_template" DEFAULT 'standard',
  	"hero_subtitle" varchar,
  	"last_updated_label" varchar,
  	"content" jsonb,
  	"seo_meta_title" varchar,
  	"seo_meta_description" varchar,
  	"seo_og_image_id" uuid,
  	"seo_canonical_url" varchar,
  	"seo_no_index" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_pages_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_template" "enum__pages_v_version_template" DEFAULT 'standard',
  	"version_hero_subtitle" varchar,
  	"version_last_updated_label" varchar,
  	"version_content" jsonb,
  	"version_seo_meta_title" varchar,
  	"version_seo_meta_description" varchar,
  	"version_seo_og_image_id" uuid,
  	"version_seo_canonical_url" varchar,
  	"version_seo_no_index" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "redirects" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"from_path" varchar NOT NULL,
  	"to_path" varchar NOT NULL,
  	"status_code" "enum_redirects_status_code" DEFAULT '301' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_kv" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"cms_users_id" uuid,
  	"media_id" uuid,
  	"regions_id" uuid,
  	"hosts_id" uuid,
  	"stays_id" uuid,
  	"experiences_id" uuid,
  	"rentals_id" uuid,
  	"store_products_id" uuid,
  	"blog_posts_id" uuid,
  	"reels_id" uuid,
  	"explore_categories_id" uuid,
  	"pages_id" uuid,
  	"redirects_id" uuid
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"cms_users_id" uuid
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "site_settings" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"company" varchar DEFAULT 'Tripistry Private Limited' NOT NULL,
  	"tagline" varchar,
  	"logo_id" uuid,
  	"address" varchar,
  	"phone" varchar,
  	"email" varchar,
  	"support_email" varchar,
  	"hours" varchar,
  	"default_og_image_id" uuid,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "header_navigation_items_children" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL,
  	"description" varchar
  );
  
  CREATE TABLE "header_navigation_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL
  );
  
  CREATE TABLE "header_navigation" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "footer_navigation_explore" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL
  );
  
  CREATE TABLE "footer_navigation_blog" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL
  );
  
  CREATE TABLE "footer_navigation_company" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL
  );
  
  CREATE TABLE "footer_navigation" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "homepage_config_experience_categories" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"subtitle" varchar,
  	"href" varchar NOT NULL,
  	"count_label" varchar,
  	"image_id" uuid
  );
  
  CREATE TABLE "homepage_config_curated_collections" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"description" varchar,
  	"cta" varchar,
  	"href" varchar NOT NULL,
  	"tag" varchar,
  	"image_id" uuid
  );
  
  CREATE TABLE "homepage_config" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"hero_title" varchar,
  	"hero_subtitle" varchar,
  	"hero_image_id" uuid,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "cms_users_sessions" ADD CONSTRAINT "cms_users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cms_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "hosts_languages" ADD CONSTRAINT "hosts_languages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."hosts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "hosts_specialties" ADD CONSTRAINT "hosts_specialties_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."hosts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "hosts" ADD CONSTRAINT "hosts_avatar_id_media_id_fk" FOREIGN KEY ("avatar_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "hosts" ADD CONSTRAINT "hosts_cover_image_id_media_id_fk" FOREIGN KEY ("cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "hosts" ADD CONSTRAINT "hosts_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_hosts_v_version_languages" ADD CONSTRAINT "_hosts_v_version_languages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_hosts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_hosts_v_version_specialties" ADD CONSTRAINT "_hosts_v_version_specialties_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_hosts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_hosts_v" ADD CONSTRAINT "_hosts_v_parent_id_hosts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."hosts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_hosts_v" ADD CONSTRAINT "_hosts_v_version_avatar_id_media_id_fk" FOREIGN KEY ("version_avatar_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_hosts_v" ADD CONSTRAINT "_hosts_v_version_cover_image_id_media_id_fk" FOREIGN KEY ("version_cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_hosts_v" ADD CONSTRAINT "_hosts_v_version_seo_og_image_id_media_id_fk" FOREIGN KEY ("version_seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "stays_gallery" ADD CONSTRAINT "stays_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "stays_gallery" ADD CONSTRAINT "stays_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."stays"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "stays_highlights" ADD CONSTRAINT "stays_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."stays"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "stays_amenities" ADD CONSTRAINT "stays_amenities_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."stays"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "stays" ADD CONSTRAINT "stays_region_id_regions_id_fk" FOREIGN KEY ("region_id") REFERENCES "public"."regions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "stays" ADD CONSTRAINT "stays_host_id_hosts_id_fk" FOREIGN KEY ("host_id") REFERENCES "public"."hosts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "stays" ADD CONSTRAINT "stays_cover_image_id_media_id_fk" FOREIGN KEY ("cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "stays" ADD CONSTRAINT "stays_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_stays_v_version_gallery" ADD CONSTRAINT "_stays_v_version_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_stays_v_version_gallery" ADD CONSTRAINT "_stays_v_version_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_stays_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_stays_v_version_highlights" ADD CONSTRAINT "_stays_v_version_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_stays_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_stays_v_version_amenities" ADD CONSTRAINT "_stays_v_version_amenities_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_stays_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_stays_v" ADD CONSTRAINT "_stays_v_parent_id_stays_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."stays"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_stays_v" ADD CONSTRAINT "_stays_v_version_region_id_regions_id_fk" FOREIGN KEY ("version_region_id") REFERENCES "public"."regions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_stays_v" ADD CONSTRAINT "_stays_v_version_host_id_hosts_id_fk" FOREIGN KEY ("version_host_id") REFERENCES "public"."hosts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_stays_v" ADD CONSTRAINT "_stays_v_version_cover_image_id_media_id_fk" FOREIGN KEY ("version_cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_stays_v" ADD CONSTRAINT "_stays_v_version_seo_og_image_id_media_id_fk" FOREIGN KEY ("version_seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "experiences_gallery" ADD CONSTRAINT "experiences_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "experiences_gallery" ADD CONSTRAINT "experiences_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."experiences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "experiences_time_slots" ADD CONSTRAINT "experiences_time_slots_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."experiences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "experiences_inclusions" ADD CONSTRAINT "experiences_inclusions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."experiences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "experiences_highlights" ADD CONSTRAINT "experiences_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."experiences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "experiences_itinerary" ADD CONSTRAINT "experiences_itinerary_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."experiences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "experiences" ADD CONSTRAINT "experiences_region_id_regions_id_fk" FOREIGN KEY ("region_id") REFERENCES "public"."regions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "experiences" ADD CONSTRAINT "experiences_host_id_hosts_id_fk" FOREIGN KEY ("host_id") REFERENCES "public"."hosts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "experiences" ADD CONSTRAINT "experiences_cover_image_id_media_id_fk" FOREIGN KEY ("cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "experiences" ADD CONSTRAINT "experiences_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_experiences_v_version_gallery" ADD CONSTRAINT "_experiences_v_version_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_experiences_v_version_gallery" ADD CONSTRAINT "_experiences_v_version_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_experiences_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_experiences_v_version_time_slots" ADD CONSTRAINT "_experiences_v_version_time_slots_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_experiences_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_experiences_v_version_inclusions" ADD CONSTRAINT "_experiences_v_version_inclusions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_experiences_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_experiences_v_version_highlights" ADD CONSTRAINT "_experiences_v_version_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_experiences_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_experiences_v_version_itinerary" ADD CONSTRAINT "_experiences_v_version_itinerary_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_experiences_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_experiences_v" ADD CONSTRAINT "_experiences_v_parent_id_experiences_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."experiences"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_experiences_v" ADD CONSTRAINT "_experiences_v_version_region_id_regions_id_fk" FOREIGN KEY ("version_region_id") REFERENCES "public"."regions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_experiences_v" ADD CONSTRAINT "_experiences_v_version_host_id_hosts_id_fk" FOREIGN KEY ("version_host_id") REFERENCES "public"."hosts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_experiences_v" ADD CONSTRAINT "_experiences_v_version_cover_image_id_media_id_fk" FOREIGN KEY ("version_cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_experiences_v" ADD CONSTRAINT "_experiences_v_version_seo_og_image_id_media_id_fk" FOREIGN KEY ("version_seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rentals_gallery" ADD CONSTRAINT "rentals_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rentals_gallery" ADD CONSTRAINT "rentals_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rentals"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rentals_specs" ADD CONSTRAINT "rentals_specs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rentals"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rentals_inclusions" ADD CONSTRAINT "rentals_inclusions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rentals"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rentals" ADD CONSTRAINT "rentals_region_id_regions_id_fk" FOREIGN KEY ("region_id") REFERENCES "public"."regions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rentals" ADD CONSTRAINT "rentals_cover_image_id_media_id_fk" FOREIGN KEY ("cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rentals" ADD CONSTRAINT "rentals_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rentals_v_version_gallery" ADD CONSTRAINT "_rentals_v_version_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rentals_v_version_gallery" ADD CONSTRAINT "_rentals_v_version_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rentals_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rentals_v_version_specs" ADD CONSTRAINT "_rentals_v_version_specs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rentals_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rentals_v_version_inclusions" ADD CONSTRAINT "_rentals_v_version_inclusions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rentals_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rentals_v" ADD CONSTRAINT "_rentals_v_parent_id_rentals_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rentals"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rentals_v" ADD CONSTRAINT "_rentals_v_version_region_id_regions_id_fk" FOREIGN KEY ("version_region_id") REFERENCES "public"."regions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rentals_v" ADD CONSTRAINT "_rentals_v_version_cover_image_id_media_id_fk" FOREIGN KEY ("version_cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rentals_v" ADD CONSTRAINT "_rentals_v_version_seo_og_image_id_media_id_fk" FOREIGN KEY ("version_seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "store_products_details" ADD CONSTRAINT "store_products_details_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."store_products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "store_products" ADD CONSTRAINT "store_products_cover_image_id_media_id_fk" FOREIGN KEY ("cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "store_products" ADD CONSTRAINT "store_products_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_store_products_v_version_details" ADD CONSTRAINT "_store_products_v_version_details_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_store_products_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_store_products_v" ADD CONSTRAINT "_store_products_v_parent_id_store_products_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."store_products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_store_products_v" ADD CONSTRAINT "_store_products_v_version_cover_image_id_media_id_fk" FOREIGN KEY ("version_cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_store_products_v" ADD CONSTRAINT "_store_products_v_version_seo_og_image_id_media_id_fk" FOREIGN KEY ("version_seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "blog_posts_tags" ADD CONSTRAINT "blog_posts_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."blog_posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "blog_posts_sections" ADD CONSTRAINT "blog_posts_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."blog_posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "blog_posts" ADD CONSTRAINT "blog_posts_author_user_id_cms_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."cms_users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "blog_posts" ADD CONSTRAINT "blog_posts_cover_image_id_media_id_fk" FOREIGN KEY ("cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "blog_posts" ADD CONSTRAINT "blog_posts_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_blog_posts_v_version_tags" ADD CONSTRAINT "_blog_posts_v_version_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_blog_posts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_blog_posts_v_version_sections" ADD CONSTRAINT "_blog_posts_v_version_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_blog_posts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_blog_posts_v" ADD CONSTRAINT "_blog_posts_v_parent_id_blog_posts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."blog_posts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_blog_posts_v" ADD CONSTRAINT "_blog_posts_v_version_author_user_id_cms_users_id_fk" FOREIGN KEY ("version_author_user_id") REFERENCES "public"."cms_users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_blog_posts_v" ADD CONSTRAINT "_blog_posts_v_version_cover_image_id_media_id_fk" FOREIGN KEY ("version_cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_blog_posts_v" ADD CONSTRAINT "_blog_posts_v_version_seo_og_image_id_media_id_fk" FOREIGN KEY ("version_seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reels" ADD CONSTRAINT "reels_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reels_v" ADD CONSTRAINT "_reels_v_parent_id_reels_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."reels"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reels_v" ADD CONSTRAINT "_reels_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "explore_categories" ADD CONSTRAINT "explore_categories_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_explore_categories_v" ADD CONSTRAINT "_explore_categories_v_parent_id_explore_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."explore_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_explore_categories_v" ADD CONSTRAINT "_explore_categories_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages" ADD CONSTRAINT "pages_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_version_seo_og_image_id_media_id_fk" FOREIGN KEY ("version_seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cms_users_fk" FOREIGN KEY ("cms_users_id") REFERENCES "public"."cms_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_regions_fk" FOREIGN KEY ("regions_id") REFERENCES "public"."regions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_hosts_fk" FOREIGN KEY ("hosts_id") REFERENCES "public"."hosts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_stays_fk" FOREIGN KEY ("stays_id") REFERENCES "public"."stays"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_experiences_fk" FOREIGN KEY ("experiences_id") REFERENCES "public"."experiences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_rentals_fk" FOREIGN KEY ("rentals_id") REFERENCES "public"."rentals"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_store_products_fk" FOREIGN KEY ("store_products_id") REFERENCES "public"."store_products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_blog_posts_fk" FOREIGN KEY ("blog_posts_id") REFERENCES "public"."blog_posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reels_fk" FOREIGN KEY ("reels_id") REFERENCES "public"."reels"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_explore_categories_fk" FOREIGN KEY ("explore_categories_id") REFERENCES "public"."explore_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_redirects_fk" FOREIGN KEY ("redirects_id") REFERENCES "public"."redirects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_cms_users_fk" FOREIGN KEY ("cms_users_id") REFERENCES "public"."cms_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_default_og_image_id_media_id_fk" FOREIGN KEY ("default_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "header_navigation_items_children" ADD CONSTRAINT "header_navigation_items_children_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."header_navigation_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "header_navigation_items" ADD CONSTRAINT "header_navigation_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."header_navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "footer_navigation_explore" ADD CONSTRAINT "footer_navigation_explore_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."footer_navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "footer_navigation_blog" ADD CONSTRAINT "footer_navigation_blog_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."footer_navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "footer_navigation_company" ADD CONSTRAINT "footer_navigation_company_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."footer_navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage_config_experience_categories" ADD CONSTRAINT "homepage_config_experience_categories_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "homepage_config_experience_categories" ADD CONSTRAINT "homepage_config_experience_categories_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."homepage_config"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage_config_curated_collections" ADD CONSTRAINT "homepage_config_curated_collections_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "homepage_config_curated_collections" ADD CONSTRAINT "homepage_config_curated_collections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."homepage_config"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage_config" ADD CONSTRAINT "homepage_config_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "cms_users_sessions_order_idx" ON "cms_users_sessions" USING btree ("_order");
  CREATE INDEX "cms_users_sessions_parent_id_idx" ON "cms_users_sessions" USING btree ("_parent_id");
  CREATE INDEX "cms_users_updated_at_idx" ON "cms_users" USING btree ("updated_at");
  CREATE INDEX "cms_users_created_at_idx" ON "cms_users" USING btree ("created_at");
  CREATE UNIQUE INDEX "cms_users_email_idx" ON "cms_users" USING btree ("email");
  CREATE INDEX "media_source_checksum_idx" ON "media" USING btree ("source_checksum");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_thumb_sizes_thumb_filename_idx" ON "media" USING btree ("sizes_thumb_filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "media" USING btree ("sizes_card_filename");
  CREATE INDEX "media_sizes_hero_sizes_hero_filename_idx" ON "media" USING btree ("sizes_hero_filename");
  CREATE UNIQUE INDEX "regions_name_idx" ON "regions" USING btree ("name");
  CREATE UNIQUE INDEX "regions_slug_idx" ON "regions" USING btree ("slug");
  CREATE INDEX "regions_sort_order_idx" ON "regions" USING btree ("sort_order");
  CREATE INDEX "regions_updated_at_idx" ON "regions" USING btree ("updated_at");
  CREATE INDEX "regions_created_at_idx" ON "regions" USING btree ("created_at");
  CREATE INDEX "hosts_languages_order_idx" ON "hosts_languages" USING btree ("_order");
  CREATE INDEX "hosts_languages_parent_id_idx" ON "hosts_languages" USING btree ("_parent_id");
  CREATE INDEX "hosts_specialties_order_idx" ON "hosts_specialties" USING btree ("_order");
  CREATE INDEX "hosts_specialties_parent_id_idx" ON "hosts_specialties" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "hosts_slug_idx" ON "hosts" USING btree ("slug");
  CREATE UNIQUE INDEX "hosts_external_ref_id_idx" ON "hosts" USING btree ("external_ref_id");
  CREATE INDEX "hosts_avatar_idx" ON "hosts" USING btree ("avatar_id");
  CREATE INDEX "hosts_cover_image_idx" ON "hosts" USING btree ("cover_image_id");
  CREATE INDEX "hosts_seo_seo_og_image_idx" ON "hosts" USING btree ("seo_og_image_id");
  CREATE INDEX "hosts_updated_at_idx" ON "hosts" USING btree ("updated_at");
  CREATE INDEX "hosts_created_at_idx" ON "hosts" USING btree ("created_at");
  CREATE INDEX "hosts__status_idx" ON "hosts" USING btree ("_status");
  CREATE INDEX "_hosts_v_version_languages_order_idx" ON "_hosts_v_version_languages" USING btree ("_order");
  CREATE INDEX "_hosts_v_version_languages_parent_id_idx" ON "_hosts_v_version_languages" USING btree ("_parent_id");
  CREATE INDEX "_hosts_v_version_specialties_order_idx" ON "_hosts_v_version_specialties" USING btree ("_order");
  CREATE INDEX "_hosts_v_version_specialties_parent_id_idx" ON "_hosts_v_version_specialties" USING btree ("_parent_id");
  CREATE INDEX "_hosts_v_parent_idx" ON "_hosts_v" USING btree ("parent_id");
  CREATE INDEX "_hosts_v_version_version_slug_idx" ON "_hosts_v" USING btree ("version_slug");
  CREATE INDEX "_hosts_v_version_version_external_ref_id_idx" ON "_hosts_v" USING btree ("version_external_ref_id");
  CREATE INDEX "_hosts_v_version_version_avatar_idx" ON "_hosts_v" USING btree ("version_avatar_id");
  CREATE INDEX "_hosts_v_version_version_cover_image_idx" ON "_hosts_v" USING btree ("version_cover_image_id");
  CREATE INDEX "_hosts_v_version_seo_version_seo_og_image_idx" ON "_hosts_v" USING btree ("version_seo_og_image_id");
  CREATE INDEX "_hosts_v_version_version_updated_at_idx" ON "_hosts_v" USING btree ("version_updated_at");
  CREATE INDEX "_hosts_v_version_version_created_at_idx" ON "_hosts_v" USING btree ("version_created_at");
  CREATE INDEX "_hosts_v_version_version__status_idx" ON "_hosts_v" USING btree ("version__status");
  CREATE INDEX "_hosts_v_created_at_idx" ON "_hosts_v" USING btree ("created_at");
  CREATE INDEX "_hosts_v_updated_at_idx" ON "_hosts_v" USING btree ("updated_at");
  CREATE INDEX "_hosts_v_latest_idx" ON "_hosts_v" USING btree ("latest");
  CREATE INDEX "_hosts_v_autosave_idx" ON "_hosts_v" USING btree ("autosave");
  CREATE INDEX "stays_gallery_order_idx" ON "stays_gallery" USING btree ("_order");
  CREATE INDEX "stays_gallery_parent_id_idx" ON "stays_gallery" USING btree ("_parent_id");
  CREATE INDEX "stays_gallery_image_idx" ON "stays_gallery" USING btree ("image_id");
  CREATE INDEX "stays_highlights_order_idx" ON "stays_highlights" USING btree ("_order");
  CREATE INDEX "stays_highlights_parent_id_idx" ON "stays_highlights" USING btree ("_parent_id");
  CREATE INDEX "stays_amenities_order_idx" ON "stays_amenities" USING btree ("_order");
  CREATE INDEX "stays_amenities_parent_id_idx" ON "stays_amenities" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "stays_slug_idx" ON "stays" USING btree ("slug");
  CREATE UNIQUE INDEX "stays_external_ref_id_idx" ON "stays" USING btree ("external_ref_id");
  CREATE INDEX "stays_category_idx" ON "stays" USING btree ("category");
  CREATE INDEX "stays_region_idx" ON "stays" USING btree ("region_id");
  CREATE INDEX "stays_host_idx" ON "stays" USING btree ("host_id");
  CREATE INDEX "stays_featured_idx" ON "stays" USING btree ("featured");
  CREATE INDEX "stays_cover_image_idx" ON "stays" USING btree ("cover_image_id");
  CREATE INDEX "stays_seo_seo_og_image_idx" ON "stays" USING btree ("seo_og_image_id");
  CREATE INDEX "stays_updated_at_idx" ON "stays" USING btree ("updated_at");
  CREATE INDEX "stays_created_at_idx" ON "stays" USING btree ("created_at");
  CREATE INDEX "stays__status_idx" ON "stays" USING btree ("_status");
  CREATE INDEX "_status_featured_idx" ON "stays" USING btree ("_status","featured");
  CREATE INDEX "_status_category_displayPricePerNight_idx" ON "stays" USING btree ("_status","category","display_price_per_night");
  CREATE INDEX "_stays_v_version_gallery_order_idx" ON "_stays_v_version_gallery" USING btree ("_order");
  CREATE INDEX "_stays_v_version_gallery_parent_id_idx" ON "_stays_v_version_gallery" USING btree ("_parent_id");
  CREATE INDEX "_stays_v_version_gallery_image_idx" ON "_stays_v_version_gallery" USING btree ("image_id");
  CREATE INDEX "_stays_v_version_highlights_order_idx" ON "_stays_v_version_highlights" USING btree ("_order");
  CREATE INDEX "_stays_v_version_highlights_parent_id_idx" ON "_stays_v_version_highlights" USING btree ("_parent_id");
  CREATE INDEX "_stays_v_version_amenities_order_idx" ON "_stays_v_version_amenities" USING btree ("_order");
  CREATE INDEX "_stays_v_version_amenities_parent_id_idx" ON "_stays_v_version_amenities" USING btree ("_parent_id");
  CREATE INDEX "_stays_v_parent_idx" ON "_stays_v" USING btree ("parent_id");
  CREATE INDEX "_stays_v_version_version_slug_idx" ON "_stays_v" USING btree ("version_slug");
  CREATE INDEX "_stays_v_version_version_external_ref_id_idx" ON "_stays_v" USING btree ("version_external_ref_id");
  CREATE INDEX "_stays_v_version_version_category_idx" ON "_stays_v" USING btree ("version_category");
  CREATE INDEX "_stays_v_version_version_region_idx" ON "_stays_v" USING btree ("version_region_id");
  CREATE INDEX "_stays_v_version_version_host_idx" ON "_stays_v" USING btree ("version_host_id");
  CREATE INDEX "_stays_v_version_version_featured_idx" ON "_stays_v" USING btree ("version_featured");
  CREATE INDEX "_stays_v_version_version_cover_image_idx" ON "_stays_v" USING btree ("version_cover_image_id");
  CREATE INDEX "_stays_v_version_seo_version_seo_og_image_idx" ON "_stays_v" USING btree ("version_seo_og_image_id");
  CREATE INDEX "_stays_v_version_version_updated_at_idx" ON "_stays_v" USING btree ("version_updated_at");
  CREATE INDEX "_stays_v_version_version_created_at_idx" ON "_stays_v" USING btree ("version_created_at");
  CREATE INDEX "_stays_v_version_version__status_idx" ON "_stays_v" USING btree ("version__status");
  CREATE INDEX "_stays_v_created_at_idx" ON "_stays_v" USING btree ("created_at");
  CREATE INDEX "_stays_v_updated_at_idx" ON "_stays_v" USING btree ("updated_at");
  CREATE INDEX "_stays_v_latest_idx" ON "_stays_v" USING btree ("latest");
  CREATE INDEX "_stays_v_autosave_idx" ON "_stays_v" USING btree ("autosave");
  CREATE INDEX "version__status_version_featured_idx" ON "_stays_v" USING btree ("version__status","version_featured");
  CREATE INDEX "version__status_version_category_version_displayPricePer_idx" ON "_stays_v" USING btree ("version__status","version_category","version_display_price_per_night");
  CREATE INDEX "experiences_gallery_order_idx" ON "experiences_gallery" USING btree ("_order");
  CREATE INDEX "experiences_gallery_parent_id_idx" ON "experiences_gallery" USING btree ("_parent_id");
  CREATE INDEX "experiences_gallery_image_idx" ON "experiences_gallery" USING btree ("image_id");
  CREATE INDEX "experiences_time_slots_order_idx" ON "experiences_time_slots" USING btree ("_order");
  CREATE INDEX "experiences_time_slots_parent_id_idx" ON "experiences_time_slots" USING btree ("_parent_id");
  CREATE INDEX "experiences_inclusions_order_idx" ON "experiences_inclusions" USING btree ("_order");
  CREATE INDEX "experiences_inclusions_parent_id_idx" ON "experiences_inclusions" USING btree ("_parent_id");
  CREATE INDEX "experiences_highlights_order_idx" ON "experiences_highlights" USING btree ("_order");
  CREATE INDEX "experiences_highlights_parent_id_idx" ON "experiences_highlights" USING btree ("_parent_id");
  CREATE INDEX "experiences_itinerary_order_idx" ON "experiences_itinerary" USING btree ("_order");
  CREATE INDEX "experiences_itinerary_parent_id_idx" ON "experiences_itinerary" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "experiences_slug_idx" ON "experiences" USING btree ("slug");
  CREATE UNIQUE INDEX "experiences_external_ref_id_idx" ON "experiences" USING btree ("external_ref_id");
  CREATE INDEX "experiences_category_idx" ON "experiences" USING btree ("category");
  CREATE INDEX "experiences_region_idx" ON "experiences" USING btree ("region_id");
  CREATE INDEX "experiences_host_idx" ON "experiences" USING btree ("host_id");
  CREATE INDEX "experiences_featured_idx" ON "experiences" USING btree ("featured");
  CREATE INDEX "experiences_cover_image_idx" ON "experiences" USING btree ("cover_image_id");
  CREATE INDEX "experiences_seo_seo_og_image_idx" ON "experiences" USING btree ("seo_og_image_id");
  CREATE INDEX "experiences_updated_at_idx" ON "experiences" USING btree ("updated_at");
  CREATE INDEX "experiences_created_at_idx" ON "experiences" USING btree ("created_at");
  CREATE INDEX "experiences__status_idx" ON "experiences" USING btree ("_status");
  CREATE INDEX "_status_featured_1_idx" ON "experiences" USING btree ("_status","featured");
  CREATE INDEX "_status_category_displayPricePerPerson_idx" ON "experiences" USING btree ("_status","category","display_price_per_person");
  CREATE INDEX "_experiences_v_version_gallery_order_idx" ON "_experiences_v_version_gallery" USING btree ("_order");
  CREATE INDEX "_experiences_v_version_gallery_parent_id_idx" ON "_experiences_v_version_gallery" USING btree ("_parent_id");
  CREATE INDEX "_experiences_v_version_gallery_image_idx" ON "_experiences_v_version_gallery" USING btree ("image_id");
  CREATE INDEX "_experiences_v_version_time_slots_order_idx" ON "_experiences_v_version_time_slots" USING btree ("_order");
  CREATE INDEX "_experiences_v_version_time_slots_parent_id_idx" ON "_experiences_v_version_time_slots" USING btree ("_parent_id");
  CREATE INDEX "_experiences_v_version_inclusions_order_idx" ON "_experiences_v_version_inclusions" USING btree ("_order");
  CREATE INDEX "_experiences_v_version_inclusions_parent_id_idx" ON "_experiences_v_version_inclusions" USING btree ("_parent_id");
  CREATE INDEX "_experiences_v_version_highlights_order_idx" ON "_experiences_v_version_highlights" USING btree ("_order");
  CREATE INDEX "_experiences_v_version_highlights_parent_id_idx" ON "_experiences_v_version_highlights" USING btree ("_parent_id");
  CREATE INDEX "_experiences_v_version_itinerary_order_idx" ON "_experiences_v_version_itinerary" USING btree ("_order");
  CREATE INDEX "_experiences_v_version_itinerary_parent_id_idx" ON "_experiences_v_version_itinerary" USING btree ("_parent_id");
  CREATE INDEX "_experiences_v_parent_idx" ON "_experiences_v" USING btree ("parent_id");
  CREATE INDEX "_experiences_v_version_version_slug_idx" ON "_experiences_v" USING btree ("version_slug");
  CREATE INDEX "_experiences_v_version_version_external_ref_id_idx" ON "_experiences_v" USING btree ("version_external_ref_id");
  CREATE INDEX "_experiences_v_version_version_category_idx" ON "_experiences_v" USING btree ("version_category");
  CREATE INDEX "_experiences_v_version_version_region_idx" ON "_experiences_v" USING btree ("version_region_id");
  CREATE INDEX "_experiences_v_version_version_host_idx" ON "_experiences_v" USING btree ("version_host_id");
  CREATE INDEX "_experiences_v_version_version_featured_idx" ON "_experiences_v" USING btree ("version_featured");
  CREATE INDEX "_experiences_v_version_version_cover_image_idx" ON "_experiences_v" USING btree ("version_cover_image_id");
  CREATE INDEX "_experiences_v_version_seo_version_seo_og_image_idx" ON "_experiences_v" USING btree ("version_seo_og_image_id");
  CREATE INDEX "_experiences_v_version_version_updated_at_idx" ON "_experiences_v" USING btree ("version_updated_at");
  CREATE INDEX "_experiences_v_version_version_created_at_idx" ON "_experiences_v" USING btree ("version_created_at");
  CREATE INDEX "_experiences_v_version_version__status_idx" ON "_experiences_v" USING btree ("version__status");
  CREATE INDEX "_experiences_v_created_at_idx" ON "_experiences_v" USING btree ("created_at");
  CREATE INDEX "_experiences_v_updated_at_idx" ON "_experiences_v" USING btree ("updated_at");
  CREATE INDEX "_experiences_v_latest_idx" ON "_experiences_v" USING btree ("latest");
  CREATE INDEX "_experiences_v_autosave_idx" ON "_experiences_v" USING btree ("autosave");
  CREATE INDEX "version__status_version_featured_1_idx" ON "_experiences_v" USING btree ("version__status","version_featured");
  CREATE INDEX "version__status_version_category_version_displayPriceP_1_idx" ON "_experiences_v" USING btree ("version__status","version_category","version_display_price_per_person");
  CREATE INDEX "rentals_gallery_order_idx" ON "rentals_gallery" USING btree ("_order");
  CREATE INDEX "rentals_gallery_parent_id_idx" ON "rentals_gallery" USING btree ("_parent_id");
  CREATE INDEX "rentals_gallery_image_idx" ON "rentals_gallery" USING btree ("image_id");
  CREATE INDEX "rentals_specs_order_idx" ON "rentals_specs" USING btree ("_order");
  CREATE INDEX "rentals_specs_parent_id_idx" ON "rentals_specs" USING btree ("_parent_id");
  CREATE INDEX "rentals_inclusions_order_idx" ON "rentals_inclusions" USING btree ("_order");
  CREATE INDEX "rentals_inclusions_parent_id_idx" ON "rentals_inclusions" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "rentals_slug_idx" ON "rentals" USING btree ("slug");
  CREATE UNIQUE INDEX "rentals_external_ref_id_idx" ON "rentals" USING btree ("external_ref_id");
  CREATE INDEX "rentals_category_idx" ON "rentals" USING btree ("category");
  CREATE INDEX "rentals_region_idx" ON "rentals" USING btree ("region_id");
  CREATE INDEX "rentals_featured_idx" ON "rentals" USING btree ("featured");
  CREATE INDEX "rentals_cover_image_idx" ON "rentals" USING btree ("cover_image_id");
  CREATE INDEX "rentals_seo_seo_og_image_idx" ON "rentals" USING btree ("seo_og_image_id");
  CREATE INDEX "rentals_updated_at_idx" ON "rentals" USING btree ("updated_at");
  CREATE INDEX "rentals_created_at_idx" ON "rentals" USING btree ("created_at");
  CREATE INDEX "rentals__status_idx" ON "rentals" USING btree ("_status");
  CREATE INDEX "_status_category_displayPrice_idx" ON "rentals" USING btree ("_status","category","display_price");
  CREATE INDEX "_rentals_v_version_gallery_order_idx" ON "_rentals_v_version_gallery" USING btree ("_order");
  CREATE INDEX "_rentals_v_version_gallery_parent_id_idx" ON "_rentals_v_version_gallery" USING btree ("_parent_id");
  CREATE INDEX "_rentals_v_version_gallery_image_idx" ON "_rentals_v_version_gallery" USING btree ("image_id");
  CREATE INDEX "_rentals_v_version_specs_order_idx" ON "_rentals_v_version_specs" USING btree ("_order");
  CREATE INDEX "_rentals_v_version_specs_parent_id_idx" ON "_rentals_v_version_specs" USING btree ("_parent_id");
  CREATE INDEX "_rentals_v_version_inclusions_order_idx" ON "_rentals_v_version_inclusions" USING btree ("_order");
  CREATE INDEX "_rentals_v_version_inclusions_parent_id_idx" ON "_rentals_v_version_inclusions" USING btree ("_parent_id");
  CREATE INDEX "_rentals_v_parent_idx" ON "_rentals_v" USING btree ("parent_id");
  CREATE INDEX "_rentals_v_version_version_slug_idx" ON "_rentals_v" USING btree ("version_slug");
  CREATE INDEX "_rentals_v_version_version_external_ref_id_idx" ON "_rentals_v" USING btree ("version_external_ref_id");
  CREATE INDEX "_rentals_v_version_version_category_idx" ON "_rentals_v" USING btree ("version_category");
  CREATE INDEX "_rentals_v_version_version_region_idx" ON "_rentals_v" USING btree ("version_region_id");
  CREATE INDEX "_rentals_v_version_version_featured_idx" ON "_rentals_v" USING btree ("version_featured");
  CREATE INDEX "_rentals_v_version_version_cover_image_idx" ON "_rentals_v" USING btree ("version_cover_image_id");
  CREATE INDEX "_rentals_v_version_seo_version_seo_og_image_idx" ON "_rentals_v" USING btree ("version_seo_og_image_id");
  CREATE INDEX "_rentals_v_version_version_updated_at_idx" ON "_rentals_v" USING btree ("version_updated_at");
  CREATE INDEX "_rentals_v_version_version_created_at_idx" ON "_rentals_v" USING btree ("version_created_at");
  CREATE INDEX "_rentals_v_version_version__status_idx" ON "_rentals_v" USING btree ("version__status");
  CREATE INDEX "_rentals_v_created_at_idx" ON "_rentals_v" USING btree ("created_at");
  CREATE INDEX "_rentals_v_updated_at_idx" ON "_rentals_v" USING btree ("updated_at");
  CREATE INDEX "_rentals_v_latest_idx" ON "_rentals_v" USING btree ("latest");
  CREATE INDEX "_rentals_v_autosave_idx" ON "_rentals_v" USING btree ("autosave");
  CREATE INDEX "version__status_version_category_version_displayPrice_idx" ON "_rentals_v" USING btree ("version__status","version_category","version_display_price");
  CREATE INDEX "store_products_details_order_idx" ON "store_products_details" USING btree ("_order");
  CREATE INDEX "store_products_details_parent_id_idx" ON "store_products_details" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "store_products_slug_idx" ON "store_products" USING btree ("slug");
  CREATE UNIQUE INDEX "store_products_external_ref_id_idx" ON "store_products" USING btree ("external_ref_id");
  CREATE INDEX "store_products_category_idx" ON "store_products" USING btree ("category");
  CREATE INDEX "store_products_cover_image_idx" ON "store_products" USING btree ("cover_image_id");
  CREATE INDEX "store_products_seo_seo_og_image_idx" ON "store_products" USING btree ("seo_og_image_id");
  CREATE INDEX "store_products_updated_at_idx" ON "store_products" USING btree ("updated_at");
  CREATE INDEX "store_products_created_at_idx" ON "store_products" USING btree ("created_at");
  CREATE INDEX "store_products__status_idx" ON "store_products" USING btree ("_status");
  CREATE INDEX "_status_category_inStockLabel_idx" ON "store_products" USING btree ("_status","category","in_stock_label");
  CREATE INDEX "_store_products_v_version_details_order_idx" ON "_store_products_v_version_details" USING btree ("_order");
  CREATE INDEX "_store_products_v_version_details_parent_id_idx" ON "_store_products_v_version_details" USING btree ("_parent_id");
  CREATE INDEX "_store_products_v_parent_idx" ON "_store_products_v" USING btree ("parent_id");
  CREATE INDEX "_store_products_v_version_version_slug_idx" ON "_store_products_v" USING btree ("version_slug");
  CREATE INDEX "_store_products_v_version_version_external_ref_id_idx" ON "_store_products_v" USING btree ("version_external_ref_id");
  CREATE INDEX "_store_products_v_version_version_category_idx" ON "_store_products_v" USING btree ("version_category");
  CREATE INDEX "_store_products_v_version_version_cover_image_idx" ON "_store_products_v" USING btree ("version_cover_image_id");
  CREATE INDEX "_store_products_v_version_seo_version_seo_og_image_idx" ON "_store_products_v" USING btree ("version_seo_og_image_id");
  CREATE INDEX "_store_products_v_version_version_updated_at_idx" ON "_store_products_v" USING btree ("version_updated_at");
  CREATE INDEX "_store_products_v_version_version_created_at_idx" ON "_store_products_v" USING btree ("version_created_at");
  CREATE INDEX "_store_products_v_version_version__status_idx" ON "_store_products_v" USING btree ("version__status");
  CREATE INDEX "_store_products_v_created_at_idx" ON "_store_products_v" USING btree ("created_at");
  CREATE INDEX "_store_products_v_updated_at_idx" ON "_store_products_v" USING btree ("updated_at");
  CREATE INDEX "_store_products_v_latest_idx" ON "_store_products_v" USING btree ("latest");
  CREATE INDEX "_store_products_v_autosave_idx" ON "_store_products_v" USING btree ("autosave");
  CREATE INDEX "version__status_version_category_version_inStockLabel_idx" ON "_store_products_v" USING btree ("version__status","version_category","version_in_stock_label");
  CREATE INDEX "blog_posts_tags_order_idx" ON "blog_posts_tags" USING btree ("_order");
  CREATE INDEX "blog_posts_tags_parent_id_idx" ON "blog_posts_tags" USING btree ("_parent_id");
  CREATE INDEX "blog_posts_sections_order_idx" ON "blog_posts_sections" USING btree ("_order");
  CREATE INDEX "blog_posts_sections_parent_id_idx" ON "blog_posts_sections" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "blog_posts_slug_idx" ON "blog_posts" USING btree ("slug");
  CREATE INDEX "blog_posts_category_idx" ON "blog_posts" USING btree ("category");
  CREATE INDEX "blog_posts_published_at_idx" ON "blog_posts" USING btree ("published_at");
  CREATE INDEX "blog_posts_author_user_idx" ON "blog_posts" USING btree ("author_user_id");
  CREATE INDEX "blog_posts_cover_image_idx" ON "blog_posts" USING btree ("cover_image_id");
  CREATE INDEX "blog_posts_seo_seo_og_image_idx" ON "blog_posts" USING btree ("seo_og_image_id");
  CREATE INDEX "blog_posts_updated_at_idx" ON "blog_posts" USING btree ("updated_at");
  CREATE INDEX "blog_posts_created_at_idx" ON "blog_posts" USING btree ("created_at");
  CREATE INDEX "blog_posts__status_idx" ON "blog_posts" USING btree ("_status");
  CREATE INDEX "_status_category_publishedAt_idx" ON "blog_posts" USING btree ("_status","category","published_at");
  CREATE INDEX "_blog_posts_v_version_tags_order_idx" ON "_blog_posts_v_version_tags" USING btree ("_order");
  CREATE INDEX "_blog_posts_v_version_tags_parent_id_idx" ON "_blog_posts_v_version_tags" USING btree ("_parent_id");
  CREATE INDEX "_blog_posts_v_version_sections_order_idx" ON "_blog_posts_v_version_sections" USING btree ("_order");
  CREATE INDEX "_blog_posts_v_version_sections_parent_id_idx" ON "_blog_posts_v_version_sections" USING btree ("_parent_id");
  CREATE INDEX "_blog_posts_v_parent_idx" ON "_blog_posts_v" USING btree ("parent_id");
  CREATE INDEX "_blog_posts_v_version_version_slug_idx" ON "_blog_posts_v" USING btree ("version_slug");
  CREATE INDEX "_blog_posts_v_version_version_category_idx" ON "_blog_posts_v" USING btree ("version_category");
  CREATE INDEX "_blog_posts_v_version_version_published_at_idx" ON "_blog_posts_v" USING btree ("version_published_at");
  CREATE INDEX "_blog_posts_v_version_version_author_user_idx" ON "_blog_posts_v" USING btree ("version_author_user_id");
  CREATE INDEX "_blog_posts_v_version_version_cover_image_idx" ON "_blog_posts_v" USING btree ("version_cover_image_id");
  CREATE INDEX "_blog_posts_v_version_seo_version_seo_og_image_idx" ON "_blog_posts_v" USING btree ("version_seo_og_image_id");
  CREATE INDEX "_blog_posts_v_version_version_updated_at_idx" ON "_blog_posts_v" USING btree ("version_updated_at");
  CREATE INDEX "_blog_posts_v_version_version_created_at_idx" ON "_blog_posts_v" USING btree ("version_created_at");
  CREATE INDEX "_blog_posts_v_version_version__status_idx" ON "_blog_posts_v" USING btree ("version__status");
  CREATE INDEX "_blog_posts_v_created_at_idx" ON "_blog_posts_v" USING btree ("created_at");
  CREATE INDEX "_blog_posts_v_updated_at_idx" ON "_blog_posts_v" USING btree ("updated_at");
  CREATE INDEX "_blog_posts_v_latest_idx" ON "_blog_posts_v" USING btree ("latest");
  CREATE INDEX "_blog_posts_v_autosave_idx" ON "_blog_posts_v" USING btree ("autosave");
  CREATE INDEX "version__status_version_category_version_publishedAt_idx" ON "_blog_posts_v" USING btree ("version__status","version_category","version_published_at");
  CREATE INDEX "reels_image_idx" ON "reels" USING btree ("image_id");
  CREATE INDEX "reels_sort_order_idx" ON "reels" USING btree ("sort_order");
  CREATE INDEX "reels_updated_at_idx" ON "reels" USING btree ("updated_at");
  CREATE INDEX "reels_created_at_idx" ON "reels" USING btree ("created_at");
  CREATE INDEX "reels__status_idx" ON "reels" USING btree ("_status");
  CREATE INDEX "_status_sortOrder_idx" ON "reels" USING btree ("_status","sort_order");
  CREATE INDEX "_reels_v_parent_idx" ON "_reels_v" USING btree ("parent_id");
  CREATE INDEX "_reels_v_version_version_image_idx" ON "_reels_v" USING btree ("version_image_id");
  CREATE INDEX "_reels_v_version_version_sort_order_idx" ON "_reels_v" USING btree ("version_sort_order");
  CREATE INDEX "_reels_v_version_version_updated_at_idx" ON "_reels_v" USING btree ("version_updated_at");
  CREATE INDEX "_reels_v_version_version_created_at_idx" ON "_reels_v" USING btree ("version_created_at");
  CREATE INDEX "_reels_v_version_version__status_idx" ON "_reels_v" USING btree ("version__status");
  CREATE INDEX "_reels_v_created_at_idx" ON "_reels_v" USING btree ("created_at");
  CREATE INDEX "_reels_v_updated_at_idx" ON "_reels_v" USING btree ("updated_at");
  CREATE INDEX "_reels_v_latest_idx" ON "_reels_v" USING btree ("latest");
  CREATE INDEX "_reels_v_autosave_idx" ON "_reels_v" USING btree ("autosave");
  CREATE INDEX "version__status_version_sortOrder_idx" ON "_reels_v" USING btree ("version__status","version_sort_order");
  CREATE UNIQUE INDEX "explore_categories_slug_idx" ON "explore_categories" USING btree ("slug");
  CREATE INDEX "explore_categories_sort_order_idx" ON "explore_categories" USING btree ("sort_order");
  CREATE INDEX "explore_categories_image_idx" ON "explore_categories" USING btree ("image_id");
  CREATE INDEX "explore_categories_updated_at_idx" ON "explore_categories" USING btree ("updated_at");
  CREATE INDEX "explore_categories_created_at_idx" ON "explore_categories" USING btree ("created_at");
  CREATE INDEX "explore_categories__status_idx" ON "explore_categories" USING btree ("_status");
  CREATE INDEX "_status_sortOrder_1_idx" ON "explore_categories" USING btree ("_status","sort_order");
  CREATE INDEX "_explore_categories_v_parent_idx" ON "_explore_categories_v" USING btree ("parent_id");
  CREATE INDEX "_explore_categories_v_version_version_slug_idx" ON "_explore_categories_v" USING btree ("version_slug");
  CREATE INDEX "_explore_categories_v_version_version_sort_order_idx" ON "_explore_categories_v" USING btree ("version_sort_order");
  CREATE INDEX "_explore_categories_v_version_version_image_idx" ON "_explore_categories_v" USING btree ("version_image_id");
  CREATE INDEX "_explore_categories_v_version_version_updated_at_idx" ON "_explore_categories_v" USING btree ("version_updated_at");
  CREATE INDEX "_explore_categories_v_version_version_created_at_idx" ON "_explore_categories_v" USING btree ("version_created_at");
  CREATE INDEX "_explore_categories_v_version_version__status_idx" ON "_explore_categories_v" USING btree ("version__status");
  CREATE INDEX "_explore_categories_v_created_at_idx" ON "_explore_categories_v" USING btree ("created_at");
  CREATE INDEX "_explore_categories_v_updated_at_idx" ON "_explore_categories_v" USING btree ("updated_at");
  CREATE INDEX "_explore_categories_v_latest_idx" ON "_explore_categories_v" USING btree ("latest");
  CREATE INDEX "_explore_categories_v_autosave_idx" ON "_explore_categories_v" USING btree ("autosave");
  CREATE INDEX "version__status_version_sortOrder_1_idx" ON "_explore_categories_v" USING btree ("version__status","version_sort_order");
  CREATE UNIQUE INDEX "pages_slug_idx" ON "pages" USING btree ("slug");
  CREATE INDEX "pages_seo_seo_og_image_idx" ON "pages" USING btree ("seo_og_image_id");
  CREATE INDEX "pages_updated_at_idx" ON "pages" USING btree ("updated_at");
  CREATE INDEX "pages_created_at_idx" ON "pages" USING btree ("created_at");
  CREATE INDEX "pages__status_idx" ON "pages" USING btree ("_status");
  CREATE INDEX "_pages_v_parent_idx" ON "_pages_v" USING btree ("parent_id");
  CREATE INDEX "_pages_v_version_version_slug_idx" ON "_pages_v" USING btree ("version_slug");
  CREATE INDEX "_pages_v_version_seo_version_seo_og_image_idx" ON "_pages_v" USING btree ("version_seo_og_image_id");
  CREATE INDEX "_pages_v_version_version_updated_at_idx" ON "_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_pages_v_version_version_created_at_idx" ON "_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_pages_v_version_version__status_idx" ON "_pages_v" USING btree ("version__status");
  CREATE INDEX "_pages_v_created_at_idx" ON "_pages_v" USING btree ("created_at");
  CREATE INDEX "_pages_v_updated_at_idx" ON "_pages_v" USING btree ("updated_at");
  CREATE INDEX "_pages_v_latest_idx" ON "_pages_v" USING btree ("latest");
  CREATE INDEX "_pages_v_autosave_idx" ON "_pages_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "redirects_from_path_idx" ON "redirects" USING btree ("from_path");
  CREATE INDEX "redirects_updated_at_idx" ON "redirects" USING btree ("updated_at");
  CREATE INDEX "redirects_created_at_idx" ON "redirects" USING btree ("created_at");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_cms_users_id_idx" ON "payload_locked_documents_rels" USING btree ("cms_users_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_regions_id_idx" ON "payload_locked_documents_rels" USING btree ("regions_id");
  CREATE INDEX "payload_locked_documents_rels_hosts_id_idx" ON "payload_locked_documents_rels" USING btree ("hosts_id");
  CREATE INDEX "payload_locked_documents_rels_stays_id_idx" ON "payload_locked_documents_rels" USING btree ("stays_id");
  CREATE INDEX "payload_locked_documents_rels_experiences_id_idx" ON "payload_locked_documents_rels" USING btree ("experiences_id");
  CREATE INDEX "payload_locked_documents_rels_rentals_id_idx" ON "payload_locked_documents_rels" USING btree ("rentals_id");
  CREATE INDEX "payload_locked_documents_rels_store_products_id_idx" ON "payload_locked_documents_rels" USING btree ("store_products_id");
  CREATE INDEX "payload_locked_documents_rels_blog_posts_id_idx" ON "payload_locked_documents_rels" USING btree ("blog_posts_id");
  CREATE INDEX "payload_locked_documents_rels_reels_id_idx" ON "payload_locked_documents_rels" USING btree ("reels_id");
  CREATE INDEX "payload_locked_documents_rels_explore_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("explore_categories_id");
  CREATE INDEX "payload_locked_documents_rels_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("pages_id");
  CREATE INDEX "payload_locked_documents_rels_redirects_id_idx" ON "payload_locked_documents_rels" USING btree ("redirects_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_cms_users_id_idx" ON "payload_preferences_rels" USING btree ("cms_users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "site_settings_logo_idx" ON "site_settings" USING btree ("logo_id");
  CREATE INDEX "site_settings_default_og_image_idx" ON "site_settings" USING btree ("default_og_image_id");
  CREATE INDEX "header_navigation_items_children_order_idx" ON "header_navigation_items_children" USING btree ("_order");
  CREATE INDEX "header_navigation_items_children_parent_id_idx" ON "header_navigation_items_children" USING btree ("_parent_id");
  CREATE INDEX "header_navigation_items_order_idx" ON "header_navigation_items" USING btree ("_order");
  CREATE INDEX "header_navigation_items_parent_id_idx" ON "header_navigation_items" USING btree ("_parent_id");
  CREATE INDEX "footer_navigation_explore_order_idx" ON "footer_navigation_explore" USING btree ("_order");
  CREATE INDEX "footer_navigation_explore_parent_id_idx" ON "footer_navigation_explore" USING btree ("_parent_id");
  CREATE INDEX "footer_navigation_blog_order_idx" ON "footer_navigation_blog" USING btree ("_order");
  CREATE INDEX "footer_navigation_blog_parent_id_idx" ON "footer_navigation_blog" USING btree ("_parent_id");
  CREATE INDEX "footer_navigation_company_order_idx" ON "footer_navigation_company" USING btree ("_order");
  CREATE INDEX "footer_navigation_company_parent_id_idx" ON "footer_navigation_company" USING btree ("_parent_id");
  CREATE INDEX "homepage_config_experience_categories_order_idx" ON "homepage_config_experience_categories" USING btree ("_order");
  CREATE INDEX "homepage_config_experience_categories_parent_id_idx" ON "homepage_config_experience_categories" USING btree ("_parent_id");
  CREATE INDEX "homepage_config_experience_categories_image_idx" ON "homepage_config_experience_categories" USING btree ("image_id");
  CREATE INDEX "homepage_config_curated_collections_order_idx" ON "homepage_config_curated_collections" USING btree ("_order");
  CREATE INDEX "homepage_config_curated_collections_parent_id_idx" ON "homepage_config_curated_collections" USING btree ("_parent_id");
  CREATE INDEX "homepage_config_curated_collections_image_idx" ON "homepage_config_curated_collections" USING btree ("image_id");
  CREATE INDEX "homepage_config_hero_image_idx" ON "homepage_config" USING btree ("hero_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "cms_users_sessions" CASCADE;
  DROP TABLE "cms_users" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "regions" CASCADE;
  DROP TABLE "hosts_languages" CASCADE;
  DROP TABLE "hosts_specialties" CASCADE;
  DROP TABLE "hosts" CASCADE;
  DROP TABLE "_hosts_v_version_languages" CASCADE;
  DROP TABLE "_hosts_v_version_specialties" CASCADE;
  DROP TABLE "_hosts_v" CASCADE;
  DROP TABLE "stays_gallery" CASCADE;
  DROP TABLE "stays_highlights" CASCADE;
  DROP TABLE "stays_amenities" CASCADE;
  DROP TABLE "stays" CASCADE;
  DROP TABLE "_stays_v_version_gallery" CASCADE;
  DROP TABLE "_stays_v_version_highlights" CASCADE;
  DROP TABLE "_stays_v_version_amenities" CASCADE;
  DROP TABLE "_stays_v" CASCADE;
  DROP TABLE "experiences_gallery" CASCADE;
  DROP TABLE "experiences_time_slots" CASCADE;
  DROP TABLE "experiences_inclusions" CASCADE;
  DROP TABLE "experiences_highlights" CASCADE;
  DROP TABLE "experiences_itinerary" CASCADE;
  DROP TABLE "experiences" CASCADE;
  DROP TABLE "_experiences_v_version_gallery" CASCADE;
  DROP TABLE "_experiences_v_version_time_slots" CASCADE;
  DROP TABLE "_experiences_v_version_inclusions" CASCADE;
  DROP TABLE "_experiences_v_version_highlights" CASCADE;
  DROP TABLE "_experiences_v_version_itinerary" CASCADE;
  DROP TABLE "_experiences_v" CASCADE;
  DROP TABLE "rentals_gallery" CASCADE;
  DROP TABLE "rentals_specs" CASCADE;
  DROP TABLE "rentals_inclusions" CASCADE;
  DROP TABLE "rentals" CASCADE;
  DROP TABLE "_rentals_v_version_gallery" CASCADE;
  DROP TABLE "_rentals_v_version_specs" CASCADE;
  DROP TABLE "_rentals_v_version_inclusions" CASCADE;
  DROP TABLE "_rentals_v" CASCADE;
  DROP TABLE "store_products_details" CASCADE;
  DROP TABLE "store_products" CASCADE;
  DROP TABLE "_store_products_v_version_details" CASCADE;
  DROP TABLE "_store_products_v" CASCADE;
  DROP TABLE "blog_posts_tags" CASCADE;
  DROP TABLE "blog_posts_sections" CASCADE;
  DROP TABLE "blog_posts" CASCADE;
  DROP TABLE "_blog_posts_v_version_tags" CASCADE;
  DROP TABLE "_blog_posts_v_version_sections" CASCADE;
  DROP TABLE "_blog_posts_v" CASCADE;
  DROP TABLE "reels" CASCADE;
  DROP TABLE "_reels_v" CASCADE;
  DROP TABLE "explore_categories" CASCADE;
  DROP TABLE "_explore_categories_v" CASCADE;
  DROP TABLE "pages" CASCADE;
  DROP TABLE "_pages_v" CASCADE;
  DROP TABLE "redirects" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "site_settings" CASCADE;
  DROP TABLE "header_navigation_items_children" CASCADE;
  DROP TABLE "header_navigation_items" CASCADE;
  DROP TABLE "header_navigation" CASCADE;
  DROP TABLE "footer_navigation_explore" CASCADE;
  DROP TABLE "footer_navigation_blog" CASCADE;
  DROP TABLE "footer_navigation_company" CASCADE;
  DROP TABLE "footer_navigation" CASCADE;
  DROP TABLE "homepage_config_experience_categories" CASCADE;
  DROP TABLE "homepage_config_curated_collections" CASCADE;
  DROP TABLE "homepage_config" CASCADE;
  DROP TYPE "public"."enum_cms_users_role";
  DROP TYPE "public"."enum_hosts_status";
  DROP TYPE "public"."enum__hosts_v_version_status";
  DROP TYPE "public"."enum_stays_category";
  DROP TYPE "public"."enum_stays_status";
  DROP TYPE "public"."enum__stays_v_version_category";
  DROP TYPE "public"."enum__stays_v_version_status";
  DROP TYPE "public"."enum_experiences_category";
  DROP TYPE "public"."enum_experiences_status";
  DROP TYPE "public"."enum__experiences_v_version_category";
  DROP TYPE "public"."enum__experiences_v_version_status";
  DROP TYPE "public"."enum_rentals_category";
  DROP TYPE "public"."enum_rentals_price_unit";
  DROP TYPE "public"."enum_rentals_status";
  DROP TYPE "public"."enum__rentals_v_version_category";
  DROP TYPE "public"."enum__rentals_v_version_price_unit";
  DROP TYPE "public"."enum__rentals_v_version_status";
  DROP TYPE "public"."enum_store_products_category";
  DROP TYPE "public"."enum_store_products_status";
  DROP TYPE "public"."enum__store_products_v_version_category";
  DROP TYPE "public"."enum__store_products_v_version_status";
  DROP TYPE "public"."enum_blog_posts_category";
  DROP TYPE "public"."enum_blog_posts_status";
  DROP TYPE "public"."enum__blog_posts_v_version_category";
  DROP TYPE "public"."enum__blog_posts_v_version_status";
  DROP TYPE "public"."enum_reels_status";
  DROP TYPE "public"."enum__reels_v_version_status";
  DROP TYPE "public"."enum_explore_categories_status";
  DROP TYPE "public"."enum__explore_categories_v_version_status";
  DROP TYPE "public"."enum_pages_template";
  DROP TYPE "public"."enum_pages_status";
  DROP TYPE "public"."enum__pages_v_version_template";
  DROP TYPE "public"."enum__pages_v_version_status";
  DROP TYPE "public"."enum_redirects_status_code";`)
}
