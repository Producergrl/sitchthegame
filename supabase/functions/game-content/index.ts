import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import cards from './cards.json' with { type: 'json' };
import resources from './resources.json' with { type: 'json' };
import { verifyLicense } from '../_shared/verify-license.ts';

Deno.serve(async (req) => {
  const headers = { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
  const reply = (body: unknown, status: number) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  try {
    const input = await req.clone().json();
    if (typeof input?.license_key !== 'string' || !input.license_key.trim() || input.license_key.length > 200) {
      return reply({ error: 'A valid license key is required' }, 400);
    }
    // The existing verifier checks Gumroad status, beta codes, and rate limits.
    // Never trust a browser flag, supplied authorization result, or cache entry.
    const result = await verifyLicense(req);
    if (!result.ok) return reply({ error: 'Purchase verification unavailable' }, result.status === 429 ? 429 : 503);
    const verification = await result.json();
    if (verification?.valid !== true) return reply({ error: 'An active purchase is required' }, 403);
    return reply({ cards, resources }, 200);
  } catch {
    return reply({ error: 'Unable to load the game. Please retry.' }, 503);
  }
});