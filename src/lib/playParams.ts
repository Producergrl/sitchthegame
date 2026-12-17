import { decks, COMPILATION_DECK_ID } from '@/data/seedData';
import type { AgeBand, PlayStyle } from '@/types/game';

const VALID_AGE_BANDS: AgeBand[] = ['4-6', '7-9', '10+', 'teens'];
const VALID_MODES: PlayStyle[] = ['discussion', 'quiz'];

export interface PlayParams {
  deckIds: string[];
  age: AgeBand;
  mode: PlayStyle;
  length?: 5 | 10 | 'full';
  roadTrip?: boolean;
}

export interface ParseResult {
  params: PlayParams;
  isValid: boolean;
}

/** Available deck slugs */
export const getAvailableDeckSlugs = (): string[] => decks.map(d => d.slug);

/** Parse raw query string values into structured params with defaults */
export function parsePlayParams(raw: {
  decks?: string | null;
  age?: string | null;
  mode?: string | null;
}): ParseResult {
  // Parse decks – match by slug or id
  const rawDecks = (raw.decks || '').split(',').map(s => s.trim()).filter(Boolean);
  const validDecks: string[] = [];
  for (const slug of rawDecks) {
    if (slug === COMPILATION_DECK_ID) {
      validDecks.push(COMPILATION_DECK_ID);
    } else {
      const found = decks.find(d => d.slug === slug || d.id === slug);
      if (found) validDecks.push(found.id);
    }
  }

  // Parse age
  const rawAge = raw.age as AgeBand;
  const validAge = VALID_AGE_BANDS.includes(rawAge) ? rawAge : null;

  // Parse mode
  // Roleplay was removed; old roleplay links open as Discussion.
  const rawMode = (raw.mode === 'roleplay' ? 'discussion' : raw.mode) as PlayStyle;
  const validMode = VALID_MODES.includes(rawMode) ? rawMode : null;

  // Determine if we have enough valid params for auto-start
  const hasDecks = validDecks.length > 0;
  const isValid = hasDecks && validAge !== null && validMode !== null;

  return {
    params: {
      deckIds: hasDecks ? validDecks : [],
      age: validAge ?? '7-9',
      mode: validMode ?? 'discussion',
    },
    isValid,
  };
}

/** Build a shareable URL from current params */
export function buildPlayUrl(params: PlayParams, origin: string): string {
  const sp = new URLSearchParams({
    decks: params.deckIds.join(','),
    age: params.age,
    mode: params.mode,
  });
  if (params.length) sp.set('length', String(params.length));
  if (params.roadTrip) sp.set('road', '1');
  return `${origin}/play?${sp.toString()}`;
}

/** Path for "Play Again": the same decks, age and mode the family just played. */
export function buildReplayPath(params: PlayParams): string {
  const deckIds = params.deckIds.length > 0 ? params.deckIds : [COMPILATION_DECK_ID];
  return `/play?decks=${deckIds.map(encodeURIComponent).join(',')}&age=${encodeURIComponent(params.age)}&mode=${params.mode}${params.length ? `&length=${params.length}` : ""}${params.roadTrip ? "&road=1" : ""}`;
}
