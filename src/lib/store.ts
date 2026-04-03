import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type {
  Room,
  Team,
  Player,
  AuctionState,
  TimerState,
  RoomMember,
  ActivityLogEntry,
  Bid,
  Purchase,
  ParticipantIdentity,
} from '@/types';

interface RoomStore {
  // Identity
  participant: ParticipantIdentity | null;
  setParticipant: (p: ParticipantIdentity) => void;

  // Room data
  room: Room | null;
  teams: Team[];
  players: Player[];
  auctionState: AuctionState | null;
  timerState: TimerState | null;
  members: RoomMember[];
  activityLog: ActivityLogEntry[];
  recentBids: Bid[];
  purchases: Purchase[];

  // UI state
  isLoading: boolean;
  error: string | null;
  activeTab: string;
  soundEnabled: boolean;

  // Setters
  setRoom: (room: Room) => void;
  setTeams: (teams: Team[]) => void;
  updateTeam: (team: Team) => void;
  setPlayers: (players: Player[]) => void;
  updatePlayer: (player: Player) => void;
  setAuctionState: (state: AuctionState) => void;
  setTimerState: (state: TimerState) => void;
  setMembers: (members: RoomMember[]) => void;
  updateMember: (member: RoomMember) => void;
  addActivityEntry: (entry: ActivityLogEntry) => void;
  setActivityLog: (log: ActivityLogEntry[]) => void;
  addBid: (bid: Bid) => void;
  setRecentBids: (bids: Bid[]) => void;
  addPurchase: (purchase: Purchase) => void;
  setPurchases: (purchases: Purchase[]) => void;
  setIsLoading: (v: boolean) => void;
  setError: (e: string | null) => void;
  setActiveTab: (tab: string) => void;
  setSoundEnabled: (v: boolean) => void;
  reset: () => void;
}

const initialState = {
  participant: null,
  room: null,
  teams: [],
  players: [],
  auctionState: null,
  timerState: null,
  members: [],
  activityLog: [],
  recentBids: [],
  purchases: [],
  isLoading: false,
  error: null,
  activeTab: 'auction',
  soundEnabled: true,
};

export const useRoomStore = create<RoomStore>()(
  subscribeWithSelector((set) => ({
    ...initialState,

    setParticipant: (p) => set({ participant: p }),
    setRoom: (room) => set({ room }),
    setTeams: (teams) => set({ teams }),
    updateTeam: (team) =>
      set((state) => ({
        teams: state.teams.map((t) => (t.id === team.id ? team : t)),
      })),
    setPlayers: (players) => set({ players }),
    updatePlayer: (player) =>
      set((state) => ({
        players: state.players.map((p) => (p.id === player.id ? player : p)),
      })),
    setAuctionState: (auctionState) => set({ auctionState }),
    setTimerState: (timerState) => set({ timerState }),
    setMembers: (members) => set({ members }),
    updateMember: (member) =>
      set((state) => ({
        members: state.members.map((m) =>
          m.participant_id === member.participant_id ? member : m
        ),
      })),
    addActivityEntry: (entry) =>
      set((state) => ({
        activityLog: [entry, ...state.activityLog].slice(0, 200),
      })),
    setActivityLog: (activityLog) => set({ activityLog }),
    addBid: (bid) =>
      set((state) => ({
        recentBids: [bid, ...state.recentBids].slice(0, 50),
      })),
    setRecentBids: (recentBids) => set({ recentBids }),
    addPurchase: (purchase) =>
      set((state) => ({
        purchases: [...state.purchases, purchase],
      })),
    setPurchases: (purchases) => set({ purchases }),
    setIsLoading: (isLoading) => set({ isLoading }),
    setError: (error) => set({ error }),
    setActiveTab: (activeTab) => set({ activeTab }),
    setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
    reset: () => set(initialState),
  }))
);

// Derived selectors
export const selectCurrentPlayer = (state: RoomStore) => {
  if (!state.auctionState?.current_player_id) return null;
  return state.players.find((p) => p.id === state.auctionState!.current_player_id) ?? null;
};

export const selectLeadingTeam = (state: RoomStore) => {
  if (!state.auctionState?.leading_team_id) return null;
  return state.teams.find((t) => t.id === state.auctionState!.leading_team_id) ?? null;
};

export const selectOnlineMembers = (state: RoomStore) =>
  state.members.filter((m) => m.is_online);

export const selectAvailablePlayers = (state: RoomStore) =>
  state.players.filter((p) => p.status === 'available');

export const selectRetainedPlayers = (state: RoomStore) =>
  state.players.filter((p) => p.status === 'retained');

export const selectTeamPlayers = (teamId: string) => (state: RoomStore) =>
  state.players.filter(
    (p) =>
      p.assigned_team_id === teamId &&
      (p.status === 'sold' || p.status === 'retained')
  );
