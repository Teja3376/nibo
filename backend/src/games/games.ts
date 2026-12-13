import { Body, Controller, Get, Injectable, Module, Post, UseGuards } from '@nestjs/common';
import { IsIn, IsInt, Max, Min } from 'class-validator';
import { AuthGuard, UserId } from '../auth/auth.js';
import { PrismaService } from '../prisma.service.js';

export class RunDto {
  @IsIn(['space']) game: string;
  @IsInt() @Min(0) @Max(1_000_000) score: number;
  @IsInt() @Min(0) @Max(100_000) seconds: number;
  @IsInt() @Min(0) @Max(100_000) stars: number;
}

@Injectable()
export class GamesService {
  constructor(private readonly db: PrismaService) {}

  async add(userId: string, { game, score, seconds, stars }: RunDto) {
    await this.db.gameRun.create({ data: { userId, game, score, seconds, stars } });
  }

  async stats(userId: string) {
    const all = await this.db.gameRun.aggregate({ where: { userId }, _count: true, _max: { score: true }, _sum: { stars: true } });
    return { runs: all._count, best: all._max.score ?? 0, stars: all._sum.stars ?? 0 };
  }
}

@Controller('games')
@UseGuards(AuthGuard)
export class GamesController {
  constructor(private readonly games: GamesService) {}

  @Post('runs') add(@UserId() userId: string, @Body() run: RunDto) { return this.games.add(userId, run); }
  @Get('stats') stats(@UserId() userId: string) { return this.games.stats(userId); }
}

@Module({ controllers: [GamesController], providers: [GamesService] })
export class GamesModule {}
