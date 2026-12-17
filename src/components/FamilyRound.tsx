import { useEffect, useMemo, useReducer, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import type { AgeBand, Card, PlayStyle } from '@/types/game';
import { chooseRound, freshRound, loadRound, loadSeen, rememberSeen, roundReducer, saveRound, shuffle, writtenChoices, WOW_ID, WOW_LINE, type RoundLength } from '@/lib/familyRound';
import { awardFamilyProgress } from '@/lib/progression';
import ReadAloudButton from './ReadAloudButton';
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
  const points = s.results.reduce((n, r) => n + r.points, 0);
  const share = async () => {
    const url = demo ? `${window.location.origin}/demo` : buildPlayUrl({ deckIds, age, mode, length, roadTrip }, window.location.origin);
    try { await navigator.clipboard.writeText(url); setToast('Round link copied. No answers included.'); } catch { setToast('Copying is unavailable on this device.'); }
  };
  const shell = 'min-h-screen bg-gradient-to-b from-[#F2B80C]/40 via-[#F86D10]/15 to-white text-[#142851] px-4 py-5';
  if (resumePending && saved) return <main className={shell}><section className="mx-auto max-w-xl rounded-3xl bg-white p-6 space-y-4"><h1 className="text-2xl font-black">Pick up your family round?</h1><p>{saved.results.length} situations recorded. Your typed ideas were not saved.</p><Button onClick={() => { setRestored(saved); setResumePending(false); }}>Resume round</Button><Button variant="outline" onClick={() => setResumePending(false)}>Start a fresh round</Button></section></main>;
  if (!pool.length) return <main className={shell}><section className="mx-auto max-w-xl space-y-4"><h1 className="text-2xl font-black">No reviewed situations in this topic yet</h1><p>Some situations are waiting for editorial review. Try more topics in the same age group.</p><Link to="/session/setup"><Button>Choose another topic</Button></Link></section></main>;
  if (s.done || !card) {
    const played = s.results.filter(r => r.status === 'played').length;
    const skipped = s.results.filter(r => r.status === 'skipped').length;
    return <main className={shell}><section className="mx-auto max-w-xl space-y-5 rounded-3xl bg-white p-6 shadow-lg"><p className="text-4xl" aria-hidden="true">🎉</p><h1 className="text-3xl font-black">{demo ? 'Your free round is complete!' : 'Family Round Complete!'}</h1><p>Played: {played}. Skipped: {skipped}. Discussed: {s.results.filter(r => r.discussed).length}.</p>{mode === 'quiz' && <p className="text-xl font-bold">Family score: {points} points</p>}<p>Did someone surprise you? It is the conversation that counts.</p>
      {demo ? <><a href={gumroadCheckoutUrl('unlock_gate')} className="block rounded-xl bg-[#C8311B] p-4 text-center font-black text-white">Get Sitch, {SITCH_PRICE}</a><p>One-time purchase. Four age groups, topic decks and hundreds of situations. Your full-game progress is separate from this demo.</p><Link to="/"><Button variant="outline">Finish</Button></Link></> : <div className="flex flex-wrap gap-3"><Link to={`/play?${new URLSearchParams({ decks: deckIds.join(','), age, mode, length: '5', ...(roadTrip ? { road: '1' } : {}) })}`}><Button>Another five?</Button></Link><Link to="/session/setup"><Button variant="outline">Change topic</Button></Link><Link to="/"><Button variant="outline">Finish</Button></Link></div>}
      <details><summary className="min-h-[44px] cursor-pointer font-bold">Round recap</summary><ul className="space-y-3">{s.results.map(r => { const c = pool.find(c => c.id === r.cardId); return <li key={r.cardId} className="rounded-xl border p-3"><p className="font-bold">{c?.title}</p><p>{r.status === 'skipped' ? 'Skipped, not completed' : r.discussed ? 'Played and discussed' : 'Played'}</p><p>{c?.guidance_text}</p><p>{c?.practice_phrase}</p></li>; })}</ul></details><Button variant="outline" onClick={share}>Share round link</Button><p role="status">{toast}</p></section></main>;
  }
  if (guide || paused) return <main className={shell}><section className="mx-auto max-w-xl space-y-4 rounded-3xl bg-white p-6"><h1 className="text-2xl font-black">{guide ? 'Before sensitive play' : 'Take a pause'}</h1><p>These are fictional situations. Everyone can pass, take a break or change their mind. No one needs to tell a personal story.</p><p>Grown-ups: repeat what you heard before giving advice. Listen without pressing for details. Protection is an adult’s responsibility.</p><blockquote className="rounded-xl border-2 border-[#F2B80C] p-4">I’m glad you told me. It’s not your fault. I’ll help you.</blockquote><p>If something real comes up, leave the game and points paused. Ask: “What would you want me to do if you told me about this?”</p><Link to="/resources" className="inline-flex min-h-[44px] items-center underline">Open Safety Hub</Link><Button onClick={() => { setGuide(false); setPaused(false); }}>Return to the round</Button><Link to={demo ? '/' : '/session/setup'} className="inline-flex min-h-[44px] items-center underline">Finish for now</Link></section></main>;
  return <main className={shell}>
    <header className="mx-auto max-w-2xl flex flex-wrap items-center justify-between gap-2 mb-4"><Link to={demo ? '/' : '/session/setup'} className="min-h-[44px] inline-flex items-center font-bold underline">{demo ? 'Back to Sitch' : 'Change game'}</Link><span className="font-black">Situation {s.index + 1} of {s.cardIds.length}</span></header>
    <section className="mx-auto max-w-2xl space-y-4 pb-28">
      {NARRATION_ENABLED && roadTrip && <aside className="rounded-2xl bg-[#F2B80C] p-4 font-bold">Road Trip Mode. Passenger operates the phone. Driver does not read or tap.<label className="mt-2 flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={autoVoice} onChange={e => setAutoVoice(e.target.checked)} />Automatic narration</label></aside>}
      <div className="h-2 bg-[#142851]/10 rounded-full overflow-hidden" role="progressbar" aria-label="Round progress" aria-valuenow={s.results.length} aria-valuemin={0} aria-valuemax={s.cardIds.length}><div className="h-full bg-[#C8311B]" style={{ width: `${s.results.length / s.cardIds.length * 100}%` }} /></div>
      <article className="rounded-3xl bg-white border-2 border-[#F2B80C] p-5 sm:p-7 shadow-md"><p className="text-xs uppercase font-black text-[#C8311B]">{demo ? 'Free Sitch sample' : mode === 'quiz' ? 'Family Quiz' : mode === 'roleplay' ? 'Family Roleplay' : 'Family Discussion'}</p><h1 className="text-2xl font-black mt-2">{card.title}</h1><p className="text-lg mt-3 leading-relaxed">{card.scenario}</p>{NARRATION_ENABLED && <div className="mt-4"><ReadAloudButton text={narrated} resetKey={`${card.id}-${s.stage}-${paused}`} autoPlay={autoVoice} sensitive={card.sensitive} /></div>}</article>
      {s.stage === 'thinking' && <section className="rounded-2xl bg-white p-5 space-y-3"><p>Everyone gets a moment to think. Anyone can sit this one out.</p><Button size="lg" onClick={() => send({ type: 'show' })}>Show choices</Button></section>}
      {(s.stage === 'choices' || s.stage === 'wow') && <>
        <section className="rounded-2xl bg-white p-4"><p className="font-black">Ready? One, two, three, show!</p><p className="text-sm mt-1">One, two or three fingers for A, B or C. A fist for Wow Me. Say your choice or ask the host to tap it instead. The host can mark several answers.</p></section>
        {s.stage === 'choices' ? <div className="space-y-3" role="group" aria-label="Family choices">{options.map((o, i) => <button key={o.label} type="button" aria-pressed={s.choices.includes(o.label)} onClick={() => send({ type: 'choose', id: o.label })} className={`w-full min-h-[60px] rounded-2xl border-2 p-4 text-left text-lg font-bold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1F4593] ${s.choices.includes(o.label) ? 'border-[#1F4593] bg-[#F2B80C]/40' : 'border-[#142851]/20 bg-white'}`}><span className="mr-3">{String.fromCharCode(65 + i)}.</span>{o.text}</button>)}<button type="button" aria-pressed={s.choices.includes(WOW_ID)} onClick={() => send({ type: 'choose', id: WOW_ID })} className="w-full min-h-[70px] rounded-2xl border-2 border-[#C8311B] bg-[#F2B80C] p-4 text-left focus-visible:ring-4 focus-visible:ring-[#1F4593]"><span className="block text-xl font-black">Wow Me!</span><span className="text-sm">{WOW_LINE}</span></button></div> : <section className="rounded-2xl bg-white p-5 space-y-3"><h2 className="text-xl font-black">Wow Me!</h2><p>{WOW_LINE}</p><p>Say it, gesture it or type it. “No” can be a complete answer.</p>{typing && <label className="block font-bold">Your idea<textarea aria-label="Your idea" className="mt-2 block w-full rounded-xl border-2 p-3 text-base" value={answer} onChange={e => setAnswer(e.target.value)} /></label>}<div className="flex flex-wrap gap-2"><Button onClick={() => send({ type: 'back' })}>I said it out loud</Button><Button variant="outline" onClick={() => setTyping(true)}>Type instead</Button>{typing && <Button onClick={() => send({ type: 'back' })}>Keep my idea for this turn</Button>}<Button variant="outline" onClick={() => send({ type: 'back' })}>Back to choices</Button></div><p className="text-xs">Ideas stay in this turn only. Nothing is recorded or graded.</p></section>}
        <section className="rounded-2xl bg-white p-4"><p>Invite the youngest player to explain first, if they want to. Next time, let someone else lead. You can change your mind.</p><p className="mt-2 font-bold">Grown-up cue: “I heard you say… Have I got that right?”</p></section>
        <Button size="lg" className="w-full" onClick={() => send({ type: 'reveal' })}>Reveal</Button>
      </>}
      {s.stage === 'reveal' && <section className="rounded-3xl bg-white border-2 border-[#F2B80C] p-5 space-y-4" aria-label="Situation guidance"><h2 className="text-xl font-black">{s.skipped ? 'You passed. Here is the guidance if you want it.' : 'One practical next move'}</h2><p className="text-lg">{card.guidance_text}</p><p>{card.why_text}</p>{!s.skipped && s.choices.some(id => id !== WOW_ID && !(card.safe_options ?? [card.correct_option]).includes(id)) && <p>Let’s think about the next step together. Getting quiet, freezing or asking for help is not a failure.</p>}
        {card.options.length > 3 && <details><summary className="min-h-[44px] cursor-pointer font-bold">Other first steps to talk about</summary>{card.options.filter(o => !options.some(x => x.label === o.label)).map(o => <p key={o.label}>{o.text} {(card.safe_options ?? []).includes(o.label) ? 'That’s a good start. What would you do next?' : 'What would help make the next step work?'}</p>)}</details>}
        {answer && <div className="rounded-xl border p-3"><p className="font-bold">Your idea for this turn</p><p>{answer}</p><p className="text-xs">Not saved, shared or automatically approved.</p></div>}<p className="font-bold">Try saying: “{card.practice_phrase}”</p><p>{card.reflection_prompts?.[0] || card.help_prompt}</p>
        {mode === 'discussion' && <p className="font-bold">What made you pick that?</p>}
        {mode === 'roleplay' && <div className="rounded-xl bg-[#F2B80C]/20 p-4"><p>Use fictional characters. You can direct instead of act.</p><p>Character: “{card.practice_phrase}”</p><p>Grown-up: “I hear you. What would help now?”</p></div>}
        {!card.sensitive && card.twist && <details><summary className="min-h-[44px] cursor-pointer font-black">{card.twist.startsWith('Director') ? 'Director’s Cut' : 'The Twist'}</summary><p>{card.twist}</p><p className="font-bold mt-2">Does that change your answer?</p>{card.host_note && <p>{card.host_note}</p>}</details>}
        <ParentCoaching ageBand={age} />
        {!s.skipped && <label className="flex min-h-[44px] gap-3 items-center"><input type="checkbox" checked={s.discussed} onChange={() => send({ type: 'discuss' })} />We discussed this situation</label>}
        {s.decision === null && mode === 'quiz' ? <div className="rounded-xl bg-[#F2B80C]/20 p-4 space-y-3"><p className="font-black">What made that idea work?</p><p>Vote aloud on the plan, not on someone’s right to say no, get help or be believed. A tie can be a team rethink. One point for explaining a workable plan, two total for a useful safe Wow Me alternative.</p><div className="flex flex-wrap gap-2"><Button onClick={() => { send({ type: 'award', points: 1, mode }); setToast('Family decision recorded.'); }}>1 point</Button><Button disabled={!s.choices.includes(WOW_ID)} onClick={() => { send({ type: 'award', points: 2, mode }); setToast('Two points total. Family decision recorded!'); }}>2 points, Wow Me!</Button><Button variant="outline" onClick={() => send({ type: 'award', points: 0, mode })}>Move on</Button></div></div> : s.decision === null ? <Button onClick={() => send({ type: 'award', points: 0, mode })}>Move on</Button> : <><p role="status">{mode === 'quiz' && !s.skipped ? `Recorded: ${s.decision} points` : s.skipped ? 'Skipped, not a completed situation.' : 'Ready for the next situation.'}</p><Button size="lg" className="w-full" onClick={next}>{s.index + 1 === s.cardIds.length ? 'Finish round' : 'Next Sitch'}</Button></>}
      </section>}
      <p role="status" aria-live="polite">{toast}</p>
    </section>
    <footer className="fixed bottom-0 left-0 right-0 border-t-2 border-[#F2B80C] bg-white/95 px-4 py-3 backdrop-blur"><div className="mx-auto max-w-2xl flex items-center justify-between gap-3">{mode === 'quiz' ? <span className="font-black">Family score: {points + (s.decision ?? 0)} points</span> : <span className="font-bold">Everyone gets a turn</span>}<Button variant="outline" onClick={() => send({ type: 'pass' })} disabled={s.stage === 'reveal'}>Pass</Button><Button variant="outline" onClick={() => setPaused(true)}>Pause</Button></div></footer>
  </main>;
}
