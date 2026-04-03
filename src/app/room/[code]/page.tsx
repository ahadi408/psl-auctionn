'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase/client';
import { useRoomStore } from '@/lib/store';
import { useRealtimeRoom } from '@/lib/hooks/useRealtimeRoom';
import { generateParticipantId } from '@/lib/utils';
import { AuctionStage } from '@/components/auction/AuctionStage';
import { TeamGrid } from '@/components/teams/TeamGrid';
import { PlayerPool } from '@/components/players/PlayerPool';
import { ActivityFeed } from '@/components/auction/ActivityFeed';
import { RoomHeader } from '@/components/layout/RoomHeader';
import { RoomSidebar } from '@/components/layout/RoomSidebar';
import { SetupScreen } from '@/components/auction/SetupScreen';
import { SummaryScreen } from '@/components/auction/SummaryScreen';
import type { ParticipantIdentity } from '@/types';

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const code = (params.code as string)?.toUpperCase();

  const { room, setParticipant, participant, isLoading, activeTab, setActiveTab } = useRoomStore();
  const [roomId, setRoomId] = useState<string | null>(null);
  const [needsIdentity, setNeedsIdentity] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [notFound, setNotFound] = useState(false);

// Boot: load room and restore stored participant identity
useEffect(() => {
  if (!code) return;

  (async () => {
    const stored = sessionStorage.getItem(`psl_identity_${code}`);
    let identity: ParticipantIdentity | null = null;

    if (stored) {
      const parsedIdentity: ParticipantIdentity = JSON.parse(stored);
      identity = parsedIdentity;
      setParticipant(parsedIdentity);
    }

    const { data: roomRow, error } = await supabase
      .from('rooms')
      .select('id')
      .eq('code', code)
      .single();

    if (error || !roomRow) {
      setNotFound(true);
      return;
    }

    setRoomId(roomRow.id);
    setNeedsIdentity(!identity);
  })();
},[code, setParticipant]);

  // Realtime
  useRealtimeRoom(roomId);

  const handleGuestJoin = async () => {
    if (!guestName.trim() || !roomId) return;
    setIsJoining(true);
    try {
      const participantId = generateParticipantId();
      const identity = { id: participantId, display_name: guestName.trim() };

      await supabase.from('room_members').upsert({
        room_id: roomId,
        participant_id: participantId,
        display_name: guestName.trim(),
        is_host: false,
        is_online: true,
      }, { onConflict: 'room_id,participant_id' });

      await supabase.from('activity_log').insert({
        room_id: roomId,
        event_type: 'member_joined',
        message: `${guestName.trim()} joined the auction room`,
        participant_id: participantId,
      });

      sessionStorage.setItem(`psl_identity_${code}`, JSON.stringify(identity));
      setParticipant(identity);
      setNeedsIdentity(false);
    } finally {
      setIsJoining(false);
    }
  };

  if (notFound) {
    return (
      <div className="min-h-screen auction-stage-bg flex items-center justify-center">
        <div className="text-center glass rounded-2xl p-12 max-w-sm mx-4">
          <div className="text-5xl mb-4">🏏</div>
          <h2 className="font-display text-2xl text-gold-gradient mb-3">Room Not Found</h2>
          <p className="text-white/50 mb-6">The room code "{code}" doesn't exist or has been deleted.</p>
          <button onClick={() => router.push('/')}
            className="px-6 py-3 rounded-xl bg-amber-600 text-black font-semibold hover:bg-amber-500 transition-colors">
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (needsIdentity) {
    return (
      <div className="min-h-screen auction-stage-bg flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl p-8 w-full max-w-sm shine-border"
        >
          <div className="text-center mb-6">
            <span className="text-4xl mb-3 block">🏏</span>
            <h2 className="font-display text-xl text-gold-gradient">Join Auction Room</h2>
            <p className="text-white/40 text-sm mt-1">Room: {code}</p>
          </div>
          <div className="space-y-4">
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Enter your name"
              autoFocus
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white
                         placeholder-white/20 focus:outline-none focus:border-amber-500/50 transition-all"
              onKeyDown={(e) => e.key === 'Enter' && handleGuestJoin()}
            />
            <button
              onClick={handleGuestJoin}
              disabled={isJoining || !guestName.trim()}
              className="w-full py-3 rounded-xl font-display font-semibold bg-gradient-to-r from-yellow-600 to-amber-500
                         text-black hover:from-yellow-500 hover:to-amber-400 disabled:opacity-50 transition-all"
            >
              {isJoining ? 'Joining...' : 'Enter Auction Room →'}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (!room || isLoading) {
    return (
      <div className="min-h-screen auction-stage-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full glass-gold flex items-center justify-center glow-gold animate-pulse">
            <span className="text-2xl">🏏</span>
          </div>
          <p className="text-white/40 tracking-widest uppercase text-sm animate-pulse">Loading Auction Room...</p>
        </div>
      </div>
    );
  }

  if (room.auction_ended) {
    return <SummaryScreen />;
  }

  return (
    <div className="min-h-screen auction-stage-bg flex flex-col">
      <RoomHeader />

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Main content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Tab nav */}
          <div className="flex gap-1 px-4 pt-3 pb-0 border-b border-white/5">
            {[
              { id: 'auction', label: '⚡ Auction', show: true },
              { id: 'teams', label: '🛡️ Teams', show: true },
              { id: 'players', label: '🏏 Players', show: true },
              { id: 'setup', label: '⚙️ Setup', show: !room.auction_started },
            ]
              .filter((t) => t.show)
              .map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-all duration-200 tracking-wide
                    ${activeTab === tab.id
                      ? 'bg-white/8 text-amber-400 border-t border-x border-white/10 -mb-px'
                      : 'text-white/40 hover:text-white/70'
                    }`}
                >
                  {tab.label}
                </button>
              ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-hidden">
            <AnimatePresence mode="wait">
              {activeTab === 'auction' && (
                <motion.div key="auction" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full">
                  <AuctionStage />
                </motion.div>
              )}
              {activeTab === 'teams' && (
                <motion.div key="teams" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full overflow-auto">
                  <TeamGrid />
                </motion.div>
              )}
              {activeTab === 'players' && (
                <motion.div key="players" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full overflow-auto">
                  <PlayerPool />
                </motion.div>
              )}
              {activeTab === 'setup' && !room.auction_started && (
                <motion.div key="setup" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full overflow-auto">
                  <SetupScreen />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right sidebar - activity feed + online users */}
        <RoomSidebar />
      </div>
    </div>
  );
}
