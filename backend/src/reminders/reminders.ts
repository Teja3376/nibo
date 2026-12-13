import { Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { IsBoolean, IsIn, IsString, Length } from 'class-validator';
import { AuthGuard, UserId } from '../auth/auth.js';
import { PrismaService } from '../prisma.service.js';

export class ReminderDto {
  @IsIn(['alarm', 'reminder']) kind: string;
  @IsString() @Length(1, 200) what: string;
  @IsString() @Length(1, 80) when: string;
}
export class DoneDto {
  @IsBoolean() done: boolean;
}

const SHAPE = { id: true, kind: true, what: true, when: true, done: true } as const;

@Injectable()
export class RemindersService {
  constructor(private readonly db: PrismaService) {}

  list(userId: string) {
    return this.db.reminder.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, select: SHAPE, take: 500 });
  }

  add(userId: string, { kind, what, when }: ReminderDto) {
    return this.db.reminder.create({ data: { userId, kind, what, when }, select: SHAPE });
  }

  // userId is part of every filter, so one user cannot touch another's rows
  async setDone(userId: string, id: string, done: boolean) {
    const { count } = await this.db.reminder.updateMany({ where: { id, userId }, data: { done } });
    if (!count) throw new NotFoundException();
  }

  async remove(userId: string, id: string) {
    const { count } = await this.db.reminder.deleteMany({ where: { id, userId } });
    if (!count) throw new NotFoundException();
  }
}

@Controller('reminders')
@UseGuards(AuthGuard)
export class RemindersController {
  constructor(private readonly reminders: RemindersService) {}

  @Get() list(@UserId() userId: string) { return this.reminders.list(userId); }
  @Post() add(@UserId() userId: string, @Body() item: ReminderDto) { return this.reminders.add(userId, item); }
  @Patch(':id') setDone(@UserId() userId: string, @Param('id', ParseUUIDPipe) id: string, @Body() body: DoneDto) { return this.reminders.setDone(userId, id, body.done); }
  @Delete(':id') remove(@UserId() userId: string, @Param('id', ParseUUIDPipe) id: string) { return this.reminders.remove(userId, id); }
}

@Module({ controllers: [RemindersController], providers: [RemindersService], exports: [RemindersService] })
export class RemindersModule {}
