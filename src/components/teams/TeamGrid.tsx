'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore, selectTeamPlayers } from '@/lib/store';
import { formatCrores, colorWithOpacity, getPlayerRoleIcon } from '@/lib/utils';
import type { Team } from '@/types';

export function TeamGrid() {
  const { teams } = useRoomStore();
  const [expandedTeam, setExpandedTeam] = useState<string | null>(null);

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-lg font-bold text-gold-gradient tracking-wide">Team Purses</h2>
        <p className="text-white/30 text-xs">{teams.length} teams</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-4">
        {teams.map((team, i) => (
          <motion.div
            key={team.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <TeamCard
              team={team}
              isExpanded={expandedTeam === team.id}
              onToggle={() => setExpandedTeam(expandedTeam === team.id ? null : team.id)}
            />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function TeamCard({ team, isExpanded, onToggle }: {
  team: Team;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const { auctionState } = useRoomStore();
  const teamPlayers = useRoomStore(selectTeamPlayers(team.id));
  const isLeading = auctionState?.leading_team_id === team.id;

  const spendPct = team.budget_total > 0
    ? ((team.budget_total - team.budget_remaining) / team.budget_total) * 100
    : 0;

  const isLowBudget = team.budget_remaining < team.budget_total * 0.15;

  return (
    <div
      className={`rounded-2xl overflow-hidden transition-all duration-300 cursor-pointer
        ${isLeading ? 'leading-team-card' : ''}`}
      style={{
        background: `linear-gradient(135deg, ${colorWithOpacity(team.primary_color, 0.12)}, ${colorWithOpacity(team.secondary_color, 0.06)})`,
        border: `1px solid ${isLeading ? colorWithOpacity(team.primary_color, 0.5) : colorWithOpacity(team.primary_color, 0.2)}`,
        '--team-color': colorWithOpacity(team.primary_color, 0.5),
      } as React.CSSProperties}
      onClick={onToggle}
    >
      {/* Card header */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center gap-3 mb-3">
          {/* Team badge */}
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center font-display font-black text-base flex-shrink-0 shadow-lg"
            style={{
              background: `linear-gradient(135deg, ${team.primary_color}, ${team.secondary_color})`,
              color: '#fff',
              boxShadow: isLeading ? `0 4px 20px ${colorWithOpacity(team.primary_color, 0.5)}` : undefined,
            }}
          >
            {team.short_code}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold text-white truncate text-sm">
                {team.name}
              </h3>
              {isLeading && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider flex-shrink-0 animate-pulse"
                  style={{ background: colorWithOpacity(team.primary_color, 0.3), color: team.primary_color }}>
                  LEADING
                </span>
              )}
              {isLowBudget && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider flex-shrink-0
                                 bg-red-500/20 text-red-400">
                  LOW
                </span>
              )}
            </div>
            {team.manager && (
              <p className="text-white/30 text-xs truncate">{team.manager}</p>
            )}
          </div>

          <div className="text-right flex-shrink-0">
            <p className="font-display font-bold text-lg leading-none"
              style={{ color: team.primary_color }}>
              {formatCrores(team.budget_remaining)}
            </p>
            <p className="text-white/25 text-[10px]">remaining</p>
          </div>
        </div>

        {/* Budget bar */}
        <div className="h-1 rounded-full bg-white/10 overflow-hidden mb-3">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${spendPct}%`,
              background: `linear-gradient(90deg, ${team.primary_color}, ${team.secondary_color})`,
            }}
          />
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-2 text-center">
          <MiniStat label="Retained" value={team.retained_count} />
          <MiniStat label="Bought" value={team.auction_count} />
          <MiniStat label="Squad" value={team.retained_count + team.auction_count} />
          <MiniStat label="Spent" value={formatCrores(team.retained_spend + team.auction_spend)} />
        </div>
      </div>

      {/* Expanded roster */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border-t px-4 py-3" style={{ borderColor: colorWithOpacity(team.primary_color, 0.15) }}>
              {teamPlayers.length === 0 ? (
                <p className="text-white/20 text-xs text-center py-2">No players yet</p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {teamPlayers.map((p) => (
                    <div key={p.id} className="flex items-center gap-2 text-xs">
                      <span className="text-sm">{getPlayerRoleIcon(p.role)}</span>
                      <div className="flex-1 min-w-0">
                        <span className="text-white/70 truncate block">{p.full_name}</span>
                        <span className="text-white/30 text-[10px]">{p.country} · {p.role}</span>
                      </div>
                      <span className={`font-mono font-bold flex-shrink-0 ${p.status === 'retained' ? 'text-purple-400' : 'text-amber-400'}`}>
                        {formatCrores(p.sold_price ?? p.retained_price ?? 0)}
                      </span>
                      {p.status === 'retained' && (
                        <span className="text-[9px] text-purple-400/60 flex-shrink-0">R</span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Spend breakdown */}
              <div className="grid grid-cols-3 gap-2 mt-3 pt-3" style={{ borderTop: `1px solid ${colorWithOpacity(team.primary_color, 0.1)}` }}>
                <SpendRow label="Retained" value={team.retained_spend} color="purple" />
                <SpendRow label="Auction" value={team.auction_spend} color="amber" />
                <SpendRow label="Total" value={team.retained_spend + team.auction_spend} color="white" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="font-mono font-bold text-sm text-white/80">{value}</p>
      <p className="text-[10px] text-white/25 uppercase tracking-wide">{label}</p>
    </div>
  );
}

function SpendRow({ label, value, color }: { label: string; value: number; color: string }) {
  const colors = { purple: 'text-purple-400', amber: 'text-amber-400', white: 'text-white/80' };
  return (
    <div className="text-center">
      <p className={`font-mono font-bold text-xs ${colors[color as keyof typeof colors]}`}>
        {formatCrores(value)}
      </p>
      <p className="text-[10px] text-white/25 uppercase tracking-wide">{label}</p>
    </div>
  );
}
