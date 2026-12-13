import { Controller, Injectable, Module, Post, UseGuards } from '@nestjs/common';
import { AuthGuard, UserId } from '../auth/auth.js';
import { ConversationsModule, ConversationsService } from '../conversations/conversations.js';
import { MemoriesModule, MemoriesService } from '../memories/memories.js';
import { RemindersModule, RemindersService } from '../reminders/reminders.js';
import { StorageService } from '../storage.service.js';

const MINUTES_10 = 600;

@Injectable()
export class ExportService {
  constructor(
    private readonly storage: StorageService,
    private readonly conversations: ConversationsService,
    private readonly reminders: RemindersService,
    private readonly memories: MemoriesService,
  ) {}

  /** A copy of the user's data in the private bucket, behind a link that expires. One file per user, overwritten. */
  async create(userId: string) {
    const key = `${userId}.json`;
    const data = { conversations: await this.conversations.list(userId), reminders: await this.reminders.list(userId), memories: await this.memories.list(userId) };
    await this.storage.files.upload(key, JSON.stringify(data, null, 2), { contentType: 'application/json' });
    return { url: await this.storage.files.url(key, { expiresIn: MINUTES_10 }), expiresIn: MINUTES_10 };
  }
}

@Controller('export')
@UseGuards(AuthGuard)
export class ExportController {
  constructor(private readonly exports: ExportService) {}

  @Post() create(@UserId() userId: string) { return this.exports.create(userId); }
}

@Module({ imports: [ConversationsModule, RemindersModule, MemoriesModule], controllers: [ExportController], providers: [ExportService] })
export class ExportModule {}
