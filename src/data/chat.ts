export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const moods = ['idle', 'listening', 'thinking', 'talking', 'proud', 'confused', 'sleepy', 'wave'] as const;
const links = ['cv', 'email', 'github', 'linkedin', 'contact'] as const;
export type Mood = typeof moods[number];
export type Action = { type: 'project'; slug: string } | { type: typeof links[number] };
export type Answer = { answer: string; mood: Mood; actions: Action[]; suggestions: string[] };
export type Language = 'en' | 'id';
export const questionLimit = 500;
export const dailyLimit = 15;
export const historyLimit = 4;
export const direct: Action[] = [{ type: 'email' }, { type: 'linkedin' }];

export function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function plain(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.length <= max && !!value.trim()
    && !/[<>\[\]\p{Cc}]|:\/\/|www\.|(?:javascript|data|mailto):/iu.test(value);
}

function validAction(value: unknown, allowedSlugs?: ReadonlySet<string>): value is Action {
  if (!record(value)) return false;
  return value.type === 'project'
    ? Object.keys(value).length === 2 && typeof value.slug === 'string'
      && value.slug.length <= 80 && slugPattern.test(value.slug)
      && (!allowedSlugs || allowedSlugs.has(value.slug))
    : Object.keys(value).length === 1 && links.some(type => type === value.type);
}

// Both sides of the wire use exactly this parser. No model-supplied href survives.
export function parseAnswer(value: unknown, allowedSlugs?: ReadonlySet<string>): Answer | null {
  if (!record(value) || Object.keys(value).length !== 4 || !('mood' in value)
    || !plain(value.answer, 1600) || value.answer.trim().split(/\s+/).length > 150
    || !Array.isArray(value.actions) || !Array.isArray(value.suggestions)
    || value.actions.length > 6 || value.suggestions.length > 3
    || !value.suggestions.every(s => plain(s, 100))) return null;
  return {
    answer: value.answer,
    mood: moods.find(m => m === value.mood) ?? 'idle',
    actions: value.actions.filter(action => validAction(action, allowedSlugs)),
    suggestions: value.suggestions,
  };
}

export function nap(language: Language = 'en', limit = false): Answer {
  const answer = language === 'id'
    ? limit ? 'Batas pertanyaan hari ini tercapai. Silakan hubungi Hafidz langsung.' : 'Piko sedang istirahat sebentar. Silakan hubungi Hafidz langsung.'
    : limit ? 'That’s the limit for today. You can still reach Hafidz directly.' : 'Piko is taking a quick nap. You can still reach Hafidz directly.';
  return { answer, mood: 'sleepy', actions: direct, suggestions: [] };
}
