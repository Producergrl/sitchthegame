import { purchaseAllowsAccess } from "./purchase-status.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const GUMROAD_VERIFY_URL = "https://api.gumroad.com/v2/licenses/verify";
const FALLBACK_PRODUCT_IDS = [
  "0XRADwX0UZf2AIFOqQYDRA==",
  "mUZK2cfq7Yxo5xNEIQzS7g==",
];

async function hashLicense(key: string): Promise<string> {
  const data = new TextEncoder().encode(key);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function cacheValidLicense(key: string): Promise<void> {
  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!SUPABASE_URL || !SERVICE) return;
    const supabase = createClient(SUPABASE_URL, SERVICE);
    const license_hash = await hashLicense(key);
    const expires_at = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    await supabase
      .from("tts_license_cache")
      .upsert({ license_hash, verified_at: new Date().toISOString(), expires_at });
  } catch (e) {
    console.error("license cache write failed:", e);
  }
}

export async function verifyLicense(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    let license_key: unknown;
    try {
      ({ license_key } = await req.json());
    } catch {
      license_key = undefined;
    }

    if (!license_key || typeof license_key !== "string" || license_key.trim().length === 0) {
      return new Response(
        JSON.stringify({ valid: false, error: "License key is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const trimmed = (license_key as string).trim();
    if (trimmed.length > 200) {
      return new Response(
        JSON.stringify({ valid: false, error: "License key is too long" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Per-IP rate limiting (max 10 attempts/minute) to deter brute force.
    // Use proxy-set values only. The first x-forwarded-for entry is caller-controlled,
    // so we take cf-connecting-ip, or the LAST x-forwarded-for hop (appended by the edge proxy).
    const xffParts = (req.headers.get("x-forwarded-for") ?? "")
      .split(",").map((s) => s.trim()).filter(Boolean);
    const rawIp =
      req.headers.get("cf-connecting-ip")?.trim() ||
      xffParts[xffParts.length - 1] ||
      "unknown";
    // Only accept something shaped like an IP address, so arbitrary keys can't be stored.
    const ip = /^[0-9a-fA-F:.]{2,45}$/.test(rawIp) ? rawIp : "unknown";
    try {
      const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
      const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
      if (SUPABASE_URL && SERVICE) {
        const sb = createClient(SUPABASE_URL, SERVICE);
        const since = new Date(Date.now() - 60_000).toISOString();
        const { count } = await sb
          .from("tts_ip_hits")
          .select("id", { count: "exact", head: true })
          .eq("ip", `verify:${ip}`)
          .gte("hit_at", since);
        if ((count ?? 0) >= 10) {
          return new Response(
            JSON.stringify({ valid: false, error: "Too many attempts. Please wait a minute." }),
            { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        await sb.from("tts_ip_hits").insert({ ip: `verify:${ip}` });
        // Keep the table small: rate-limit records older than 10 minutes are no longer needed.
        await sb.from("tts_ip_hits").delete().lt("hit_at", new Date(Date.now() - 600_000).toISOString());
      }
    } catch (e) {
      console.error("rate limit check failed:", e);
    }

    // Server-side beta tester bypass codes (comma-separated in BETA_CODES secret).
    const betaCodesRaw = Deno.env.get("BETA_CODES") ?? "";
    const betaCodes = betaCodesRaw
      .split(",")
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean);
    if (betaCodes.length > 0 && betaCodes.includes(trimmed.toUpperCase())) {
      await cacheValidLicense(trimmed);
      return new Response(
        JSON.stringify({ valid: true }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Only keys shaped like a real purchase key are sent on to Gumroad, so this
    // endpoint cannot be used to push arbitrary text at the purchase service.
    if (!/^[A-Za-z0-9-]{20,64}$/.test(trimmed)) {
      await new Promise((r) => setTimeout(r, 400));
      return new Response(
        JSON.stringify({ valid: false, error: "That license key was not recognised. Please check it and try again." }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Try the configured product ID first, then any fallbacks. This handles
    // the case where the seller's Gumroad product ID was rotated/changed.
    const envProductId = Deno.env.get("GUMROAD_PRODUCT_ID");
    const candidates = Array.from(
      new Set([envProductId, ...FALLBACK_PRODUCT_IDS].filter(Boolean) as string[])
    );

    let lastGumroadMessage = "Invalid license key";
    for (const productId of candidates) {
      const formData = new URLSearchParams();
      formData.append("product_id", productId);
      formData.append("license_key", trimmed);
      formData.append("increment_uses_count", "false");

      const response = await fetch(GUMROAD_VERIFY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData.toString(),
      });
      if (response.status === 429 || response.status >= 500) {
        throw new Error("Gumroad verification temporarily unavailable");
      }
      const data = await response.json();
      if (typeof data?.success !== "boolean") throw new Error("Unexpected verification response");
      console.log("Gumroad verify attempt", { productId, success: data?.success, message: data?.message });

      if (response.ok && data?.success === true) {
        if (!purchaseAllowsAccess(data)) {
          return new Response(
            JSON.stringify({ valid: false, error: "This purchase is not active. Please contact Sitch support if you need help." }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        await cacheValidLicense(trimmed);
        return new Response(
          JSON.stringify({ valid: true }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (data?.message) lastGumroadMessage = data.message;
    }

    // Slow down enumeration on failed attempts.
    await new Promise((r) => setTimeout(r, 400));
    return new Response(
      JSON.stringify({ valid: false, error: lastGumroadMessage }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("License verification error:", err);
    return new Response(
      JSON.stringify({ valid: false, error: "Verification failed. Please try again." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
}
