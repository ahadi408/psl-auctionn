'use client';

import { useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useRoomStore } from '@/lib/store';
import type {
  Room,
  Team,
  Player,
  AuctionState,
  TimerState,
  RoomMember,
  ActivityLogEntry,
  Bid,
  Purchase,
} from '@/types';

export function useRealtimeRoom(roomId: string | null) {
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const presenceChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const initializedRoomRef = useRef<string | null>(null);
  const{ 

    participant,
    setRoom,
    setTeams,
    updateTeam,
    setPlayers,
    updatePlayer,
    setAuctionState,
    setTimerState,
    setMembers,
    updateMember,
    addActivityEntry,
    setActivityLog,
    addBid,
    setRecentBids,
    addPurchase,
    setPurchases,
    setIsLoading,
    setError,
  } = useRoomStore();

  const loadInitialData = useCallback(async (rId: string) => {
    setIsLoading(true);
    try {
      const [
        { data: room },
        { data: teams },
        { data: players },
        { data: auctionState },
        { data: timerState },
        { data: members },
        { data: activityLog },
        { data: recentBids },
        { data: purchases },
      ] = await Promise.all([
        supabase.from('rooms').select('*').eq('id', rId).single(),
        supabase.from('teams').select('*').eq('room_id', rId).order('sort_order'),
        supabase.from('players').select('*').eq('room_id', rId).order('serial_number'),
        supabase.from('auction_state').select('*').eq('room_id', rId).single(),
        supabase.from('timer_state').select('*').eq('room_id', rId).single(),
        supabase.from('room_members').select('*').eq('room_id', rId),
        supabase
          .from('activity_log')
          .select('*')
          .eq('room_id', rId)
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('bids')
          .select('*')
          .eq('room_id', rId)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase.from('purchases').select('*').eq('room_id', rId),
      ]);

      if (room) setRoom(room as Room);
      if (teams) setTeams(teams as Team[]);
      if (players) setPlayers(players as Player[]);
      if (auctionState) setAuctionState(auctionState as AuctionState);
      if (timerState) setTimerState(timerState as TimerState);
      if (members) setMembers(members as RoomMember[]);
      if (activityLog) setActivityLog(activityLog as ActivityLogEntry[]);
      if (recentBids) setRecentBids(recentBids as Bid[]);
      if (purchases) setPurchases(purchases as Purchase[]);
    } catch (e) {
      setError('Failed to load room data');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, [setIsLoading, setRoom, setTeams, setPlayers, setAuctionState, setTimerState, setMembers, setActivityLog, setRecentBids, setPurchases, setError]);

  useEffect(() => {
  if (!roomId) return;
  if (initializedRoomRef.current === roomId) return;

  initializedRoomRef.current = roomId;
  loadInitialData(roomId);
}, [roomId, loadInitialData]);

}
