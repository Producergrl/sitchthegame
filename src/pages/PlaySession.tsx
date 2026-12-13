import { useMemo } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import FamilyRound from '@/components/FamilyRound';
import { cards } from '@/data/seedData';
import { eligibleCards, type RoundLength } from '@/lib/familyRound';
import { parsePlayParams } from '@/lib/playParams';

export default function PlaySession() {
  const [query] = useSearchParams();
  const { params, isValid } = parsePlayParams({ decks: query.get('decks'), age: query.get('age'), mode: query.get('mode') });
  const pool = useMemo(() => eligibleCards(cards, params.age, params.deckIds), [params.age, params.deckIds.join(',')]);
  const length: RoundLength = query.get('length') === 'full' ? 'full' : query.get('length') === '10' ? 10 : 5;
  if (!isValid) return <Navigate to="/session/setup?family=1" replace />;
  return <FamilyRound pool={pool} age={params.age} mode={params.mode} deckIds={params.deckIds} length={length} roadTrip={query.get('road') === '1'} />;
}
