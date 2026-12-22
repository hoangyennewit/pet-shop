import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AllowSocialUserPasswordNull1766000002000
  implements MigrationInterface
{
  name = 'AllowSocialUserPasswordNull1766000002000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
      ALTER COLUMN "passwordHash" DROP NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
      ALTER COLUMN "passwordHash" SET NOT NULL
    `);
  }
}