/**
 * Stores "Wow-Me" custom answers per session so an adult facilitator
 * can discuss them in the current turn. New text is never persisted.
 */
import { safeGetItem } from './safeStorage';
const currentSessions: WowSession[] = [];

const STORAGE_KEY = 'sitch_wow_responses_v1';
const MAX_SESSIONS = 20;

export interface WowResponse {
  cardId: string;
  cardTitle: string;
  scenario: string;
  answer: string;
  timestamp: number;
}

export interface WowSession {
  sessionId: string;
  startedAt: number;
  ageBand: string;
  mode: string;
  responses: WowResponse[];
}

function readAll(): WowSession[] {
  try {
    const raw = safeGetItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}


export function saveWowResponse(
  sessionId: string,
  meta: { ageBand: string; mode: string },
  response: WowResponse,
) {
  const all = currentSessions;
  let session = all.find(s => s.sessionId === sessionId);
  if (!session) {
    session = {
      sessionId,
      startedAt: Date.now(),
      ageBand: meta.ageBand,
      mode: meta.mode,
      responses: [],
    };
    all.push(session);
  }
  // Replace any prior answer for the same card in this session
  session.responses = session.responses.filter(r => r.cardId !== response.cardId);
  session.responses.push(response);
  // New responses are deliberately memory-only. Legacy saved data is not erased.
}

export function getSessionResponses(sessionId: string): WowResponse[] {
  return currentSessions.find(s => s.sessionId === sessionId)?.responses ?? [];
}

export function getAllWowSessions(): WowSession[] {
  return readAll().sort((a, b) => b.startedAt - a.startedAt);
}
