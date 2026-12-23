import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "reel_videos" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"title" varchar NOT NULL,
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
  	"focal_y" numeric
  );
  
  ALTER TABLE "reels" ADD COLUMN "video_id" uuid;
  ALTER TABLE "_reels_v" ADD COLUMN "version_video_id" uuid;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "reel_videos_id" uuid;
  CREATE INDEX "reel_videos_updated_at_idx" ON "reel_videos" USING btree ("updated_at");
  CREATE INDEX "reel_videos_created_at_idx" ON "reel_videos" USING btree ("created_at");
  CREATE UNIQUE INDEX "reel_videos_filename_idx" ON "reel_videos" USING btree ("filename");
  ALTER TABLE "reels" ADD CONSTRAINT "reels_video_id_reel_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."reel_videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reels_v" ADD CONSTRAINT "_reels_v_version_video_id_reel_videos_id_fk" FOREIGN KEY ("version_video_id") REFERENCES "public"."reel_videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reel_videos_fk" FOREIGN KEY ("reel_videos_id") REFERENCES "public"."reel_videos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "reels_video_idx" ON "reels" USING btree ("video_id");
  CREATE INDEX "_reels_v_version_version_video_idx" ON "_reels_v" USING btree ("version_video_id");
  CREATE INDEX "payload_locked_documents_rels_reel_videos_id_idx" ON "payload_locked_documents_rels" USING btree ("reel_videos_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reel_videos" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "reel_videos" CASCADE;
  ALTER TABLE "reels" DROP CONSTRAINT "reels_video_id_reel_videos_id_fk";
  
  ALTER TABLE "_reels_v" DROP CONSTRAINT "_reels_v_version_video_id_reel_videos_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_reel_videos_fk";
  
  DROP INDEX "reels_video_idx";
  DROP INDEX "_reels_v_version_version_video_idx";
  DROP INDEX "payload_locked_documents_rels_reel_videos_id_idx";
  ALTER TABLE "reels" DROP COLUMN "video_id";
  ALTER TABLE "_reels_v" DROP COLUMN "version_video_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "reel_videos_id";`)
}
