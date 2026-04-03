# PSL 11 Friends Auction Room

A **premium, production-quality realtime multiplayer cricket auction app** built for friends. Share a link, everyone joins, bid live with instant sync.

---

## 🏗️ Architecture

```
PSL 11 Auction Room
├── Frontend: Next.js 14 App Router (TypeScript)
├── Styling: Tailwind CSS + Framer Motion
├── State: Zustand (client-side cache only)
├── Backend: Supabase
│   ├── Database: PostgreSQL (Supabase)
│   ├── Realtime: Supabase Realtime (WebSocket channels)
│   ├── Auth: Anonymous identity via sessionStorage + DB
│   └── Functions: PL/pgSQL server-side RPCs (race-condition-safe)
└── Deploy: Vercel
```

### How Realtime Works

1. Every participant subscribes to `supabase.channel('room:{roomId}')` on mount
2. That channel listens for `postgres_changes` on: `rooms`, `teams`, `players`, `auction_state`, `timer_state`, `room_members`, `bids`, `purchases`, `activity_log` — all filtered by `room_id`
3. When any row changes (INSERT/UPDATE/DELETE), Supabase pushes the payload to all subscribed clients via WebSocket (~50-200ms typical latency)
4. The Zustand store is updated instantly, triggering React re-renders

### How Race Conditions Are Prevented

Critical operations (`place_bid`, `close_bid_sold`, `retain_player`) use PostgreSQL stored functions with `FOR UPDATE` row locks:

```sql
SELECT * FROM auction_state WHERE room_id = p_room_id FOR UPDATE;
```

This means if two people click bid simultaneously:
- Only one transaction wins the lock
- The other waits, then sees the updated state and validates again
- Losers see "Bid must be higher than current bid" and their UI refreshes

### How Shareable Links Work

- Room URL: `https://yourapp.com/room/AB3X7K`
- The 6-character code is stored in `rooms.code` with a UNIQUE constraint
- Any device opening that URL gets prompted for a display name
- Identity stored in `sessionStorage` (per-tab, per-device)
- Member record created in `room_members` table
- All devices subscribe to the same Supabase Realtime channel

### How Equal-Control Mode Works

In `equal` mode (default):
- There is no permission check on bid placement
- Any participant can call `place_bid()` for any team
- Anyone can nominate, close bid, manage settings
- The UI shows all bid buttons for all teams to all users

In `team_assigned` mode:
- Each `room_member` has an `assigned_team_id`
- UI only shows bid buttons for that team
- Server-side you can add a check (optional enhancement)

In `host_only` mode:
- Only the participant whose `participant_id === room.host_id` sees auction controls
- Others see a read-only view

---

## 🚀 Quick Start

### 1. Clone & Install

```bash
git clone <repo>
cd psl-auction
npm install
```

### 2. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) → New Project
2. Choose a region close to your users
3. Wait for the project to initialize (~2 min)

### 3. Run Database Migration

1. In Supabase Dashboard → SQL Editor
2. Paste the entire contents of `supabase/migrations/001_initial_schema.sql`
3. Click "Run"

This creates all tables, functions, RLS policies, and enables Realtime.

### 4. Get Supabase Keys

In Supabase Dashboard → Settings → API:
- `NEXT_PUBLIC_SUPABASE_URL` = Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon/public key
- `SUPABASE_SERVICE_ROLE_KEY` = service_role key (for server)

### 5. Configure Environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 6. Enable Realtime in Supabase

1. Supabase Dashboard → Database → Replication
2. Make sure `supabase_realtime` publication exists
3. All tables should already be added via the migration SQL

**Or verify manually in SQL Editor:**
```sql
SELECT * FROM pg_publication_tables WHERE pubname = 'supabase_realtime';
```

### 7. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📦 Deploy to Vercel

### One-click deploy

1. Push code to GitHub
2. Import project in [vercel.com](https://vercel.com)
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`  
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_APP_URL` = your Vercel URL (e.g. `https://psl-auction.vercel.app`)
4. Deploy

### Via CLI

```bash
npm i -g vercel
vercel --prod
```

---

## 🎮 Using the App

### Create a Room (Host)
1. Click "Create Auction Room"
2. Enter room name + your name
3. Room created with 8 default PSL teams

### Share with Friends
1. Click the Share button in the header
2. Copy the room URL or 6-char code
3. Friends open URL → enter name → instant join

### Setup Phase
1. **Settings Tab**: Set budget, timer, control mode, bid increments
2. **Import Players Tab**: Paste TSV/CSV data or click "Load PSL Defaults"
3. **Retentions Tab**: Retain players before auction starts

### Live Auction
1. Click "Start Auction"
2. Nominate a player (or click Random)
3. All participants bid using team buttons (+1Cr, +2Cr, +5Cr)
4. Timer counts down live on all devices
5. Click SOLD (with leading team) or Unsold
6. Repeat

### Post-Auction
1. Click "End Auction" to show Summary Screen
2. Export results as CSV or JSON

---

## 🏏 Player Import Format

### TSV Format
```
Sr	Full Name	Country	Player Role	Batting Style	Bowling Style	Base Price
1	Babar Azam	Pakistan	Batsman	Right-Hand Bat	Right-Arm Off Break	10
2	Shaheen Shah Afridi	Pakistan	Bowler	Left-Hand Bat	Left-Arm Fast	10
```

### CSV Format
```csv
Sr,Full Name,Country,Player Role,Batting Style,Bowling Style,Base Price
1,Babar Azam,Pakistan,Batsman,Right-Hand Bat,Right-Arm Off Break,10
```

Base prices are in Crores. Supported values: `10`, `5.5`, `0.5`, etc.

---

## 📁 Project Structure

```
src/
├── app/
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Landing page
│   ├── room/[code]/
│   │   └── page.tsx        # Main room page
│   └── api/rooms/route.ts  # Room creation API
├── components/
│   ├── auction/
│   │   ├── AuctionStage.tsx    # Live auction stage
│   │   ├── BidControls.tsx     # Team bid buttons
│   │   ├── PlayerNominator.tsx # Pick next player
│   │   ├── ActivityFeed.tsx    # Live event log
│   │   ├── SetupScreen.tsx     # Pre-auction setup
│   │   └── SummaryScreen.tsx   # Post-auction results
│   ├── teams/
│   │   └── TeamGrid.tsx        # All team cards
│   ├── players/
│   │   └── PlayerPool.tsx      # Player list + filters
│   └── layout/
│       ├── RoomHeader.tsx      # Top bar
│       └── RoomSidebar.tsx     # Side panel
├── lib/
│   ├── supabase/
│   │   ├── client.ts       # Browser Supabase client
│   │   └── server.ts       # Server Supabase client
│   ├── store.ts            # Zustand global store
│   ├── utils.ts            # Helpers
│   ├── playerImport.ts     # CSV/TSV parser
│   └── hooks/
│       ├── useRealtimeRoom.ts  # All realtime subscriptions
│       ├── useTimer.ts         # Server-synced timer
│       └── useAuctionActions.ts # Auction mutations
├── types/
│   └── index.ts            # All TypeScript types
└── styles/
    └── globals.css         # Dark luxury theme
supabase/
└── migrations/
    └── 001_initial_schema.sql  # Complete DB schema
```

---

## ⚡ Key Features

| Feature | Implementation |
|---------|----------------|
| True Realtime | Supabase Realtime (WebSocket) on all tables |
| Race Condition Safety | PostgreSQL `FOR UPDATE` row locks in RPCs |
| Shareable Links | Room code in URL, session identity in sessionStorage |
| Server-synced Timer | Server stores `remaining_seconds` + `server_time`, clients interpolate |
| Equal Control Mode | No permission gate — all participants see all controls |
| Bid Validation | Server-side RPC validates budget before accepting |
| Live Presence | Supabase Presence + 15s heartbeat |
| Player Import | TSV/CSV parser with preview + validation |
| Retention System | `retain_player()` RPC with budget deduction |
| Export | CSV + JSON export of full results |

---

## 🔒 Security Notes

- RLS is enabled on all tables with public read/write (suitable for friends-only private app)
- For production hardening, add auth and user-scoped RLS policies
- The service role key is only used server-side (API routes)
- Room codes are unguessable (base-32, 6 chars = 1 billion combinations)

---

## 🎨 Design System

- **Font**: Cinzel (display/headings) + DM Sans (body) + JetBrains Mono (numbers)
- **Theme**: Dark luxury — `#080C12` base, gold accents `#C79A3B`
- **Glass**: `backdrop-filter: blur(12px)` + semi-transparent borders
- **Animations**: Framer Motion for page transitions, CSS keyframes for real-time effects
- **Team Colors**: Each team has `primaryColor` + `secondaryColor` used throughout
