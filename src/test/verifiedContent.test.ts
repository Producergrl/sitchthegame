import { beforeEach, describe, it, expect, vi } from 'vitest';
import { cards, clearVerifiedCards } from '@/data/seedData';
import { loadVerifiedContent } from '@/lib/verifiedContent';

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke } } }));

beforeEach(() => { clearVerifiedCards(); invoke.mockReset(); });

describe('paid content loading', () => {
  it('ships no questions before verification', () => {
    expect(cards).toEqual([]);
  });
  it('refuses content when purchase verification fails', async () => {
    invoke.mockResolvedValue({ data: { error: 'An active purchase is required' }, error: new Error('Denied') });
    await expect(loadVerifiedContent('invalid-key')).rejects.toThrow();
    expect(cards).toHaveLength(0);
  });
  it('loads cards only from the verified response and clears them when access ends', async () => {
    invoke.mockResolvedValue({ data: { cards: [{ id: 'verified-card' }] }, error: null });
    await loadVerifiedContent('test-key');
    expect(invoke).toHaveBeenCalledWith('game-content', { body: { license_key: 'test-key' } });
    expect(cards).toEqual([{ id: 'verified-card' }]);
    clearVerifiedCards();
    expect(cards).toHaveLength(0);
  });
});