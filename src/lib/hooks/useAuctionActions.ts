'use client';

import { useCallback } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useRoomStore } from '@/lib/store';
import { toast } from 'sonner';

export function useAuctionActions() {
  const { room, auctionState, timerState, participant } = useRoomStore();

  const logActivity = useCallback(async (
    eventType: string,
    message: string,
    metadata?: Record<string, unknown>
  ) => {
    if (!room) return;
    await supabase.from('activity_log').insert({
      room_id: room.id,
      event_type: eventType,
      message,
      metadata,
      participant_id: participant?.id,
    });
  }, [room, participant]);

  const nominatePlayer = useCallback(async (playerId: string) => {
    if (!room) return;
    const player = useRoomStore.getState().players.find(p => p.id === playerId);
    if (!player) return;

    const now = new Date().toISOString();

    // Update player nominated_at
    await supabase.from('players').update({
      nominated_at: now,
      updated_at: now,
    }).eq('id', playerId);

    // Set auction state
    await supabase.from('auction_state').upsert({
      room_id: room.id,
      state: 'bidding',
      current_player_id: playerId,
      current_bid: player.base_price,
      leading_team_id: null,
      bid_count: 0,
      nominated_at: now,
      sold_at: null,
      updated_at: now,
    });

    // Reset and start timer
    const duration = room.timer_seconds;
    await supabase.from('timer_state').upsert({
      room_id: room.id,
      duration_seconds: duration,
      remaining_seconds: duration,
      is_running: true,
      started_at: now,
      paused_at: null,
      server_time: now,
      updated_at: now,
    });

    await logActivity('player_nominated', `${player.full_name} nominated for auction`, {
      player_id: playerId,
      base_price: player.base_price,
    });
  }, [room, logActivity]);

  const nominateRandom = useCallback(async () => {
    const available = useRoomStore.getState().players.filter(p => p.status === 'available');
    if (available.length === 0) {
      toast.error('No available players to nominate');
      return;
    }
    const random = available[Math.floor(Math.random() * available.length)];
    await nominatePlayer(random.id);
  }, [nominatePlayer]);

  const placeBid = useCallback(async (teamId: string, amount: number) => {
    if (!room || !auctionState?.current_player_id) return;

    const { data, error } = await supabase.rpc('place_bid', {
      p_room_id: room.id,
      p_player_id: auctionState.current_player_id,
      p_team_id: teamId,
      p_participant_id: participant?.id ?? 'anonymous',
      p_amount: amount,
    });

    if (error || !data?.success) {
      toast.error(data?.error ?? error?.message ?? 'Bid failed');
      return false;
    }

    const team = useRoomStore.getState().teams.find(t => t.id === teamId);
    await logActivity('bid_placed', `${team?.name ?? 'Team'} bid ${amount} Cr`, {
      team_id: teamId,
      amount,
      player_id: auctionState.current_player_id,
    });

    // Reset timer on bid (extend by 5 seconds if < 10s remaining)
    if (timerState && timerState.remaining_seconds < 10 && timerState.is_running) {
      const now = new Date().toISOString();
      await supabase.from('timer_state').update({
        remaining_seconds: 15,
        server_time: now,
        updated_at: now,
      }).eq('room_id', room.id);
    }

    return true;
  }, [room, auctionState, timerState, participant, logActivity]);

  const closeBidSold = useCallback(async () => {
    if (!room || !auctionState?.current_player_id) return;

    const { data, error } = await supabase.rpc('close_bid_sold', {
      p_room_id: room.id,
      p_player_id: auctionState.current_player_id,
    });

    if (error || !data?.success) {
      toast.error(data?.error ?? 'Failed to close bid');
      return;
    }

    // Stop timer
    const now = new Date().toISOString();
    await supabase.from('timer_state').update({
      is_running: false,
      server_time: now,
      updated_at: now,
    }).eq('room_id', room.id);

    const player = useRoomStore.getState().players.find(
      p => p.id === auctionState.current_player_id
    );
    const team = useRoomStore.getState().teams.find(
      t => t.id === auctionState.leading_team_id
    );

    await logActivity(
      'player_sold',
      `${player?.full_name} SOLD to ${team?.name} for ${auctionState.current_bid} Cr`,
      {
        player_id: auctionState.current_player_id,
        team_id: auctionState.leading_team_id,
        price: auctionState.current_bid,
      }
    );
  }, [room, auctionState, logActivity]);

  const closeBidUnsold = useCallback(async () => {
    if (!room || !auctionState?.current_player_id) return;

    await supabase.rpc('close_bid_unsold', {
      p_room_id: room.id,
      p_player_id: auctionState.current_player_id,
    });

    const now = new Date().toISOString();
    await supabase.from('timer_state').update({
      is_running: false,
      server_time: now,
      updated_at: now,
    }).eq('room_id', room.id);

    const player = useRoomStore.getState().players.find(
      p => p.id === auctionState.current_player_id
    );

    await logActivity('player_unsold', `${player?.full_name} went UNSOLD`, {
      player_id: auctionState.current_player_id,
    });
  }, [room, auctionState, logActivity]);

  const retainPlayer = useCallback(async (
    playerId: string,
    teamId: string,
    price: number
  ) => {
    if (!room) return;

    const { data, error } = await supabase.rpc('retain_player', {
      p_room_id: room.id,
      p_player_id: playerId,
      p_team_id: teamId,
      p_price: price,
    });

    if (error || !data?.success) {
      toast.error(data?.error ?? 'Retention failed');
      return false;
    }

    const player = useRoomStore.getState().players.find(p => p.id === playerId);
    const team = useRoomStore.getState().teams.find(t => t.id === teamId);

    await logActivity(
      'player_retained',
      `${player?.full_name} retained by ${team?.name} for ${price} Cr`,
      { player_id: playerId, team_id: teamId, price }
    );

    toast.success(`${player?.full_name} retained by ${team?.name}`);
    return true;
  }, [room, logActivity]);

  const startAuction = useCallback(async () => {
    if (!room) return;
    const now = new Date().toISOString();

    await supabase.from('rooms').update({
      auction_started: true,
      updated_at: now,
    }).eq('id', room.id);

    // Initialize auction state
    await supabase.from('auction_state').upsert({
      room_id: room.id,
      state: 'waiting',
      current_player_id: null,
      current_bid: 0,
      leading_team_id: null,
      bid_count: 0,
      updated_at: now,
    });

    // Initialize timer
    await supabase.from('timer_state').upsert({
      room_id: room.id,
      duration_seconds: room.timer_seconds,
      remaining_seconds: room.timer_seconds,
      is_running: false,
      server_time: now,
      updated_at: now,
    });

    await logActivity('auction_started', 'Auction has started! Let the bidding begin!');
  }, [room, logActivity]);

  const endAuction = useCallback(async () => {
    if (!room) return;
    const now = new Date().toISOString();

    await supabase.from('rooms').update({
      auction_ended: true,
      updated_at: now,
    }).eq('id', room.id);

    await supabase.from('auction_state').update({
      state: 'ended',
      updated_at: now,
    }).eq('room_id', room.id);

    await supabase.from('timer_state').update({
      is_running: false,
      updated_at: now,
    }).eq('room_id', room.id);

    await logActivity('auction_ended', 'Auction has ended!');
  }, [room, logActivity]);

  const updateRoomSettings = useCallback(async (updates: Partial<{
    name: string;
    control_mode: string;
    budget_per_team: number;
    timer_seconds: number;
    roster_limit: number;
    bid_increments: number[];
    is_locked: boolean;
  }>) => {
    if (!room) return;
    const { error } = await supabase.from('rooms').update({
      ...updates,
      updated_at: new Date().toISOString(),
    }).eq('id', room.id);

    if (error) {
      toast.error('Failed to update settings');
      return;
    }

    // If budget changed, update all teams
    if (updates.budget_per_team !== undefined) {
      const teams = useRoomStore.getState().teams;
      for (const team of teams) {
        const spent = team.retained_spend + team.auction_spend;
        await supabase.from('teams').update({
          budget_total: updates.budget_per_team,
          budget_remaining: Math.max(0, updates.budget_per_team - spent),
          updated_at: new Date().toISOString(),
        }).eq('id', team.id);
      }
    }

    await logActivity('settings_changed', 'Room settings updated', updates as Record<string, unknown>);
    toast.success('Settings updated');
  }, [room, logActivity]);

  return {
    nominatePlayer,
    nominateRandom,
    placeBid,
    closeBidSold,
    closeBidUnsold,
    retainPlayer,
    startAuction,
    endAuction,
    updateRoomSettings,
    logActivity,
  };
}
