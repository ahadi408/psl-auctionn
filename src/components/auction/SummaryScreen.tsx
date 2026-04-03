'use client';

import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useRoomStore, selectTeamPlayers } from '@/lib/store';
import { formatCrores, colorWithOpacity, getPlayerRoleIcon, exportToCSV, exportToJSON } from '@/lib/utils';

export function SummaryScreen() {
  const router = useRouter();
  const { room, teams, players, purchases } = useRoomStore();

  const handleExportCSV = () => {
    const rows = purchases.map((pur) => {
      const player = players.find((p) => p.id === pur.player_id);
      const team = teams.find((t) => t.id === pur.team_id);
      return {
        player: player?.full_name,
        country: player?.country,
        role: player?.role,
        team: team?.name,
        price_cr: pur.final_price,
        type: pur.is_retention ? 'Retained' : 'Auction',
        sold_at: pur.sold_at,
      };
    });
    exportToCSV(rows as Record<string, unknown>[], 'auction_results.csv');
  };

  const handleExportJSON = () => {
    exportToJSON({ room, teams, players, purchases }, 'auction_results.json');
  };

  return (
    <div className="min-h-screen auction-stage-bg p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <div className="w-20 h-20 mx-auto mb-4 rounded-full glass-gold flex items-center justify-center glow-gold">
            <span className="text-4xl">🏆</span>
          </div>
          <h1 className="font-display text-4xl font-bold text-gold-gradient mb-2">Auction Complete</h1>
          <p className="text-white/40">{room?.name} — Final Results</p>

          <div className="flex justify-center gap-3 mt-6">
            <button onClick={handleExportCSV}
              className="px-5 py-2 rounded-xl glass border border-white/10 text-sm text-white/70 hover:text-white hover:border-white/20 transition-all">
              📥 Export CSV
            </button>
            <button onClick={handleExportJSON}
              className="px-5 py-2 rounded-xl glass border border-white/10 text-sm text-white/70 hover:text-white hover:border-white/20 transition-all">
              📊 Export JSON
            </button>
            <button onClick={() => router.push('/')}
              className="px-5 py-2 rounded-xl bg-amber-600/20 border border-amber-500/30 text-amber-400 text-sm hover:bg-amber-600/30 transition-all">
              🏠 New Auction
            </button>
          </div>
        </motion.div>

        {/* Teams summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {teams
            .sort((a, b) => (b.retained_count + b.auction_count) - (a.retained_count + a.auction_count))
            .map((team, i) => (
              <TeamSummaryCard key={team.id} team={team} players={players} rank={i + 1} />
            ))}
        </div>

        {/* Full auction history */}
        <div className="glass rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-white/8">
            <h3 className="font-display text-lg font-bold text-gold-gradient">Auction History</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-white/8">
                <tr>
                  {['Player', 'Country', 'Role', 'Team', 'Price', 'Type'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-white/30 text-xs uppercase tracking-wider font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {purchases.map((pur) => {
                  const player = players.find((p) => p.id === pur.player_id);
                  const team = teams.find((t) => t.id === pur.team_id);
                  return (
                    <tr key={pur.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                      <td className="px-4 py-3 text-white/80 font-medium">{player?.full_name}</td>
                      <td className="px-4 py-3 text-white/40 text-xs">{player?.country}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-white/50">{getPlayerRoleIcon(player?.role ?? '')} {player?.role}</span>
                      </td>
                      <td className="px-4 py-3">
                        {team && (
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded-full flex items-center justify-center font-display font-bold text-[9px]"
                              style={{ background: team.primary_color, color: team.secondary_color }}>
                              {team.short_code}
                            </div>
                            <span className="text-white/70 text-xs">{team.name}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-mono font-bold text-sm ${pur.is_retention ? 'text-purple-400' : 'text-amber-400'}`}>
                          {formatCrores(pur.final_price)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border
                          ${pur.is_retention ? 'text-purple-400 border-purple-500/30 bg-purple-500/10' : 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'}`}>
                          {pur.is_retention ? 'Retained' : 'Sold'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {purchases.length === 0 && (
              <div className="py-12 text-center text-white/20 text-sm">No purchases recorded</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function TeamSummaryCard({ team, players, rank }: {
  team: ReturnType<typeof useRoomStore>['teams'][0];
  players: ReturnType<typeof useRoomStore>['players'];
  rank: number;
}) {
  const teamPlayers = players.filter(
    (p) => p.assigned_team_id === team.id && (p.status === 'sold' || p.status === 'retained')
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: rank * 0.05 }}
      className="rounded-2xl overflow-hidden"
      style={{
        background: `linear-gradient(135deg, ${colorWithOpacity(team.primary_color, 0.1)}, ${colorWithOpacity(team.secondary_color, 0.05)})`,
        border: `1px solid ${colorWithOpacity(team.primary_color, 0.25)}`,
      }}
    >
      <div className="px-4 py-4 border-b" style={{ borderColor: colorWithOpacity(team.primary_color, 0.15) }}>
        <div className="flex items-center gap-3">
          {rank <= 3 && (
            <span className="text-xl">{rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}</span>
          )}
          <div className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-sm"
            style={{ background: team.primary_color, color: team.secondary_color }}>
            {team.short_code}
          </div>
          <div className="flex-1">
            <h4 className="font-display font-bold text-white text-sm">{team.name}</h4>
            <p className="text-white/30 text-xs">{teamPlayers.length} players · {formatCrores(team.budget_remaining)} left</p>
          </div>
          <div className="text-right">
            <p className="font-mono font-bold text-base" style={{ color: team.primary_color }}>
              {formatCrores(team.retained_spend + team.auction_spend)}
            </p>
            <p className="text-white/25 text-[10px]">spent</p>
          </div>
        </div>
      </div>
      <div className="px-4 py-3 max-h-48 overflow-y-auto">
        {teamPlayers.length === 0 ? (
          <p className="text-white/20 text-xs">No players</p>
        ) : (
          <div className="space-y-1">
            {teamPlayers.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <span>{getPlayerRoleIcon(p.role)}</span>
                  <span className="text-white/70">{p.full_name}</span>
                  <span className="text-white/25">· {p.country}</span>
                </div>
                <span className={`font-mono font-bold ${p.status === 'retained' ? 'text-purple-400' : 'text-amber-400'}`}>
                  {formatCrores(p.sold_price ?? p.retained_price ?? 0)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
