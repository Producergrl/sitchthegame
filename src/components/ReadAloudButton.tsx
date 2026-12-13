import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
interface Props { text: string; resetKey?: string; autoPlay?: boolean; sensitive?: boolean; clipUrl?: string; }
/** Free device voice or an actual owner-approved clip. Never records or imitates a person. */
export default function ReadAloudButton({ text, resetKey, autoPlay = false, sensitive = false, clipUrl }: Props) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [failed, setFailed] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const stop = () => { if (supported) window.speechSynthesis.cancel(); audio.current?.pause(); setSpeaking(false); setPaused(false); };
  const readDevice = () => {
    if (!supported || muted) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = sensitive ? 0.87 : 0.95; u.pitch = sensitive ? 1 : 1.05;
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang === navigator.language) || voices.find(v => v.lang.startsWith('en'));
    if (voice) u.voice = voice;
    u.onend = () => setSpeaking(false); u.onerror = () => { setSpeaking(false); setFailed(true); };
    setSpeaking(true); setFailed(false); window.speechSynthesis.speak(u);
  };
  const read = () => {
    stop(); if (muted) return;
    if (clipUrl) {
      const a = new Audio(clipUrl); audio.current = a; a.onended = () => setSpeaking(false);
      a.onerror = () => readDevice(); setSpeaking(true); a.play().catch(readDevice);
    } else readDevice();
  };
  useEffect(() => {
    if (autoPlay && !muted) read();
    return () => { if (supported) window.speechSynthesis.cancel(); audio.current?.pause(); };
  }, [resetKey, autoPlay, muted]);
  if (!supported && !clipUrl) return <p className="text-sm">Device narration is unavailable. All situations and choices are on screen.</p>;
  return <div className="flex flex-wrap items-center gap-2"><Button variant="outline" onClick={read} disabled={muted} aria-label="Read this Sitch aloud">{speaking ? 'Replay narration' : 'Read aloud'}</Button>{speaking && <Button variant="outline" onClick={() => { if (audio.current) { if (paused) void audio.current.play(); else audio.current.pause(); } else if (supported) { if (paused) window.speechSynthesis.resume(); else window.speechSynthesis.pause(); } setPaused(!paused); }}>{paused ? 'Resume narration' : 'Pause narration'}</Button>}<Button variant="outline" aria-pressed={muted} onClick={() => { stop(); setMuted(!muted); }}>{muted ? 'Unmute narration' : 'Mute narration'}</Button>{failed && <p role="status">Narration could not start. You can read everything on screen.</p>}</div>;
}
