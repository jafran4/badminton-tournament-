import type { Match, Team, TournamentInfo } from '../types/tournament';

export const ASSETS = {
  heroArena: '/src/assets/images/hero_badminton_arena_1798531700763.jpg',
  emblem: '/src/assets/images/tournament_emblem_1798531699287.jpg',
  trophyStage: '/src/assets/images/champion_trophy_stage_1798531700501.jpg',
  courtBanner: '/src/assets/images/court_match_banner_1798531700559.jpg',
} as const;

export const TOURNAMENT_ID = 'fbc-2026';
export const TOTAL_LEAGUE_MATCHES = 21;
export const TOTAL_KNOCKOUT_MATCHES = 3;
export const TOTAL_MATCHES = TOTAL_LEAGUE_MATCHES + TOTAL_KNOCKOUT_MATCHES;

// Blueprint validation constants synced with firestore.rules
export const SCHEMA_LIMITS = {
  tournamentName: { min: 2, max: 100 },
  venue: { min: 1, max: 100 },
  season: { min: 4, max: 16 },
  format: { min: 2, max: 80 },
  teamName: { min: 2, max: 40 },
  playerName: { min: 1, max: 50 },
  tagline: { max: 80 },
  court: { min: 1, max: 40 },
  notes: { max: 160 },
  maxSets: 3,
  maxSetPoints: 99,
} as const;

export const PATTERNS = {
  teamId: /^team-[1-7]$/,
  optionalTeamId: /^(|team-[1-7])$/,
  matchId: /^match-([1-9]|1[0-9]|2[0-4])$/,
  hexColor: /^#[0-9a-fA-F]{6}$/,
  date: /^(|[0-9]{4}-[0-9]{2}-[0-9]{2})$/,
  time: /^(|[0-9]{2}:[0-9]{2})$/,
} as const;

export const DEFAULT_TOURNAMENT: TournamentInfo = {
  id: TOURNAMENT_ID,
  name: 'BANDAR UPAZILA BADMINTON TOURNAMENT SEASON 3',
  venue: 'Main Indoor Court',
  season: 'Season 3',
  format: 'Round Robin League + Top 4 Knockout',
  formatMode: 'round_robin_knockout',
  status: 'upcoming',
  completedMatches: 0,
  leagueCompletedMatches: 0,
  championTeamId: '',
  runnerUpTeamId: '',
};

export const DEFAULT_TEAMS: Team[] = [
  {
    id: 'team-1',
    number: 1,
    name: 'Team 1',
    player1: 'Shrabon',
    player2: 'Likhon',
    tagline: 'Balanced Attack & Crisp Net Play',
    accentColor: '#F5B700',
    seedLabel: 'RR',
    hasBye: false,
  },
  {
    id: 'team-2',
    number: 2,
    name: 'Team 2',
    player1: 'Pranto',
    player2: 'Joynal Bhai',
    tagline: 'Relentless Front-Court Press',
    accentColor: '#EF4444',
    seedLabel: 'RR',
    hasBye: false,
  },
  {
    id: 'team-3',
    number: 3,
    name: 'Team 3',
    player1: 'Dipto',
    player2: 'Rakib Bhai',
    tagline: 'Precision Drop & Net Control',
    accentColor: '#F8FAFC',
    seedLabel: 'RR',
    hasBye: false,
  },
  {
    id: 'team-4',
    number: 4,
    name: 'Team 4',
    player1: 'Sohan Bhai',
    player2: 'Emon Bhai',
    tagline: 'Power Smash Specialists',
    accentColor: '#FBBF24',
    seedLabel: 'RR',
    hasBye: false,
  },
  {
    id: 'team-5',
    number: 5,
    name: 'Team 5',
    player1: 'Shajalal',
    player2: 'Sagor Bhai',
    tagline: 'All-Court Rally Engines',
    accentColor: '#FB7185',
    seedLabel: 'RR',
    hasBye: false,
  },
  {
    id: 'team-6',
    number: 6,
    name: 'Team 6',
    player1: 'Imran',
    player2: 'Taslim',
    tagline: 'Fast Rotation & Sharp Drives',
    accentColor: '#F59E0B',
    seedLabel: 'RR',
    hasBye: false,
  },
  {
    id: 'team-7',
    number: 7,
    name: 'Team 7',
    player1: 'Maruf',
    player2: 'Nirob',
    tagline: 'Fearless Attackers Every Set',
    accentColor: '#DC2626',
    seedLabel: 'RR',
    hasBye: false,
  },
];

const LEAGUE_ROUND_DATES = [
  '2026-12-30',
  '2026-12-30',
  '2026-12-31',
  '2026-12-31',
  '2027-01-01',
  '2027-01-01',
  '2027-01-02',
];

const SLOT_TIMES = ['18:00', '18:45', '19:30'];
const SLOT_COURTS = ['Court A', 'Court B', 'Court A'];

/**
 * Generates all 21 unique Round Robin pairings across 7 balanced rounds using the Circle Method.
 * Each team plays every other team exactly once (6 matches per team, 1 rest round each).
 */
export function generateRoundRobinMatches(teams: Team[] = DEFAULT_TEAMS): Match[] {
  const ordered = [...teams].sort((a, b) => a.number - b.number);
  const circle: (Team | null)[] = [...ordered, null]; // null = virtual rest slot
  const seenPairs = new Set<string>();
  const matches: Match[] = [];
  let matchNumber = 1;

  for (let roundIdx = 0; roundIdx < 7; roundIdx += 1) {
    const leagueRound = roundIdx + 1;
    let slotIdx = 0;

    for (let i = 0; i < 4; i += 1) {
      const first = circle[i];
      const second = circle[circle.length - 1 - i];
      if (!first || !second) continue;

      const pairKey = [first.id, second.id].sort().join('::');
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);

      matches.push({
        id: `match-${matchNumber}`,
        matchNumber,
        round: 'league',
        leagueRound,
        roundLabel: `League · Round ${leagueRound}`,
        court: SLOT_COURTS[slotIdx] || 'Court A',
        scheduledDate: LEAGUE_ROUND_DATES[roundIdx] || '2026-12-30',
        scheduledTime: SLOT_TIMES[slotIdx] || '18:00',
        status: 'upcoming',
        teamAId: first.id,
        teamBId: second.id,
        teamALabel: first.name,
        teamBLabel: second.name,
        sets: [],
        scoreA: 0,
        scoreB: 0,
        pointsA: 0,
        pointsB: 0,
        winnerTeamId: '',
        nextMatchId: '',
        nextSlot: '',
        notes: `Round Robin Round ${leagueRound} · Win = 2 pts`,
      });

      matchNumber += 1;
      slotIdx += 1;
    }

    // Rotate circle[1..7] clockwise while keeping circle[0] fixed
    const last = circle.pop()!;
    circle.splice(1, 0, last);
  }

  return matches;
}

export function generateKnockoutMatches(): Match[] {
  return [
    {
      id: 'match-22',
      matchNumber: 22,
      round: 'semifinal',
      leagueRound: 0,
      roundLabel: 'Semi Final 1',
      court: 'Center Court',
      scheduledDate: '2027-01-03',
      scheduledTime: '18:30',
      status: 'upcoming',
      teamAId: '',
      teamBId: '',
      teamALabel: 'Rank 1 (League)',
      teamBLabel: 'Rank 4 (League)',
      sets: [],
      scoreA: 0,
      scoreB: 0,
      pointsA: 0,
      pointsB: 0,
      winnerTeamId: '',
      nextMatchId: 'match-24',
      nextSlot: 'A',
      notes: 'Unlocks automatically after all 21 league matches finish.',
    },
    {
      id: 'match-23',
      matchNumber: 23,
      round: 'semifinal',
      leagueRound: 0,
      roundLabel: 'Semi Final 2',
      court: 'Center Court',
      scheduledDate: '2027-01-03',
      scheduledTime: '19:30',
      status: 'upcoming',
      teamAId: '',
      teamBId: '',
      teamALabel: 'Rank 2 (League)',
      teamBLabel: 'Rank 3 (League)',
      sets: [],
      scoreA: 0,
      scoreB: 0,
      pointsA: 0,
      pointsB: 0,
      winnerTeamId: '',
      nextMatchId: 'match-24',
      nextSlot: 'B',
      notes: 'Unlocks automatically after all 21 league matches finish.',
    },
    {
      id: 'match-24',
      matchNumber: 24,
      round: 'final',
      leagueRound: 0,
      roundLabel: 'Grand Final',
      court: 'Center Court',
      scheduledDate: '2027-01-03',
      scheduledTime: '20:45',
      status: 'upcoming',
      teamAId: '',
      teamBId: '',
      teamALabel: 'Winner of Semi Final 1',
      teamBLabel: 'Winner of Semi Final 2',
      sets: [],
      scoreA: 0,
      scoreB: 0,
      pointsA: 0,
      pointsB: 0,
      winnerTeamId: '',
      nextMatchId: '',
      nextSlot: '',
      notes: 'Championship deciding match.',
    },
  ];
}

export const DEFAULT_MATCHES: Match[] = [
  ...generateRoundRobinMatches(DEFAULT_TEAMS),
  ...generateKnockoutMatches(),
];

export const TEAM_COLOR_SWATCHES = [
  '#F5B700',
  '#FBBF24',
  '#FFD54F',
  '#EF4444',
  '#DC2626',
  '#FB7185',
  '#F59E0B',
  '#F8FAFC',
  '#E2E8F0',
];
