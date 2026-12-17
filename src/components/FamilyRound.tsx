import { useEffect, useMemo, useReducer, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import type { AgeBand, Card, PlayStyle } from '@/types/game';
import { chooseRound, freshRound, loadRound, loadSeen, rememberSeen, roundReducer, saveRound, shuffle, revealSound, writtenChoices, WOW_ID, WOW_LINE, type RoundLength } from '@/lib/familyRound';
import { awardFamilyProgress } from '@/lib/progression';
import ReadAloudButton from './ReadAloudButton';
import Confetti from './Confetti';
import { playCorrectChime, playWrongBuzzer, playWowFanfare, playWowRing } from '@/lib/sounds';
import { NARRATION_ENABLED } from '@/config/features';
import { ParentCoaching } from './ParentCoaching';
import { buildPlayUrl } from '@/lib/playParams';
import { gumroadCheckoutUrl, SITCH_PRICE } from '@/config/gumroad';

interface Props { pool: Card[]; age: AgeBand; mode: PlayStyle; deckIds: string[]; length: RoundLength; demo?: boolean; roadTrip?: boolean; }
export default function FamilyRound({ pool, age, mode, deckIds, length, demo = false, roadTrip = false }: Props) {
  const config = JSON.stringify({ age, mode, deckIds, length });
  const [saved] = useState(() => demo ? null : loadRound(config, pool));
  const [resumePending, setResumePending] = useState(!!saved);
  const [state, dispatch] = useReducer(roundReducer, undefined, () => freshRound(config, demo ? pool : chooseRound(pool, length, loadSeen(age))));
  const [restored, setRestored] = useState<typeof state | null>(null);
  const s = restored ?? state;
  const send = (action: Parameters<typeof roundReducer>[1]) => { if (action.type === 'next' || action.type === 'pass') setAnswer(''); if (restored) setRestored(prev => prev ? roundReducer(prev, action) : null); else dispatch(action); };
  const card = pool.find(c => c.id === s.cardIds[s.index]);
  const [answer, setAnswer] = useState('');
  const [typing, setTyping] = useState(false);
  const [paused, setPaused] = useState(false);
  const [guide, setGuide] = useState(pool.some(c => c.sensitive));
  const [autoVoice, setAutoVoice] = useState(false);
  const [toast, setToast] = useState('');
  const [party, setParty] = useState(false);
  useEffect(() => { if (!party) return; const t = window.setTimeout(() => setParty(false), 1800); return () => window.clearTimeout(t); }, [party]);
  const options = useMemo(() => card ? shuffle(writtenChoices(card)) : [], [card?.id]);
  const narrated = card ? s.stage === 'thinking' ? `${card.scenario} Take a moment to think. Show choices when you are ready.` : s.stage === 'reveal' ? `${card.guidance_text} ${card.why_text}` : `${card.scenario} ${options.map((o, i) => `Choice ${String.fromCharCode(65 + i)}. ${o.text}`).join(' ')} Wow Me. ${WOW_LINE}` : '';
  useEffect(() => {
    if (demo || resumePending) return;
    saveRound(s);
    awardFamilyProgress(s.id, s.results, mode);
  }, [s, demo, resumePending, mode]);
  useEffect(() => { setTyping(false); setAnswer(''); window.scrollTo({ top: 0, behavior: 'instant' }); }, [card?.id]);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(''), 1500); return () => window.clearTimeout(t); }, [toast]);
  const next = () => {
    if (!demo && card) rememberSeen(age, [card.id], pool);
    send({ type: 'next' });
  };
  const reveal = () => {
    const sound = card ? revealSound(card, s.choices) : null;
    if (sound === 'bells') { playCorrectChime(); setParty(true); } else if (sound === 'horn') playWrongBuzzer(); else if (sound === 'wow') playWowFanfare();
    send({ type: 'reveal' });
  };
  const points = s.results.reduce((n, r) => n + r.points, 0);
  const share = async () => {
    const url = demo ? `${window.location.origin}/demo` : buildPlayUrl({ deckIds, age, mode, length, roadTrip }, window.location.origin);
    try { await navigator.clipboard.writeText(url); setToast('Round link copied. No answers included.'); } catch { setToast('Copying is unavailable on this device.'); }
  };
  const shell = 'sq-page';
  const panel = 'sq-card mx-auto max-w-xl space-y-4 p-6';
  if (resumePending && saved) return <main className={shell}><section className={panel}><h1 className="text-2xl font-black">Pick up your family round?</h1><p>{saved.results.length} situations recorded. Your typed ideas were not saved.</p><Button onClick={() => { setRestored(saved); setResumePending(false); }}>Resume round</Button><Button variant="outline" onClick={() => setResumePending(false)}>Start a fresh round</Button></section></main>;
  if (!pool.length) return <main className={shell}><section className={panel}><h1 className="text-2xl font-black">No reviewed situations in this topic yet</h1><p>Some situations are waiting for editorial review. Try more topics in the same age group.</p><Link to="/session/setup"><Button>Choose another topic</Button></Link></section></main>;
  if (s.done || !card) {
    const played = s.results.filter(r => r.status === 'played').length;
    const skipped = s.results.filter(r => r.status === 'skipped').length;
    return <main className={shell}><section className={panel}><Confetti active /><p className="text-4xl" aria-hidden="true">🎉</p><h1 className="text-3xl font-black">{demo ? 'Your free round is complete!' : 'Family Round Complete!'}</h1><p>Played: {played}. Skipped: {skipped}. Discussed: {s.results.filter(r => r.discussed).length}.</p>{mode === 'quiz' && <p className="text-xl font-bold">Family score: {points} points</p>}<p>Did someone surprise you? It is the conversation that counts.</p>
      {demo ? <><a href={gumroadCheckoutUrl('unlock_gate')} className="block rounded-xl bg-[#C8311B] p-4 text-center font-black text-white">Get Sitch, {SITCH_PRICE}</a><p>One-time purchase. Four age groups, topic decks and hundreds of situations. Your full-game progress is separate from this demo.</p><Link to="/"><Button variant="outline">Finish</Button></Link></> : <div className="flex flex-wrap gap-3"><Link to={`/play?${new URLSearchParams({ decks: deckIds.join(','), age, mode, length: '5', ...(roadTrip ? { road: '1' } : {}) })}`}><Button>Another five?</Button></Link><Link to="/session/setup"><Button variant="outline">Change topic</Button></Link><Link to="/"><Button variant="outline">Finish</Button></Link></div>}
      <details><summary className="min-h-[44px] cursor-pointer font-bold">Round recap</summary><ul className="space-y-3">{s.results.map(r => { const c = pool.find(c => c.id === r.cardId); return <li key={r.cardId} className="rounded-xl border p-3"><p className="font-bold">{c?.title}</p><p>{r.status === 'skipped' ? 'Skipped, not completed' : r.discussed ? 'Played and discussed' : 'Played'}</p><p>{c?.guidance_text}</p><p>{c?.practice_phrase}</p></li>; })}</ul></details><Button variant="outline" onClick={share}>Share round link</Button><p role="status">{toast}</p></section></main>;
  }
  if (guide || paused) return <main className={shell}><section className={panel}><h1 className="text-2xl font-black">{guide ? 'Before sensitive play' : 'Take a pause'}</h1><p>These are fictional situations. Everyone can pass, take a break or change their mind. No one needs to tell a personal story.</p><p>Grown-ups: repeat what you heard before giving advice. Listen without pressing for details. Protection is an adult’s responsibility.</p><blockquote className="rounded-xl border-2 border-[#F2B80C] p-4">I’m glad you told me. It’s not your fault. I’ll help you.</blockquote><p>If something real comes up, leave the game and points paused. Ask: “What would you want me to do if you told me about this?”</p><Link to="/resources" className="inline-flex min-h-[44px] items-center underline">Open Safety Hub</Link><Button onClick={() => { setGuide(false); setPaused(false); }}>Return to the round</Button><Link to={demo ? '/' : '/session/setup'} className="inline-flex min-h-[44px] items-center underline">Finish for now</Link></section></main>;
  const modeLabel = demo ? 'Free Sitch sample' : mode === 'quiz' ? 'Family Quiz' : mode === 'roleplay' ? 'Family Roleplay' : 'Family Discussion';
  return <main className={shell}>
    <header className="mx-auto max-w-2xl lg:max-w-5xl flex flex-wrap items-center justify-between gap-2 mb-4"><Link to={demo ? '/' : '/session/setup'} className="min-h-[44px] inline-flex items-center font-black underline decoration-2 underline-offset-4">{demo ? 'Back to Sitch' : 'Change game'}</Link><span className="sq-pill sq-display">Situation {s.index + 1} of {s.cardIds.length}</span></header>
    <section className="mx-auto max-w-2xl lg:max-w-5xl space-y-5 pb-28">
      {NARRATION_ENABLED && roadTrip && <aside className="rounded-2xl bg-[#F2B80C] p-4 font-bold">Road Trip Mode. Passenger operates the phone. Driver does not read or tap.<label className="mt-2 flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={autoVoice} onChange={e => setAutoVoice(e.target.checked)} />Automatic narration</label></aside>}
      <div className="flex gap-1.5" role="progressbar" aria-label="Round progress" aria-valuenow={s.results.length} aria-valuemin={0} aria-valuemax={s.cardIds.length}>{s.cardIds.map((id, i) => <span key={id} className={`h-3 flex-1 rounded-full border-2 border-[#142851] ${i < s.results.length ? 'bg-[#142851]' : i === s.index ? 'bg-[#FFF7E8]' : 'bg-[#142851]/15'}`} />)}</div>
      <article key={card.id} className="sq-marquee mt-8"><div className="sq-board px-5 pb-7 pt-10 sm:px-10 lg:pb-12 lg:pt-14">
        <p className="sq-ribbon sq-display">{modeLabel}</p>
        <h1 className="sq-display text-4xl leading-tight sm:text-5xl lg:text-7xl">{card.title}</h1>
        <p className="sq-display mt-4 text-xl text-[#F86D10] lg:mt-6 lg:text-3xl">Here’s the Sitch..</p>
        <p className="mx-auto mt-1 max-w-3xl text-xl font-bold leading-relaxed sm:text-2xl lg:mt-2 lg:text-4xl lg:leading-snug">{card.scenario}</p>
        {NARRATION_ENABLED && <div className="mt-4"><ReadAloudButton text={narrated} resetKey={`${card.id}-${s.stage}-${paused}`} autoPlay={autoVoice} sensitive={card.sensitive} /></div>}
      </div></article>
      {s.stage === 'thinking' && <section className="space-y-4 text-center"><p className="sq-note text-left font-semibold"><span aria-hidden="true">🤔 </span>Everyone gets a moment to think. Anyone can sit this one out.</p><button type="button" className="sq-cta sq-display" onClick={() => send({ type: 'show' })}>Show choices</button></section>}
      {(s.stage === 'choices' || s.stage === 'wow') && <>
        <section className="sq-note"><p className="text-lg font-black"><span aria-hidden="true">✋ </span>Ready? One, two, three, show!</p><p className="text-sm mt-1">One, two or three fingers for A, B or C. A fist for Wow Me. Say your choice or ask the host to tap it instead. The host can mark several answers.</p></section>
        {s.stage === 'choices' ? <div className={`grid gap-4 lg:gap-6 ${options.length === 3 ? 'lg:grid-cols-3' : 'sm:grid-cols-2'}`} role="group" aria-label="Family choices">
          {options.map((o, i) => <button key={o.label} type="button" aria-pressed={s.choices.includes(o.label)} onClick={() => send({ type: 'choose', id: o.label })} className="sq-tile"><span className="sq-letter sq-display">{String.fromCharCode(65 + i)}</span><span className="flex-1">{o.text}</span>{s.choices.includes(o.label) && <span aria-hidden="true" className="text-2xl">✓</span>}</button>)}
          <button type="button" aria-pressed={s.choices.includes(WOW_ID)} onClick={() => { if (!s.choices.includes(WOW_ID)) playWowRing(); send({ type: 'choose', id: WOW_ID }); }} className={`sq-tile sq-wow ${options.length === 3 ? 'lg:col-span-3' : 'sm:col-span-2'}`}><span className="sq-letter bg-[#F2B80C] text-2xl" aria-hidden="true">⭐</span><span className="flex-1"><span className="sq-display block text-3xl lg:text-4xl">Wow Me!</span><span className="block text-sm font-semibold lg:text-xl">{WOW_LINE}</span></span>{s.choices.includes(WOW_ID) && <span aria-hidden="true" className="text-2xl">✓</span>}</button>
        </div> : <section className="sq-card p-5 space-y-3"><h2 className="text-2xl font-black text-[#C8311B]"><span aria-hidden="true">⭐ </span>Wow Me!</h2><p className="font-bold">{WOW_LINE}</p><p>Say it, gesture it or type it. “No” can be a complete answer.</p>{typing && <label className="block font-bold">Your idea<textarea aria-label="Your idea" className="mt-2 block w-full rounded-xl border-[3px] border-[#142851] bg-white p-3 text-base" value={answer} onChange={e => setAnswer(e.target.value)} /></label>}<div className="flex flex-wrap gap-2"><Button onClick={() => send({ type: 'back' })}>I said it out loud</Button><Button variant="outline" onClick={() => setTyping(true)}>Type instead</Button>{typing && <Button onClick={() => send({ type: 'back' })}>Keep my idea for this turn</Button>}<Button variant="outline" onClick={() => send({ type: 'back' })}>Back to choices</Button></div><p className="text-xs">Ideas stay in this turn only. Nothing is recorded or graded.</p></section>}
        <section className="sq-note text-sm"><p>Invite the youngest player to explain first, if they want to. Next time, let someone else lead. You can change your mind.</p><p className="mt-2 font-bold">Grown-up cue: “I heard you say… Have I got that right?”</p></section>
        <button type="button" className="sq-cta sq-display" onClick={reveal}>Reveal</button>
      </>}
      {s.stage === 'reveal' && <section className="sq-card p-5 sm:p-7 space-y-5" aria-label="Situation guidance"><h2 className="sq-display inline-block rounded-full border-[3px] border-[#142851] bg-[#F2B80C] px-5 py-1.5 text-xl lg:text-3xl">{s.skipped ? 'You passed. Here is the guidance if you want it.' : 'One practical next move'}</h2><p className="text-xl font-bold leading-snug lg:text-3xl">{card.guidance_text}</p><p className="text-lg lg:text-2xl">{card.why_text}</p>{!s.skipped && s.choices.some(id => id !== WOW_ID && !(card.safe_options ?? [card.correct_option]).includes(id)) && <p className="rounded-xl bg-white p-3 font-semibold">Let’s think about the next step together. Getting quiet, freezing or asking for help is not a failure.</p>}
        {card.options.length > 3 && <details className="rounded-xl border-2 border-[#142851]/25 bg-white px-4"><summary className="flex min-h-[44px] cursor-pointer items-center font-bold">Other first steps to talk about</summary><div className="space-y-2 pb-3">{card.options.filter(o => !options.some(x => x.label === o.label)).map(o => <p key={o.label}>{o.text} {(card.safe_options ?? []).includes(o.label) ? 'That’s a good start. What would you do next?' : 'What would help make the next step work?'}</p>)}</div></details>}
        {answer && <div className="rounded-xl border-2 border-[#F86D10] bg-white p-3"><p className="font-bold">Your idea for this turn</p><p>{answer}</p><p className="text-xs">Not saved, shared or automatically approved.</p></div>}<p className="sq-say">Try saying: “{card.practice_phrase}”</p><p className="rounded-xl border-l-[6px] border-[#F86D10] bg-white p-4 text-lg font-bold"><span aria-hidden="true">💬 </span>{card.reflection_prompts?.[0] || card.help_prompt}</p>
        {mode === 'discussion' && <p className="font-bold">What made you pick that?</p>}
        {mode === 'roleplay' && <div className="rounded-xl bg-[#F2B80C]/30 p-4 space-y-1"><p>Use fictional characters. You can direct instead of act.</p><p className="font-bold">Character: “{card.practice_phrase}”</p><p className="font-bold">Grown-up: “I hear you. What would help now?”</p></div>}
        {!card.sensitive && card.twist && <details className="rounded-xl border-[3px] border-dashed border-[#C8311B] bg-white px-4"><summary className="flex min-h-[44px] cursor-pointer items-center font-black text-[#C8311B]">{card.twist.startsWith('Director') ? 'Director’s Cut' : 'The Twist'}</summary><div className="pb-3"><p>{card.twist}</p><p className="font-bold mt-2">Does that change your answer?</p>{card.host_note && <p>{card.host_note}</p>}</div></details>}
        <ParentCoaching ageBand={age} />
        {!s.skipped && <label className="flex min-h-[44px] gap-3 items-center font-bold"><input type="checkbox" className="h-6 w-6 accent-[#142851]" checked={s.discussed} onChange={() => send({ type: 'discuss' })} />We discussed this situation</label>}
        {s.decision === null && mode === 'quiz' ? <div className="rounded-2xl border-[3px] border-[#142851] bg-[#F2B80C]/35 p-4 space-y-3"><p className="text-lg font-black"><span aria-hidden="true">🏆 </span>What made that idea work?</p><p>Vote aloud on the plan, not on someone’s right to say no, get help or be believed. A tie can be a team rethink. One point for explaining a workable plan, two total for a useful safe Wow Me alternative.</p><div className="flex flex-wrap gap-2"><Button onClick={() => { playCorrectChime(); send({ type: 'award', points: 1, mode }); setToast('Family decision recorded.'); }}>1 point</Button><Button disabled={!s.choices.includes(WOW_ID)} onClick={() => { playWowFanfare(); setParty(true); send({ type: 'award', points: 2, mode }); setToast('Two points total. Family decision recorded!'); }}>2 points, Wow Me!</Button><Button variant="outline" onClick={() => send({ type: 'award', points: 0, mode })}>Move on</Button></div></div> : s.decision === null ? <Button onClick={() => send({ type: 'award', points: 0, mode })}>Move on</Button> : <><p role="status" className="font-bold">{mode === 'quiz' && !s.skipped ? `Recorded: ${s.decision} points` : s.skipped ? 'Skipped, not a completed situation.' : 'Ready for the next situation.'}</p><button type="button" className="sq-cta sq-display" onClick={next}>{s.index + 1 === s.cardIds.length ? 'Finish round' : 'Next Sitch'}</button></>}
      </section>}
      <Confetti active={party} />
      <p role="status" aria-live="polite" className={toast ? 'sq-pill mx-auto flex w-fit' : ''}>{toast}</p>
    </section>
    <footer className="fixed bottom-0 left-0 right-0 border-t-4 border-[#F2B80C] bg-[#142851] px-4 py-3 text-[#FFF7E8]"><div className="mx-auto max-w-2xl lg:max-w-5xl flex items-center justify-between gap-3">{mode === 'quiz' ? <span className="sq-score sq-display">Family score: {points + (s.decision ?? 0)} points</span> : <span className="sq-score sq-display">Everyone gets a turn</span>}<Button variant="outline" className="border-2 border-[#F2B80C] bg-transparent font-bold text-[#FFF7E8] hover:bg-[#F2B80C] hover:text-[#142851]" onClick={() => send({ type: 'pass' })} disabled={s.stage === 'reveal'}>Pass</Button><Button variant="outline" className="border-2 border-[#F2B80C] bg-transparent font-bold text-[#FFF7E8] hover:bg-[#F2B80C] hover:text-[#142851]" onClick={() => setPaused(true)}>Pause</Button></div></footer>
  </main>;
}
