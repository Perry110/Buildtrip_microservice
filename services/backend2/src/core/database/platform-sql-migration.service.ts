import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';

@Injectable()
export class PlatformSqlMigrationService {
  private readonly logger = new Logger(PlatformSqlMigrationService.name);

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  resolveMigrationsDir(): string {
    const candidates = [
      join(__dirname, 'migrations', 'platform'),
      join(process.cwd(), 'src', 'core', 'database', 'migrations', 'platform'),
      join(process.cwd(), 'dist', 'core', 'database', 'migrations', 'platform'),
    ];
    for (const dir of candidates) {
      if (existsSync(dir)) {
        return dir;
      }
    }
    return candidates[0];
  }

  async runPending(): Promise<void> {
    const dir = this.resolveMigrationsDir();
    if (!existsSync(dir)) {
      this.logger.warn(`Platform migrations directory not found: ${dir}`);
      return;
    }

    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS platform_schema_migrations (
        filename varchar(255) PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    const files = readdirSync(dir)
      .filter((name) => name.endsWith('.sql'))
      .sort();

    const appliedRows = (await this.dataSource.query<{ filename: string }[]>(
      `SELECT filename FROM platform_schema_migrations`,
    )) as { filename: string }[];
    const applied = new Set(appliedRows.map((r) => r.filename));

    let ran = 0;
    for (const filename of files) {
      if (applied.has(filename)) {
        continue;
      }

      const sql = readFileSync(join(dir, filename), 'utf-8');
      this.logger.log(`Applying platform migration: ${filename}`);
      await this.dataSource.transaction(async (manager) => {
        await manager.query(sql);
        await manager.query(
          `INSERT INTO platform_schema_migrations (filename) VALUES ($1)`,
          [filename],
        );
      });
      ran += 1;
    }

    this.logger.log(
      ran > 0
        ? `Platform migrations applied: ${ran} new (${files.length} total)`
        : `Platform migrations up to date (${files.length} files)`,
    );
  }
}
