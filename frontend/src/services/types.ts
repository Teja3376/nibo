// What the Nibo server sends and accepts.
export interface Message { id: string; who: 'me' | 'nibo'; text: string }
export interface Conversation { id: string; title: string; startedAt: string; messages: Message[] }
export interface ScheduleItem { id: string; kind: 'alarm' | 'reminder'; what: string; when: string; done: boolean }
export interface Memory { id: string; group: 'About you' | 'Preferences' | 'Goals'; text: string; source: string }
