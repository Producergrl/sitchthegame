import type { AgeBand, Card, PlayStyle } from '@/types/game';
import { safeGetItem, safeSetItem } from './safeStorage';
import { profileKey } from './profiles';

export const WOW_LINE = 'None of the above, I’m going to wow you with my answer!';
export const WOW_ID = 'wow';
export type RoundLength = 5 | 10 | 'full';
export interface RoundResult { cardId: string; status: 'played' | 'skipped'; discussed: boolean; points: number; wow: boolean; choices: string[]; }
export interface RoundState {
  id: string; config: string; cardIds: string[]; index: number; choices: string[];
  stage: 'thinking' | 'choices' | 'wow' | 'reveal'; results: RoundResult[];
  decision: number | null; skipped: boolean; discussed: boolean; done: boolean; savedAt: number;
}
/** The one rule for what families can see or play: published and not held for review. */
export const isPlayable = (c: Card) => c.status === 'published' && c.review_status !== 'held';
export function eligibleCards(cards: Card[], age: AgeBand, deckIds: string[]) {
  return cards.filter(c => isPlayable(c) && c.age_band === age &&
    (deckIds.includes('__compilation__') || deckIds.includes(c.deck_id)));
}
export function shuffle<T>(items: T[], random = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
export function chooseRound(pool: Card[], length: RoundLength, seen: string[], random = Math.random): Card[] {
  const unused = pool.filter(c => !seen.includes(c.id));
  const reused = pool.filter(c => seen.includes(c.id));
  return [...shuffle(unused, random), ...shuffle(reused, random)].slice(0, length === 'full' ? pool.length : length);
}
/** Keep stable option identifiers even when a fourth written answer moves into the reveal. */
export function writtenChoices(card: Card): Card['options'] {
  const key = card.options.find(o => o.label === card.correct_option);
  const safe = card.options.filter(o => o.label !== card.correct_option && (card.safe_options ?? []).includes(o.label));
  const other = card.options.filter(o => o !== key && !safe.includes(o));
  return [key, ...safe, ...other].filter(Boolean).slice(0, 3);
}
export function freshRound(config: string, cards: Card[]): RoundState {
  return { id: crypto.randomUUID(), config, cardIds: cards.map(c => c.id), index: 0, choices: [], stage: 'thinking', results: [], decision: null, skipped: false, discussed: false, done: false, savedAt: Date.now() };
}
export type RoundAction = { type: 'show' | 'reveal' | 'back' | 'pass' | 'next' | 'discuss' } | { type: 'choose'; id: string } | { type: 'award'; points: number; mode: PlayStyle };
export function roundReducer(s: RoundState, a: RoundAction): RoundState {
  if (s.done) return s;
  if (a.type === 'show') return { ...s, stage: 'choices' };
  if (a.type === 'back') return { ...s, stage: 'choices' };
  if (a.type === 'choose' && s.stage !== 'reveal') {
    const choices = s.choices.includes(a.id) ? s.choices.filter(id => id !== a.id) : [...s.choices, a.id];
    return { ...s, choices, stage: a.id === WOW_ID && choices.includes(WOW_ID) ? 'wow' : 'choices' };
  }
  if (a.type === 'reveal') return { ...s, stage: 'reveal' };
  if (a.type === 'pass') return { ...s, stage: 'reveal', skipped: true, choices: [], decision: 0, discussed: false };
  if (a.type === 'discuss') return { ...s, discussed: !s.discussed };
  if (a.type === 'award' && s.stage === 'reveal' && s.decision === null && !s.skipped) {
    const points = a.mode !== 'quiz' ? 0 : a.points === 2 && s.choices.includes(WOW_ID) ? 2 : a.points === 1 ? 1 : 0;
    return { ...s, decision: points };
  }
  if (a.type === 'next' && s.stage === 'reveal' && s.decision !== null) {
    const result: RoundResult = { cardId: s.cardIds[s.index], status: s.skipped ? 'skipped' : 'played', points: s.skipped ? 0 : s.decision, discussed: s.discussed, wow: s.choices.includes(WOW_ID), choices: [...s.choices] };
    const results = [...s.results.filter(r => r.cardId !== result.cardId), result];
    return { ...s, index: s.index + 1, results, choices: [], stage: 'thinking', decision: null, skipped: false, discussed: false, done: s.index + 1 >= s.cardIds.length };
  }
  return s;
}
const key = () => profileKey('sitch_family_round_v2');
export function saveRound(s: RoundState) { safeSetItem(key(), JSON.stringify({ ...s, savedAt: Date.now() })); }
export function loadRound(config: string, eligible: Card[]): RoundState | null {
  try {
    const raw = safeGetItem(key()); if (!raw) return null;
    const s = JSON.parse(raw) as RoundState;
    if (s.config !== config || !Array.isArray(s.cardIds) || !Array.isArray(s.results) || s.done || Date.now() - s.savedAt > 7 * 86400000) return null;
    // Never restore an unreviewed, wrong-age or removed card. Completed results remain metadata only.
    const allowed = new Set(eligible.map(c => c.id));
    const remaining = s.cardIds.slice(s.index).filter(id => allowed.has(id));
    const completed = s.results.filter(r => allowed.has(r.cardId));
    const sameCurrent = remaining[0] === s.cardIds[s.index];
    return { ...s, cardIds: [...completed.map(r => r.cardId), ...remaining], results: completed, index: completed.length, choices: sameCurrent ? s.choices : [], stage: sameCurrent ? s.stage : 'thinking', decision: sameCurrent ? s.decision : null, skipped: sameCurrent && s.skipped, discussed: sameCurrent && s.discussed, done: remaining.length === 0 };
  } catch { return null; }
}
export function loadSeen(age: AgeBand): string[] {
  try { const x = JSON.parse(safeGetItem(profileKey(`sitch_seen_${age}`)) || '[]'); return Array.isArray(x) ? x.filter(id => typeof id === 'string') : []; } catch { return []; }
}
export function rememberSeen(age: AgeBand, ids: string[], pool: Card[]) {
  const previous = loadSeen(age); const allowed = pool.map(c => c.id);
  let seen = [...new Set([...previous, ...ids])];
  if (allowed.length && allowed.every(id => seen.includes(id))) seen = [...seen.filter(id => !allowed.includes(id)), ...ids];
  safeSetItem(profileKey(`sitch_seen_${age}`), JSON.stringify(seen));
}

/** Which game sound Reveal plays: bells when every written pick is a safe one, the horn when any is not
 *  (never on sensitive situations), the Wow Me fanfare when only Wow Me was picked, silence when nothing was. */
export function revealSound(card: Pick<Card, 'correct_option' | 'safe_options' | 'sensitive'>, choices: string[]): 'bells' | 'horn' | 'wow' | null {
  const written = choices.filter(id => id !== WOW_ID);
  if (!written.length) return choices.includes(WOW_ID) ? 'wow' : null;
  const safe = card.safe_options ?? [card.correct_option];
  if (written.every(id => safe.includes(id))) return 'bells';
  return card.sensitive ? null : 'horn';
}
