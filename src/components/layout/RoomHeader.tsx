'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore, selectOnlineMembers } from '@/lib/store';
import { getRoomUrl, formatCrores } from '@/lib/utils';
import { toast } from 'sonner';

export function RoomHeader() {
  const { room, teams, players, participant } = useRoomStore();
  const onlineMembers = useRoomStore(selectOnlineMembers);
  const [showShare, setShowShare] = useState(false);

  if (!room) return null;

  const availableCount = players.filter((p) => p.status === 'available').length;
  const soldCount = players.filter((p) => p.status === 'sold').length;
  const roomUrl = getRoomUrl(room.code);

  const copyLink = () => {
    navigator.clipboard.writeText(roomUrl);
    toast.success('Room link copied!');
    setShowShare(false);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(room.code);
    toast.success('Room code copied!');
  };

  return (
    <header className="glass-dark border-b border-white/8 px-4 py-3 flex items-center justify-between gap-4 relative z-50">
      {/* Left: branding + room name */}
      <div className="flex items-center gap-4 min-w-0">
        <div className="w-9 h-9 rounded-lg glass-gold flex items-center justify-center flex-shrink-0">
          <span className="text-lg">🏆</span>
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-sm font-bold text-gold-gradient truncate leading-none mb-0.5">
            {room.name}
          </h1>
          <div className="flex items-center gap-2">
            <button
              onClick={copyCode}
              className="font-mono text-xs text-white/40 hover:text-amber-400 transition-colors tracking-widest"
              title="Click to copy code"
            >
              {room.code}
            </button>
            <span className="text-white/20 text-xs">·</span>
            <span className={`text-xs font-medium px-1.5 py-0.5 rounded-md ${
              room.auction_started
                ? room.auction_ended
                  ? 'text-red-400 bg-red-500/10'
                  : 'text-emerald-400 bg-emerald-500/10'
                : 'text-amber-400 bg-amber-500/10'
            }`}>
              {room.auction_ended ? 'ENDED' : room.auction_started ? 'LIVE' : 'SETUP'}
            </span>
          </div>
        </div>
      </div>

      {/* Center: quick stats */}
      <div className="hidden md:flex items-center gap-4 text-xs">
        <Stat label="Teams" value={teams.length} color="amber" />
        <Stat label="Available" value={availableCount} color="blue" />
        <Stat label="Sold" value={soldCount} color="green" />
        <Stat label="Budget" value={`${formatCrores(room.budget_per_team)}`} color="gold" />
      </div>

      {/* Right: online users + share */}
      <div className="flex items-center gap-3 flex-shrink-0">
        {/* Online indicators */}
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-white/50 text-xs">{onlineMembers.length} online</span>
        </div>

        {/* Share button */}
        <div className="relative">
          <button
            onClick={() => setShowShare(!showShare)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass border border-white/10
                       text-white/70 hover:text-amber-400 hover:border-amber-500/30 transition-all text-xs font-medium"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
            Share
          </button>

          <AnimatePresence>
            {showShare && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                className="absolute right-0 top-full mt-2 w-72 glass-dark rounded-xl p-4 border border-white/10 shadow-2xl z-50"
              >
                <p className="text-white/50 text-xs mb-3 uppercase tracking-widest">Share Room</p>
                <div className="bg-white/5 rounded-lg px-3 py-2 mb-3 font-mono text-xs text-white/70 break-all leading-relaxed">
                  {roomUrl}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={copyLink}
                    className="flex-1 py-2 rounded-lg bg-amber-600/20 border border-amber-500/30 text-amber-400 text-xs font-medium hover:bg-amber-600/30 transition-colors"
                  >
                    Copy Link
                  </button>
                  <button
                    onClick={copyCode}
                    className="flex-1 py-2 rounded-lg glass border border-white/10 text-white/60 text-xs font-medium hover:border-white/20 transition-colors"
                  >
                    Copy Code: {room.code}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Current user */}
        {participant && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg glass border border-white/8">
            <div className="w-5 h-5 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
              <span className="text-xs font-bold text-amber-400">
                {participant.display_name[0].toUpperCase()}
              </span>
            </div>
            <span className="text-white/70 text-xs hidden sm:block">{participant.display_name}</span>
          </div>
        )}
      </div>
    </header>
  );
}

function Stat({ label, value, color }: { label: string; value: string | number; color: string }) {
  const colors = {
    amber: 'text-amber-400',
    blue: 'text-blue-400',
    green: 'text-emerald-400',
    gold: 'text-yellow-400',
  };
  return (
    <div className="text-center">
      <div className={`font-mono font-bold text-sm ${colors[color as keyof typeof colors] ?? 'text-white'}`}>
        {value}
      </div>
      <div className="text-white/30 text-[10px] uppercase tracking-wide">{label}</div>
    </div>
  );
}
