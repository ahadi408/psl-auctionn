'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRoomStore } from '@/lib/store';
import { supabase } from '@/lib/supabase/client';

export function useAuctionTimer(roomId: string | null) {
  const { timerState, setTimerState } = useRoomStore();
  const [displaySeconds, setDisplaySeconds] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastSyncRef = useRef<number>(Date.now());

  // Compute display seconds from server state with client-side interpolation
  useEffect(() => {
    if (!timerState) {
      setDisplaySeconds(0);
      return;
    }

    if (!timerState.is_running) {
      setDisplaySeconds(timerState.remaining_seconds);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Calculate how much time has elapsed since server updated
    const serverTime = new Date(timerState.server_time).getTime();
    const clientNow = Date.now();
    const elapsed = Math.floor((clientNow - serverTime) / 1000);
    const current = Math.max(0, timerState.remaining_seconds - elapsed);
    setDisplaySeconds(current);
    lastSyncRef.current = clientNow;

    // Run client-side countdown
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setDisplaySeconds((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [timerState]);

  const startTimer = useCallback(async () => {
    if (!roomId) return;
    const now = new Date().toISOString();
    await supabase.from('timer_state').upsert({
      room_id: roomId,
      is_running: true,
      started_at: now,
      paused_at: null,
      server_time: now,
      updated_at: now,
    });
  }, [roomId]);

  const pauseTimer = useCallback(async () => {
    if (!roomId || !timerState) return;
    const now = new Date().toISOString();
    const serverTime = new Date(timerState.server_time).getTime();
    const elapsed = Math.floor((Date.now() - serverTime) / 1000);
    const remaining = Math.max(0, timerState.remaining_seconds - elapsed);
    await supabase.from('timer_state').update({
      is_running: false,
      paused_at: now,
      remaining_seconds: remaining,
      server_time: now,
      updated_at: now,
    }).eq('room_id', roomId);
  }, [roomId, timerState]);

  const resumeTimer = useCallback(async () => {
    if (!roomId) return;
    const now = new Date().toISOString();
    await supabase.from('timer_state').update({
      is_running: true,
      paused_at: null,
      server_time: now,
      updated_at: now,
    }).eq('room_id', roomId);
  }, [roomId]);

  const resetTimer = useCallback(async (seconds?: number) => {
    if (!roomId || !timerState) return;
    const now = new Date().toISOString();
    const duration = seconds ?? timerState.duration_seconds;
    await supabase.from('timer_state').update({
      is_running: false,
      remaining_seconds: duration,
      duration_seconds: duration,
      started_at: null,
      paused_at: null,
      server_time: now,
      updated_at: now,
    }).eq('room_id', roomId);
  }, [roomId, timerState]);

  const extendTimer = useCallback(async (extraSeconds: number) => {
    if (!roomId || !timerState) return;
    const now = new Date().toISOString();
    const serverTime = new Date(timerState.server_time).getTime();
    const elapsed = timerState.is_running
      ? Math.floor((Date.now() - serverTime) / 1000)
      : 0;
    const current = Math.max(0, timerState.remaining_seconds - elapsed);
    const newRemaining = current + extraSeconds;
    await supabase.from('timer_state').update({
      remaining_seconds: newRemaining,
      server_time: now,
      updated_at: now,
    }).eq('room_id', roomId);
  }, [roomId, timerState]);

  return {
    displaySeconds,
    isRunning: timerState?.is_running ?? false,
    duration: timerState?.duration_seconds ?? 60,
    startTimer,
    pauseTimer,
    resumeTimer,
    resetTimer,
    extendTimer,
  };
}
