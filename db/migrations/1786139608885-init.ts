import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1786139608885 implements MigrationInterface {
    name = 'Init1786139608885'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "makes" ("id" integer PRIMARY KEY NOT NULL, "name" varchar NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')))`);
        await queryRunner.query(`CREATE TABLE "vehicle_types" ("id" integer PRIMARY KEY NOT NULL, "name" varchar NOT NULL, "make_id" integer)`);
        await queryRunner.query(`CREATE INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13" ON "vehicle_types" ("id", "make_id") `);
        await queryRunner.query(`DROP INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13"`);
        await queryRunner.query(`CREATE TABLE "temporary_vehicle_types" ("id" integer PRIMARY KEY NOT NULL, "make_id" integer)`);
        await queryRunner.query(`INSERT INTO "temporary_vehicle_types"("id", "make_id") SELECT "id", "make_id" FROM "vehicle_types"`);
        await queryRunner.query(`DROP TABLE "vehicle_types"`);
        await queryRunner.query(`ALTER TABLE "temporary_vehicle_types" RENAME TO "vehicle_types"`);
        await queryRunner.query(`CREATE INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13" ON "vehicle_types" ("id", "make_id") `);
        await queryRunner.query(`DROP INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13"`);
        await queryRunner.query(`CREATE TABLE "temporary_vehicle_types" ("id" integer PRIMARY KEY NOT NULL, "make_id" integer, "name" varchar NOT NULL)`);
        await queryRunner.query(`INSERT INTO "temporary_vehicle_types"("id", "make_id") SELECT "id", "make_id" FROM "vehicle_types"`);
        await queryRunner.query(`DROP TABLE "vehicle_types"`);
        await queryRunner.query(`ALTER TABLE "temporary_vehicle_types" RENAME TO "vehicle_types"`);
        await queryRunner.query(`CREATE INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13" ON "vehicle_types" ("id", "make_id") `);
        await queryRunner.query(`DROP INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13"`);
        await queryRunner.query(`CREATE TABLE "temporary_vehicle_types" ("id" integer PRIMARY KEY NOT NULL, "make_id" integer, "name" varchar NOT NULL, "type_id" varchar NOT NULL, "type_name" varchar NOT NULL)`);
        await queryRunner.query(`INSERT INTO "temporary_vehicle_types"("id", "make_id", "name") SELECT "id", "make_id", "name" FROM "vehicle_types"`);
        await queryRunner.query(`DROP TABLE "vehicle_types"`);
        await queryRunner.query(`ALTER TABLE "temporary_vehicle_types" RENAME TO "vehicle_types"`);
        await queryRunner.query(`CREATE INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13" ON "vehicle_types" ("id", "make_id") `);
        await queryRunner.query(`DROP INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13"`);
        await queryRunner.query(`CREATE TABLE "temporary_vehicle_types" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "make_id" integer, "name" varchar NOT NULL, "type_id" varchar NOT NULL, "type_name" varchar NOT NULL)`);
        await queryRunner.query(`INSERT INTO "temporary_vehicle_types"("id", "make_id", "name", "type_id", "type_name") SELECT "id", "make_id", "name", "type_id", "type_name" FROM "vehicle_types"`);
        await queryRunner.query(`DROP TABLE "vehicle_types"`);
        await queryRunner.query(`ALTER TABLE "temporary_vehicle_types" RENAME TO "vehicle_types"`);
        await queryRunner.query(`CREATE INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13" ON "vehicle_types" ("id", "make_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_7bf0e21608b6c199d0f980e6c2" ON "vehicle_types" ("type_id", "make_id") `);
        await queryRunner.query(`DROP INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13"`);
        await queryRunner.query(`DROP INDEX "IDX_7bf0e21608b6c199d0f980e6c2"`);
        await queryRunner.query(`CREATE TABLE "temporary_vehicle_types" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "make_id" integer, "name" varchar NOT NULL, "type_id" varchar NOT NULL, "type_name" varchar NOT NULL, CONSTRAINT "FK_6c4e2d160d2911b6410bcfea432" FOREIGN KEY ("make_id") REFERENCES "makes" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_vehicle_types"("id", "make_id", "name", "type_id", "type_name") SELECT "id", "make_id", "name", "type_id", "type_name" FROM "vehicle_types"`);
        await queryRunner.query(`DROP TABLE "vehicle_types"`);
        await queryRunner.query(`ALTER TABLE "temporary_vehicle_types" RENAME TO "vehicle_types"`);
        await queryRunner.query(`CREATE INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13" ON "vehicle_types" ("id", "make_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_7bf0e21608b6c199d0f980e6c2" ON "vehicle_types" ("type_id", "make_id") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "IDX_7bf0e21608b6c199d0f980e6c2"`);
        await queryRunner.query(`DROP INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13"`);
        await queryRunner.query(`ALTER TABLE "vehicle_types" RENAME TO "temporary_vehicle_types"`);
        await queryRunner.query(`CREATE TABLE "vehicle_types" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "make_id" integer, "name" varchar NOT NULL, "type_id" varchar NOT NULL, "type_name" varchar NOT NULL)`);
        await queryRunner.query(`INSERT INTO "vehicle_types"("id", "make_id", "name", "type_id", "type_name") SELECT "id", "make_id", "name", "type_id", "type_name" FROM "temporary_vehicle_types"`);
        await queryRunner.query(`DROP TABLE "temporary_vehicle_types"`);
        await queryRunner.query(`CREATE INDEX "IDX_7bf0e21608b6c199d0f980e6c2" ON "vehicle_types" ("type_id", "make_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13" ON "vehicle_types" ("id", "make_id") `);
        await queryRunner.query(`DROP INDEX "IDX_7bf0e21608b6c199d0f980e6c2"`);
        await queryRunner.query(`DROP INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13"`);
        await queryRunner.query(`ALTER TABLE "vehicle_types" RENAME TO "temporary_vehicle_types"`);
        await queryRunner.query(`CREATE TABLE "vehicle_types" ("id" integer PRIMARY KEY NOT NULL, "make_id" integer, "name" varchar NOT NULL, "type_id" varchar NOT NULL, "type_name" varchar NOT NULL)`);
        await queryRunner.query(`INSERT INTO "vehicle_types"("id", "make_id", "name", "type_id", "type_name") SELECT "id", "make_id", "name", "type_id", "type_name" FROM "temporary_vehicle_types"`);
        await queryRunner.query(`DROP TABLE "temporary_vehicle_types"`);
        await queryRunner.query(`CREATE INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13" ON "vehicle_types" ("id", "make_id") `);
        await queryRunner.query(`DROP INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13"`);
        await queryRunner.query(`ALTER TABLE "vehicle_types" RENAME TO "temporary_vehicle_types"`);
        await queryRunner.query(`CREATE TABLE "vehicle_types" ("id" integer PRIMARY KEY NOT NULL, "make_id" integer, "name" varchar NOT NULL)`);
        await queryRunner.query(`INSERT INTO "vehicle_types"("id", "make_id", "name") SELECT "id", "make_id", "name" FROM "temporary_vehicle_types"`);
        await queryRunner.query(`DROP TABLE "temporary_vehicle_types"`);
        await queryRunner.query(`CREATE INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13" ON "vehicle_types" ("id", "make_id") `);
        await queryRunner.query(`DROP INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13"`);
        await queryRunner.query(`ALTER TABLE "vehicle_types" RENAME TO "temporary_vehicle_types"`);
        await queryRunner.query(`CREATE TABLE "vehicle_types" ("id" integer PRIMARY KEY NOT NULL, "make_id" integer)`);
        await queryRunner.query(`INSERT INTO "vehicle_types"("id", "make_id") SELECT "id", "make_id" FROM "temporary_vehicle_types"`);
        await queryRunner.query(`DROP TABLE "temporary_vehicle_types"`);
        await queryRunner.query(`CREATE INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13" ON "vehicle_types" ("id", "make_id") `);
        await queryRunner.query(`DROP INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13"`);
        await queryRunner.query(`ALTER TABLE "vehicle_types" RENAME TO "temporary_vehicle_types"`);
        await queryRunner.query(`CREATE TABLE "vehicle_types" ("id" integer PRIMARY KEY NOT NULL, "name" varchar NOT NULL, "make_id" integer)`);
        await queryRunner.query(`INSERT INTO "vehicle_types"("id", "make_id") SELECT "id", "make_id" FROM "temporary_vehicle_types"`);
        await queryRunner.query(`DROP TABLE "temporary_vehicle_types"`);
        await queryRunner.query(`CREATE INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13" ON "vehicle_types" ("id", "make_id") `);
        await queryRunner.query(`DROP INDEX "IDX_6a3aeeeb9930ebb3cf53a01b13"`);
        await queryRunner.query(`DROP TABLE "vehicle_types"`);
        await queryRunner.query(`DROP TABLE "makes"`);
    }

}
