import { existsSync } from 'node:fs';
import { defineConfig, env } from 'prisma/config';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

// migrations need the direct (unpooled) connection
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: env('DATABASE_URL_UNPOOLED') },
});
