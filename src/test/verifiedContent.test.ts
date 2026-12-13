import { beforeEach, describe, it, expect, vi } from 'vitest';
import { cards, clearVerifiedCards } from '@/data/seedData';
import { loadVerifiedContent } from '@/lib/verifiedContent';
import { clearVerifiedResources, getVerifiedResources } from '@/lib/verifiedResources';

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke } } }));

const verifiedResource = { icon: '🛡️', title: 'Verified guidance', content: 'Verified guidance text.' };

beforeEach(() => {
  clearVerifiedCards();
  clearVerifiedResources();
  invoke.mockReset();
});

describe('paid content loading', () => {
  it('ships no questions or safety guidance before verification', () => {
    expect(cards).toEqual([]);
    expect(getVerifiedResources()).toEqual([]);
  });
  it('refuses content when purchase verification fails', async () => {
    invoke.mockResolvedValue({ data: { error: 'An active purchase is required' }, error: new Error('Denied') });
    await expect(loadVerifiedContent('invalid-key')).rejects.toThrow();
    expect(cards).toHaveLength(0);
    expect(getVerifiedResources()).toHaveLength(0);
  });
  it('refuses partial responses that omit the safety guidance', async () => {
    invoke.mockResolvedValue({ data: { cards: [{ id: 'verified-card' }] }, error: null });
    await expect(loadVerifiedContent('test-key')).rejects.toThrow();
    expect(cards).toHaveLength(0);
    expect(getVerifiedResources()).toHaveLength(0);
  });
  it('loads content only from the verified response and clears it when access ends', async () => {
    invoke.mockResolvedValue({
      data: { cards: [{ id: 'verified-card' }], resources: [verifiedResource] },
      error: null,
    });
    await loadVerifiedContent('test-key');
    expect(invoke).toHaveBeenCalledWith('game-content-preview', { body: { license_key: 'test-key' } });
    expect(cards).toEqual([{ id: 'verified-card' }]);
    expect(getVerifiedResources()).toEqual([verifiedResource]);
    clearVerifiedCards();
    clearVerifiedResources();
    expect(cards).toHaveLength(0);
    expect(getVerifiedResources()).toHaveLength(0);
  });
});
