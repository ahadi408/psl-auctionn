'use client';

import { useState } from 'react';
import { useRoomStore } from '@/lib/store';
import { useAuctionActions } from '@/lib/hooks/useAuctionActions';
import { formatCrores, getPlayerRoleIcon, getCountryFlag } from '@/lib/utils';

export function PlayerNominator() {
  const { players } = useRoomStore();
  const { nominatePlayer, nominateRandom } = useAuctionActions();
  const [search, setSearch] = useState('');
  const [nominating, setNominating] = useState<string | null>(null);

  const available = players.filter((p) => {
    if (p.status !== 'available') return false;
    if (!search) return true;
    return p.full_name.toLowerCase().includes(search.toLowerCase()) ||
           p.country.toLowerCase().includes(search.toLowerCase()) ||
           p.role.toLowerCase().includes(search.toLowerCase());
  });

  const handleNominate = async (id: string) => {
    setNominating(id);
    try {
      await nominatePlayer(id);
    } finally {
      setNominating(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="flex-1 relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${available.length} available players...`}
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-sm text-white
                       placeholder-white/25 focus:outline-none focus:border-amber-500/40 transition-all"
          />
        </div>
        <button
          onClick={nominateRandom}
          className="px-4 py-2 rounded-xl glass border border-white/10 text-white/70 text-sm 
                     hover:border-amber-500/30 hover:text-amber-400 transition-all flex items-center gap-1.5 flex-shrink-0"
        >
          🎲 Random
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-48 overflow-y-auto">
        {available.slice(0, 40).map((p) => (
          <button
            key={p.id}
            onClick={() => handleNominate(p.id)}
            disabled={nominating === p.id}
            className="text-left px-3 py-2 rounded-lg glass border border-white/8 
                       hover:border-amber-500/30 hover:bg-amber-500/5 transition-all
                       disabled:opacity-50 group"
          >
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="text-xs">{getCountryFlag(p.country)}</span>
              <span className="text-xs text-white/30">{getPlayerRoleIcon(p.role)}</span>
            </div>
            <p className="text-xs font-medium text-white/80 leading-tight truncate group-hover:text-white transition-colors">
              {p.full_name}
            </p>
            <p className="text-[11px] text-amber-400/70 font-mono mt-0.5">{formatCrores(p.base_price)}</p>
          </button>
        ))}
        {available.length === 0 && (
          <div className="col-span-full text-center py-6 text-white/25 text-sm">
            {players.filter(p => p.status === 'available').length === 0
              ? 'All players sold or retained'
              : 'No players match search'}
          </div>
        )}
      </div>
    </div>
  );
}
