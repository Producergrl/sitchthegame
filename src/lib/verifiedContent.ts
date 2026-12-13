import { supabase } from '@/integrations/supabase/client';
import { setVerifiedCards } from '@/data/seedData';
import { setVerifiedResources, type SafetyResource } from '@/lib/verifiedResources';
import { isPreviewHost } from '@/lib/previewHost';
import type { Card } from '@/types/game';

export async function loadVerifiedContent(licenseKey: string): Promise<void> {
  const { data, error } = await supabase.functions.invoke(isPreviewHost(window.location.hostname) ? 'game-content-preview' : 'game-content', {
    body: { license_key: licenseKey },
  });
  if (
    error ||
    !Array.isArray(data?.cards) ||
    data.cards.length === 0 ||
    !Array.isArray(data?.resources) ||
    data.resources.length === 0
  ) {
    throw new Error('Game content could not be verified');
  }
  setVerifiedCards(data.cards as Card[]);
  setVerifiedResources(data.resources as SafetyResource[]);
}
