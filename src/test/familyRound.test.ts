import { beforeEach, describe, expect, it } from 'vitest';
import { chooseRound, eligibleCards, freshRound, roundReducer, saveRound, loadRound, writtenChoices, type RoundResult } from '@/lib/familyRound';
import { publicSamples } from '@/data/publicSamples';
import { awardFamilyProgress, loadProgress } from '@/lib/progression';
import { saveWowResponse } from '@/lib/wowReview';
beforeEach(() => localStorage.clear());
describe('shared family rules', () => {
  it('keeps answers hidden after multiple selections until explicit reveal', () => {
    let s = freshRound('test', publicSamples); s = roundReducer(s, { type: 'show' });
    s = roundReducer(s, { type: 'choose', id: 'A' }); s = roundReducer(s, { type: 'choose', id: 'C' });
    expect(s.stage).toBe('choices'); expect(s.choices).toEqual(['A', 'C']); expect(s.decision).toBeNull();
  });
  it('requires a family decision and awards exactly two total once for Wow Me', () => {
    let s = freshRound('test', publicSamples); s = roundReducer(s, { type: 'choose', id: 'wow' });
    s = roundReducer(s, { type: 'reveal' }); expect(s.decision).toBeNull();
    s = roundReducer(s, { type: 'award', points: 2, mode: 'quiz' });
    s = roundReducer(s, { type: 'award', points: 1, mode: 'quiz' });
    expect(s.decision).toBe(2); s = roundReducer(s, { type: 'next' }); expect(s.results[0].points).toBe(2);
    awardFamilyProgress(s.id, s.results, 'quiz'); awardFamilyProgress(s.id, s.results, 'quiz');
    expect(loadProgress().totalXP).toBe(20); expect(loadProgress().missionsCompleted).toBe(1);
  });
  it('does not give two points without Wow Me', () => {
    let s = freshRound('test', publicSamples); s = roundReducer(s, { type: 'reveal' });
    s = roundReducer(s, { type: 'award', points: 2, mode: 'quiz' }); expect(s.decision).toBe(0);
  });
  it.each(['discussion', 'roleplay'] as const)('%s never awards points or XP', mode => {
    let s = freshRound('test', publicSamples); s = roundReducer(s, { type: 'choose', id: 'wow' }); s = roundReducer(s, { type: 'reveal' });
    s = roundReducer(s, { type: 'award', points: 2, mode }); s = roundReducer(s, { type: 'next' });
    expect(s.results[0].points).toBe(0); awardFamilyProgress(s.id, s.results, mode); expect(loadProgress().totalXP).toBe(0);
  });
  it('pass opens guidance, records a skip and earns no completion or XP', () => {
    let s = freshRound('test', publicSamples); s = roundReducer(s, { type: 'pass' });
    expect(s.stage).toBe('reveal'); s = roundReducer(s, { type: 'next' });
    expect(s.results[0].status).toBe('skipped'); awardFamilyProgress(s.id, s.results, 'quiz'); expect(loadProgress().missionsCompleted).toBe(0);
  });
  it('holds cards out of custom, mixed and resumed games', () => {
    const held = { ...publicSamples[0], review_status: 'held' as const, status: 'draft' as const };
    expect(eligibleCards([held], '7-9', ['__compilation__'])).toEqual([]);
    expect(eligibleCards([held], '7-9', ['public-demo'])).toEqual([]);
    saveRound(freshRound('test', [held, publicSamples[1]])); const restored = loadRound('test', [publicSamples[1]]);
    expect(restored?.cardIds).toEqual(['DEMO-002']);
  });
  it('keeps resume decisions and completed points without persisting text', () => {
    let s = freshRound('test', publicSamples); s = roundReducer(s, { type: 'choose', id: 'wow' }); s = roundReducer(s, { type: 'reveal' });
    s = roundReducer(s, { type: 'award', points: 2, mode: 'quiz' }); saveRound(s);
    expect(loadRound('test', publicSamples)?.decision).toBe(2);
    expect(localStorage.getItem('sitch_family_round_v2')).not.toContain('answer');
  });
  it('never automatically approves or saves short or nonsense custom responses', () => {
    for (const answer of ['I say no', 'No', 'Blue bananas']) saveWowResponse('test', { ageBand: '7-9', mode: 'quiz' }, { cardId: 'sample', cardTitle: 'sample', scenario: 'sample', answer, timestamp: Date.now() });
    expect(localStorage.getItem('sitch_wow_responses_v1')).toBeNull(); expect(loadProgress().totalXP).toBe(0);
  });
  it('uses unseen situations first without repeats in the round', () => {
    const chosen = chooseRound(publicSamples, 5, ['DEMO-001'], () => 0.5);
    expect(chosen.slice(0, 2).map(c => c.id)).not.toContain('DEMO-001'); expect(new Set(chosen.map(c => c.id)).size).toBe(3);
  });
  it('shows three choices while preserving the key and accepted alternatives', () => {
    const c = { ...publicSamples[0], correct_option: 'D', safe_options: ['B', 'D'], options: [...publicSamples[0].options, { label: 'D', text: 'Another fair plan.' }] };
    expect(writtenChoices(c)).toHaveLength(3); expect(writtenChoices(c).map(o => o.label)).toEqual(['D', 'B', 'A']);
  });
});

describe('pilot content', () => {
  it('delivers all five authored pilot situations in the protected preview payload', async () => {
    const { familyPilot } = await import('../../supabase/_content-source/familyPilot');
    const { default: preview } = await import('../../supabase/functions/game-content-preview/cards.json');
    const { default: live } = await import('../../supabase/functions/game-content/cards.json');
    const { default: previewResources } = await import('../../supabase/functions/game-content-preview/resources.json');
    const { default: liveResources } = await import('../../supabase/functions/game-content/resources.json');
    const pool = eligibleCards(preview as Parameters<typeof eligibleCards>[0], '7-9', ['family-pilot-7-9']);
    expect(pool).toEqual(familyPilot);
    expect(chooseRound(pool, 5, []).map(c => c.id).sort()).toEqual(familyPilot.map(c => c.id).sort());
    expect(preview).toEqual(live);
    expect(new Set((preview as { id: string }[]).map(c => c.id)).size).toBe(preview.length);
    expect(previewResources).toEqual(liveResources);
  });
  it('has five separate ids and stable safe mappings', async () => {
    const { familyPilot } = await import('../../supabase/_content-source/familyPilot');
    expect(familyPilot).toHaveLength(5);
    expect(new Set(familyPilot.map(c => c.id)).size).toBe(5);
    expect(familyPilot[2].safe_options).toEqual(['A','B','C']);
    expect(familyPilot[3].safe_options).toEqual(['A','C']);
    expect(familyPilot[4].safe_options).toEqual(['A']);
  });
});

describe('game sounds on Reveal', () => {
  const card = { correct_option: 'B', safe_options: ['B', 'C'], sensitive: false };
  it('rings the bells for safe picks and sounds the horn for an unsafe one', async () => {
    const { revealSound, WOW_ID } = await import('@/lib/familyRound');
    expect(revealSound(card, ['B'])).toBe('bells');
    expect(revealSound(card, ['B', 'C', WOW_ID])).toBe('bells');
    expect(revealSound(card, ['A'])).toBe('horn');
    expect(revealSound(card, ['A', 'B'])).toBe('horn');
  });
  it('plays the Wow Me fanfare for Wow Me alone, stays silent with no pick, and never sounds the horn on a sensitive situation', async () => {
    const { revealSound, WOW_ID } = await import('@/lib/familyRound');
    expect(revealSound(card, [WOW_ID])).toBe('wow');
    expect(revealSound(card, [])).toBeNull();
    expect(revealSound({ ...card, sensitive: true }, ['A'])).toBeNull();
    expect(revealSound({ ...card, sensitive: true }, ['C'])).toBe('bells');
  });
});
