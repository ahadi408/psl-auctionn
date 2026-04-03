-- PSL 11 Friends Auction Room - Complete Database Schema
-- Run this in Supabase SQL Editor

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE player_status AS ENUM ('available', 'retained', 'sold', 'unsold');
CREATE TYPE auction_state_enum AS ENUM ('waiting', 'nominating', 'bidding', 'sold', 'unsold', 'paused', 'ended');
CREATE TYPE control_mode AS ENUM ('equal', 'team_assigned', 'host_only');
CREATE TYPE player_role AS ENUM ('Batsman', 'Bowler', 'All-Rounder', 'Wicket-Keeper', 'Unknown');

-- ============================================================
-- ROOMS
-- ============================================================

CREATE TABLE rooms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  host_id TEXT NOT NULL,
  control_mode control_mode NOT NULL DEFAULT 'equal',
  budget_per_team NUMERIC(10,2) NOT NULL DEFAULT 100,
  timer_seconds INTEGER NOT NULL DEFAULT 60,
  roster_limit INTEGER NOT NULL DEFAULT 25,
  team_count INTEGER NOT NULL DEFAULT 8,
  bid_increments NUMERIC[] NOT NULL DEFAULT ARRAY[1, 2, 5],
  is_locked BOOLEAN NOT NULL DEFAULT false,
  auction_started BOOLEAN NOT NULL DEFAULT false,
  auction_ended BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TEAMS
-- ============================================================

CREATE TABLE teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  short_code TEXT NOT NULL,
  primary_color TEXT NOT NULL DEFAULT '#C79A3B',
  secondary_color TEXT NOT NULL DEFAULT '#111111',
  manager TEXT,
  budget_total NUMERIC(10,2) NOT NULL DEFAULT 100,
  budget_remaining NUMERIC(10,2) NOT NULL DEFAULT 100,
  retained_spend NUMERIC(10,2) NOT NULL DEFAULT 0,
  auction_spend NUMERIC(10,2) NOT NULL DEFAULT 0,
  retained_count INTEGER NOT NULL DEFAULT 0,
  auction_count INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PARTICIPANTS / ROOM MEMBERS
-- ============================================================

CREATE TABLE room_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  participant_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  assigned_team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  is_host BOOLEAN NOT NULL DEFAULT false,
  is_online BOOLEAN NOT NULL DEFAULT false,
  last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(room_id, participant_id)
);

-- ============================================================
-- PLAYERS
-- ============================================================

CREATE TABLE players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  serial_number INTEGER,
  full_name TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Pakistan',
  role player_role NOT NULL DEFAULT 'Unknown',
  batting_style TEXT,
  bowling_style TEXT,
  base_price NUMERIC(10,2) NOT NULL DEFAULT 0.5,
  status player_status NOT NULL DEFAULT 'available',
  assigned_team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  sold_price NUMERIC(10,2),
  retained_price NUMERIC(10,2),
  nominated_at TIMESTAMPTZ,
  sold_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- AUCTION STATE (single row per room, always upserted)
-- ============================================================

CREATE TABLE auction_state (
  room_id UUID PRIMARY KEY REFERENCES rooms(id) ON DELETE CASCADE,
  state auction_state_enum NOT NULL DEFAULT 'waiting',
  current_player_id UUID REFERENCES players(id) ON DELETE SET NULL,
  current_bid NUMERIC(10,2) NOT NULL DEFAULT 0,
  leading_team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  bid_count INTEGER NOT NULL DEFAULT 0,
  nominated_at TIMESTAMPTZ,
  sold_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TIMER STATE (single row per room)
-- ============================================================

CREATE TABLE timer_state (
  room_id UUID PRIMARY KEY REFERENCES rooms(id) ON DELETE CASCADE,
  duration_seconds INTEGER NOT NULL DEFAULT 60,
  remaining_seconds INTEGER NOT NULL DEFAULT 60,
  is_running BOOLEAN NOT NULL DEFAULT false,
  started_at TIMESTAMPTZ,
  paused_at TIMESTAMPTZ,
  server_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- BIDS
-- ============================================================

CREATE TABLE bids (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  participant_id TEXT NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  is_winning BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PURCHASES (finalized sold records)
-- ============================================================

CREATE TABLE purchases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  final_price NUMERIC(10,2) NOT NULL,
  is_retention BOOLEAN NOT NULL DEFAULT false,
  sold_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(room_id, player_id)
);

-- ============================================================
-- ACTIVITY LOG
-- ============================================================

CREATE TABLE activity_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB,
  participant_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_rooms_code ON rooms(code);
CREATE INDEX idx_teams_room_id ON teams(room_id);
CREATE INDEX idx_players_room_id ON players(room_id);
CREATE INDEX idx_players_status ON players(room_id, status);
CREATE INDEX idx_room_members_room_id ON room_members(room_id);
CREATE INDEX idx_room_members_participant ON room_members(participant_id);
CREATE INDEX idx_bids_room_player ON bids(room_id, player_id);
CREATE INDEX idx_bids_created ON bids(created_at DESC);
CREATE INDEX idx_purchases_room ON purchases(room_id);
CREATE INDEX idx_activity_room ON activity_log(room_id, created_at DESC);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE auction_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE timer_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

-- Public read for all tables (room participants see everything)
CREATE POLICY "Public read rooms" ON rooms FOR SELECT USING (true);
CREATE POLICY "Public insert rooms" ON rooms FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update rooms" ON rooms FOR UPDATE USING (true);

CREATE POLICY "Public read teams" ON teams FOR SELECT USING (true);
CREATE POLICY "Public insert teams" ON teams FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update teams" ON teams FOR UPDATE USING (true);

CREATE POLICY "Public read players" ON players FOR SELECT USING (true);
CREATE POLICY "Public insert players" ON players FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update players" ON players FOR UPDATE USING (true);
CREATE POLICY "Public delete players" ON players FOR DELETE USING (true);

CREATE POLICY "Public read members" ON room_members FOR SELECT USING (true);
CREATE POLICY "Public insert members" ON room_members FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update members" ON room_members FOR UPDATE USING (true);

CREATE POLICY "Public read auction_state" ON auction_state FOR SELECT USING (true);
CREATE POLICY "Public insert auction_state" ON auction_state FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update auction_state" ON auction_state FOR UPDATE USING (true);

CREATE POLICY "Public read timer_state" ON timer_state FOR SELECT USING (true);
CREATE POLICY "Public insert timer_state" ON timer_state FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update timer_state" ON timer_state FOR UPDATE USING (true);

CREATE POLICY "Public read bids" ON bids FOR SELECT USING (true);
CREATE POLICY "Public insert bids" ON bids FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update bids" ON bids FOR UPDATE USING (true);

CREATE POLICY "Public read purchases" ON purchases FOR SELECT USING (true);
CREATE POLICY "Public insert purchases" ON purchases FOR INSERT WITH CHECK (true);

CREATE POLICY "Public read activity" ON activity_log FOR SELECT USING (true);
CREATE POLICY "Public insert activity" ON activity_log FOR INSERT WITH CHECK (true);

-- ============================================================
-- REALTIME PUBLICATION
-- ============================================================

-- Enable realtime on all important tables
ALTER PUBLICATION supabase_realtime ADD TABLE rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE teams;
ALTER PUBLICATION supabase_realtime ADD TABLE players;
ALTER PUBLICATION supabase_realtime ADD TABLE room_members;
ALTER PUBLICATION supabase_realtime ADD TABLE auction_state;
ALTER PUBLICATION supabase_realtime ADD TABLE timer_state;
ALTER PUBLICATION supabase_realtime ADD TABLE bids;
ALTER PUBLICATION supabase_realtime ADD TABLE purchases;
ALTER PUBLICATION supabase_realtime ADD TABLE activity_log;

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER rooms_updated_at BEFORE UPDATE ON rooms FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER teams_updated_at BEFORE UPDATE ON teams FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER players_updated_at BEFORE UPDATE ON players FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER auction_state_updated_at BEFORE UPDATE ON auction_state FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER timer_state_updated_at BEFORE UPDATE ON timer_state FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Safe bid placement with race condition protection
CREATE OR REPLACE FUNCTION place_bid(
  p_room_id UUID,
  p_player_id UUID,
  p_team_id UUID,
  p_participant_id TEXT,
  p_amount NUMERIC
) RETURNS JSONB AS $$
DECLARE
  v_current_state auction_state;
  v_team teams;
  v_current_bid NUMERIC;
BEGIN
  -- Lock auction state row
  SELECT * INTO v_current_state FROM auction_state 
  WHERE room_id = p_room_id FOR UPDATE;
  
  -- Validate auction is active
  IF v_current_state.state != 'bidding' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Auction is not active');
  END IF;
  
  -- Validate correct player
  IF v_current_state.current_player_id != p_player_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'Player mismatch');
  END IF;
  
  v_current_bid := v_current_state.current_bid;
  
  -- Validate bid amount is higher
  IF p_amount <= v_current_bid THEN
    RETURN jsonb_build_object('success', false, 'error', 'Bid must be higher than current bid');
  END IF;
  
  -- Lock team and check budget
  SELECT * INTO v_team FROM teams 
  WHERE id = p_team_id AND room_id = p_room_id FOR UPDATE;
  
  IF v_team.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Team not found');
  END IF;
  
  IF v_team.budget_remaining < p_amount THEN
    RETURN jsonb_build_object('success', false, 'error', 'Insufficient budget');
  END IF;
  
  -- Mark previous winning bid as not winning
  UPDATE bids SET is_winning = false 
  WHERE room_id = p_room_id AND player_id = p_player_id AND is_winning = true;
  
  -- Insert new bid
  INSERT INTO bids (room_id, player_id, team_id, participant_id, amount, is_winning)
  VALUES (p_room_id, p_player_id, p_team_id, p_participant_id, p_amount, true);
  
  -- Update auction state
  UPDATE auction_state SET
    current_bid = p_amount,
    leading_team_id = p_team_id,
    bid_count = bid_count + 1,
    updated_at = NOW()
  WHERE room_id = p_room_id;
  
  RETURN jsonb_build_object('success', true, 'amount', p_amount);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Close bid and mark player as sold
CREATE OR REPLACE FUNCTION close_bid_sold(
  p_room_id UUID,
  p_player_id UUID
) RETURNS JSONB AS $$
DECLARE
  v_state auction_state;
  v_player players;
BEGIN
  -- Lock state
  SELECT * INTO v_state FROM auction_state 
  WHERE room_id = p_room_id FOR UPDATE;
  
  IF v_state.state != 'bidding' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not in bidding state');
  END IF;
  
  IF v_state.current_player_id != p_player_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'Player mismatch');
  END IF;
  
  IF v_state.leading_team_id IS NULL OR v_state.current_bid <= 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'No valid bid to close');
  END IF;
  
  -- Update player
  UPDATE players SET
    status = 'sold',
    sold_price = v_state.current_bid,
    assigned_team_id = v_state.leading_team_id,
    sold_at = NOW(),
    updated_at = NOW()
  WHERE id = p_player_id AND room_id = p_room_id;
  
  -- Record purchase
  INSERT INTO purchases (room_id, player_id, team_id, final_price)
  VALUES (p_room_id, p_player_id, v_state.leading_team_id, v_state.current_bid)
  ON CONFLICT (room_id, player_id) DO NOTHING;
  
  -- Update team budget
  UPDATE teams SET
    budget_remaining = budget_remaining - v_state.current_bid,
    auction_spend = auction_spend + v_state.current_bid,
    auction_count = auction_count + 1,
    updated_at = NOW()
  WHERE id = v_state.leading_team_id AND room_id = p_room_id;
  
  -- Update auction state to sold
  UPDATE auction_state SET
    state = 'sold',
    sold_at = NOW(),
    updated_at = NOW()
  WHERE room_id = p_room_id;
  
  RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Close bid and mark player as unsold
CREATE OR REPLACE FUNCTION close_bid_unsold(
  p_room_id UUID,
  p_player_id UUID
) RETURNS JSONB AS $$
BEGIN
  UPDATE players SET
    status = 'unsold',
    updated_at = NOW()
  WHERE id = p_player_id AND room_id = p_room_id;
  
  UPDATE auction_state SET
    state = 'unsold',
    updated_at = NOW()
  WHERE room_id = p_room_id;
  
  RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Retain player
CREATE OR REPLACE FUNCTION retain_player(
  p_room_id UUID,
  p_player_id UUID,
  p_team_id UUID,
  p_price NUMERIC
) RETURNS JSONB AS $$
DECLARE
  v_team teams;
BEGIN
  SELECT * INTO v_team FROM teams 
  WHERE id = p_team_id AND room_id = p_room_id FOR UPDATE;
  
  IF v_team.budget_remaining < p_price THEN
    RETURN jsonb_build_object('success', false, 'error', 'Insufficient budget for retention');
  END IF;
  
  UPDATE players SET
    status = 'retained',
    retained_price = p_price,
    assigned_team_id = p_team_id,
    updated_at = NOW()
  WHERE id = p_player_id AND room_id = p_room_id AND status = 'available';
  
  INSERT INTO purchases (room_id, player_id, team_id, final_price, is_retention)
  VALUES (p_room_id, p_player_id, p_team_id, p_price, true)
  ON CONFLICT (room_id, player_id) DO NOTHING;
  
  UPDATE teams SET
    budget_remaining = budget_remaining - p_price,
    retained_spend = retained_spend + p_price,
    retained_count = retained_count + 1,
    updated_at = NOW()
  WHERE id = p_team_id AND room_id = p_room_id;
  
  RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- DEFAULT TEAMS SEED FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION seed_default_teams(p_room_id UUID, p_budget NUMERIC)
RETURNS VOID AS $$
BEGIN
  INSERT INTO teams (room_id, name, short_code, primary_color, secondary_color, budget_total, budget_remaining, sort_order)
  VALUES
    (p_room_id, 'Hyderabad Kingsmen', 'HYD', '#C79A3B', '#111111', p_budget, p_budget, 1),
    (p_room_id, 'Islamabad United', 'ISL', '#F97316', '#DC2626', p_budget, p_budget, 2),
    (p_room_id, 'Karachi Kings', 'KAR', '#1D4ED8', '#D4A437', p_budget, p_budget, 3),
    (p_room_id, 'Lahore Qalandars', 'LAH', '#111111', '#EF4444', p_budget, p_budget, 4),
    (p_room_id, 'Multan Sultans', 'MUL', '#16A34A', '#1D4ED8', p_budget, p_budget, 5),
    (p_room_id, 'Peshawar Zalmi', 'PES', '#FACC15', '#1E3A8A', p_budget, p_budget, 6),
    (p_room_id, 'Quetta Gladiators', 'QUE', '#6D28D9', '#EAB308', p_budget, p_budget, 7),
    (p_room_id, 'Pindi', 'PND', '#F97316', '#84CC16', p_budget, p_budget, 8);
END;
$$ LANGUAGE plpgsql;
