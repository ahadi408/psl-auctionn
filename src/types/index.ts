// ============================================================
// DATABASE TYPES
// ============================================================

export type PlayerStatus = 'available' | 'retained' | 'sold' | 'unsold';
export type AuctionStateEnum = 'waiting' | 'nominating' | 'bidding' | 'sold' | 'unsold' | 'paused' | 'ended';
export type ControlMode = 'equal' | 'team_assigned' | 'host_only';
export type PlayerRole = 'Batsman' | 'Bowler' | 'All-Rounder' | 'Wicket-Keeper' | 'Unknown';

export interface Room {
  id: string;
  code: string;
  name: string;
  host_id: string;
  control_mode: ControlMode;
  budget_per_team: number;
  timer_seconds: number;
  roster_limit: number;
  team_count: number;
  bid_increments: number[];
  is_locked: boolean;
  auction_started: boolean;
  auction_ended: boolean;
  created_at: string;
  updated_at: string;
}

export interface Team {
  id: string;
  room_id: string;
  name: string;
  short_code: string;
  primary_color: string;
  secondary_color: string;
  manager?: string;
  budget_total: number;
  budget_remaining: number;
  retained_spend: number;
  auction_spend: number;
  retained_count: number;
  auction_count: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Player {
  id: string;
  room_id: string;
  serial_number?: number;
  full_name: string;
  country: string;
  role: PlayerRole;
  batting_style?: string;
  bowling_style?: string;
  base_price: number;
  status: PlayerStatus;
  assigned_team_id?: string;
  sold_price?: number;
  retained_price?: number;
  nominated_at?: string;
  sold_at?: string;
  created_at: string;
  updated_at: string;
}

export interface RoomMember {
  id: string;
  room_id: string;
  participant_id: string;
  display_name: string;
  assigned_team_id?: string;
  is_host: boolean;
  is_online: boolean;
  last_seen: string;
  joined_at: string;
}

export interface AuctionState {
  room_id: string;
  state: AuctionStateEnum;
  current_player_id?: string;
  current_bid: number;
  leading_team_id?: string;
  bid_count: number;
  nominated_at?: string;
  sold_at?: string;
  updated_at: string;
}

export interface TimerState {
  room_id: string;
  duration_seconds: number;
  remaining_seconds: number;
  is_running: boolean;
  started_at?: string;
  paused_at?: string;
  server_time: string;
  updated_at: string;
}

export interface Bid {
  id: string;
  room_id: string;
  player_id: string;
  team_id: string;
  participant_id: string;
  amount: number;
  is_winning: boolean;
  created_at: string;
}

export interface Purchase {
  id: string;
  room_id: string;
  player_id: string;
  team_id: string;
  final_price: number;
  is_retention: boolean;
  sold_at: string;
}

export interface ActivityLogEntry {
  id: string;
  room_id: string;
  event_type: string;
  message: string;
  metadata?: Record<string, unknown>;
  participant_id?: string;
  created_at: string;
}

// ============================================================
// ENRICHED / JOINED TYPES
// ============================================================

export interface EnrichedPlayer extends Player {
  assigned_team?: Team;
}

export interface EnrichedAuctionState extends AuctionState {
  current_player?: Player;
  leading_team?: Team;
}

export interface TeamRoster {
  team: Team;
  retained_players: EnrichedPlayer[];
  auction_players: EnrichedPlayer[];
  total_spend: number;
}

// ============================================================
// UI / APP TYPES
// ============================================================

export interface ParticipantIdentity {
  id: string;
  display_name: string;
}

export interface RoomData {
  room: Room;
  teams: Team[];
  players: Player[];
  auction_state: AuctionState | null;
  timer_state: TimerState | null;
  members: RoomMember[];
  activity_log: ActivityLogEntry[];
  recent_bids: Bid[];
  purchases: Purchase[];
}

export interface BidAction {
  player_id: string;
  team_id: string;
  amount: number;
}

export interface PlayerImportRow {
  serial_number?: number;
  full_name: string;
  country: string;
  role: string;
  batting_style?: string;
  bowling_style?: string;
  base_price: number;
}

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

// ============================================================
// REALTIME EVENT TYPES
// ============================================================

export interface RealtimePresence {
  participant_id: string;
  display_name: string;
  online_at: string;
}

export interface RealtimePayload<T = Record<string, unknown>> {
  event: 'INSERT' | 'UPDATE' | 'DELETE';
  new: T;
  old: T;
  table: string;
}
