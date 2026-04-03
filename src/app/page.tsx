'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase/client';
import { generateRoomCode, generateParticipantId } from '@/lib/utils';
import { toast } from 'sonner';

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<'home' | 'create' | 'join'>('home');
  const [roomName, setRoomName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joinName, setJoinName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleCreateRoom = async () => {
    if (!roomName.trim() || !displayName.trim()) {
      toast.error('Enter room name and your name');
      return;
    }
    setIsLoading(true);
    try {
      const code = generateRoomCode();
      const participantId = generateParticipantId();

      const { data: room, error } = await supabase
        .from('rooms')
        .insert({
          code,
          name: roomName.trim(),
          host_id: participantId,
          control_mode: 'equal',
          budget_per_team: 100,
          timer_seconds: 60,
          roster_limit: 25,
          team_count: 8,
          bid_increments: [1, 2, 5],
        })
        .select()
        .single();

      if (error || !room) throw error;

      // Seed default teams
      await supabase.rpc('seed_default_teams', {
        p_room_id: room.id,
        p_budget: 100,
      });

      // Add host as member
      await supabase.from('room_members').insert({
        room_id: room.id,
        participant_id: participantId,
        display_name: displayName.trim(),
        is_host: true,
        is_online: true,
      });

      // Log activity
      await supabase.from('activity_log').insert({
        room_id: room.id,
        event_type: 'room_created',
        message: `${displayName.trim()} created the auction room`,
        participant_id: participantId,
      });

      // Store identity in sessionStorage
      sessionStorage.setItem(`psl_identity_${code}`, JSON.stringify({
        id: participantId,
        display_name: displayName.trim(),
      }));

      router.push(`/room/${code}`);
    } catch (e) {
      console.error(e);
      toast.error('Failed to create room. Check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!joinCode.trim() || !joinName.trim()) {
      toast.error('Enter room code and your name');
      return;
    }
    setIsLoading(true);
    try {
      const code = joinCode.trim().toUpperCase();
      const { data: room, error } = await supabase
        .from('rooms')
        .select('*')
        .eq('code', code)
        .single();

      if (error || !room) {
        toast.error('Room not found. Check the code.');
        return;
      }

      if (room.is_locked) {
        toast.error('This room is locked by the host.');
        return;
      }

      const participantId = generateParticipantId();

      await supabase.from('room_members').upsert({
        room_id: room.id,
        participant_id: participantId,
        display_name: joinName.trim(),
        is_host: false,
        is_online: true,
      }, { onConflict: 'room_id,participant_id' });

      await supabase.from('activity_log').insert({
        room_id: room.id,
        event_type: 'member_joined',
        message: `${joinName.trim()} joined the auction room`,
        participant_id: participantId,
      });

      sessionStorage.setItem(`psl_identity_${code}`, JSON.stringify({
        id: participantId,
        display_name: joinName.trim(),
      }));

      router.push(`/room/${code}`);
    } catch (e) {
      console.error(e);
      toast.error('Failed to join room.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen auction-stage-bg flex flex-col items-center justify-center px-4 relative overflow-hidden">
      {/* Background effects */}
      <div className="stadium-lights" />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-yellow-500/5 blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-emerald-500/5 blur-[80px]" />
        <div className="absolute bottom-0 right-0 w-64 h-64 rounded-full bg-orange-500/5 blur-[80px]" />
      </div>

      {/* Cricket field lines decoration */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03]" style={{
        backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 60px, rgba(199,154,59,1) 60px, rgba(199,154,59,1) 61px)',
      }} />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-lg"
      >
        {/* Header */}
        <div className="text-center mb-12">
          {/* Trophy icon */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            className="w-20 h-20 mx-auto mb-6 rounded-full glass-gold flex items-center justify-center glow-gold"
          >
            <span className="text-4xl">🏆</span>
          </motion.div>

          <h1 className="font-display text-4xl md:text-5xl font-bold text-gold-gradient mb-3 tracking-wide">
            PSL 11
          </h1>
          <h2 className="font-display text-xl md:text-2xl text-white/80 mb-4 tracking-widest uppercase">
            Friends Auction Room
          </h2>
          <p className="text-white/40 text-sm tracking-wide">
            Live multiplayer cricket auction — bid, win, build your squad
          </p>
        </div>

        {/* Panel */}
        <AnimatePresence mode="wait">
          {mode === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.3 }}
              className="glass rounded-2xl p-8 space-y-4 shine-border"
            >
              <button
                onClick={() => setMode('create')}
                className="w-full py-4 px-6 rounded-xl font-display font-semibold text-lg tracking-wider
                           bg-gradient-to-r from-yellow-600 to-amber-500 text-black
                           hover:from-yellow-500 hover:to-amber-400
                           transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]
                           shadow-lg shadow-amber-900/30"
              >
                ⚡ Create Auction Room
              </button>
              <button
                onClick={() => setMode('join')}
                className="w-full py-4 px-6 rounded-xl font-display font-semibold text-lg tracking-wider
                           glass border border-white/10 text-white/90
                           hover:border-amber-500/40 hover:bg-amber-500/5
                           transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
              >
                🔗 Join with Room Code
              </button>

              <div className="pt-4 border-t border-white/5">
                <p className="text-center text-white/30 text-xs tracking-widest uppercase">
                  Real-time · Multiplayer · Live Bidding
                </p>
              </div>
            </motion.div>
          )}

          {mode === 'create' && (
            <motion.div
              key="create"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="glass rounded-2xl p-8 space-y-5"
            >
              <div className="flex items-center gap-3 mb-2">
                <button onClick={() => setMode('home')} className="text-white/40 hover:text-white/80 transition-colors text-xl">←</button>
                <h3 className="font-display text-lg font-semibold text-gold-gradient">Create Room</h3>
              </div>

              <div className="space-y-1">
                <label className="text-white/50 text-xs tracking-widest uppercase font-medium">Room Name</label>
                <input
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="e.g. PSL Draft 2025"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white
                             placeholder-white/20 focus:outline-none focus:border-amber-500/50 focus:bg-white/8
                             transition-all duration-200"
                  onKeyDown={(e) => e.key === 'Enter' && handleCreateRoom()}
                />
              </div>

              <div className="space-y-1">
                <label className="text-white/50 text-xs tracking-widest uppercase font-medium">Your Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your display name"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white
                             placeholder-white/20 focus:outline-none focus:border-amber-500/50 focus:bg-white/8
                             transition-all duration-200"
                  onKeyDown={(e) => e.key === 'Enter' && handleCreateRoom()}
                />
              </div>

              <button
                onClick={handleCreateRoom}
                disabled={isLoading}
                className="w-full py-4 px-6 rounded-xl font-display font-semibold text-lg tracking-wider
                           bg-gradient-to-r from-yellow-600 to-amber-500 text-black
                           hover:from-yellow-500 hover:to-amber-400 disabled:opacity-50 disabled:cursor-not-allowed
                           transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="30 70" />
                    </svg>
                    Creating...
                  </span>
                ) : '🏏 Create Room & Start'}
              </button>
            </motion.div>
          )}

          {mode === 'join' && (
            <motion.div
              key="join"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="glass rounded-2xl p-8 space-y-5"
            >
              <div className="flex items-center gap-3 mb-2">
                <button onClick={() => setMode('home')} className="text-white/40 hover:text-white/80 transition-colors text-xl">←</button>
                <h3 className="font-display text-lg font-semibold text-gold-gradient">Join Room</h3>
              </div>

              <div className="space-y-1">
                <label className="text-white/50 text-xs tracking-widest uppercase font-medium">Room Code</label>
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="e.g. AB3X7K"
                  maxLength={6}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white
                             font-mono text-center text-xl tracking-[0.5em] uppercase
                             placeholder-white/20 placeholder:tracking-normal placeholder:text-base
                             focus:outline-none focus:border-amber-500/50
                             transition-all duration-200"
                />
              </div>

              <div className="space-y-1">
                <label className="text-white/50 text-xs tracking-widest uppercase font-medium">Your Name</label>
                <input
                  type="text"
                  value={joinName}
                  onChange={(e) => setJoinName(e.target.value)}
                  placeholder="Your display name"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white
                             placeholder-white/20 focus:outline-none focus:border-amber-500/50
                             transition-all duration-200"
                  onKeyDown={(e) => e.key === 'Enter' && handleJoinRoom()}
                />
              </div>

              <button
                onClick={handleJoinRoom}
                disabled={isLoading}
                className="w-full py-4 px-6 rounded-xl font-display font-semibold text-lg tracking-wider
                           glass border border-amber-500/30 text-amber-400
                           hover:bg-amber-500/10 disabled:opacity-50 disabled:cursor-not-allowed
                           transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="30 70" />
                    </svg>
                    Joining...
                  </span>
                ) : '🚀 Join Auction Room'}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer */}
        <p className="text-center text-white/20 text-xs mt-8 tracking-wide">
          Share the room link with friends — they join instantly, no account needed
        </p>
      </motion.div>
    </div>
  );
}
