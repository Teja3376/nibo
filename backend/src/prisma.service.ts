import { Global, Injectable, Module, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    // pooled URL for application traffic; verify-full is what pg already does for "require"
    const url = new URL(process.env.DATABASE_URL!);
    url.searchParams.set('sslmode', 'verify-full');
    super({ adapter: new PrismaPg({ connectionString: url.toString() }) });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}

@Global()
@Module({ providers: [PrismaService], exports: [PrismaService] })
export class PrismaModule {}
