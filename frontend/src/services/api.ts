// The one client for the Nibo server (EXPO_PUBLIC_API_URL). Without it, screens say the server cannot be reached.
import * as Linking from 'expo-linking';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import type { Conversation, Memory, ScheduleItem } from './types';

const BASE = process.env.EXPO_PUBLIC_API_URL;

const KEY = 'nibo-device-token';
// SecureStore has no web implementation; the browser build is only a preview
const store = Platform.OS === 'web'
  ? { get: async () => localStorage.getItem(KEY), set: async (v: string) => localStorage.setItem(KEY, v) }
  : { get: () => SecureStore.getItemAsync(KEY), set: (v: string) => SecureStore.setItemAsync(KEY, v) };

async function send(path: string, method: string, body?: unknown, token?: string) {
  if (!BASE) throw new Error('EXPO_PUBLIC_API_URL is not set');
  // an unreachable server must become an error, not an endless "thinking"
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 15_000);
  try {
    return await fetch(`${BASE}${path}`, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: abort.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

// one registration even when several screens ask at once
let signing: Promise<string> | null = null;
const signIn = () => (signing ??= (async () => {
  const saved = await store.get();
  if (saved) return saved;
  const res = await send('/auth/device', 'POST');
  if (!res.ok) throw new Error(`Sign-in failed (${res.status})`);
  const { token } = (await res.json()) as { token: string };
  await store.set(token);
  return token;
})().catch((e: unknown) => { signing = null; throw e; }));

async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await send(path, method, body, await signIn());
  if (!res.ok) throw new Error(`${method} ${path} failed (${res.status})`);
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export const api = {
  conversations: async () => (await call<Conversation[]>('/conversations')).map((c) => ({ ...c, startedAt: when(c.startedAt) })),
  addTurn: (me: string, nibo: string) => call<void>('/conversations/turns', 'POST', { me, nibo }),
  clearConversations: () => call<void>('/conversations', 'DELETE'),
  schedule: () => call<ScheduleItem[]>('/reminders'),
  addScheduleItem: ({ kind, what, when: at }: Pick<ScheduleItem, 'kind' | 'what' | 'when'>) => call<ScheduleItem>('/reminders', 'POST', { kind, what, when: at }),
  toggleScheduleItem: (item: ScheduleItem) => call<void>(`/reminders/${item.id}`, 'PATCH', { done: !item.done }),
  removeScheduleItem: (id: string) => call<void>(`/reminders/${id}`, 'DELETE'),
  memories: () => call<Memory[]>('/memories'),
  addMemory: ({ group, text, source }: Omit<Memory, 'id'>) => call<Memory>('/memories', 'POST', { group, text, source }),
  removeMemory: (id: string) => call<void>(`/memories/${id}`, 'DELETE'),
  clearMemories: () => call<void>('/memories', 'DELETE'),
  gameStats: () => call<{ runs: number; best: number; stars: number }>('/games/stats'),
};

/** A link to a copy of this user's data, valid for ten minutes. */
export const exportData = () => call<{ url: string }>('/export', 'POST');

/** An answer to something the built-in rules cannot handle. */
export const askNibo = async (text: string) => (await call<{ text: string }>('/ai/reply', 'POST', { text: text.slice(0, 500) })).text;

export const googleAvailable = async () => !!((await (await send('/auth/providers', 'GET')).json()) as { google?: boolean }).google;

/** Opens Google in the browser. Returns the person's first name, or null if they backed out. */
export async function signInWithGoogle(): Promise<string | null> {
  const redirect = Linking.createURL('auth');
  const { url } = await call<{ url: string }>('/auth/google/start', 'POST', { redirect });
  const result = await WebBrowser.openAuthSessionAsync(url, redirect);
  if (result.type !== 'success') return null;
  const { state, code } = Linking.parse(result.url).queryParams ?? {};
  const { token, name } = await call<{ token: string; name: string }>('/auth/google/finish', 'POST', { state, code });
  await store.set(token);
  signing = Promise.resolve(token);
  return name;
}

export const saveRun = (game: string, run: { score: number; seconds: number; stars: number }) =>
  call<void>('/games/runs', 'POST', { game, score: run.score, seconds: run.seconds, stars: run.stars });
