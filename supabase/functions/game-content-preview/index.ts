import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@4';
import cards from './cards.json' with { type: 'json' };
import resources from './resources.json' with { type: 'json' };
import { verifyLicense } from '../_shared/verify-license.ts';

const Input = z.object({ license_key: z.string().trim().min(1).max(200) });

// Preview has its own payload. Never change the live game's content on deployment.
Deno.serve(async (req) => {
  const headers = { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
  const reply = (body: unknown, status: number) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  try {
    const parsed = Input.safeParse(await req.clone().json().catch(() => null));
    if (!parsed.success) return reply({ error: 'A valid license key is required' }, 400);
    // Exactly the same purchase verifier as the live content service.
    const result = await verifyLicense(req);
    if (!result.ok) return reply({ error: 'Purchase verification unavailable' }, result.status === 429 ? 429 : 503);
    const verification = await result.json();
    if (verification?.valid !== true) return reply({ error: 'An active purchase is required' }, 403);
    return reply({ cards, resources }, 200);
  } catch {
    return reply({ error: 'Unable to load the game. Please retry.' }, 503);
  }
});