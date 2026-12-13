// Runs against the real Neon branch. It creates two throwaway users and removes them afterwards.
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma.service.js';
import { setup } from '../src/setup.js';
import { StorageService } from '../src/storage.service.js';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

let app: INestApplication;
const tokens: string[] = [];
const hash = (t: string) => createHash('sha256').update(t).digest('hex');
const http = () => request(app.getHttpServer());

beforeAll(async () => {
  app = (await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication();
  setup(app);
  await app.init();
  for (let i = 0; i < 2; i++) tokens.push((await http().post('/auth/device').expect(201)).body.token);
});

afterAll(async () => {
  const db = app.get(PrismaService);
  const users = await db.user.findMany({ where: { tokenHash: { in: tokens.map(hash) } } });
  for (const u of users) await app.get(StorageService).files.delete(`${u.id}.json`);
  await db.user.deleteMany({ where: { id: { in: users.map((u) => u.id) } } });
  await app.close();
});

const as = (i: number) => ({ Authorization: `Bearer ${tokens[i]}` });

test('database and storage answer', async () => {
  await http().get('/health').expect(200, { database: 'ok', storage: 'ok' });
});

test('no token, no data', async () => {
  await http().get('/reminders').expect(401);
  await http().get('/conversations').set('Authorization', 'Bearer not-a-real-token-at-all-00000').expect(401);
});

test('bad input is rejected', async () => {
  await http().post('/reminders').set(as(0)).send({ kind: 'bomb', what: 'x', when: 'y' }).expect(400);
  await http().post('/conversations/turns').set(as(0)).send({ me: 'hi', nibo: 'hello', userId: 'someone' }).expect(400);
});

test('data is saved, and only its owner can touch it', async () => {
  const { body: item } = await http().post('/reminders').set(as(0)).send({ kind: 'alarm', what: 'Wake up', when: 'Tomorrow, 7 AM' }).expect(201);
  await http().post('/conversations/turns').set(as(0)).send({ me: 'hi', nibo: 'hello' }).expect(201);

  await http().get('/reminders').set(as(1)).expect(200, []);
  await http().patch(`/reminders/${item.id}`).set(as(1)).send({ done: true }).expect(404);
  await http().delete(`/reminders/${item.id}`).set(as(1)).expect(404);

  await http().patch(`/reminders/${item.id}`).set(as(0)).send({ done: true }).expect(200);
  expect((await http().get('/reminders').set(as(0))).body).toEqual([{ ...item, done: true }]);
  expect((await http().get('/conversations').set(as(0))).body[0].messages.map((m: { text: string }) => m.text)).toEqual(['hi', 'hello']);
});

test('Nibo answers an open question through the AI provider', async () => {
  await http().post('/ai/reply').send({ text: 'hi' }).expect(401);
  await http().post('/ai/reply').set(as(0)).send({ text: 'x'.repeat(501) }).expect(400);
  const { body } = await http().post('/ai/reply').set(as(0)).send({ text: 'In one sentence, what is the Moon?' }).expect(200);
  expect(body.text.length).toBeGreaterThan(10);
});

test('Google sign-in links this install, and only the app that got the code can finish', async () => {
  Object.assign(process.env, { GOOGLE_CLIENT_ID: 'test-client', GOOGLE_CLIENT_SECRET: 'test-secret' });
  const sub = `test-${Date.now()}`;
  const claims = Buffer.from(JSON.stringify({ iss: 'https://accounts.google.com', aud: 'test-client', exp: Date.now() / 1000 + 60, sub, email: 'a@example.com', given_name: 'Asha' })).toString('base64url');
  const real = globalThis.fetch;
  // only Google is faked
  vi.stubGlobal('fetch', (url: string, init?: RequestInit) =>
    String(url).startsWith('https://oauth2.googleapis.com/') ? Promise.resolve(new Response(JSON.stringify({ id_token: `x.${claims}.y` }))) : real(url, init));
  try {
    await http().post('/auth/google/start').set(as(0)).send({ redirect: 'https://evil.example/auth' }).expect(400);
    const { body } = await http().post('/auth/google/start').set(as(0)).send({ redirect: 'nibo://auth' }).expect(201);
    const state = new URL(body.url).searchParams.get('state')!;
    const back = await http().get('/auth/google/callback').query({ state, code: 'from-google' }).expect(302);
    const code = new URL(back.headers.location).searchParams.get('code')!;
    await http().post('/auth/google/finish').set(as(1)).send({ state, code }).expect(400);
    await http().post('/auth/google/finish').set(as(0)).send({ state, code: 'x'.repeat(43) }).expect(400);
    const done = await http().post('/auth/google/finish').set(as(0)).send({ state, code }).expect(201);
    expect(done.body.name).toBe('Asha');
    // the old token stops working and the new one sees the same data
    await http().get('/reminders').set(as(0)).expect(401);
    tokens[0] = done.body.token;
    expect((await http().get('/reminders').set(as(0)).expect(200)).body).toHaveLength(1);
  } finally {
    vi.unstubAllGlobals();
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
  }
});

test('memories and game runs are saved for their owner only', async () => {
  const { body } = await http().post('/memories').set(as(1)).send({ group: 'Preferences', text: 'I like tea', source: 'You told Nibo' }).expect(201);
  await http().delete(`/memories/${body.id}`).set(as(0)).expect(404);
  expect((await http().get('/memories').set(as(1))).body).toHaveLength(1);
  await http().post('/games/runs').set(as(1)).send({ game: 'space', score: 42, seconds: 30, stars: 2 }).expect(201);
  await http().post('/games/runs').set(as(1)).send({ game: 'chess', score: 1, seconds: 1, stars: 0 }).expect(400);
  await http().get('/games/stats').set(as(1)).expect(200, { runs: 1, best: 42, stars: 2 });
});

test('export lands in the private bucket and downloads only through the signed link', async () => {
  const { body } = await http().post('/export').set(as(0)).expect(201);
  const file = await fetch(body.url);
  expect(file.status).toBe(200);
  expect(((await file.json()) as { reminders: { what: string }[] }).reminders[0].what).toBe('Wake up');
  expect((await fetch(body.url.split('?')[0])).ok).toBe(false);
});
