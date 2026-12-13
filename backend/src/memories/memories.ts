import { Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { IsIn, IsString, Length } from 'class-validator';
import { AuthGuard, UserId } from '../auth/auth.js';
import { PrismaService } from '../prisma.service.js';

export class MemoryDto {
  @IsIn(['About you', 'Preferences', 'Goals']) group: string;
  @IsString() @Length(1, 200) text: string;
  @IsString() @Length(1, 80) source: string;
}

const SHAPE = { id: true, group: true, text: true, source: true } as const;

@Injectable()
export class MemoriesService {
  constructor(private readonly db: PrismaService) {}

  list(userId: string) {
    return this.db.memory.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, select: SHAPE, take: 500 });
  }

  add(userId: string, { group, text, source }: MemoryDto) {
    return this.db.memory.create({ data: { userId, group, text, source }, select: SHAPE });
  }

  async remove(userId: string, id: string) {
    const { count } = await this.db.memory.deleteMany({ where: { id, userId } });
    if (!count) throw new NotFoundException();
  }

  async clear(userId: string) {
    await this.db.memory.deleteMany({ where: { userId } });
  }
}

@Controller('memories')
@UseGuards(AuthGuard)
export class MemoriesController {
  constructor(private readonly memories: MemoriesService) {}

  @Get() list(@UserId() userId: string) { return this.memories.list(userId); }
  @Post() add(@UserId() userId: string, @Body() memory: MemoryDto) { return this.memories.add(userId, memory); }
  @Delete() clear(@UserId() userId: string) { return this.memories.clear(userId); }
  @Delete(':id') remove(@UserId() userId: string, @Param('id', ParseUUIDPipe) id: string) { return this.memories.remove(userId, id); }
}

@Module({ controllers: [MemoriesController], providers: [MemoriesService], exports: [MemoriesService] })
export class MemoriesModule {}
