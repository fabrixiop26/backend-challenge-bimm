import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1786218633787 implements MigrationInterface {
    name = 'Init1786218633787'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "makes" ("id" integer PRIMARY KEY NOT NULL, "name" varchar NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')))`);
        await queryRunner.query(`CREATE TABLE "vehicle_types" ("id" integer PRIMARY KEY NOT NULL, "name" varchar NOT NULL)`);
        await queryRunner.query(`CREATE TABLE "make_vehicle_types" ("make_id" integer NOT NULL, "vehicle_type_id" integer NOT NULL, PRIMARY KEY ("make_id", "vehicle_type_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_064c99d33fb15f9542d7a849a7" ON "make_vehicle_types" ("make_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_6317ae2ba78583cc135694621d" ON "make_vehicle_types" ("vehicle_type_id") `);
        await queryRunner.query(`DROP INDEX "IDX_064c99d33fb15f9542d7a849a7"`);
        await queryRunner.query(`DROP INDEX "IDX_6317ae2ba78583cc135694621d"`);
        await queryRunner.query(`CREATE TABLE "temporary_make_vehicle_types" ("make_id" integer NOT NULL, "vehicle_type_id" integer NOT NULL, CONSTRAINT "FK_064c99d33fb15f9542d7a849a7b" FOREIGN KEY ("make_id") REFERENCES "makes" ("id") ON DELETE CASCADE ON UPDATE CASCADE, CONSTRAINT "FK_6317ae2ba78583cc135694621d2" FOREIGN KEY ("vehicle_type_id") REFERENCES "vehicle_types" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, PRIMARY KEY ("make_id", "vehicle_type_id"))`);
        await queryRunner.query(`INSERT INTO "temporary_make_vehicle_types"("make_id", "vehicle_type_id") SELECT "make_id", "vehicle_type_id" FROM "make_vehicle_types"`);
        await queryRunner.query(`DROP TABLE "make_vehicle_types"`);
        await queryRunner.query(`ALTER TABLE "temporary_make_vehicle_types" RENAME TO "make_vehicle_types"`);
        await queryRunner.query(`CREATE INDEX "IDX_064c99d33fb15f9542d7a849a7" ON "make_vehicle_types" ("make_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_6317ae2ba78583cc135694621d" ON "make_vehicle_types" ("vehicle_type_id") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "IDX_6317ae2ba78583cc135694621d"`);
        await queryRunner.query(`DROP INDEX "IDX_064c99d33fb15f9542d7a849a7"`);
        await queryRunner.query(`ALTER TABLE "make_vehicle_types" RENAME TO "temporary_make_vehicle_types"`);
        await queryRunner.query(`CREATE TABLE "make_vehicle_types" ("make_id" integer NOT NULL, "vehicle_type_id" integer NOT NULL, PRIMARY KEY ("make_id", "vehicle_type_id"))`);
        await queryRunner.query(`INSERT INTO "make_vehicle_types"("make_id", "vehicle_type_id") SELECT "make_id", "vehicle_type_id" FROM "temporary_make_vehicle_types"`);
        await queryRunner.query(`DROP TABLE "temporary_make_vehicle_types"`);
        await queryRunner.query(`CREATE INDEX "IDX_6317ae2ba78583cc135694621d" ON "make_vehicle_types" ("vehicle_type_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_064c99d33fb15f9542d7a849a7" ON "make_vehicle_types" ("make_id") `);
        await queryRunner.query(`DROP INDEX "IDX_6317ae2ba78583cc135694621d"`);
        await queryRunner.query(`DROP INDEX "IDX_064c99d33fb15f9542d7a849a7"`);
        await queryRunner.query(`DROP TABLE "make_vehicle_types"`);
        await queryRunner.query(`DROP TABLE "vehicle_types"`);
        await queryRunner.query(`DROP TABLE "makes"`);
    }

}
