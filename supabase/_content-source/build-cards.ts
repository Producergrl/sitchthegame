// Builds the protected card payload: original 332 situations (ids and questions unchanged)
// + the editorial pass in ./editorial/*.json + the family pilot.
// usage: bun supabase/_content-source/build-cards.ts [--live]
// Without --live only the preview payload is written, so the published game is untouched.
import { familyPilot } from './familyPilot';
const dir = import.meta.dir;
const original = JSON.parse(await Bun.file(`${dir}/cards.original.json`).text());
const overlay: Record<string, any> = {};
for (const part of ['4-6', '7-9', '10plus', 'teens-a', 'teens-b'])
  Object.assign(overlay, JSON.parse(await Bun.file(`${dir}/editorial/${part}.json`).text()));
// Situations the owner deleted. They leave both payloads; their ids are never reused.
const removed = new Set<string>(JSON.parse(await Bun.file(`${dir}/removed.json`).text()).ids);
const built = original.filter((card: any) => !removed.has(card.id)).map((card: any) => {
  const e = overlay[card.id];
  if (!e) throw new Error(`No editorial entry for ${card.id}`);
  const { worst_option: _dropped, ...rest } = card;
  return {
    ...rest,
    options: card.options.map((o: any, i: number) => {
      if (e.options[i].label !== o.label) throw new Error(`Label mismatch on ${card.id}`);
      return { label: o.label, text: e.options[i].text.trim() };
    }),
    correct_option: e.correct_option,
    safe_options: e.safe_options,
    guidance_text: e.guidance_text.trim(),
    why_text: e.why_text.trim(),
    practice_phrase: e.practice_phrase.trim(),
    help_prompt: e.help_prompt.trim(),
    reflection_prompts: [e.help_prompt.trim()],
    sensitive: e.sensitive,
    review_status: e.review_status,
  };
});
const out = JSON.stringify([...built, ...familyPilot], null, 1) + '\n';
await Bun.write(`${dir}/../functions/game-content-preview/cards.json`, out);
if (process.argv.includes('--live')) await Bun.write(`${dir}/../functions/game-content/cards.json`, out);
const held = built.filter((c: any) => c.review_status === 'held').length;
console.log(`Built ${built.length} of ${original.length} original + ${familyPilot.length} pilot situations. Held for review: ${held}.${process.argv.includes('--live') ? ' Live payload written.' : ''}`);
