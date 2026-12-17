import { describe, expect, it } from 'vitest';
import { eligibleCards, writtenChoices } from '@/lib/familyRound';
import type { Card } from '@/types/game';
import original from '../../supabase/_content-source/cards.original.json';
import live from '../../supabase/functions/game-content/cards.json';

const cards = (live as unknown as Card[]).filter(c => c.deck_id !== 'family-pilot-7-9');
const before = original as unknown as Card[];

describe('editorial pass on the original situations', () => {
  it('keeps every original id and question exactly as it was', () => {
    expect(cards.map(c => [c.id, c.scenario, c.deck_id, c.age_band])).toEqual(before.map(c => [c.id, c.scenario, c.deck_id, c.age_band]));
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
    expect(held.length).toBeGreaterThan(0);
    for (const age of ['4-6', '7-9', '10+', 'teens'] as const) {
      const pool = eligibleCards(live as unknown as Card[], age, ['__compilation__']);
      expect(pool.some(c => c.review_status === 'held')).toBe(false);
      expect(pool.length, age).toBeGreaterThanOrEqual(10);
    }
  });
});
