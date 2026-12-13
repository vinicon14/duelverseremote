import { useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

const HEARTBEAT_INTERVAL = 30_000;
type PresenceRole = 'participant' | 'spectator' | 'judge';

const newSessionId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** Tracks each open tab/device independently; it never changes the duel timer. */
export const useDuelPresence = (duelId: string | undefined, userId: string | undefined, role: PresenceRole) => {
  const sessionIdRef = useRef(newSessionId());
  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const leavePresence = useCallback(async () => {
    if (!duelId || !userId) return null;
    const { data, error } = await (supabase as any).rpc('duel_presence_leave', {
      p_duel_id: duelId,
      p_session_id: sessionIdRef.current,
    });
    if (error) console.error('[DuelPresence] Erro ao sair:', error);
    return data ?? null;
  }, [duelId, userId]);

  const updatePresence = useCallback(async () => {
    if (!duelId || !userId) return;
    const { error } = await (supabase as any).rpc('duel_presence_heartbeat', {
      p_duel_id: duelId,
      p_session_id: sessionIdRef.current,
      p_role: role,
    });
    if (error) console.error('[DuelPresence] Erro ao atualizar presença:', error);
  }, [duelId, userId, role]);

  useEffect(() => {
    if (!duelId || !userId) return;
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    updatePresence();
    const interval = setInterval(updatePresence, HEARTBEAT_INTERVAL);
    const visible = () => document.visibilityState === 'visible' && updatePresence();
    const pageHide = () => { void leavePresence(); };
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('pagehide', pageHide);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('pagehide', pageHide);
      // StrictMode remounts cancel this delayed departure; real unmounts complete it.
      leaveTimerRef.current = setTimeout(() => { void leavePresence(); }, 1500);
    };
  }, [duelId, userId, role, updatePresence, leavePresence]);

  return { updatePresence, leavePresence, sessionId: sessionIdRef.current };
};

export const useDuelCleanup = (_duelId: string | undefined) => {
  // Lobby cleanup reconciles abandoned sessions; leaving the final occupant is immediate.
};

export const cleanupAllEmptyDuels = async () => {
  const { error } = await (supabase as any).rpc('cleanup_empty_duel_rooms');
  if (error) {
    console.error('[DuelPresence] Erro na limpeza de salas:', error);
    return false;
  }
  return true;
};
