import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_bom_rows" ADD COLUMN "datasheet" varchar;
  ALTER TABLE "_pages_v_blocks_bom_rows" ADD COLUMN "datasheet" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_bom_rows" DROP COLUMN "datasheet";
  ALTER TABLE "_pages_v_blocks_bom_rows" DROP COLUMN "datasheet";`)
}
