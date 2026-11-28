import { useLocation } from 'react-router-dom';
import PlaySession from '@/pages/PlaySession';

// Navigation must create a fresh session, even when the pathname stays /play.
export default function PlaySessionRoute() {
  const location = useLocation();
  return <PlaySession key={location.key} />;
}