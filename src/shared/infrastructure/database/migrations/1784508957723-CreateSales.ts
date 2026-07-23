import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSales1784508957723 implements MigrationInterface {
  name = 'CreateSales1784508957723';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Secuencia de folios de venta (asignados por el servidor al confirmar).
    await queryRunner.query(
      `CREATE SEQUENCE IF NOT EXISTS "orders_folio_seq" START WITH 1000 INCREMENT BY 1`,
    );
    await queryRunner.query(
      `CREATE TABLE "payments" ("id" uuid NOT NULL, "order_id" uuid NOT NULL, "method" character varying(20) NOT NULL, "amount_cents" integer NOT NULL, "amount_received_cents" integer, "change_cents" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_b2f7b823a21562eeca20e72b006" UNIQUE ("order_id"), CONSTRAINT "REL_b2f7b823a21562eeca20e72b00" UNIQUE ("order_id"), CONSTRAINT "PK_197ab7af18c93fbb0c9b28b4a59" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "orders" ("id" uuid NOT NULL, "folio" integer NOT NULL, "total_cents" integer NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'completed', "created_by_user_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_710e2d4957aa5878dfe94e4ac2f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_414f3a8bfb0afa0ed9f13008f1" ON "orders"  ("folio") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c884e321f927d5b86aac7c8f9e" ON "orders"  ("created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "order_items" ("id" uuid NOT NULL, "order_id" uuid NOT NULL, "product_id" uuid NOT NULL, "product_name" character varying(150) NOT NULL, "unit_price_cents" integer NOT NULL, "quantity" integer NOT NULL, "subtotal_cents" integer NOT NULL, CONSTRAINT "PK_005269d8574e6fac0493715c308" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9263386c35b6b242540f9493b0" ON "order_items"  ("product_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" ADD CONSTRAINT "FK_b2f7b823a21562eeca20e72b006" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD CONSTRAINT "FK_145532db85752b29c57d2b7b1f1" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP CONSTRAINT "FK_145532db85752b29c57d2b7b1f1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" DROP CONSTRAINT "FK_b2f7b823a21562eeca20e72b006"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_9263386c35b6b242540f9493b0"`,
    );
    await queryRunner.query(`DROP TABLE "order_items"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c884e321f927d5b86aac7c8f9e"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_414f3a8bfb0afa0ed9f13008f1"`,
    );
    await queryRunner.query(`DROP TABLE "orders"`);
    await queryRunner.query(`DROP TABLE "payments"`);
    await queryRunner.query(`DROP SEQUENCE IF EXISTS "orders_folio_seq"`);
  }
}
