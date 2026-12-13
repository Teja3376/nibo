import { Body, Controller, HttpCode, Injectable, Logger, Module, Post, ServiceUnavailableException, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { IsString, Length } from 'class-validator';
import { AuthGuard } from '../auth/auth.js';
import { PERSONALITY } from './personality.js';

export class AskDto {
  @IsString() @Length(1, 500) text: string;
}

/** The one seam to an AI company, so a second provider can sit beside Gemini. */
export abstract class AiProvider {
  abstract reply(text: string): Promise<string>;
}

@Injectable()
export class GeminiProvider extends AiProvider {
  async reply(text: string) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new Error('GEMINI_API_KEY is not set');
    const model = process.env.GEMINI_MODEL || 'gemini-flash-lite-latest';
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: PERSONALITY }] }, contents: [{ role: 'user', parts: [{ text }] }] }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) throw new Error(`Gemini answered ${res.status}`);
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
    const out = body.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? '').join('').trim();
    if (!out) throw new Error('Gemini returned no text');
    return out.slice(0, 600);
  }
}

@Injectable()
export class AiService {
  private readonly log = new Logger('AiService');
  constructor(private readonly provider: AiProvider) {}

  async reply(text: string) {
    try {
      return { text: await this.provider.reply(text) };
    } catch (e) {
      // the reason only: what the user said is never logged
      this.log.warn(e instanceof Error ? e.message : 'AI request failed');
      throw new ServiceUnavailableException('Nibo cannot think right now');
    }
  }
}

@Controller('ai')
@UseGuards(AuthGuard, ThrottlerGuard)
export class AiController {
  constructor(private readonly ai: AiService) {}

  // shortcut: one question with no memory of earlier turns; send recent turns when conversation needs it
  @Post('reply')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  reply(@Body() body: AskDto) {
    return this.ai.reply(body.text);
  }
}

@Module({ controllers: [AiController], providers: [AiService, { provide: AiProvider, useClass: GeminiProvider }] })
export class AiModule {}
