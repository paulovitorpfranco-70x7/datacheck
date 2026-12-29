import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1798574974110 implements MigrationInterface {
    name = 'InitialSchema1798574974110'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "cpf" character varying(14), "matricula" character varying(50), "passwordHash" character varying(255) NOT NULL, "role" character varying(20) NOT NULL DEFAULT 'employee', "tenant_id" uuid, "store_id" uuid, "active" boolean NOT NULL DEFAULT true, "createdBy" uuid, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_230b925048540454c8b4c481e1c" UNIQUE ("cpf"), CONSTRAINT "UQ_7d53fc05d1e07b20752d6a89ce6" UNIQUE ("matricula"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "refresh_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tokenHash" character varying(255) NOT NULL, "user_id" uuid NOT NULL, "is_revoked" boolean NOT NULL DEFAULT false, "expires_at" TIMESTAMP NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_7d8bee0204106019488c4c50ffa" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "stores" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "tenant_id" uuid NOT NULL, "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_7aa6e7d71fa7acdd7ca43d7c9cb" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."notifications_type_enum" AS ENUM('expired', 'warning', 'info')`);
        await queryRunner.query(`CREATE TABLE "notifications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tenant_id" uuid NOT NULL, "user_id" uuid, "title" character varying(255) NOT NULL, "message" text NOT NULL, "is_read" boolean NOT NULL DEFAULT false, "type" "public"."notifications_type_enum" NOT NULL DEFAULT 'info', "metadata" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "products" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tenant_id" uuid NOT NULL, "ean" character varying(13) NOT NULL, "description" character varying(255) NOT NULL, "averageCost" numeric(10,2) NOT NULL, "stockCurve" character varying(1) NOT NULL, "units_per_package" integer, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, CONSTRAINT "UQ_products_tenant_ean" UNIQUE ("tenant_id", "ean"), CONSTRAINT "PK_0806c755e0aca124e67c0cf6d7d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_708aabe23e55ad033e456ab2ef" ON "products" ("stockCurve") `);
        await queryRunner.query(`CREATE TABLE "batches" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "batchNumber" character varying(50), "quantity" integer NOT NULL, "expirationDate" date NOT NULL, "is_external" boolean NOT NULL DEFAULT false, "arrival_date" date, "origin_store_name" character varying, "productId" uuid NOT NULL, "tenant_id" uuid NOT NULL, "store_id" uuid NOT NULL, "created_by_user_id" uuid, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "PK_55e7ff646e969b61d37eea5be7a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_9f39b146b747207a4986a6dc76" ON "batches" ("expirationDate") `);
        await queryRunner.query(`CREATE INDEX "IDX_a31c93f696dc66dc9a851673cd" ON "batches" ("tenant_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_22ad1bf171451864d3e3d63d73" ON "batches" ("store_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_16327e19bbde75c9a87c2ebb05" ON "batches" ("created_by_user_id") `);
        await queryRunner.query(`CREATE TABLE "withdrawals" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "batchId" uuid NOT NULL, "withdrawnQuantity" integer NOT NULL, "withdrawnDate" date NOT NULL, "withdrawnBy" character varying(100) NOT NULL, "reason" character varying(50) NOT NULL, "returnedDate" date, "returnedQuantity" integer, "returnedBy" character varying(100), "returnReason" character varying(255), "status" character varying(20) NOT NULL DEFAULT 'withdrawn', "tenant_id" uuid NOT NULL, "store_id" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "PK_9871ec481baa7755f8bd8b7c7e9" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_e0fcbd3e43282409dfb6b04bdf" ON "withdrawals" ("withdrawnDate") `);
        await queryRunner.query(`CREATE INDEX "IDX_c641194a53f9627028b3935fd4" ON "withdrawals" ("status") `);
        await queryRunner.query(`CREATE INDEX "IDX_2f2a2c00b9711678a6a74e8309" ON "withdrawals" ("tenant_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_f9c01848c8e693d908516d4818" ON "withdrawals" ("store_id") `);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" ADD CONSTRAINT "FK_3ddc983c5f7bcf132fd8732c3f4" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "notifications" ADD CONSTRAINT "FK_9a8a82462cab47c73d25f49261f" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "batches" ADD CONSTRAINT "FK_e196ad8d0c5147f6e6c5694838d" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "withdrawals" ADD CONSTRAINT "FK_228ee086c711450052a6baf394d" FOREIGN KEY ("batchId") REFERENCES "batches"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "withdrawals" DROP CONSTRAINT "FK_228ee086c711450052a6baf394d"`);
        await queryRunner.query(`ALTER TABLE "batches" DROP CONSTRAINT "FK_e196ad8d0c5147f6e6c5694838d"`);
        await queryRunner.query(`ALTER TABLE "notifications" DROP CONSTRAINT "FK_9a8a82462cab47c73d25f49261f"`);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" DROP CONSTRAINT "FK_3ddc983c5f7bcf132fd8732c3f4"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f9c01848c8e693d908516d4818"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2f2a2c00b9711678a6a74e8309"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c641194a53f9627028b3935fd4"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e0fcbd3e43282409dfb6b04bdf"`);
        await queryRunner.query(`DROP TABLE "withdrawals"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_16327e19bbde75c9a87c2ebb05"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_22ad1bf171451864d3e3d63d73"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a31c93f696dc66dc9a851673cd"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_9f39b146b747207a4986a6dc76"`);
        await queryRunner.query(`DROP TABLE "batches"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_708aabe23e55ad033e456ab2ef"`);
        await queryRunner.query(`DROP TABLE "products"`);
        await queryRunner.query(`DROP TABLE "notifications"`);
        await queryRunner.query(`DROP TYPE "public"."notifications_type_enum"`);
        await queryRunner.query(`DROP TABLE "stores"`);
        await queryRunner.query(`DROP TABLE "refresh_tokens"`);
        await queryRunner.query(`DROP TABLE "users"`);
    }

}
