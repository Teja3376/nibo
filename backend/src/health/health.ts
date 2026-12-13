import { Controller, Get, Module } from '@nestjs/common';
import { PrismaService } from '../prisma.service.js';
import { StorageService } from '../storage.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly db: PrismaService, private readonly storage: StorageService) {}

  // read-only on purpose: this endpoint is public
  @Get()
  async check() {
    await this.db.$queryRaw`SELECT 1`;
    await this.storage.files.exists('health-probe');
    return { database: 'ok', storage: 'ok' };
  }
}

@Module({ controllers: [HealthController] })
export class HealthModule {}
