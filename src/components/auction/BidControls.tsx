'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useRoomStore, selectCurrentPlayer, selectLeadingTeam } from '@/lib/store';
import { useAuctionActions } from '@/lib/hooks/useAuctionActions';
import { useAuctionTimer } from '@/lib/hooks/useTimer';
import { formatCrores, colorWithOpacity } from '@/lib/utils';
import { toast } from 'sonner';

export function BidControls() {
  const { room, teams, auctionState } = useRoomStore();
  const currentPlayer = useRoomStore(selectCurrentPlayer);
  const leadingTeam = useRoomStore(selectLeadingTeam);
  const { placeBid, closeBidSold, closeBidUnsold, nominateRandom } = useAuctionActions();
  const { startTimer, pauseTimer, resumeTimer, resetTimer, extendTimer, isRunning } = useAuctionTimer(room?.id ?? null);
  const [biddingTeamId, setBiddingTeamId] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);

  const isActive = auctionState?.state === 'bidding';
  const isSoldState = auctionState?.state === 'sold' || auctionState?.state === 'unsold';
  const increments = room?.bid_increments ?? [1, 2, 5];
  const currentBid = auctionState?.current_bid ?? 0;

  const handleBid = async (teamId: string, increment: number) => {
    if (!isActive) return;
    const team = teams.find(t => t.id === teamId);
    const newBid = currentBid + increment;
    if (team && team.budget_remaining < newBid) {
      toast.error(`${team.name} can't afford ${formatCrores(newBid)}`);
      return;
    }
    setBiddingTeamId(teamId);
    try {
      await placeBid(teamId, newBid);
    } finally {
      setBiddingTeamId(null);
    }
  };

  const handleCloseSold = async () => {
    if (!auctionState?.leading_team_id) {
      toast.error('No bid to close — use Unsold instead');
      return;
    }
    setIsClosing(true);
    try {
      await closeBidSold();
    } finally {
      setIsClosing(false);
    }
  };

  const handleCloseUnsold = async () => {
    setIsClosing(true);
    try {
      await closeBidUnsold();
    } finally {
      setIsClosing(false);
    }
  };

  // After sold/unsold, show nominate next
  if (isSoldState) {
    return (
      <div className="flex items-center justify-center gap-4 flex-wrap">
        <button
          onClick={nominateRandom}
          className="px-6 py-3 rounded-xl glass border border-white/10 text-white/80 hover:border-amber-500/40 
                     hover:text-amber-400 transition-all font-medium text-sm"
        >
          🎲 Nominate Random
        </button>
        <button
          onClick={() => useRoomStore.getState().setActiveTab('players')}
          className="px-6 py-3 rounded-xl glass border border-white/10 text-white/80 hover:border-blue-500/40 
                     hover:text-blue-400 transition-all font-medium text-sm"
        >
          📋 Pick from Pool
        </button>
      </div>
    );
  }

  if (!isActive || !currentPlayer) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Team bid rows */}
      <div className="grid grid-cols-1 gap-2 max-h-52 overflow-y-auto pr-1">
        {teams.map((team) => {
          const isLeading = team.id === leadingTeam?.id;
          const canAfford = team.budget_remaining >= currentBid + Math.min(...increments);
          const isThisBidding = biddingTeamId === team.id;

          return (
            <motion.div
              key={team.id}
              layout
              className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-300
                ${isLeading ? 'leading-team-card' : ''}
                ${!canAfford ? 'opacity-40' : ''}`}
              style={{
                background: isLeading
                  ? colorWithOpacity(team.primary_color, 0.12)
                  : 'rgba(255,255,255,0.03)',
                border: `1px solid ${isLeading ? colorWithOpacity(team.primary_color, 0.4) : 'rgba(255,255,255,0.08)'}`,
                '--team-color': colorWithOpacity(team.primary_color, 0.5),
              } as React.CSSProperties}
            >
              {/* Team badge */}
              <div className="w-8 h-8 rounded-full flex items-center justify-center font-display font-bold text-xs flex-shrink-0"
                style={{ background: team.primary_color, color: team.secondary_color }}>
                {team.short_code}
              </div>

              {/* Team info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-white/80 truncate">{team.name}</p>
                  {isLeading && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider flex-shrink-0"
                      style={{ background: colorWithOpacity(team.primary_color, 0.3), color: team.primary_color }}>
                      LEADING
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-white/30 font-mono">
                  {formatCrores(team.budget_remaining)} remaining
                </p>
              </div>

              {/* Bid buttons */}
              <div className="flex items-center gap-1 flex-shrink-0">
                {increments.map((inc) => {
                  const bidAmount = currentBid + inc;
                  const canBid = canAfford && team.budget_remaining >= bidAmount;
                  return (
                    <button
                      key={inc}
                      onClick={() => canBid && handleBid(team.id, inc)}
                      disabled={!canBid || isThisBidding}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold font-mono transition-all duration-150
                        ${canBid
                          ? 'hover:scale-105 active:scale-95 cursor-pointer'
                          : 'opacity-30 cursor-not-allowed'
                        }`}
                      style={canBid ? {
                        background: colorWithOpacity(team.primary_color, 0.2),
                        border: `1px solid ${colorWithOpacity(team.primary_color, 0.4)}`,
                        color: team.primary_color,
                      } : {
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        color: 'rgba(255,255,255,0.2)',
                      }}
                    >
                      +{inc}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Timer + Close controls */}
      <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-white/8">
        {/* Timer controls */}
        <div className="flex items-center gap-1">
          {isRunning ? (
            <ControlBtn onClick={pauseTimer} icon="⏸" label="Pause" />
          ) : (
            <ControlBtn onClick={resumeTimer} icon="▶" label="Resume" color="emerald" />
          )}
          <ControlBtn onClick={() => resetTimer()} icon="↺" label="Reset" />
          <ControlBtn onClick={() => extendTimer(30)} icon="+30s" label="Extend" />
        </div>

        <div className="flex-1" />

        {/* Close bid */}
        <button
          onClick={handleCloseUnsold}
          disabled={isClosing}
          className="px-4 py-2 rounded-lg text-sm font-medium
                     glass border border-white/10 text-white/50 hover:text-white/80 hover:border-white/20
                     transition-all duration-150 disabled:opacity-50"
        >
          ✗ Unsold
        </button>
        <button
          onClick={handleCloseSold}
          disabled={isClosing || !auctionState?.leading_team_id}
          className="px-5 py-2 rounded-lg text-sm font-bold tracking-wide
                     bg-gradient-to-r from-emerald-700 to-emerald-600 text-white
                     hover:from-emerald-600 hover:to-emerald-500
                     disabled:opacity-40 disabled:cursor-not-allowed
                     transition-all duration-150 hover:scale-[1.02] active:scale-[0.98]
                     shadow-lg shadow-emerald-900/30"
        >
          {isClosing ? '...' : '🔨 SOLD'}
        </button>
      </div>
    </div>
  );
}

function ControlBtn({ onClick, icon, label, color }: {
  onClick: () => void;
  icon: string;
  label: string;
  color?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`px-2.5 py-1.5 rounded-lg text-xs font-mono glass border border-white/10 transition-all hover:scale-105 active:scale-95
        ${color === 'emerald' ? 'text-emerald-400 hover:border-emerald-500/40' : 'text-white/50 hover:text-white/80 hover:border-white/20'}`}
    >
      {icon}
    </button>
  );
}
