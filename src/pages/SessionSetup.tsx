import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cards, decks, COMPILATION_DECK_ID } from '@/data/seedData';
import type { AgeBand, PlayStyle } from '@/types/game';
import { eligibleCards, type RoundLength } from '@/lib/familyRound';
import { safeGetItem, safeSetItem } from '@/lib/safeStorage';
import SEO from '@/components/SEO';
import { NARRATION_ENABLED } from '@/config/features';

const ages: { value: AgeBand; label: string }[] = [{ value: '4-6', label: '4 to 6 years' }, { value: '7-9', label: '7 to 9 years' }, { value: '10+', label: '10+ years' }, { value: 'teens', label: 'Teens' }];
export default function SessionSetup() {
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const family = query.get('family') === '1';
  const [age, setAge] = useState<AgeBand | null>(() => { const previous = safeGetItem('sitch_last_age'); return ages.some(a => a.value === previous) ? previous as AgeBand : null; });
  const [confirmed, setConfirmed] = useState(false);
  const [mode, setMode] = useState<PlayStyle>('discussion');
  const [selected, setSelected] = useState<string[]>([COMPILATION_DECK_ID]);
  const [length, setLength] = useState<RoundLength>(5);
  const [road, setRoad] = useState(false);
  const pool = age ? eligibleCards(cards, age, selected) : [];
  const count = length === 'full' ? pool.length : Math.min(length, pool.length);
  const chooseAge = (a: AgeBand) => { setAge(a); setConfirmed(true); setSelected([COMPILATION_DECK_ID]); safeSetItem('sitch_last_age', a); };
  const toggle = (id: string) => setSelected(prev => id === COMPILATION_DECK_ID ? [id] : prev.includes(id) ? prev.filter(d => d !== id) : [...prev.filter(d => d !== COMPILATION_DECK_ID), id]);
  return <main className="min-h-screen bg-gradient-to-b from-[#F2B80C]/40 to-white px-4 py-6 text-[#142851]"><SEO title="Play a Family Round | Sitch" description="Choose an age and play five situations together on one phone." path="/session/setup" /><div className="mx-auto max-w-2xl space-y-6"><Link to="/" className="inline-flex min-h-[44px] items-center font-bold underline">Back to home</Link><h1 className="text-3xl font-black">{family ? 'Play a Family Round' : 'Customize Your Game'}</h1><p>One phone, everyone gets a turn. Start with five situations. For mixed ages, try the youngest player’s band.</p><section className="rounded-3xl bg-white border-2 border-[#F2B80C] p-5"><h2 className="text-xl font-black mb-3">Choose the age band</h2><div className="grid grid-cols-2 gap-3">{ages.map(a => <Button key={a.value} aria-pressed={a.value === age} variant={a.value === age ? 'default' : 'outline'} className="min-h-[56px]" onClick={() => chooseAge(a.value)}>{a.label}</Button>)}</div>{age && !confirmed && <Button className="mt-4 w-full" onClick={() => chooseAge(age)}>Use last age choice</Button>}</section>
    {age && confirmed && <>
      <section className="rounded-3xl bg-white border p-5 space-y-3"><h2 className="text-xl font-black">How will you play?</h2>{([{ value: 'discussion', title: 'Discussion', copy: 'No score. Choose together and ask what made you pick that.' }, { value: 'quiz', title: 'Quiz', copy: 'Everyone chooses before the reveal. The family votes on one or two points.' }, { value: 'roleplay', title: 'Roleplay', copy: 'Two short fictional speaking prompts. Children can direct the adult.' }] as const).map(m => <button key={m.value} aria-pressed={mode === m.value} onClick={() => setMode(m.value)} className={`w-full min-h-[60px] border-2 rounded-xl p-4 text-left ${mode === m.value ? 'border-[#1F4593] bg-[#F2B80C]/20' : 'border-[#142851]/15'}`}><strong>{m.title}</strong><p className="text-sm mt-1">{m.copy}</p></button>)}</section>
      <section className="rounded-3xl bg-white border p-5 space-y-3"><h2 className="text-xl font-black">Choose topics</h2><Button aria-pressed={selected.includes(COMPILATION_DECK_ID)} variant={selected.includes(COMPILATION_DECK_ID) ? 'default' : 'outline'} className="w-full min-h-[56px]" onClick={() => toggle(COMPILATION_DECK_ID)}>Random Mix</Button>{decks.filter(d => d.age_band === age).map(d => <Button key={d.id} aria-pressed={selected.includes(d.id)} variant={selected.includes(d.id) ? 'default' : 'outline'} className="w-full h-auto min-h-[56px] whitespace-normal" onClick={() => toggle(d.id)}>{d.icon} {d.name.replace(/[–—]/g, ' to ')}</Button>)}</section>
      <section className="rounded-3xl bg-white border p-5 space-y-3"><h2 className="text-xl font-black">Round length</h2><div className="flex flex-wrap gap-2">{([5, 10, 'full'] as const).map(n => <Button key={n} aria-pressed={length === n} variant={length === n ? 'default' : 'outline'} onClick={() => setLength(n)}>{n === 'full' ? 'Full deck' : `${n} situations`}</Button>)}</div><p>{count} reviewed situations in this round.</p>{pool.length < (length === 'full' ? 0 : length) && <><p>This topic has {pool.length} reviewed situations. Add more from the same age band.</p><Button variant="outline" onClick={() => setSelected([COMPILATION_DECK_ID])}>Add more topics</Button></>}{NARRATION_ENABLED && <label className="flex min-h-[44px] gap-3 items-center"><input type="checkbox" checked={road} onChange={e => setRoad(e.target.checked)} />Road Trip Mode, passenger operates the phone</label>}</section>
      <Button size="lg" className="w-full min-h-[56px] text-lg font-black" disabled={!count} onClick={() => navigate(`/play?${new URLSearchParams({ decks: selected.join(','), age, mode, length: String(length), ...(road ? { road: '1' } : {}) })}`)}>Start {count} situations</Button>
    </>}
  </div></main>;
}
