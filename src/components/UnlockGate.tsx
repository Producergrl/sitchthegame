import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Shield, Lock, Loader2, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { safeGetItem, safeSetItem, safeRemoveItem } from '@/lib/safeStorage';
import { supabase } from '@/integrations/supabase/client';
import { gumroadCheckoutUrl, SITCH_PRICE } from '@/config/gumroad';
import sitchThumbnail from '@/assets/sitch-family-edition.png.asset.json';
import { trackCheckoutEvent } from '@/lib/checkoutAnalytics';
import { loadVerifiedContent } from '@/lib/verifiedContent';
import { clearVerifiedResources } from '@/lib/verifiedResources';
import { clearVerifiedCards } from '@/data/seedData';


const LICENSE_KEY = 'sitch_license_key';
const SESSION_TOKEN_KEY = 'sitch_session_token'; // legacy — cleared on load

interface UnlockGateProps {
  children: React.ReactNode;
}

type Status = 'checking' | 'locked' | 'unlocked';

const UnlockGate = ({ children }: UnlockGateProps) => {
  // Close the free backdoor: anyone landing on the raw lovable.app host gets
  // bounced to the gated play.sitchthegame.com domain so the paywall can't be
  // skipped by sharing the preview URL.
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'sitchthegame.lovable.app') {
      window.location.replace(
        `https://play.sitchthegame.com${window.location.pathname}${window.location.search}${window.location.hash}`,
      );
    }
  }

  const [status, setStatus] = useState<Status>('checking');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // On mount, ALWAYS re-verify the stored license key against the server.
  // There is no offline fallback: a forged localStorage entry combined with a
  // blocked network request must NOT unlock the app.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Legacy cleanup: older builds trusted these flags on their own.
      safeRemoveItem('sitch_unlocked');
      safeRemoveItem(SESSION_TOKEN_KEY);

      const storedKey = safeGetItem(LICENSE_KEY);
      if (!storedKey) {
        if (!cancelled) setStatus('locked');
        return;
      }

      try {
        const { data, error: fnError } = await supabase.functions.invoke('verify-license', {
          body: { license_key: storedKey },
        });
        if (cancelled) return;
        if (!fnError && data?.valid === true) {
          await loadVerifiedContent(storedKey);
          if (cancelled) return;
          setStatus('unlocked');
        } else if (fnError || typeof data?.valid !== 'boolean') {
          setCode(storedKey);
          setError("We couldn't check your saved key. Check your connection and tap Unlock to retry.");
          setStatus('locked');
        } else {
          safeRemoveItem(LICENSE_KEY);
          setStatus('locked');
        }
      } catch {
        // Preserve the key during outages, but never unlock without verification.
        if (!cancelled) {
          setCode(storedKey);
          setError("We couldn't check your saved key. Check your connection and tap Unlock to retry.");
          setStatus('locked');
        }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Recheck an open game so a refunded purchase cannot stay unlocked forever.
  useEffect(() => {
    if (status !== 'unlocked') return;
    let cancelled = false;
    let checking = false;
    let checkedAt = Date.now();
    const recheck = async () => {
      if (checking || Date.now() - checkedAt < 50_000) return;
      checking = true;
      checkedAt = Date.now();
      const storedKey = safeGetItem(LICENSE_KEY);
      if (!storedKey) {
        setStatus('locked');
        return;
      }
      try {
        const { data, error: fnError } = await supabase.functions.invoke('verify-license', {
          body: { license_key: storedKey },
        });
        if (cancelled) return;
        if (!fnError && data?.valid === true) return;
        if (!fnError && data?.valid === false) {
          safeRemoveItem(LICENSE_KEY);
          setCode('');
          setError('This key is no longer active. Please check your purchase or contact Sitch support.');
        } else {
          setCode(storedKey);
          setError("We couldn't check your saved key. Check your connection and tap Unlock to retry.");
        }
        setStatus('locked');
      } catch {
        if (!cancelled) {
          setCode(storedKey);
          setError("We couldn't check your saved key. Check your connection and tap Unlock to retry.");
          setStatus('locked');
        }
      } finally {
        checking = false;
      }
    };
    const onVisible = () => { if (document.visibilityState === 'visible') void recheck(); };
    const timer = window.setInterval(() => void recheck(), 60_000);
    window.addEventListener('focus', recheck);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('focus', recheck);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [status]);

  useEffect(() => {
    if (status !== 'unlocked') {
      clearVerifiedCards();
      clearVerifiedResources();
    }
  }, [status]);
  useEffect(() => () => {
    clearVerifiedCards();
    clearVerifiedResources();
  }, []);

  if (status === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: 'linear-gradient(180deg, #FEF3D0 0%, #FFF8E7 100%)' }}>
        <Loader2 className="h-8 w-8 animate-spin text-[#1E3A5F]" />
      </div>
    );
  }

  if (status === 'unlocked') return <>{children}</>;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) return;

    setLoading(true);
    setError('');

    try {
      const { data, error: fnError } = await supabase.functions.invoke('verify-license', {
        body: { license_key: trimmed },
      });

      if (fnError) throw fnError;

      if (data?.valid === true) {
        await loadVerifiedContent(trimmed);
        safeSetItem(LICENSE_KEY, trimmed);
        trackCheckoutEvent('license_verified', 'unlock_gate');
        setStatus('unlocked');
      } else {
        trackCheckoutEvent('license_rejected', 'unlock_gate');
        setError(data?.error || 'Invalid code. Please check your Gumroad receipt and try again.');
      }

    } catch {
      setError("Couldn't verify your code right now. Please try again in a moment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen px-4 pb-10 pt-8"
      style={{ background: 'linear-gradient(180deg, #8B1A0E 0%, #B8261A 22%, #E87A4A 40%, #FEF3D0 62%, #FFF8E7 100%)' }}
    >
      {/* What the game is, before anything is asked of the visitor */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto flex w-full max-w-sm flex-col items-center text-center"
        aria-labelledby="gate-title"
      >
        <img
          src={sitchThumbnail.url}
          alt="Sitch, Family Edition. A game of choice and consequence."
          className="w-[min(120px,30vw)] rounded-3xl object-contain"
          style={{ border: '2px solid #FDB913', boxShadow: '0 16px 40px hsl(15 75% 15% / 0.5)' }}
        />
        <h1
          id="gate-title"
          className="mt-5 text-2xl font-black leading-tight text-[#F2B80C]"
          style={{ textShadow: '0 2px 8px hsl(10 70% 12% / 0.55)' }}
        >
          You think you know what your kids would do. Wait until you hear their answers.
        </h1>
        <p
          className="mt-2 text-base font-bold leading-snug text-[#FEF3D0]"
          style={{ textShadow: '0 2px 8px hsl(10 70% 12% / 0.55)' }}
        >
          Find out what your kids notice. Let them surprise you with what you missed.
        </p>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#F2B80C] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[#142851]">
          <span aria-hidden="true">👨‍👩‍👧</span> One phone · Ages 4 to teens · Five-situation rounds
        </p>

        <Link to="/demo" className="mt-5 flex min-h-[56px] w-full items-center justify-center rounded-xl border-2 border-[#F2B80C] bg-[#F86D10] px-4 py-4 text-lg font-black text-[#142851] focus-visible:ring-4 focus-visible:ring-white">Play 3 free cards</Link>
        <p className="mt-2 text-sm font-bold text-[#142851]">Three free situations. No key, no account. Everyone gets a turn.</p>
        <a href="#license-entry" className="inline-flex min-h-[44px] items-center font-bold text-[#142851] underline">Already bought Sitch? Enter your key</a>
        <details className="mt-2 w-full rounded-2xl bg-white p-4 text-left text-[#142851]">
          <summary className="min-h-[44px] cursor-pointer font-bold">Why Kerry made Sitch</summary>
          <p>While making my documentary Open Secret, I kept hearing from parents who wanted to talk to their children about difficult situations without frightening them. Sitch gives them an opening.</p>
          <a href="https://opensecretthefilm.com" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center underline">Explore Open Secret</a>
        </details>

        <a
          href={gumroadCheckoutUrl('unlock_gate')}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackCheckoutEvent('checkout_click', 'unlock_gate')}
          className="mt-6 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl px-4 py-4 text-base font-black uppercase tracking-wide text-[#FEF3D0] transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#142851] focus-visible:ring-offset-2"
          style={{
            background: 'linear-gradient(180deg, #E63329 0%, #B81E16 100%)',
            boxShadow: '0 4px 0 #7A1108, 0 8px 16px hsl(15 70% 20% / 0.25)',
            border: '1.5px solid #FDB913',
          }}
          aria-label={`Get Sitch on Gumroad, ${SITCH_PRICE}`}
        >
          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
          Get Sitch, {SITCH_PRICE}
        </a>
        <p className="mt-3 text-xs font-bold text-[#142851]">
          One time. Your license key arrives by email and you can play tonight.
        </p>
      </motion.section>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        id="license-entry"
        className="mx-auto mt-8 w-full max-w-sm rounded-2xl bg-white p-8 text-center"
        style={{
          border: '1px solid hsl(215 50% 30% / 0.12)',
          boxShadow: '0 4px 24px hsl(215 30% 20% / 0.1)',
        }}
      >
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full" style={{ background: 'hsl(215 50% 30% / 0.08)' }}>
          <Shield className="h-6 w-6 text-[#1E3A5F]" />
        </div>

        <h2 className="text-xl font-black text-[#1E3A5F]">Already have a license key?</h2>
        <p className="mt-2 text-sm text-[#2D5F8A]">Enter it here to play.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3">
          <Input
            type="text"
            aria-label="Gumroad license key"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="ENTER UNLOCK CODE"
            value={code}
            onChange={(e) => { setCode(e.target.value); setError(''); }}
            className="border-2 border-[#F86D10] text-center text-lg font-bold uppercase tracking-widest text-[#142851] placeholder:text-[#142851]/60 focus-visible:ring-[#F2B80C]"
            style={{
              background: '#FFF7E8',
              color: '#142851',
              boxShadow: '0 0 0 3px hsl(45 90% 50% / 0.2)',
            }}
            autoFocus={Boolean(code)}
            disabled={loading}
          />
          <Button
            type="submit"
            disabled={loading || !code.trim()}
            className="w-full gap-2 rounded-xl border-2 border-[#F2B80C] py-6 text-base font-black uppercase tracking-wide text-[#142851] transition-transform hover:scale-[1.02] focus-visible:ring-[#142851] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-100"
            style={{
              background: 'linear-gradient(180deg, #FF8A2A 0%, #F86D10 100%)',
              color: '#142851',
              boxShadow: '0 4px 0 #C8311B, 0 8px 18px hsl(24 95% 52% / 0.28)',
            }}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            {loading ? 'Verifying…' : 'Unlock'}
          </Button>
        </form>

        {error && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 text-sm font-medium text-red-600"
          >
            {error}
          </motion.p>
        )}

        <p className="mt-4 text-sm text-[#2D5F8A]">
          <a href="https://gumroad.com/license-key-lookup" target="_blank" rel="noopener noreferrer" className="font-bold underline">Find my license key</a>
          {' · '}<a href="/access-help" className="underline">Returning players & phone setup</a>
        </p>

        <p className="mt-3 text-xs text-[#2D5F8A]/80">
          Your unique license key is on your Gumroad receipt.
        </p>

        <p className="mt-4 text-[11px] leading-relaxed text-[#2D5F8A]/80">
          Buyer must be 18+. All sales final. No refunds on digital purchases.
          Progress stays in this browser. Your key is sent securely to verify your purchase.
        </p>

        <p className="mt-3 text-[11px] leading-relaxed text-[#2D5F8A]/80">
          By unlocking, you agree to our{' '}
          <a href="/legal" target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-2 hover:text-[#1E3A5F]">
            Terms &amp; Privacy
          </a>
          . Need help? Email{' '}
          <a href="mailto:admin@kdcandfilms.com" className="font-bold underline underline-offset-2 hover:text-[#1E3A5F]">
            admin@kdcandfilms.com
          </a>
          .
        </p>

        <p className="mt-4 text-[10px] text-[#2D5F8A]/60">
          © 2026 Sitch™. All rights reserved.
        </p>
      </motion.div>
    </div>
  );
};


export default UnlockGate;
