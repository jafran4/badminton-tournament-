import type { Match, MatchStatus, SetScore, Team, TeamStanding, TournamentInfo } from '../types/tournament';
import { PATTERNS, SCHEMA_LIMITS } from '../data/seedData';

export interface ScoreComputation {
  sanitizedSets: SetScore[];
  scoreA: number;
  scoreB: number;
  pointsA: number;
  pointsB: number;
  winnerSide: 'A' | 'B' | null;
  error: string | null;
}

export function formatTeamDisplay(team: Team | undefined, fallbackLabel: string): string {
  if (!team) return fallbackLabel;
  return `${team.player1} + ${team.player2}`;
}

export function getTeamById(teams: Team[], id: string): Team | undefined {
  if (!id) return undefined;
  return teams.find((t) => t.id === id);
}

export function formatSchedule(date: string, time: string): string {
  if (!date && !time) return 'Schedule TBD';
  let dateLabel = date;
  if (date && PATTERNS.date.test(date)) {
    const parsed = new Date(`${date}T12:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      dateLabel = parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  }
  if (!time) return dateLabel;
  const [hStr, mStr] = time.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return `${dateLabel} · ${time}`;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  const timeLabel = `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
  return dateLabel ? `${dateLabel} · ${timeLabel}` : timeLabel;
}

export function formatSetLine(sets: SetScore[]): string {
  if (!sets.length) return 'No sets played yet';
  return sets.map((s) => `${s.a}-${s.b}`).join('  /  ');
}

export function isValidBwfGame(a: number, b: number): boolean {
  if (a === b) return false;
  const hi = Math.max(a, b);
  const lo = Math.min(a, b);
  if (hi < 21) return false;
  if (hi === 21) return lo <= 19;
  if (hi < 30) return hi - lo === 2;
  if (hi === 30) return lo === 28 || lo === 29;
  return false;
}

export function computeMatchScore(
  sets: SetScore[],
  strictBwf: boolean,
  requireWinner: boolean
): ScoreComputation {
  const activeSets = sets
    .slice(0, SCHEMA_LIMITS.maxSets)
    .map((s) => ({
      a: Math.max(0, Math.min(SCHEMA_LIMITS.maxSetPoints, Math.trunc(Number(s.a) || 0))),
      b: Math.max(0, Math.min(SCHEMA_LIMITS.maxSetPoints, Math.trunc(Number(s.b) || 0))),
    }))
    .filter((s) => s.a > 0 || s.b > 0);

  let scoreA = 0;
  let scoreB = 0;
  let pointsA = 0;
  let pointsB = 0;

  for (let i = 0; i < activeSets.length; i += 1) {
    const s = activeSets[i];
    pointsA += s.a;
    pointsB += s.b;
    if (strictBwf && requireWinner && !isValidBwfGame(s.a, s.b)) {
      return {
        sanitizedSets: activeSets,
        scoreA,
        scoreB,
        pointsA,
        pointsB,
        winnerSide: null,
        error: `Set ${i + 1} (${s.a}-${s.b}) is not a standard 21-pt badminton score. Disable BWF validation for custom point formats.`,
      };
    }
    if (s.a > s.b) scoreA += 1;
    else if (s.b > s.a) scoreB += 1;
  }

  let winnerSide: 'A' | 'B' | null = null;
  if (scoreA > scoreB) winnerSide = 'A';
  else if (scoreB > scoreA) winnerSide = 'B';
  else if (pointsA > pointsB) winnerSide = 'A';
  else if (pointsB > pointsA) winnerSide = 'B';

  if (requireWinner) {
    if (activeSets.length === 0) {
      return {
        sanitizedSets: activeSets,
        scoreA,
        scoreB,
        pointsA,
        pointsB,
        winnerSide: null,
        error: 'Enter at least one set score before marking the match completed.',
      };
    }
    if (!winnerSide) {
      return {
        sanitizedSets: activeSets,
        scoreA,
        scoreB,
        pointsA,
        pointsB,
        winnerSide: null,
        error: 'A completed match cannot end in a tie. Enter decisive scores to determine a winner.',
      };
    }
  }

  return {
    sanitizedSets: activeSets,
    scoreA,
    scoreB,
    pointsA,
    pointsB,
    winnerSide,
    error: null,
  };
}

export interface BracketUpdatePlan {
  updatedMatches: Match[];
  conflictingMatchIds: string[];
  tournamentPatch: Pick<TournamentInfo, 'status' | 'completedMatches' | 'championTeamId' | 'runnerUpTeamId'>;
}

/**
 * Recomputes downstream match slots & tournament summary after editing a single match.
 * Detects conflicting results if a downstream match already started/completed with a different team.
 */
export function planBracketUpdate(
  currentMatches: Match[],
  targetMatchId: string,
  patch: {
    court: string;
    scheduledDate: string;
    scheduledTime: string;
    status: MatchStatus;
    sets: SetScore[];
    scoreA: number;
    scoreB: number;
    pointsA: number;
    pointsB: number;
    winnerTeamId: string;
    notes: string;
  },
  clearConflictingDownstream: boolean
): BracketUpdatePlan {
  const byId = new Map<string, Match>(currentMatches.map((m) => [m.id, { ...m, sets: [...m.sets] }]));
  const target = byId.get(targetMatchId);
  if (!target) {
    return {
      updatedMatches: currentMatches,
      conflictingMatchIds: [],
      tournamentPatch: deriveTournamentSummary(currentMatches),
    };
  }

  const nextWinner = patch.status === 'completed' ? patch.winnerTeamId : '';
  const updatedTarget: Match = {
    ...target,
    court: patch.court.trim().slice(0, SCHEMA_LIMITS.court.max),
    scheduledDate: PATTERNS.date.test(patch.scheduledDate) ? patch.scheduledDate : target.scheduledDate,
    scheduledTime: PATTERNS.time.test(patch.scheduledTime) ? patch.scheduledTime : target.scheduledTime,
    status: patch.status,
    sets: patch.sets.slice(0, SCHEMA_LIMITS.maxSets),
    scoreA: patch.scoreA,
    scoreB: patch.scoreB,
    pointsA: patch.pointsA,
    pointsB: patch.pointsB,
    winnerTeamId: nextWinner,
    notes: patch.notes.trim().slice(0, SCHEMA_LIMITS.notes.max),
  };
  byId.set(targetMatchId, updatedTarget);

  const conflictingMatchIds: string[] = [];
  const changedMatches = new Map<string, Match>();
  changedMatches.set(targetMatchId, updatedTarget);

  // Propagate deterministically through Quarter Finals -> Semi Finals -> Grand Final
  const propagationOrder = ['match-1', 'match-2', 'match-3', 'match-4', 'match-5', 'match-6'];
  for (const id of propagationOrder) {
    const m = byId.get(id);
    if (!m || !m.nextMatchId || !m.nextSlot) continue;
    const downstream = byId.get(m.nextMatchId);
    if (!downstream) continue;

    const expectedTeamId = m.status === 'completed' ? m.winnerTeamId : '';
    const slotKey = m.nextSlot === 'A' ? 'teamAId' : 'teamBId';
    const previousSlotTeamId = downstream[slotKey];

    if (previousSlotTeamId !== expectedTeamId) {
      const hasDownstreamProgress =
        downstream.status !== 'upcoming' ||
        downstream.winnerTeamId !== '' ||
        downstream.sets.length > 0;

      if (hasDownstreamProgress && !clearConflictingDownstream) {
        conflictingMatchIds.push(downstream.id);
        continue;
      }

      const nextDownstream: Match = {
        ...downstream,
        [slotKey]: expectedTeamId,
        ...(hasDownstreamProgress
          ? {
              status: 'upcoming' as MatchStatus,
              sets: [],
              scoreA: 0,
              scoreB: 0,
              pointsA: 0,
              pointsB: 0,
              winnerTeamId: '',
            }
          : {}),
      };
      byId.set(downstream.id, nextDownstream);
      changedMatches.set(downstream.id, nextDownstream);
    }
  }

  const allUpdated = propagationOrder
    .map((id) => byId.get(id))
    .filter((m): m is Match => Boolean(m));

  return {
    updatedMatches: Array.from(changedMatches.values()),
    conflictingMatchIds,
    tournamentPatch: deriveTournamentSummary(allUpdated),
  };
}

export function deriveTournamentSummary(
  matches: Match[]
): Pick<TournamentInfo, 'status' | 'completedMatches' | 'championTeamId' | 'runnerUpTeamId'> {
  const completedMatches = matches.filter((m) => m.status === 'completed').length;
  const hasLive = matches.some((m) => m.status === 'live');
  const finalMatch = matches.find((m) => m.id === 'match-6');

  if (finalMatch && finalMatch.status === 'completed' && finalMatch.winnerTeamId) {
    const runnerUpTeamId =
      finalMatch.winnerTeamId === finalMatch.teamAId
        ? finalMatch.teamBId
        : finalMatch.teamAId;
    return {
      status: 'completed',
      completedMatches,
      championTeamId: finalMatch.winnerTeamId,
      runnerUpTeamId,
    };
  }

  return {
    status: hasLive || completedMatches > 0 ? 'live' : 'upcoming',
    completedMatches,
    championTeamId: '',
    runnerUpTeamId: '',
  };
}

export function computeTeamStandings(teams: Team[], matches: Match[]): TeamStanding[] {
  const finalMatch = matches.find((m) => m.id === 'match-6');
  const championId = finalMatch?.status === 'completed' ? finalMatch.winnerTeamId : '';
  const runnerUpId =
    finalMatch?.status === 'completed' && championId
      ? finalMatch.teamAId === championId
        ? finalMatch.teamBId
        : finalMatch.teamAId
      : '';

  return teams.map((team) => {
    let played = 0;
    let wins = 0;
    let losses = 0;
    let setsWon = 0;
    let setsLost = 0;
    let pointsFor = 0;
    let pointsAgainst = 0;
    let eliminated = false;
    let furthestRound: 'qf' | 'sf' | 'f' = team.hasBye ? 'sf' : 'qf';

    for (const m of matches) {
      const isA = m.teamAId === team.id;
      const isB = m.teamBId === team.id;
      if (!isA && !isB) continue;

      if (m.round === 'final') furthestRound = 'f';
      else if (m.round === 'semifinal' && furthestRound !== 'f') furthestRound = 'sf';

      if (m.status === 'completed') {
        played += 1;
        setsWon += isA ? m.scoreA : m.scoreB;
        setsLost += isA ? m.scoreB : m.scoreA;
        pointsFor += isA ? m.pointsA : m.pointsB;
        pointsAgainst += isA ? m.pointsB : m.pointsA;
        if (m.winnerTeamId === team.id) {
          wins += 1;
        } else {
          losses += 1;
          eliminated = true;
        }
      }
    }

    let stage: TeamStanding['stage'] = 'Active';
    if (championId === team.id) stage = 'Champion';
    else if (runnerUpId === team.id) stage = 'Runner-Up';
    else if (eliminated && furthestRound === 'sf') stage = 'Semi-Finalist';
    else if (eliminated && furthestRound === 'qf') stage = 'Quarter-Finalist';
    else if (team.hasBye && played === 0) stage = 'BYE to Semi Final';
    else stage = 'Active';

    return {
      team,
      played,
      wins,
      losses,
      setsWon,
      setsLost,
      pointsFor,
      pointsAgainst,
      stage,
      eliminated,
    };
  });
}

export function getSpotlightMatch(matches: Match[]): Match | undefined {
  const live = matches.find((m) => m.status === 'live');
  if (live) return live;
  const readyUpcoming = matches.find(
    (m) => m.status === 'upcoming' && m.teamAId !== '' && m.teamBId !== ''
  );
  if (readyUpcoming) return readyUpcoming;
  const anyUpcoming = matches.find((m) => m.status === 'upcoming');
  if (anyUpcoming) return anyUpcoming;
  return matches.find((m) => m.id === 'match-6') || matches[matches.length - 1];
}
