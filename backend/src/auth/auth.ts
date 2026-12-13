import { BadRequestException, Body, CanActivate, Controller, createParamDecorator, ExecutionContext, Get, Injectable, Module, Post, Query, Redirect, ServiceUnavailableException, UnauthorizedException, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { IsString, Length, Matches } from 'class-validator';
import { createHash, randomBytes } from 'node:crypto';
import type { Request } from 'express';
import { PrismaService } from '../prisma.service.js';

type Authed = Request & { userId?: string };
const hash = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly db: PrismaService) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<Authed>();
    const token = /^Bearer ([\w-]{20,100})$/.exec(req.headers.authorization ?? '')?.[1];
    const user = token ? await this.db.user.findUnique({ where: { tokenHash: hash(token) }, select: { id: true } }) : null;
    if (!user) throw new UnauthorizedException();
    req.userId = user.id;
    return true;
  }
}

/** The caller, taken from the verified token and never from the request body. */
export const UserId = createParamDecorator((_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<Authed>().userId!);

@Injectable()
export class AuthService {
  constructor(private readonly db: PrismaService) {}

  // shortcut: one anonymous account per install, no recovery; add sign-in before a second device matters
  async registerDevice() {
    const token = randomBytes(32).toString('base64url');
    await this.db.user.create({ data: { tokenHash: hash(token) } });
    return { token };
  }
}

// where Google may send the person back: the app itself, or a development server on this network
const APP_LINK = /^(nibo:\/\/auth|exp:\/\/(localhost|127\.0\.0\.1|10(\.\d+){3}|192\.168(\.\d+){2}):\d+\/--\/auth|http:\/\/localhost:\d+\/auth)$/;

export class StartDto {
  @IsString() @Matches(APP_LINK) redirect: string;
}
export class FinishDto {
  @IsString() @Length(20, 100) state: string;
  @IsString() @Length(20, 100) code: string;
}

interface Pending {
  userId: string;
  redirect: string;
  expires: number;
  done?: { code: string; sub: string; email: string; name: string };
}

const google = () => {
  const { GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: secret, PUBLIC_URL } = process.env;
  return id && secret ? { id, secret, callback: `${PUBLIC_URL || 'http://localhost:2410'}/auth/google/callback` } : null;
};
const random = () => randomBytes(32).toString('base64url');

/**
 * start (signed in as this install) -> Google -> callback -> back to the app with a one-time code -> finish.
 * finish needs both the install's token and that code, so a link sent to someone else gives the sender nothing.
 */
@Injectable()
export class GoogleService {
  // shortcut: sign-ins in progress live in memory; move to the database when there is more than one server
  private readonly pending = new Map<string, Pending>();

  constructor(private readonly db: PrismaService) {}

  private config() {
    const config = google();
    if (!config) throw new ServiceUnavailableException('Google sign-in is not set up on this server');
    return config;
  }

  private get(state: string) {
    for (const [key, p] of this.pending) if (p.expires < Date.now()) this.pending.delete(key);
    const found = this.pending.get(state);
    if (!found) throw new BadRequestException('This sign-in has expired. Try again.');
    return found;
  }

  start(userId: string, redirect: string) {
    const { id, callback } = this.config();
    const state = random();
    this.pending.set(state, { userId, redirect, expires: Date.now() + 10 * 60_000 });
    const query = new URLSearchParams({ client_id: id, redirect_uri: callback, response_type: 'code', scope: 'openid email profile', state, prompt: 'select_account' });
    return { url: `https://accounts.google.com/o/oauth2/v2/auth?${query}` };
  }

  /** Returns the app link to go back to. */
  async callback(state: string, code: string) {
    const pending = this.get(state);
    const { id, secret, callback } = this.config();
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({ code, client_id: id, client_secret: secret, redirect_uri: callback, grant_type: 'authorization_code' }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) throw new BadRequestException('Google did not accept that sign-in');
    // the ID token came straight from Google over TLS, so its claims are checked without a signature check
    const { id_token } = (await res.json()) as { id_token?: string };
    const claims = JSON.parse(Buffer.from(id_token?.split('.')[1] ?? '', 'base64url').toString() || '{}') as
      { iss?: string; aud?: string; exp?: number; sub?: string; email?: string; given_name?: string };
    if (!/^(https:\/\/)?accounts\.google\.com$/.test(claims.iss ?? '') || claims.aud !== id || !claims.sub || (claims.exp ?? 0) * 1000 < Date.now()) {
      throw new BadRequestException('Google did not accept that sign-in');
    }
    pending.done = { code: random(), sub: claims.sub, email: claims.email ?? '', name: (claims.given_name ?? '').slice(0, 24) };
    return `${pending.redirect}?${new URLSearchParams({ state, code: pending.done.code })}`;
  }

  async finish(userId: string, { state, code }: FinishDto) {
    const pending = this.get(state);
    const done = pending.done;
    if (!done || done.code !== code || pending.userId !== userId) throw new BadRequestException('This sign-in has expired. Try again.');
    this.pending.delete(state);
    const token = random();
    // shortcut: one token per account, so a second phone signs the first one out; add sessions for more devices
    const account = { tokenHash: hash(token), googleSub: done.sub, email: done.email };
    await this.db.$transaction(async (tx) => {
      const known = await tx.user.findUnique({ where: { googleSub: done.sub } });
      const mine = await tx.user.findUniqueOrThrow({ where: { id: userId } });
      if (known && known.id !== mine.id) {
        // keep what this install saved before signing in
        if (!mine.googleSub) {
          await tx.turn.updateMany({ where: { userId }, data: { userId: known.id } });
          await tx.reminder.updateMany({ where: { userId }, data: { userId: known.id } });
          await tx.memory.updateMany({ where: { userId }, data: { userId: known.id } });
          await tx.gameRun.updateMany({ where: { userId }, data: { userId: known.id } });
          await tx.user.delete({ where: { id: userId } });
        }
        await tx.user.update({ where: { id: known.id }, data: account });
      } else if (mine.googleSub && mine.googleSub !== done.sub) {
        await tx.user.create({ data: account });
      } else {
        await tx.user.update({ where: { id: userId }, data: account });
      }
    });
    return { token, name: done.name };
  }
}

@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(private readonly auth: AuthService, private readonly google: GoogleService) {}

  @Get('providers')
  providers() {
    return { google: !!google() };
  }

  @Post('google/start')
  @UseGuards(AuthGuard)
  start(@UserId() userId: string, @Body() body: StartDto) {
    return this.google.start(userId, body.redirect);
  }

  @Get('google/callback')
  @Redirect()
  async callback(@Query('state') state = '', @Query('code') code = '') {
    return { url: await this.google.callback(String(state), String(code)) };
  }

  @Post('google/finish')
  @UseGuards(AuthGuard)
  finish(@UserId() userId: string, @Body() body: FinishDto) {
    return this.google.finish(userId, body);
  }

  @Post('device')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  device() {
    return this.auth.registerDevice();
  }
}

@Module({ controllers: [AuthController], providers: [AuthService, GoogleService] })
export class AuthModule {}
