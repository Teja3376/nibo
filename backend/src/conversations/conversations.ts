import { Body, Controller, Delete, Get, Injectable, Module, Post, UseGuards } from '@nestjs/common';
import { IsString, Length } from 'class-validator';
import { AuthGuard, UserId } from '../auth/auth.js';
import { PrismaService } from '../prisma.service.js';

export class TurnDto {
  @IsString() @Length(1, 2000) me: string;
  @IsString() @Length(1, 2000) nibo: string;
}

interface Row { id: string; me: string; nibo: string; createdAt: Date }
const GAP = 30 * 60_000;

/** Turns less than half an hour apart are one conversation. Oldest first in, newest conversation first out. */
export function group(turns: Row[]) {
  const out: { id: string; title: string; startedAt: string; messages: { id: string; who: 'me' | 'nibo'; text: string }[] }[] = [];
  let last = -Infinity;
  for (const t of turns) {
    const at = t.createdAt.getTime();
    if (at - last > GAP) out.push({ id: t.id, title: t.me, startedAt: t.createdAt.toISOString(), messages: [] });
    out[out.length - 1].messages.push({ id: `${t.id}-me`, who: 'me', text: t.me }, { id: `${t.id}-nibo`, who: 'nibo', text: t.nibo });
    last = at;
  }
  return out.reverse();
}

@Injectable()
export class ConversationsService {
  constructor(private readonly db: PrismaService) {}

  async list(userId: string) {
    // shortcut: newest 500 turns, page when history grows past that
    const turns = await this.db.turn.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 500 });
    return group(turns.reverse());
  }

  async add(userId: string, { me, nibo }: TurnDto) {
    await this.db.turn.create({ data: { userId, me, nibo } });
  }

  async clear(userId: string) {
    await this.db.turn.deleteMany({ where: { userId } });
  }
}

@Controller('conversations')
@UseGuards(AuthGuard)
export class ConversationsController {
  constructor(private readonly conversations: ConversationsService) {}

  @Get() list(@UserId() userId: string) { return this.conversations.list(userId); }
  @Post('turns') add(@UserId() userId: string, @Body() turn: TurnDto) { return this.conversations.add(userId, turn); }
  @Delete() clear(@UserId() userId: string) { return this.conversations.clear(userId); }
}

@Module({ controllers: [ConversationsController], providers: [ConversationsService], exports: [ConversationsService] })
export class ConversationsModule {}
