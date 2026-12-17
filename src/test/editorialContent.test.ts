import { describe, expect, it } from 'vitest';
import { eligibleCards, writtenChoices } from '@/lib/familyRound';
import type { Card } from '@/types/game';
import original from '../../supabase/_content-source/cards.original.json';
import removedList from '../../supabase/_content-source/removed.json';
import live from '../../supabase/functions/game-content/cards.json';

const cards = (live as unknown as Card[]).filter(c => c.deck_id !== 'family-pilot-7-9');
const removed = new Set(removedList.ids);
const before = (original as unknown as Card[]).filter(c => !removed.has(c.id));

describe('editorial pass on the original situations', () => {
  it('keeps every original id and question exactly as it was', () => {
    expect(cards.map(c => [c.id, c.scenario, c.deck_id, c.age_band])).toEqual(before.map(c => [c.id, c.scenario, c.deck_id, c.age_band]));
  });
  it('leaves out every situation the owner deleted and plays the ones she kept', () => {
    expect(removed.size).toBe(38);
    expect((live as unknown as Card[]).some(c => removed.has(c.id))).toBe(false);
    const kept = ['10PLUS-008', '10PLUS-012', '10PLUS-023', '10PLUS-049', 'em-1', 'TEENS-015', 'TEENS-021', 'TEENS-025', 'TEENS-034', 'TEENS-037', 'TEENS-046', 'TEENS-048', 'TEENS-050', 'TEENS-053', 'TEENS-063', 'TEENS-072', 'TEENS-080', 'TEENS-081', 'TEENS-094', 'TEENS-096'];
    for (const id of kept) {
      const c = cards.find(x => x.id === id)!;
      expect(c.review_status, id).toBe('reviewed');
      expect(c.sensitive, id).toBe(true);
      expect(eligibleCards(live as unknown as Card[], c.age_band, ['__compilation__']).some(x => x.id === id), id).toBe(true);
    }
  });
  it('keeps answer mappings valid and credits safe alternatives', () => {
    for (const c of cards) {
      const labels = c.options.map(o => o.label);
      expect(labels, c.id).toEqual(before.find(b => b.id === c.id)!.options.map(o => o.label));
      expect(labels, c.id).toContain(c.correct_option);
      expect(c.safe_options, c.id).toContain(c.correct_option);
      expect(c.safe_options!.every(l => labels.includes(l)), c.id).toBe(true);
      expect(writtenChoices(c).map(o => o.label), c.id).toContain(c.correct_option);
      expect((c as Card & { worst_option?: string }).worst_option, c.id).toBeUndefined();
    }
  });
  it('gives every situation its own guidance, reason, phrase and question, with no long dashes', () => {
    const seen = new Set<string>();
    for (const c of cards) {
      for (const text of [c.guidance_text, c.why_text, c.practice_phrase, c.help_prompt]) expect(text.trim().length, c.id).toBeGreaterThan(7);
      expect(seen.has(`${c.age_band}:${c.guidance_text}`), c.id).toBe(false);
      seen.add(`${c.age_band}:${c.guidance_text}`);
      expect(/[\u2013\u2014]|--/.test(JSON.stringify([c.options, c.guidance_text, c.why_text, c.practice_phrase, c.help_prompt])), c.id).toBe(false);
    }
  });
  it('no longer lets the longest answer give the game away', () => {
    for (const age of ['4-6', '7-9', '10+', 'teens']) {
      const band = cards.filter(c => c.age_band === age);
      const wins = band.filter(c => { const key = c.options.find(o => o.label === c.correct_option)!; return c.options.every(o => o === key || key.text.trim().length > o.text.trim().length); });
      expect(wins.length / band.length, age).toBeLessThanOrEqual(0.3);
    }
  });
  it('keeps situations held for human review out of every round', () => {
    const held = cards.filter(c => c.review_status === 'held');
    expect(held.map(c => c.id)).toEqual(['TEENS-084']);
    for (const age of ['4-6', '7-9', '10+', 'teens'] as const) {
      const pool = eligibleCards(live as unknown as Card[], age, ['__compilation__']);
      expect(pool.some(c => c.review_status === 'held')).toBe(false);
      expect(pool.length, age).toBeGreaterThanOrEqual(10);
    }
  });
});
