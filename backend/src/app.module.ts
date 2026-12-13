import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { AiModule } from './ai/ai.js';
import { AuthModule } from './auth/auth.js';
import { ConversationsModule } from './conversations/conversations.js';
import { ExportModule } from './export/export.js';
import { GamesModule } from './games/games.js';
import { MemoriesModule } from './memories/memories.js';
import { HealthModule } from './health/health.js';
import { PrismaModule } from './prisma.service.js';
import { RemindersModule } from './reminders/reminders.js';
import { StorageModule } from './storage.service.js';

@Module({
  imports: [
    ThrottlerModule.forRoot([{ limit: 100, ttl: 60_000 }]),
    PrismaModule, StorageModule, AuthModule, ConversationsModule, RemindersModule, ExportModule, HealthModule, AiModule, GamesModule, MemoriesModule,
  ],
})
export class AppModule {}
