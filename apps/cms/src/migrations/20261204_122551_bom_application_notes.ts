import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_application_index_source" AS ENUM('applications', 'notes');
  CREATE TYPE "public"."enum__pages_v_blocks_application_index_source" AS ENUM('applications', 'notes');
  CREATE TABLE "pages_blocks_bom_rows" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"part_number" varchar,
  	"role" varchar,
  	"description" varchar
  );
  
  CREATE TABLE "pages_blocks_bom" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"eyebrow" varchar,
  	"heading" varchar,
  	"intro" varchar,
  	"footnote" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_bom_rows" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"part_number" varchar,
  	"role" varchar,
  	"description" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_bom" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"eyebrow" varchar,
  	"heading" varchar,
  	"intro" varchar,
  	"footnote" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "pages_blocks_application_index" ADD COLUMN "source" "enum_pages_blocks_application_index_source" DEFAULT 'applications';
  ALTER TABLE "_pages_v_blocks_application_index" ADD COLUMN "source" "enum__pages_v_blocks_application_index_source" DEFAULT 'applications';
  ALTER TABLE "pages_blocks_bom_rows" ADD CONSTRAINT "pages_blocks_bom_rows_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_bom"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_bom" ADD CONSTRAINT "pages_blocks_bom_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_bom_rows" ADD CONSTRAINT "_pages_v_blocks_bom_rows_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_bom"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_bom" ADD CONSTRAINT "_pages_v_blocks_bom_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_bom_rows_order_idx" ON "pages_blocks_bom_rows" USING btree ("_order");
  CREATE INDEX "pages_blocks_bom_rows_parent_id_idx" ON "pages_blocks_bom_rows" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_bom_order_idx" ON "pages_blocks_bom" USING btree ("_order");
  CREATE INDEX "pages_blocks_bom_parent_id_idx" ON "pages_blocks_bom" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_bom_path_idx" ON "pages_blocks_bom" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_bom_rows_order_idx" ON "_pages_v_blocks_bom_rows" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_bom_rows_parent_id_idx" ON "_pages_v_blocks_bom_rows" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_bom_order_idx" ON "_pages_v_blocks_bom" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_bom_parent_id_idx" ON "_pages_v_blocks_bom" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_bom_path_idx" ON "_pages_v_blocks_bom" USING btree ("_path");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "pages_blocks_bom_rows" CASCADE;
  DROP TABLE "pages_blocks_bom" CASCADE;
  DROP TABLE "_pages_v_blocks_bom_rows" CASCADE;
  DROP TABLE "_pages_v_blocks_bom" CASCADE;
  ALTER TABLE "pages_blocks_application_index" DROP COLUMN "source";
  ALTER TABLE "_pages_v_blocks_application_index" DROP COLUMN "source";
  DROP TYPE "public"."enum_pages_blocks_application_index_source";
  DROP TYPE "public"."enum__pages_v_blocks_application_index_source";`)
}
