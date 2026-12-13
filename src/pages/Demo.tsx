import FamilyRound from '@/components/FamilyRound';
import { publicSamples } from '@/data/publicSamples';
export default function Demo() {
  return <FamilyRound pool={publicSamples} age="7-9" mode="quiz" deckIds={['public-demo']} length={5} demo />;
}
