export const SECTIONS = {
  profile: { title: 'You', note: 'What Nibo calls you' },
  voice: { title: 'Voice', note: 'Speaking and captions' },
  character: { title: 'Nibo', note: 'Greeting and wandering' },
  privacy: { title: 'Privacy', note: 'History, memory and safety rules' },
  about: { title: 'About', note: 'Version and welcome' },
} as const;

export type SectionId = keyof typeof SECTIONS;

export const LATER = [
  ['Microphone and permissions', 'Nibo cannot hear yet, so nothing is asked for'],
  ['Language', 'Replies are English for now'],
  ['Reminders that ring', 'Notifications are not connected'],
  ['AI model and personality', 'Replies come from built-in rules'],
] as const;
