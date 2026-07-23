import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProductModifiers1784778879304 implements MigrationInterface {
  name = 'AddProductModifiers1784778879304';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "modifiers" ("id" uuid NOT NULL, "name" character varying(150) NOT NULL, "selection_type" character varying(20) NOT NULL, "required" boolean NOT NULL DEFAULT false, "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_f4d68e3a0c8a835c06a9fa27f7e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_eeca6ab0bbcd62059878061396" ON "modifiers"  ("name") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "modifier_options" ("id" uuid NOT NULL, "modifier_id" uuid NOT NULL, "name" character varying(150) NOT NULL, "price_cents" integer NOT NULL, "sort_order" integer NOT NULL DEFAULT '0', "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_55e07bad7529e62c4d0f2b5fdc8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "product_modifiers" ("product_id" uuid NOT NULL, "modifier_id" uuid NOT NULL, "sort_order" integer NOT NULL DEFAULT '0', CONSTRAINT "PK_50d465e014ae8e69586f2c7c540" PRIMARY KEY ("product_id", "modifier_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "order_item_modifiers" ("id" uuid NOT NULL, "order_item_id" uuid NOT NULL, "modifier_id" uuid NOT NULL, "modifier_name" character varying(150) NOT NULL, "option_id" uuid NOT NULL, "option_name" character varying(150) NOT NULL, "option_price_cents" integer NOT NULL, CONSTRAINT "PK_e87d8ed07e34e0bd3cdc8f64ec8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`ALTER TABLE "order_items" ADD "notes" text`);
    await queryRunner.query(
      `ALTER TABLE "modifier_options" ADD CONSTRAINT "FK_ae8696257af651bb85e13e29484" FOREIGN KEY ("modifier_id") REFERENCES "modifiers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "product_modifiers" ADD CONSTRAINT "FK_76a530ce7788bff048a92ce6e9e" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "product_modifiers" ADD CONSTRAINT "FK_410ac4f2f860003257479b3772e" FOREIGN KEY ("modifier_id") REFERENCES "modifiers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_item_modifiers" ADD CONSTRAINT "FK_1f6709a805b8bcafe0bda11edbf" FOREIGN KEY ("order_item_id") REFERENCES "order_items"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "order_item_modifiers" DROP CONSTRAINT "FK_1f6709a805b8bcafe0bda11edbf"`,
    );
    await queryRunner.query(
      `ALTER TABLE "product_modifiers" DROP CONSTRAINT "FK_410ac4f2f860003257479b3772e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "product_modifiers" DROP CONSTRAINT "FK_76a530ce7788bff048a92ce6e9e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "modifier_options" DROP CONSTRAINT "FK_ae8696257af651bb85e13e29484"`,
    );
    await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "notes"`);
    await queryRunner.query(`DROP TABLE "order_item_modifiers"`);
    await queryRunner.query(`DROP TABLE "product_modifiers"`);
    await queryRunner.query(`DROP TABLE "modifier_options"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_eeca6ab0bbcd62059878061396"`,
    );
    await queryRunner.query(`DROP TABLE "modifiers"`);
  }
}
