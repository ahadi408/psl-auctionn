'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useRoomStore } from '@/lib/store';
import { useAuctionActions } from '@/lib/hooks/useAuctionActions';
import { formatCrores, getPlayerRoleColor, getPlayerRoleIcon, getCountryFlag, colorWithOpacity } from '@/lib/utils';
import type { Player, PlayerStatus, PlayerRole } from '@/types';
import { exportToCSV } from '@/lib/utils';

const STATUS_COLORS: Record<PlayerStatus, string> = {
  available: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  retained: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
  sold: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  unsold: 'text-red-400/70 bg-red-500/10 border-red-500/20',
};

export function PlayerPool() {
  const { players, teams, room } = useRoomStore();
  const { nominatePlayer } = useAuctionActions();
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<PlayerStatus | 'all'>('all');
  const [filterRole, setFilterRole] = useState<PlayerRole | 'all'>('all');
  const [filterCountry, setFilterCountry] = useState('all');
  const [nominating, setNominating] = useState<string | null>(null);

  const countries = useMemo(() => {
    const set = new Set(players.map((p) => p.country));
    return Array.from(set).sort();
  }, [players]);

  const filtered = useMemo(() => {
    return players.filter((p) => {
      if (filterStatus !== 'all' && p.status !== filterStatus) return false;
      if (filterRole !== 'all' && p.role !== filterRole) return false;
      if (filterCountry !== 'all' && p.country !== filterCountry) return false;
      if (search) {
        const q = search.toLowerCase();
        return p.full_name.toLowerCase().includes(q) || p.country.toLowerCase().includes(q) || p.role.toLowerCase().includes(q);
      }
      return true;
    });
  }, [players, search, filterStatus, filterRole, filterCountry]);

  const handleNominate = async (id: string) => {
    setNominating(id);
    try {
      await nominatePlayer(id);
    } finally {
      setNominating(null);
    }
  };

  const handleExport = () => {
    const data = players.map((p) => {
      const team = teams.find((t) => t.id === p.assigned_team_id);
      return {
        serial: p.serial_number,
        name: p.full_name,
        country: p.country,
        role: p.role,
        batting_style: p.batting_style,
        bowling_style: p.bowling_style,
        base_price: p.base_price,
        status: p.status,
        team: team?.name ?? '',
        sold_price: p.sold_price,
        retained_price: p.retained_price,
      };
    });
    exportToCSV(data as Record<string, unknown>[], 'psl_players.csv');
  };

  // Summary counts
  const counts = {
    available: players.filter((p) => p.status === 'available').length,
    retained: players.filter((p) => p.status === 'retained').length,
    sold: players.filter((p) => p.status === 'sold').length,
    unsold: players.filter((p) => p.status === 'unsold').length,
  };

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-gold-gradient">Player Pool</h2>
          <p className="text-white/30 text-xs mt-0.5">{players.length} total</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Status badges */}
          {(Object.entries(counts) as [PlayerStatus, number][]).map(([s, c]) => (
            <button
              key={s}
              onClick={() => setFilterStatus(filterStatus === s ? 'all' : s)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-all
                ${filterStatus === s ? STATUS_COLORS[s] : 'border-white/10 text-white/30 hover:text-white/60'}`}
            >
              {s} ({c})
            </button>
          ))}
          <button onClick={handleExport}
            className="px-3 py-1 rounded-full text-xs border border-white/10 text-white/30 hover:text-white/60 transition-all">
            📥 Export
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <div className="flex-1 min-w-40 relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search players..."
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-white
                       placeholder-white/20 focus:outline-none focus:border-amber-500/30 transition-all"
          />
        </div>
        <select value={filterRole} onChange={(e) => setFilterRole(e.target.value as PlayerRole | 'all')}
          className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white/70 focus:outline-none focus:border-amber-500/30">
          <option value="all">All Roles</option>
          <option value="Batsman">Batsman</option>
          <option value="Bowler">Bowler</option>
          <option value="All-Rounder">All-Rounder</option>
          <option value="Wicket-Keeper">Wicket-Keeper</option>
        </select>
        <select value={filterCountry} onChange={(e) => setFilterCountry(e.target.value)}
          className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white/70 focus:outline-none focus:border-amber-500/30">
          <option value="all">All Countries</option>
          {countries.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Player list */}
      <div className="space-y-1.5">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-white/20 text-sm">
            {players.length === 0
              ? 'No players imported yet. Go to Setup → Import Players.'
              : 'No players match filters'}
          </div>
        ) : (
          filtered.map((player, i) => (
            <PlayerRow
              key={player.id}
              player={player}
              teams={teams}
              auctionStarted={room?.auction_started ?? false}
              onNominate={handleNominate}
              isNominating={nominating === player.id}
              index={i}
            />
          ))
        )}
      </div>
    </div>
  );
}

function PlayerRow({
  player, teams, auctionStarted, onNominate, isNominating, index
}: {
  player: Player;
  teams: ReturnType<typeof useRoomStore>['teams'];
  auctionStarted: boolean;
  onNominate: (id: string) => void;
  isNominating: boolean;
  index: number;
}) {
  const assignedTeam = teams.find((t) => t.id === player.assigned_team_id);
  const roleColor = getPlayerRoleColor(player.role);

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: Math.min(index * 0.02, 0.3) }}
      className="flex items-center gap-3 px-3 py-2.5 rounded-xl
                 glass border border-white/6 hover:border-white/12 hover:bg-white/3
                 transition-all duration-150 group"
    >
      {/* Serial */}
      {player.serial_number && (
        <span className="text-white/20 text-xs font-mono w-5 flex-shrink-0">{player.serial_number}</span>
      )}

      {/* Flag + role */}
      <div className="flex items-center gap-1 flex-shrink-0">
        <span className="text-sm">{getCountryFlag(player.country)}</span>
        <span className="text-sm">{getPlayerRoleIcon(player.role)}</span>
      </div>

      {/* Name + details */}
      <div className="flex-1 min-w-0">
        <p className="text-sm text-white/85 font-medium truncate group-hover:text-white transition-colors">
          {player.full_name}
        </p>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px]" style={{ color: roleColor }}>{player.role}</span>
          <span className="text-white/20 text-[10px]">·</span>
          <span className="text-white/30 text-[11px]">{player.country}</span>
          {player.batting_style && (
            <>
              <span className="text-white/15 text-[10px] hidden sm:inline">·</span>
              <span className="text-white/25 text-[10px] hidden sm:inline truncate max-w-24">{player.batting_style}</span>
            </>
          )}
        </div>
      </div>

      {/* Price */}
      <div className="text-right flex-shrink-0">
        {player.status === 'sold' && (
          <p className="text-emerald-400 font-mono font-bold text-sm">{formatCrores(player.sold_price ?? 0)}</p>
        )}
        {player.status === 'retained' && (
          <p className="text-purple-400 font-mono font-bold text-sm">{formatCrores(player.retained_price ?? 0)}</p>
        )}
        {(player.status === 'available' || player.status === 'unsold') && (
          <p className="text-amber-400/70 font-mono text-sm">{formatCrores(player.base_price)}</p>
        )}
      </div>

      {/* Status / team */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {assignedTeam && (
          <div className="w-6 h-6 rounded-full flex items-center justify-center font-display font-bold text-[9px]"
            style={{ background: assignedTeam.primary_color, color: assignedTeam.secondary_color }}>
            {assignedTeam.short_code}
          </div>
        )}
        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border capitalize
          ${STATUS_COLORS[player.status]}`}>
          {player.status}
        </span>
      </div>

      {/* Nominate button */}
      {auctionStarted && player.status === 'available' && (
        <button
          onClick={() => onNominate(player.id)}
          disabled={isNominating}
          className="px-3 py-1 rounded-lg text-xs font-medium opacity-0 group-hover:opacity-100
                     bg-amber-600/20 border border-amber-500/30 text-amber-400
                     hover:bg-amber-600/30 disabled:opacity-50 transition-all duration-150 flex-shrink-0"
        >
          {isNominating ? '...' : 'Nominate'}
        </button>
      )}
    </motion.div>
  );
}
