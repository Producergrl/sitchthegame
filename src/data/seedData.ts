import type { Card, Deck, AgeBand } from '@/types/game';

export const decks: Deck[] = [{"id":"body-boundaries-4-6","slug":"body-boundaries-4-6","name":"Body Boundaries (4–6)","description":"Learn about your body, safe and unsafe touches, and saying no.","age_band":"4-6","tags":["consent","body-safety"],"is_default":true,"is_free":true,"card_count":7,"icon":"🛡️","color":"primary"},{"id":"trusted-adults-4-6","slug":"trusted-adults-4-6","name":"Trusted Adults (4–6)","description":"Know who to turn to and how to stay safe with strangers.","age_band":"4-6","tags":["stranger-safety"],"is_default":true,"is_free":true,"card_count":57,"icon":"🏠","color":"safe"},{"id":"secrets-4-6","slug":"secrets-4-6","name":"Safe & Unsafe Secrets (4–6)","description":"Learn the difference between surprises and secrets that should be told.","age_band":"4-6","tags":["body-safety","secrets"],"is_default":true,"is_free":true,"card_count":5,"icon":"🤫","color":"caution"},{"id":"body-boundaries","slug":"body-boundaries","name":"Body Boundaries & Consent","description":"Learn about personal space, safe and unsafe touches, and how to speak up.","age_band":"4-6","tags":["boundaries","consent"],"is_default":true,"is_free":true,"card_count":4,"icon":"🛡️","color":"primary"},{"id":"trusted-adults","slug":"trusted-adults","name":"Trusted Adults & Safe Places","description":"Know who to turn to and where to go when you need help.","age_band":"4-6","tags":["trusted adults","safe places"],"is_default":true,"is_free":true,"card_count":4,"icon":"🏠","color":"safe"},{"id":"peer-pressure-7-9","slug":"peer-pressure-7-9","name":"Peer Pressure (7–9)","description":"Handle dares, vapes, and pressure from friends.","age_band":"7-9","tags":["peer-pressure","substance-risk"],"is_default":true,"is_free":true,"card_count":63,"icon":"🫸","color":"caution"},{"id":"digital-safety-7-9","slug":"digital-safety-7-9","name":"Digital Safety (7–9)","description":"Stay safe from strangers and scams online.","age_band":"7-9","tags":["online-safety"],"is_default":true,"is_free":true,"card_count":11,"icon":"💻","color":"help"},{"id":"online-safety","slug":"online-safety","name":"Online & Device Safety","description":"Stay safe while using phones, tablets, and the internet.","age_band":"7-9","tags":["online safety","devices"],"is_default":true,"is_free":true,"card_count":4,"icon":"📱","color":"help"},{"id":"bullying","slug":"bullying","name":"Bullying & Peer Pressure","description":"Handle tough social situations and stand up for yourself and others.","age_band":"7-9","tags":["bullying","peer pressure"],"is_default":true,"is_free":true,"card_count":4,"icon":"💪","color":"secondary"},{"id":"emergencies","slug":"emergencies","name":"Emergencies & Getting Help","description":"Learn what to do in scary or dangerous situations.","age_band":"10+","tags":["emergencies","help"],"is_default":true,"is_free":true,"card_count":4,"icon":"🚨","color":"caution"},{"id":"grooming-awareness-10plus","slug":"grooming-awareness-10plus","name":"Grooming Awareness (10+)","description":"Recognize manipulation tactics, boundary violations, and unsafe adult behavior.","age_band":"10+","tags":["grooming","boundaries"],"is_default":true,"is_free":true,"card_count":16,"icon":"🔍","color":"primary"},{"id":"street-smarts-10plus","slug":"street-smarts-10plus","name":"Street Smarts (10+)","description":"Navigate real-world situations with confidence and good judgment.","age_band":"10+","tags":["awareness","judgment"],"is_default":true,"is_free":true,"card_count":53,"icon":"🧠","color":"help"},{"id":"real-world-judgment-teens","slug":"real-world-judgment-teens","name":"Real-World Judgment (Teens)","description":"Navigate adult-ish situations with confidence and common sense.","age_band":"teens","tags":["judgment","digital-awareness"],"is_default":true,"is_free":true,"card_count":100,"icon":"🧭","color":"gentle"}];

decks.push({ id: 'family-pilot-7-9', slug: 'family-pilot-7-9', name: 'Featured Family Pilot', description: 'Five playful situations, twists and a Director’s Cut.', age_band: '7-9', tags: ['family-pilot'], is_default: true, is_free: true, card_count: 5, icon: '🎬', color: 'primary' });

// Paid cards are loaded only after Cloud verifies a purchase. Never persist them.
export const cards: Card[] = [];
export function setVerifiedCards(verified: Card[]) {
  cards.splice(0, cards.length, ...verified);
}
export function clearVerifiedCards() { cards.splice(0, cards.length); }

/* ─── Query helpers ─── */

export function getDeckBySlug(slug: string): Deck | undefined {
  return decks.find(d => d.slug === slug || d.id === slug);
}

export function getCardsByDeck(deckId: string): Card[] {
  return cards.filter(c => c.deck_id === deckId && c.status === 'published' && c.review_status !== 'held');
}

export function getCardsByAgeBand(ageBand: string): Card[] {
  return cards.filter(c => c.age_band === ageBand && c.status === 'published' && c.review_status !== 'held');
}

export function getFreeDecks(): Deck[] {
  return decks.filter(d => d.is_free);
}

export function isFreeDeck(deckId: string): boolean {
  const deck = decks.find(d => d.id === deckId);
  return deck?.is_free ?? false;
}

/** Compilation deck ID – signals "pull random cards from all decks" */
export const COMPILATION_DECK_ID = '__compilation__';

/** Shuffle array (Fisher-Yates) and optionally limit count, filtered by age band */
export function getCompilationCards(limit = 10, ageBand?: AgeBand): Card[] {
  const published = cards.filter(c => c.status === 'published' && c.review_status !== 'held' && (!ageBand || c.age_band === ageBand));
  const shuffled = [...published];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, limit);
}
