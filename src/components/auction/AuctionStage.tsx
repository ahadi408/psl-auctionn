'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore, selectCurrentPlayer, selectLeadingTeam } from '@/lib/store';
import { useAuctionActions } from '@/lib/hooks/useAuctionActions';
import { useAuctionTimer } from '@/lib/hooks/useTimer';
import { formatCrores, getPlayerRoleColor, getPlayerRoleIcon, getCountryFlag, getTimerColor, colorWithOpacity } from '@/lib/utils';
import { BidControls } from './BidControls';
import { PlayerNominator } from './PlayerNominator';

export function AuctionStage() {
  const { room, auctionState } = useRoomStore();
  const currentPlayer = useRoomStore(selectCurrentPlayer);
  const leadingTeam = useRoomStore(selectLeadingTeam);
  const { startAuction } = useAuctionActions();
  const { displaySeconds, isRunning, duration } = useAuctionTimer(room?.id ?? null);
  const [prevBid, setPrevBid] = useState(0);
  const [bidFlash, setBidFlash] = useState(false);
  const bidRef = useRef(0);

  // Detect bid change
  useEffect(() => {
    const cur = auctionState?.current_bid ?? 0;
    if (cur > bidRef.current) {
      bidRef.current = cur;
      setBidFlash(true);
      setTimeout(() => setBidFlash(false), 600);
    }
  }, [auctionState?.current_bid]);

  const timerPct = duration > 0 ? displaySeconds / duration : 1;
  const timerColor = getTimerColor(displaySeconds, duration);
  const isCritical = displaySeconds <= 10 && isRunning;

  if (!room) return null;

  // Pre-auction state
  if (!room.auction_started) {
    return (
      <div className="h-full flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-lg"
        >
          <div className="w-24 h-24 mx-auto mb-6 rounded-full glass-gold flex items-center justify-center glow-gold animate-[glowPulse_3s_ease-in-out_infinite]">
            <span className="text-5xl">🏏</span>
          </div>
          <h2 className="font-display text-3xl font-bold text-gold-gradient mb-3">
            Auction Room Ready
          </h2>
          <p className="text-white/40 mb-8 text-sm leading-relaxed">
            Set up your teams, import players, manage retentions, then start the live auction.
            All participants will be able to bid simultaneously.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={startAuction}
              className="px-8 py-4 rounded-xl font-display font-bold text-lg tracking-wider
                         bg-gradient-to-r from-yellow-600 to-amber-500 text-black
                         hover:from-yellow-500 hover:to-amber-400
                         transition-all duration-200 hover:scale-[1.03] active:scale-[0.97]
                         shadow-xl shadow-amber-900/40"
            >
              ⚡ Start Auction
            </button>
          </div>
          <p className="text-white/20 text-xs mt-4">Switch to Setup tab to configure players & settings</p>
        </motion.div>
      </div>
    );
  }

  // Waiting for nomination
  if (!currentPlayer || auctionState?.state === 'waiting') {
    return (
      <div className="h-full flex flex-col overflow-auto">
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full glass flex items-center justify-center border border-white/10">
              <span className="text-3xl">🎯</span>
            </div>
            <h3 className="font-display text-xl text-white/70 mb-2">Waiting for Next Player</h3>
            <p className="text-white/30 text-sm">Nominate a player to start bidding</p>
          </div>
        </div>
        <div className="p-4 border-t border-white/8">
          <PlayerNominator />
        </div>
      </div>
    );
  }

  const isSold = auctionState?.state === 'sold';
  const isUnsold = auctionState?.state === 'unsold';
  const roleColor = getPlayerRoleColor(currentPlayer.role);

  return (
    <div className="h-full flex flex-col overflow-auto">
      {/* Stage area */}
      <div className="relative flex-1 flex flex-col items-center justify-center px-4 py-6 min-h-[400px]"
        style={{
          background: leadingTeam
            ? `radial-gradient(ellipse 70% 50% at 50% 0%, ${colorWithOpacity(leadingTeam.primary_color, 0.08)} 0%, transparent 70%)`
            : undefined
        }}
      >
        {/* Sold/Unsold overlay */}
        <AnimatePresence>
          {(isSold || isUnsold) && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none"
              style={{ background: 'rgba(0,0,0,0.6)' }}
            >
              {isSold && leadingTeam ? (
                <div className="sold-banner text-center">
                  <div className="inline-block px-8 py-5 rounded-2xl border-2 glass"
                    style={{
                      borderColor: leadingTeam.primary_color,
                      background: colorWithOpacity(leadingTeam.primary_color, 0.15),
                      boxShadow: `0 0 60px ${colorWithOpacity(leadingTeam.primary_color, 0.4)}`
                    }}>
                    <div className="text-5xl font-display font-black tracking-widest mb-1"
                      style={{ color: leadingTeam.primary_color }}>
                      SOLD
                    </div>
                    <div className="text-white text-xl font-bold mb-0.5">{currentPlayer.full_name}</div>
                    <div className="text-2xl font-display font-bold" style={{ color: leadingTeam.primary_color }}>
                      {formatCrores(auctionState?.current_bid ?? 0)}
                    </div>
                    <div className="text-white/60 text-sm mt-1">→ {leadingTeam.name}</div>
                  </div>
                </div>
              ) : (
                <div className="sold-banner text-center">
                  <div className="inline-block px-8 py-5 rounded-2xl border-2 border-white/20 glass">
                    <div className="text-5xl font-display font-black tracking-widest text-white/40 mb-1">UNSOLD</div>
                    <div className="text-white/60">{currentPlayer.full_name}</div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Player card */}
        <motion.div
          key={currentPlayer.id}
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="w-full max-w-xl"
        >
          {/* Player identity */}
          <div className="glass rounded-2xl overflow-hidden mb-4 shine-border"
            style={{ borderColor: colorWithOpacity(roleColor, 0.2) }}>
            <div className="px-6 py-5">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg">{getCountryFlag(currentPlayer.country)}</span>
                    <span className="text-white/40 text-sm">{currentPlayer.country}</span>
                    {currentPlayer.serial_number && (
                      <span className="text-white/20 text-xs font-mono">#{currentPlayer.serial_number}</span>
                    )}
                  </div>
                  <h2 className="font-display text-2xl md:text-3xl font-bold text-white tracking-wide leading-tight">
                    {currentPlayer.full_name}
                  </h2>
                </div>
                {/* Role badge */}
                <div className="flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium"
                  style={{ background: colorWithOpacity(roleColor, 0.15), color: roleColor, border: `1px solid ${colorWithOpacity(roleColor, 0.3)}` }}>
                  {getPlayerRoleIcon(currentPlayer.role)} {currentPlayer.role}
                </div>
              </div>

              {/* Stats pills */}
              <div className="flex flex-wrap gap-2">
                {currentPlayer.batting_style && (
                  <StatPill icon="🏏" label={currentPlayer.batting_style} />
                )}
                {currentPlayer.bowling_style && currentPlayer.bowling_style !== '-' && (
                  <StatPill icon="⚡" label={currentPlayer.bowling_style} />
                )}
                <StatPill icon="💰" label={`Base: ${formatCrores(currentPlayer.base_price)}`} highlight />
              </div>
            </div>
          </div>

          {/* Bid panel */}
          <div className={`glass rounded-2xl p-5 mb-4 transition-all duration-300 ${bidFlash ? 'glow-gold' : ''}`}
            style={{
              border: `1px solid ${leadingTeam ? colorWithOpacity(leadingTeam.primary_color, 0.3) : 'rgba(255,255,255,0.08)'}`
            }}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-white/30 text-xs uppercase tracking-widest mb-1">Current Bid</p>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={auctionState?.current_bid}
                    initial={{ y: -10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="font-display text-3xl md:text-4xl font-black text-gold-gradient"
                  >
                    {formatCrores(auctionState?.current_bid ?? currentPlayer.base_price)}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="text-right">
                <p className="text-white/30 text-xs uppercase tracking-widest mb-1">Leading</p>
                {leadingTeam ? (
                  <div className="flex items-center gap-2 justify-end">
                    <span className="font-bold text-sm" style={{ color: leadingTeam.primary_color }}>
                      {leadingTeam.name}
                    </span>
                    <div className="w-8 h-8 rounded-full flex items-center justify-center font-display font-bold text-xs"
                      style={{ background: leadingTeam.primary_color, color: leadingTeam.secondary_color }}>
                      {leadingTeam.short_code}
                    </div>
                  </div>
                ) : (
                  <span className="text-white/20 text-sm">No bids yet</span>
                )}
              </div>
            </div>

            {/* Timer */}
            <div className="mt-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-white/30 text-[10px] uppercase tracking-widest">Timer</span>
                <span className={`font-mono text-lg font-bold ${isCritical ? 'timer-critical' : ''}`}
                  style={{ color: timerColor }}>
                  {displaySeconds}s
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full rounded-full transition-colors duration-300"
                  style={{
                    width: `${timerPct * 100}%`,
                    background: timerColor,
                  }}
                  animate={{ width: `${timerPct * 100}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
            </div>

            {auctionState?.bid_count !== undefined && auctionState.bid_count > 0 && (
              <p className="text-white/20 text-xs mt-2 text-right">
                {auctionState.bid_count} bid{auctionState.bid_count !== 1 ? 's' : ''} placed
              </p>
            )}
          </div>
        </motion.div>
      </div>

      {/* Bid controls */}
      <div className="border-t border-white/8 p-4">
        <BidControls />
      </div>
    </div>
  );
}

function StatPill({ icon, label, highlight }: { icon: string; label: string; highlight?: boolean }) {
  return (
    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs
      ${highlight ? 'bg-amber-500/15 border border-amber-500/30 text-amber-400' : 'bg-white/5 border border-white/10 text-white/50'}`}>
      <span>{icon}</span>
      <span className="font-medium">{label}</span>
    </div>
  );
}
