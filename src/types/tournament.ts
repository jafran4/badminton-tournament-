export type TournamentStatus = 'upcoming' | 'live' | 'completed';
export type MatchStatus = 'upcoming' | 'live' | 'completed';
export type MatchRound = 'league' | 'semifinal' | 'final';
export type NextSlot = '' | 'A' | 'B';
export type SeedLabel = 'RR' | 'BYE' | 'QF';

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
  formatMode: 'round_robin_knockout';
  status: TournamentStatus;
  completedMatches: number;
  leagueCompletedMatches: number;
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
  leagueRound: number;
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

export type TeamStage =
  | 'Champion'
  | 'Runner-Up'
  | 'Semi-Finalist'
  | 'Qualified (SF)'
  | 'Eliminated'
  | 'Top 4 Pace'
  | 'In League';

export interface TeamStanding {
  team: Team;
  rank: number;
  played: number;
  wins: number;
  losses: number;
  points: number;
  setsWon: number;
  setsLost: number;
  pointsFor: number;
  pointsAgainst: number;
  pointDiff: number;
  stage: TeamStage;
  qualified: boolean;
  eliminated: boolean;
  h2hNote?: string;
  form?: ('W' | 'L')[];
}

export type AppView = 'dashboard' | 'standings' | 'matches' | 'bracket' | 'teams' | 'champion' | 'admin';
