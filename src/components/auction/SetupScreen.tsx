'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '@/lib/store';
import { useAuctionActions } from '@/lib/hooks/useAuctionActions';
import { supabase } from '@/lib/supabase/client';
import { formatCrores, formatCroresFull } from '@/lib/utils';
import { parseTSV, parseCSV, DEFAULT_PSL_PLAYERS } from '@/lib/playerImport';
import type { PlayerImportRow } from '@/types';
import { toast } from 'sonner';

type SetupTab = 'settings' | 'players' | 'retentions';

export function SetupScreen() {
  const [tab, setTab] = useState<SetupTab>('settings');

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex gap-1 px-4 pt-4 pb-0">
        {(['settings', 'players', 'retentions'] as SetupTab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium rounded-lg capitalize transition-all
              ${tab === t ? 'bg-white/8 text-amber-400' : 'text-white/40 hover:text-white/70'}`}
          >
            {t === 'settings' ? '⚙️ Settings' : t === 'players' ? '📥 Import Players' : '📌 Retentions'}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-auto p-4">
        <AnimatePresence mode="wait">
          {tab === 'settings' && <SettingsTab key="settings" />}
          {tab === 'players' && <PlayersTab key="players" />}
          {tab === 'retentions' && <RetentionsTab key="retentions" />}
        </AnimatePresence>
      </div>
    </div>
  );
}

function SettingsTab() {
  const { room } = useRoomStore();
  const { updateRoomSettings, startAuction } = useAuctionActions();
  const [settings, setSettings] = useState({
    name: room?.name ?? '',
    control_mode: room?.control_mode ?? 'equal',
    budget_per_team: room?.budget_per_team ?? 100,
    timer_seconds: room?.timer_seconds ?? 60,
    roster_limit: room?.roster_limit ?? 25,
    bid_increments: room?.bid_increments ?? [1, 2, 5],
  });
  const [saving, setSaving] = useState(false);
  const [incrementInput, setIncrementInput] = useState(
    (room?.bid_increments ?? [1, 2, 5]).join(', ')
  );

  const handleSave = async () => {
    setSaving(true);
    try {
      const increments = incrementInput
        .split(',')
        .map((s) => parseFloat(s.trim()))
        .filter((n) => !isNaN(n) && n > 0)
        .sort((a, b) => a - b);
      await updateRoomSettings({ ...settings, bid_increments: increments });
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-lg space-y-5">
      <div className="glass rounded-xl p-5 space-y-4">
        <h3 className="font-display text-sm font-bold text-gold-gradient uppercase tracking-widest">Room Settings</h3>

        <Field label="Room Name">
          <input value={settings.name} onChange={(e) => setSettings({ ...settings, name: e.target.value })}
            className="input-field" />
        </Field>

        <Field label="Control Mode">
          <select value={settings.control_mode}
            onChange={(e) => setSettings({ ...settings, control_mode: e.target.value as 'equal' | 'team_assigned' | 'host_only' })}
            className="input-field">
            <option value="equal">Equal Control (Everyone bids freely)</option>
            <option value="team_assigned">Team Assigned (Bid for your team only)</option>
            <option value="host_only">Host Only (Host controls auction)</option>
          </select>
        </Field>

        <Field label={`Budget Per Team: ${formatCrores(settings.budget_per_team)}`}>
          <input type="range" min={50} max={500} step={10}
            value={settings.budget_per_team}
            onChange={(e) => setSettings({ ...settings, budget_per_team: Number(e.target.value) })}
            className="w-full accent-amber-500" />
          <div className="flex justify-between text-xs text-white/30 mt-1">
            <span>50 Cr</span><span>500 Cr</span>
          </div>
        </Field>

        <Field label={`Timer: ${settings.timer_seconds}s`}>
          <input type="range" min={15} max={300} step={15}
            value={settings.timer_seconds}
            onChange={(e) => setSettings({ ...settings, timer_seconds: Number(e.target.value) })}
            className="w-full accent-amber-500" />
          <div className="flex justify-between text-xs text-white/30 mt-1">
            <span>15s</span><span>300s</span>
          </div>
        </Field>

        <Field label={`Roster Limit: ${settings.roster_limit}`}>
          <input type="range" min={10} max={30} step={1}
            value={settings.roster_limit}
            onChange={(e) => setSettings({ ...settings, roster_limit: Number(e.target.value) })}
            className="w-full accent-amber-500" />
        </Field>

        <Field label="Bid Increments (Cr, comma-separated)">
          <input value={incrementInput}
            onChange={(e) => setIncrementInput(e.target.value)}
            placeholder="1, 2, 5"
            className="input-field" />
        </Field>

        <button onClick={handleSave} disabled={saving}
          className="w-full py-2.5 rounded-xl bg-amber-600/20 border border-amber-500/30 text-amber-400 font-medium text-sm
                     hover:bg-amber-600/30 disabled:opacity-50 transition-all">
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {/* Start auction CTA */}
      <div className="glass rounded-xl p-5">
        <h3 className="font-display text-sm font-bold text-emerald-400 uppercase tracking-widest mb-3">Ready to Go Live?</h3>
        <p className="text-white/40 text-xs mb-4 leading-relaxed">
          Make sure you've imported players and set up retentions. Once started, some settings cannot be changed.
        </p>
        <button onClick={startAuction}
          className="w-full py-3 rounded-xl font-display font-bold tracking-wider text-base
                     bg-gradient-to-r from-emerald-700 to-emerald-600 text-white
                     hover:from-emerald-600 hover:to-emerald-500 transition-all hover:scale-[1.02] active:scale-[0.98]">
          ⚡ Start Auction
        </button>
      </div>
    </motion.div>
  );
}

function PlayersTab() {
  const { room, players } = useRoomStore();
  const [rawText, setRawText] = useState('');
  const [preview, setPreview] = useState<PlayerImportRow[] | null>(null);
  const [errors, setErrors] = useState<{ row: number; error: string }[]>([]);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleParse = () => {
    if (!rawText.trim()) return;
    const result = parseTSV(rawText);
    setPreview(result.valid);
    setErrors(result.errors);
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const result = file.name.endsWith('.csv') ? parseCSV(text) : parseTSV(text);
      setPreview(result.valid);
      setErrors(result.errors);
      setRawText(text);
    };
    reader.readAsText(file);
  };

  const handleImport = async (rows: PlayerImportRow[]) => {
    if (!room) return;
    setImporting(true);
    try {
      const inserts = rows.map((p, i) => ({
        room_id: room.id,
        serial_number: p.serial_number ?? i + 1,
        full_name: p.full_name,
        country: p.country,
        role: p.role,
        batting_style: p.batting_style ?? null,
        bowling_style: p.bowling_style ?? null,
        base_price: p.base_price,
        status: 'available',
      }));

      // Batch insert in chunks of 100
      for (let i = 0; i < inserts.length; i += 100) {
        const chunk = inserts.slice(i, i + 100);
        const { error } = await supabase.from('players').insert(chunk);
        if (error) throw error;
      }

      await supabase.from('activity_log').insert({
        room_id: room.id,
        event_type: 'player_imported',
        message: `${rows.length} players imported successfully`,
      });

      toast.success(`${rows.length} players imported!`);
      setPreview(null);
      setRawText('');
      setErrors([]);
    } catch (e) {
      console.error(e);
      toast.error('Import failed');
    } finally {
      setImporting(false);
    }
  };

  const loadDefaults = () => {
    setPreview(DEFAULT_PSL_PLAYERS);
    setErrors([]);
  };

  const clearAll = async () => {
    if (!room || !confirm('Delete ALL players from this room?')) return;
    await supabase.from('players').delete().eq('room_id', room.id);
    toast.success('All players cleared');
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-sm font-bold text-gold-gradient uppercase tracking-widest">Player Import</h3>
          <p className="text-white/30 text-xs mt-0.5">{players.length} players in pool</p>
        </div>
        <div className="flex gap-2">
          <button onClick={loadDefaults}
            className="px-3 py-1.5 rounded-lg glass border border-white/10 text-xs text-white/60 hover:text-white/80 transition-all">
            Load PSL Defaults
          </button>
          {players.length > 0 && (
            <button onClick={clearAll}
              className="px-3 py-1.5 rounded-lg glass border border-red-500/20 text-xs text-red-400/70 hover:text-red-400 transition-all">
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* File upload */}
      <div className="glass rounded-xl p-4 space-y-3">
        <p className="text-white/50 text-xs uppercase tracking-widest">Upload CSV or TSV File</p>
        <input type="file" ref={fileRef} accept=".csv,.tsv,.txt" onChange={handleFile} className="hidden" />
        <button onClick={() => fileRef.current?.click()}
          className="w-full py-3 rounded-xl border border-dashed border-white/15 text-white/40 text-sm
                     hover:border-amber-500/30 hover:text-amber-400/80 transition-all">
          📁 Click to upload CSV or TSV
        </button>

        <p className="text-white/30 text-xs text-center">— or paste raw data below —</p>

        <textarea
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          rows={5}
          placeholder={"Sr\tFull Name\tCountry\tRole\tBatting Style\tBowling Style\tBase Price\n1\tBabar Azam\tPakistan\tBatsman\tRight-Hand Bat\tRight-Arm Off Break\t10"}
          className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white/70
                     font-mono placeholder-white/15 focus:outline-none focus:border-amber-500/30 transition-all resize-none"
        />
        <button onClick={handleParse}
          className="w-full py-2 rounded-xl glass border border-white/10 text-sm text-white/70 hover:text-white hover:border-white/20 transition-all">
          👁 Preview Import
        </button>
      </div>

      {/* Errors */}
      {errors.length > 0 && (
        <div className="glass rounded-xl p-4 border border-red-500/20">
          <p className="text-red-400 text-xs font-medium mb-2">{errors.length} parse errors:</p>
          <div className="space-y-1 max-h-24 overflow-y-auto">
            {errors.map((e, i) => (
              <p key={i} className="text-red-400/60 text-xs font-mono">Row {e.row}: {e.error}</p>
            ))}
          </div>
        </div>
      )}

      {/* Preview */}
      {preview && preview.length > 0 && (
        <div className="glass rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/8">
            <p className="text-white/70 text-sm font-medium">{preview.length} players ready</p>
            <button
              onClick={() => handleImport(preview)}
              disabled={importing}
              className="px-5 py-1.5 rounded-lg bg-emerald-700/30 border border-emerald-500/30 text-emerald-400 text-sm font-medium
                         hover:bg-emerald-700/50 disabled:opacity-50 transition-all"
            >
              {importing ? 'Importing...' : `Import ${preview.length} Players`}
            </button>
          </div>
          <div className="overflow-x-auto max-h-56 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-white/8 sticky top-0 bg-[#0A0D14]">
                <tr>
                  {['#', 'Name', 'Country', 'Role', 'Base Price'].map((h) => (
                    <th key={h} className="text-left px-3 py-2 text-white/30 font-medium uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.map((p, i) => (
                  <tr key={i} className="border-b border-white/5 hover:bg-white/3">
                    <td className="px-3 py-2 text-white/30 font-mono">{p.serial_number ?? i + 1}</td>
                    <td className="px-3 py-2 text-white/80">{p.full_name}</td>
                    <td className="px-3 py-2 text-white/50">{p.country}</td>
                    <td className="px-3 py-2 text-white/50">{p.role}</td>
                    <td className="px-3 py-2 text-amber-400 font-mono">{formatCrores(p.base_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </motion.div>
  );
}

function RetentionsTab() {
  const { room, players, teams } = useRoomStore();
  const { retainPlayer } = useAuctionActions();
  const [selectedTeam, setSelectedTeam] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState('');
  const [price, setPrice] = useState('');
  const [saving, setSaving] = useState(false);

  const available = players.filter((p) => p.status === 'available');
  const retained = players.filter((p) => p.status === 'retained');

  const handleRetain = async () => {
    if (!selectedTeam || !selectedPlayer || !price) {
      toast.error('Select team, player, and price');
      return;
    }
    setSaving(true);
    try {
      const success = await retainPlayer(selectedPlayer, selectedTeam, parseFloat(price));
      if (success) {
        setSelectedPlayer('');
        setPrice('');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 max-w-lg">
      <div>
        <h3 className="font-display text-sm font-bold text-gold-gradient uppercase tracking-widest">Retention Manager</h3>
        <p className="text-white/30 text-xs mt-0.5">{retained.length} players retained</p>
      </div>

      <div className="glass rounded-xl p-5 space-y-4">
        <Field label="Team">
          <select value={selectedTeam} onChange={(e) => setSelectedTeam(e.target.value)} className="input-field">
            <option value="">Select team...</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>{t.name} — {formatCrores(t.budget_remaining)} remaining</option>
            ))}
          </select>
        </Field>

        <Field label="Player">
          <select value={selectedPlayer} onChange={(e) => setSelectedPlayer(e.target.value)} className="input-field">
            <option value="">Select player...</option>
            {available.map((p) => (
              <option key={p.id} value={p.id}>{p.full_name} ({p.country}) — Base: {formatCrores(p.base_price)}</option>
            ))}
          </select>
        </Field>

        {selectedPlayer && (
          <Field label="Retention Price (Cr)">
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder={`Base: ${formatCrores(players.find(p => p.id === selectedPlayer)?.base_price ?? 0)}`}
              step="0.5"
              min="0.5"
              className="input-field"
            />
          </Field>
        )}

        <button onClick={handleRetain} disabled={saving}
          className="w-full py-2.5 rounded-xl bg-purple-700/20 border border-purple-500/30 text-purple-400 font-medium text-sm
                     hover:bg-purple-700/30 disabled:opacity-50 transition-all">
          {saving ? 'Retaining...' : '📌 Retain Player'}
        </button>
      </div>

      {/* Retained players list */}
      {retained.length > 0 && (
        <div className="glass rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-white/8">
            <p className="text-white/50 text-xs uppercase tracking-widest">Retained Players</p>
          </div>
          <div className="divide-y divide-white/5 max-h-64 overflow-y-auto">
            {retained.map((p) => {
              const team = teams.find((t) => t.id === p.assigned_team_id);
              return (
                <div key={p.id} className="flex items-center gap-3 px-4 py-3">
                  {team && (
                    <div className="w-7 h-7 rounded-full flex items-center justify-center font-display font-bold text-xs flex-shrink-0"
                      style={{ background: team.primary_color, color: team.secondary_color }}>
                      {team.short_code}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white/80 truncate">{p.full_name}</p>
                    <p className="text-xs text-white/30">{team?.name ?? 'Unknown team'}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-purple-400 font-mono text-sm font-bold">{formatCrores(p.retained_price ?? 0)}</span>
                    <span className="text-[9px] text-white/25 bg-white/5 px-1.5 py-0.5 rounded">RETAINED</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </motion.div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-white/40 text-xs uppercase tracking-widest font-medium">{label}</label>
      {children}
    </div>
  );
}

// Add to globals.css equivalent - input field style
// We use a className approach that will be defined inline
