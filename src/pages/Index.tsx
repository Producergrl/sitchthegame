import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, Sparkles, Zap, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ThemeToggle from '@/components/ThemeToggle';
import SEO from '@/components/SEO';
import ShareInviteButton from '@/components/ShareInviteButton';


// MissionProgress moved to /stickers (Profile tab)
import { loadProgress, getCurrentLevel, getNextLevel, type PlayerProgress } from '@/lib/progression';
import sitchThumbnail from '@/assets/sitch-family-edition.png.asset.json';

/* ── floating particle field ── */
const Particle = ({ delay, size, x, y, dur }: { delay: number; size: number; x: number; y: number; dur: number }) => (
  <motion.div
    className="absolute rounded-full"
    style={{
      width: size,
      height: size,
      left: `${x}%`,
      top: `${y}%`,
      background: `radial-gradient(circle, hsl(215 60% 30% / 0.35), hsl(215 60% 30% / 0))`,
    }}
    initial={{ opacity: 0, scale: 0 }}
    animate={{
      opacity: [0, 0.5, 0],
      scale: [0, 1.2, 0.3],
      y: [0, -80, -160],
    }}
    transition={{ duration: dur, delay, repeat: Infinity, ease: 'easeOut' }}
  />
);

const particles = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  delay: i * 0.35 + Math.random() * 2,
  size: 2 + Math.random() * 4,
  x: 5 + Math.random() * 90,
  y: 50 + Math.random() * 45,
  dur: 3.5 + Math.random() * 3,
}));

/* ── nav items ── */
const navItems = [
  { title: 'Mission Packs', desc: 'Explore all decks', to: '/decks', emoji: '📦' },
  { title: 'Profile', desc: 'Stickers & level', to: '/stickers', emoji: '⭐' },
  { title: 'Safety Hub', desc: 'Help & resources', to: '/resources', emoji: '💙' },
];

/* ── main ── */
const Index = () => {
  const [progress, setProgress] = useState<PlayerProgress>(loadProgress);

  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  const level = useMemo(() => getCurrentLevel(progress.totalXP), [progress.totalXP]);

  return (
    <div className="min-h-screen overflow-x-hidden" style={{ background: 'linear-gradient(180deg, #8B1A0E 0%, #B8261A 22%, #D63A22 45%, #E87A4A 70%, #FEF3D0 100%)' }}>
      <SEO
        title="Sitch — Family Edition: A Child-Safety Card Game"
        description="A premium child-safety card game of choice and consequence. Real-life scenarios kids choose — and parents talk through, together."
        path="/"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: 'Sitch — Family Edition',
          description: 'Child-safety card game for families. Real-life scenarios, age-banded decks, and adult-led discussion.',
          brand: { '@type': 'Brand', name: 'Sitch' },
          category: 'Educational Card Game',
          url: 'https://play.sitchthegame.com/',
          image: 'https://play.sitchthegame.com/og-image.png',
        }}
      />
      <h1 className="sr-only">Sitch — Family Edition: A Child-Safety Card Game</h1>
      <main>
      {/* ═══════════ FULL-SCREEN HERO ═══════════ */}
      <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden">
        {/* Deep cinematic background layers — molten red */}
        <div className="absolute inset-0" style={{
          background: 'radial-gradient(ellipse 80% 60% at 50% 40%, hsl(15 85% 45% / 0.55) 0%, transparent 70%)',
        }} />
        <div className="absolute inset-0" style={{
          background: 'radial-gradient(ellipse at 50% 45%, #C9281A 0%, #9E1A0E 55%, #6B0F08 100%)',
        }} />

        {/* Grain overlay */}
        <div className="absolute inset-0 grain-overlay pointer-events-none" />

        {/* Heavy vignette */}
        <div className="absolute inset-0 pointer-events-none" style={{
          background: 'radial-gradient(ellipse at center, transparent 45%, hsl(10 80% 12% / 0.55) 100%)',
        }} />

        {/* Theme toggle */}
        <div className="absolute right-3 top-3 z-30">
          <ThemeToggle className="text-[#1E3A5F]/40 hover:text-[#1E3A5F]/80 hover:bg-[#1E3A5F]/5" />
        </div>

        {/* Floating particles */}
        <div className="absolute inset-0 z-[2] pointer-events-none overflow-hidden">
          {particles.map(p => <Particle key={p.id} {...p} />)}
        </div>

        {/* ── Animated glow aura behind title ── */}
        <motion.div
          className="absolute z-[1] pointer-events-none"
          style={{
            width: 500, height: 500,
            top: '50%', left: '50%', transform: 'translate(-50%, -55%)',
          }}
          animate={{
            background: [
              'radial-gradient(circle, hsl(215 60% 30% / 0.08) 0%, hsl(43 80% 70% / 0.04) 40%, transparent 70%)',
              'radial-gradient(circle, hsl(215 60% 30% / 0.14) 0%, hsl(43 80% 70% / 0.06) 40%, transparent 70%)',
              'radial-gradient(circle, hsl(215 60% 30% / 0.08) 0%, hsl(43 80% 70% / 0.04) 40%, transparent 70%)',
            ],
          }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* ── Logo + integrated CTA stack ── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
          className="relative z-10 flex flex-col items-center px-4"
        >
          {/* Updated Sitch Family Edition tile — premium framed presentation */}
          <img
            src={sitchThumbnail.url}
            alt="Sitch — Family Edition · You think you know what your kids would do. Wait until you hear their answers. A Game of Choice & Consequence"
            className="mx-auto w-[min(300px,62vw)] max-h-[38dvh] object-contain rounded-3xl"
            style={{
              border: '2px solid #FDB913',
              boxShadow: '0 20px 50px hsl(15 75% 15% / 0.55), 0 0 0 1px hsl(45 95% 70% / 0.25), inset 0 1px 0 hsl(45 95% 75% / 0.4)',
            }}
          />

          {/* Value prop: what it is, who it's for */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.1, duration: 0.6 }}
            className="mt-5 flex max-w-md flex-col items-center text-center"
            style={{ textShadow: '0 2px 8px hsl(10 70% 12% / 0.55)' }}
          >
            <h2 className="text-xl sm:text-2xl font-black leading-tight text-[#F2B80C]">
              You think you know what your kids would do. Wait until you hear their answers.
            </h2>
            <p className="mt-1 text-xs font-bold uppercase tracking-[0.14em] text-[#FEF3D0]/90">
              A game of choice and consequence
            </p>
            <p className="mt-3 text-sm sm:text-base font-bold leading-snug text-[#FEF3D0]">
              Find out what your kids notice. Let them surprise you with what you missed.
            </p>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[#142851]" style={{ background: '#F2B80C', textShadow: 'none' }}>
              <span aria-hidden="true">👨‍👩‍👧</span> One phone · Ages 4 to teens · Five-situation rounds
            </p>
          </motion.div>

          {/* Primary CTA — one clear action */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.4, duration: 0.6 }}
            className="mt-6 flex flex-col items-center gap-2"
          >
            <Link to="/session/setup?family=1" className="flex w-full flex-col items-center sm:w-auto">
              <Button
                size="lg"
                className="group w-full gap-2.5 text-base font-black tracking-[0.08em] uppercase active:animate-btn-press transition-all duration-300 hover:scale-[1.04] px-10 py-7 rounded-xl border-0 sm:w-auto"
                style={{
                  background: 'linear-gradient(180deg, #E63329 0%, #B81E16 100%)',
                  boxShadow: '0 6px 0 #7A1108, 0 12px 24px hsl(15 70% 20% / 0.35), inset 0 1px 0 hsl(45 95% 75% / 0.4)',
                  color: '#FEF3D0',
                  border: '1.5px solid #FDB913',
                }}
              >
                <Zap className="h-5 w-5 transition-transform group-hover:rotate-12 group-hover:scale-110" />
                Play a Family Round
              </Button>
              <span className="mt-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FEF3D0]/90">Choose an age. Five situations, everyone gets a turn.</span>
            </Link>

            <Link
              to="/session/setup"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#FEF3D0] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB913]"
              style={{ textShadow: '0 2px 8px hsl(10 70% 12% / 0.55)' }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Customize Your Game
            </Link>
          </motion.div>

          <Link to="/play?decks=family-pilot-7-9&age=7-9&mode=quiz&length=5" className="mt-5 inline-flex min-h-[56px] items-center rounded-xl border-2 border-[#F2B80C] bg-white px-5 py-3 font-black text-[#142851]">🎬 Try the five-situation family pilot</Link>

          {/* Secondary row — everything else, quiet and compact */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.7, duration: 0.55 }}
            className="mt-5 flex w-full max-w-md flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-bold uppercase tracking-wider"
          >
            {(progress.missionsCompleted >= 5 ? [
              { label: 'How to Play', to: '/how-to-play' },
              { label: 'Mission Packs', to: '/decks' },
              { label: `Profile · ${level.icon} ${progress.totalXP} XP`, to: '/stickers' },
              { label: 'Safety Hub', to: '/resources' },
            ] : [
              { label: 'How to Play', to: '/how-to-play' },
            ]).map(link => (
              <Link
                key={link.to}
                to={link.to}
                className="inline-flex min-h-[44px] items-center rounded-full px-2.5 text-[#FEF3D0]/90 underline-offset-4 hover:text-[#FEF3D0] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB913]"
                style={{ textShadow: '0 2px 8px hsl(10 70% 12% / 0.55)' }}
              >
                {link.label}
              </Link>
            ))}
            {progress.missionsCompleted >= 5 && <span className="inline-flex items-center"><ShareInviteButton /></span>}
          </motion.div>

          {/* Player progress: always visible */}
          {(() => {
            const next = getNextLevel(progress.totalXP);
            const span = next ? next.xpRequired - level.xpRequired : 1;
            const pct = next ? Math.min(100, Math.round(((progress.totalXP - level.xpRequired) / span) * 100)) : 100;
            return (
              <Link
                to="/stickers"
                aria-label={`Your progress: ${level.title}, ${progress.totalXP} XP. Open profile`}
                className="mt-4 block w-full max-w-xs min-h-[44px] rounded-2xl bg-card/90 px-4 py-3 text-left shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-center justify-between text-xs font-black text-foreground">
                  <span>{level.icon} {level.title}</span>
                  <span>{progress.totalXP} XP</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-1 text-[11px] font-semibold text-muted-foreground">
                  {next ? `${next.xpRequired - progress.totalXP} XP to ${next.title}` : 'Top level reached!'}
                </p>
              </Link>
            );
          })()}

        </motion.div>

        {/* ── Scroll indicator ── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.8 }}
          className="absolute bottom-8 z-10 flex flex-col items-center gap-1.5"
        >
          <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#1E3A5F]/35">Explore</span>
          <motion.div
            animate={{ y: [0, 5, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ChevronDown className="h-4 w-4 text-[#1E3A5F]/35" />
          </motion.div>
        </motion.div>
      </div>

      {/* ═══════════ BELOW THE FOLD ═══════════ */}
      <div className="mx-auto max-w-lg px-4 py-10 space-y-5">
        {/* Mission Progress (Safety Scout) lives in the Profile tab now */}



        {/* Safety badge */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="rounded-2xl p-5 text-center"
          style={{
            background: 'hsl(215 50% 30% / 0.05)',
            border: '1px solid hsl(215 50% 30% / 0.14)',
            boxShadow: '0 0 40px hsl(215 60% 30% / 0.04)',
          }}
        >
          <Shield className="mx-auto mb-2 h-6 w-6 text-[#1E3A5F]" />
          <p className="text-sm font-black text-[#1E3A5F]">
            <span aria-hidden="true">★★★★★</span> Safe, family fun for all ages
          </p>
          <p className="mt-1 text-sm font-bold text-[#1E3A5F]">Designed for Safety</p>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            No public profiles · No messaging · No social sharing · Play with a trusted adult
          </p>

        </motion.div>

      </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1E3A5F]/10 bg-[#FEF3D0] py-8">
        <div className="mx-auto max-w-lg px-4 text-center space-y-4">
          <p className="text-sm font-black text-[#1E3A5F]">© 2026 Sitch™. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-bold text-[#1E3A5F]/80">
            <Link to="/access-help" className="underline px-1 py-1">Access & phone setup</Link>
            <Link to="/legal" className="hover:text-[#1E3A5F] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB913] rounded px-1 py-1">Terms & Privacy</Link>
            <Link to="/resources" className="hover:text-[#1E3A5F] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB913] rounded px-1 py-1">Safety Hub</Link>
            <Link to="/how-to-play" className="hover:text-[#1E3A5F] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB913] rounded px-1 py-1">How to Play</Link>
            <a href="mailto:admin@kdcandfilms.com" className="hover:text-[#1E3A5F] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB913] rounded px-1 py-1">Contact</a>
          </div>
          <p className="text-[10px] text-[#1E3A5F]/60 leading-relaxed">
            A fun family card game to hone your instincts and learn together.
            Not therapy or professional advice. Adult supervision recommended for younger children.
            All sales final. No refunds on digital purchases.
          </p>

        </div>
      </footer>
    </div>
  );
};

export default Index;
