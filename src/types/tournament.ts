export type TournamentStatus = 'upcoming' | 'live' | 'completed';
export type MatchStatus = 'upcoming' | 'live' | 'completed';
export type MatchRound = 'quarterfinal' | 'semifinal' | 'final';
export type NextSlot = '' | 'A' | 'B';
export type SeedLabel = 'BYE' | 'QF';

export interface SetScore {
  a: number;
  b: number;
}

export interface TournamentInfo {
  id: string;
  name: string;
  venue: string;
  season: string;
  format: string;
  status: TournamentStatus;
  completedMatches: number;
  championTeamId: string;
  runnerUpTeamId: string;
  updatedAt?: unknown;
}

export interface Team {
  id: string;
  number: number;
  name: string;
  player1: string;
  player2: string;
  tagline: string;
  accentColor: string;
  seedLabel: SeedLabel;
  hasBye: boolean;
  updatedAt?: unknown;
}

export interface Match {
  id: string;
  matchNumber: number;
  round: MatchRound;
  roundLabel: string;
  court: string;
  scheduledDate: string;
  scheduledTime: string;
  status: MatchStatus;
  teamAId: string;
  teamBId: string;
  teamALabel: string;
  teamBLabel: string;
  sets: SetScore[];
  scoreA: number;
  scoreB: number;
  pointsA: number;
  pointsB: number;
  winnerTeamId: string;
  nextMatchId: string;
  nextSlot: NextSlot;
  notes: string;
  updatedAt?: unknown;
}

export interface TeamStanding {
  team: Team;
  played: number;
  wins: number;
  losses: number;
  setsWon: number;
  setsLost: number;
  pointsFor: number;
  pointsAgainst: number;
  stage: 'Champion' | 'Runner-Up' | 'Semi-Finalist' | 'Quarter-Finalist' | 'BYE to Semi Final' | 'Active';
  eliminated: boolean;
}

export type AppView = 'dashboard' | 'bracket' | 'matches' | 'teams' | 'champion' | 'admin';
