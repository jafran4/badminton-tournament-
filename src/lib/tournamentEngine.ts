import type { Match, MatchStatus, SetScore, Team, TeamStanding, TournamentInfo } from '../types/tournament';
import { PATTERNS, SCHEMA_LIMITS, TOTAL_LEAGUE_MATCHES } from '../data/seedData';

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

export function getLeagueMatches(matches: Match[]): Match[] {
  return matches.filter((m) => m.round === 'league');
}

export function getKnockoutMatches(matches: Match[]): Match[] {
  return matches.filter((m) => m.round !== 'league');
}

export function isLeagueComplete(matches: Match[]): boolean {
  const league = getLeagueMatches(matches);
  return league.length >= TOTAL_LEAGUE_MATCHES && league.every((m) => m.status === 'completed');
}

export function hasDuplicateLeaguePairings(matches: Match[]): boolean {
  const seen = new Set<string>();
  for (const m of getLeagueMatches(matches)) {
    if (!m.teamAId || !m.teamBId) continue;
    const key = [m.teamAId, m.teamBId].sort().join('::');
    if (seen.has(key)) return true;
    seen.add(key);
  }
  return false;
}

function getHeadToHeadWinner(teamAId: string, teamBId: string, leagueMatches: Match[]): string {
  const match = leagueMatches.find(
    (m) =>
      m.status === 'completed' &&
      ((m.teamAId === teamAId && m.teamBId === teamBId) ||
        (m.teamAId === teamBId && m.teamBId === teamAId))
  );
  return match?.winnerTeamId || '';
}

function getMiniLeagueStats(tiedIds: Set<string>, leagueMatches: Match[]): Map<string, { pts: number; pd: number; pf: number }> {
  const map = new Map<string, { pts: number; pd: number; pf: number }>();
  for (const id of tiedIds) {
    map.set(id, { pts: 0, pd: 0, pf: 0 });
  }
  for (const m of leagueMatches) {
    if (m.status !== 'completed') continue;
    if (!tiedIds.has(m.teamAId) || !tiedIds.has(m.teamBId)) continue;
    const aStats = map.get(m.teamAId)!;
    const bStats = map.get(m.teamBId)!;
    aStats.pf += m.pointsA;
    aStats.pd += m.pointsA - m.pointsB;
    bStats.pf += m.pointsB;
    bStats.pd += m.pointsB - m.pointsA;
    if (m.winnerTeamId === m.teamAId) aStats.pts += 2;
    else if (m.winnerTeamId === m.teamBId) bStats.pts += 2;
  }
  return map;
}

/**
 * Computes live Round Robin Points Table sorted by:
 * 1. Total Points (Win = 2, Loss = 0)
 * 2. Point Difference (PF - PA)
 * 3. Total Points Scored (PF)
 * 4. Head-to-Head results among tied teams
 */
export function computeTeamStandings(teams: Team[], matches: Match[]): TeamStanding[] {
  const leagueMatches = getLeagueMatches(matches);
  const leagueCompletedCount = leagueMatches.filter((m) => m.status === 'completed').length;
  const leagueFinished = leagueMatches.length >= TOTAL_LEAGUE_MATCHES && leagueCompletedCount === leagueMatches.length;

  const sf1 = matches.find((m) => m.id === 'match-22');
  const sf2 = matches.find((m) => m.id === 'match-23');
  const finalMatch = matches.find((m) => m.id === 'match-24');

  const championId = finalMatch?.status === 'completed' ? finalMatch.winnerTeamId : '';
  const runnerUpId =
    finalMatch?.status === 'completed' && championId
      ? finalMatch.teamAId === championId
        ? finalMatch.teamBId
        : finalMatch.teamAId
      : '';

  const sfLosers = new Set<string>();
  for (const sf of [sf1, sf2]) {
    if (sf && sf.status === 'completed' && sf.winnerTeamId) {
      const loser = sf.teamAId === sf.winnerTeamId ? sf.teamBId : sf.teamAId;
      if (loser) sfLosers.add(loser);
    }
  }

  const orderedLeagueMatches = [...leagueMatches].sort((a, b) => a.matchNumber - b.matchNumber);

  const baseRows = teams.map((team) => {
    let played = 0;
    let wins = 0;
    let losses = 0;
    let setsWon = 0;
    let setsLost = 0;
    let pointsFor = 0;
    let pointsAgainst = 0;
    const form: ('W' | 'L')[] = [];

    for (const m of orderedLeagueMatches) {
      if (m.status !== 'completed') continue;
      const isA = m.teamAId === team.id;
      const isB = m.teamBId === team.id;
      if (!isA && !isB) continue;

      const setSumA = m.sets.reduce((sum, s) => sum + (Number(s.a) || 0), 0);
      const setSumB = m.sets.reduce((sum, s) => sum + (Number(s.b) || 0), 0);
      const matchPtsA = m.pointsA > 0 || m.pointsB > 0 ? m.pointsA : setSumA;
      const matchPtsB = m.pointsA > 0 || m.pointsB > 0 ? m.pointsB : setSumB;

      played += 1;
      setsWon += isA ? m.scoreA : m.scoreB;
      setsLost += isA ? m.scoreB : m.scoreA;
      pointsFor += isA ? matchPtsA : matchPtsB;
      pointsAgainst += isA ? matchPtsB : matchPtsA;
      if (m.winnerTeamId === team.id) {
        wins += 1;
        form.push('W');
      } else {
        losses += 1;
        form.push('L');
      }
    }

    return {
      team,
      played,
      wins,
      losses,
      points: wins * 2,
      setsWon,
      setsLost,
      pointsFor,
      pointsAgainst,
      pointDiff: pointsFor - pointsAgainst,
      h2hNote: undefined as string | undefined,
      form,
    };
  });

  // Group ties on (points, pointDiff, pointsFor) to apply exact head-to-head tiebreaker
  const sortWithH2H = (rows: typeof baseRows): typeof baseRows => {
    const primarySorted = [...rows].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
      if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
      return a.team.number - b.team.number;
    });

    const result: typeof baseRows = [];
    let i = 0;
    while (i < primarySorted.length) {
      let j = i + 1;
      while (
        j < primarySorted.length &&
        primarySorted[j].points === primarySorted[i].points &&
        primarySorted[j].pointDiff === primarySorted[i].pointDiff &&
        primarySorted[j].pointsFor === primarySorted[i].pointsFor
      ) {
        j += 1;
      }

      const group = primarySorted.slice(i, j);
      if (group.length === 2) {
        const winnerId = getHeadToHeadWinner(group[0].team.id, group[1].team.id, leagueMatches);
        if (winnerId === group[1].team.id) {
          group[1].h2hNote = `Won H2H vs ${group[0].team.name}`;
          result.push(group[1], group[0]);
        } else if (winnerId === group[0].team.id) {
          group[0].h2hNote = `Won H2H vs ${group[1].team.name}`;
          result.push(group[0], group[1]);
        } else {
          result.push(...group);
        }
      } else if (group.length > 2) {
        const tiedSet = new Set(group.map((g) => g.team.id));
        const mini = getMiniLeagueStats(tiedSet, leagueMatches);
        const hasAnyMiniResult = Array.from(mini.values()).some((v) => v.pts > 0 || v.pf > 0);
        group.sort((a, b) => {
          const ma = mini.get(a.team.id)!;
          const mb = mini.get(b.team.id)!;
          if (mb.pts !== ma.pts) return mb.pts - ma.pts;
          if (mb.pd !== ma.pd) return mb.pd - ma.pd;
          if (mb.pf !== ma.pf) return mb.pf - ma.pf;
          return a.team.number - b.team.number;
        });
        if (hasAnyMiniResult) {
          group[0].h2hNote = 'Leads H2H tiebreaker';
        }
        result.push(...group);
      } else {
        result.push(...group);
      }
      i = j;
    }

    return result;
  };

  const sorted = sortWithH2H(baseRows);

  return sorted.map((row, idx) => {
    const rank = idx + 1;
    const isTop4 = rank <= 4;
    let stage: TeamStanding['stage'] = 'In League';
    let qualified = false;
    let eliminated = false;

    if (championId === row.team.id) {
      stage = 'Champion';
      qualified = true;
    } else if (runnerUpId === row.team.id) {
      stage = 'Runner-Up';
      qualified = true;
    } else if (sfLosers.has(row.team.id)) {
      stage = 'Semi-Finalist';
      qualified = true;
      eliminated = true;
    } else if (leagueFinished) {
      if (isTop4) {
        stage = 'Qualified (SF)';
        qualified = true;
      } else {
        stage = 'Eliminated';
        eliminated = true;
      }
    } else {
      stage = isTop4 && leagueCompletedCount > 0 ? 'Top 4 Pace' : 'In League';
    }

    return {
      ...row,
      rank,
      stage,
      qualified,
      eliminated,
    };
  });
}

export interface BracketUpdatePlan {
  updatedMatches: Match[];
  conflictingMatchIds: string[];
  tournamentPatch: Pick<
    TournamentInfo,
    'status' | 'completedMatches' | 'leagueCompletedMatches' | 'championTeamId' | 'runnerUpTeamId'
  >;
}

/**
 * Recomputes standings, top-4 Semi Final matchups (Rank 1 vs 4, Rank 2 vs 3), Grand Final slot,
 * and tournament summary after any match edit.
 */
export function planBracketUpdate(
  teams: Team[],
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

  const changedMatches = new Map<string, Match>();
  changedMatches.set(targetMatchId, updatedTarget);
  const conflictingMatchIds: string[] = [];

  const allAfterTarget = currentMatches.map((m) => byId.get(m.id)!);
  const leagueFinished = isLeagueComplete(allAfterTarget);
  const standings = computeTeamStandings(teams, allAfterTarget);

  // Desired Semi Final slots based on completed league table
  const expectedSf1A = leagueFinished ? standings[0]?.team.id || '' : '';
  const expectedSf1B = leagueFinished ? standings[3]?.team.id || '' : '';
  const expectedSf2A = leagueFinished ? standings[1]?.team.id || '' : '';
  const expectedSf2B = leagueFinished ? standings[2]?.team.id || '' : '';

  const applyKnockoutSlotUpdate = (matchId: string, nextA: string, nextB: string) => {
    const m = byId.get(matchId);
    if (!m) return;
    if (m.teamAId === nextA && m.teamBId === nextB) return;

    const hasProgress = m.status !== 'upcoming' || m.winnerTeamId !== '' || m.sets.length > 0;
    if (hasProgress && !clearConflictingDownstream) {
      conflictingMatchIds.push(matchId);
      return;
    }

    const updated: Match = {
      ...m,
      teamAId: nextA,
      teamBId: nextB,
      ...(hasProgress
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
    byId.set(matchId, updated);
    changedMatches.set(matchId, updated);
  };

  applyKnockoutSlotUpdate('match-22', expectedSf1A, expectedSf1B);
  applyKnockoutSlotUpdate('match-23', expectedSf2A, expectedSf2B);

  // Propagate Semi Final winners into Grand Final (match-24)
  const sf1 = byId.get('match-22');
  const sf2 = byId.get('match-23');
  const expectedFinalA = sf1?.status === 'completed' ? sf1.winnerTeamId : '';
  const expectedFinalB = sf2?.status === 'completed' ? sf2.winnerTeamId : '';
  applyKnockoutSlotUpdate('match-24', expectedFinalA, expectedFinalB);

  const finalSnapshot = currentMatches.map((m) => byId.get(m.id)!);

  return {
    updatedMatches: Array.from(changedMatches.values()),
    conflictingMatchIds,
    tournamentPatch: deriveTournamentSummary(finalSnapshot),
  };
}

export function deriveTournamentSummary(
  matches: Match[]
): Pick<
  TournamentInfo,
  'status' | 'completedMatches' | 'leagueCompletedMatches' | 'championTeamId' | 'runnerUpTeamId'
> {
  const completedMatches = matches.filter((m) => m.status === 'completed').length;
  const leagueCompletedMatches = getLeagueMatches(matches).filter((m) => m.status === 'completed').length;
  const hasLive = matches.some((m) => m.status === 'live');
  const finalMatch = matches.find((m) => m.id === 'match-24');

  if (finalMatch && finalMatch.status === 'completed' && finalMatch.winnerTeamId) {
    const runnerUpTeamId =
      finalMatch.winnerTeamId === finalMatch.teamAId
        ? finalMatch.teamBId
        : finalMatch.teamAId;
    return {
      status: 'completed',
      completedMatches,
      leagueCompletedMatches,
      championTeamId: finalMatch.winnerTeamId,
      runnerUpTeamId,
    };
  }

  return {
    status: hasLive || completedMatches > 0 ? 'live' : 'upcoming',
    completedMatches,
    leagueCompletedMatches,
    championTeamId: '',
    runnerUpTeamId: '',
  };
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
  return matches.find((m) => m.id === 'match-24') || matches[matches.length - 1];
}
