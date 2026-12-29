import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_MATCHES,
  DEFAULT_TEAMS,
  DEFAULT_TOURNAMENT,
  PATTERNS,
  SCHEMA_LIMITS,
  TOTAL_MATCHES,
  TOURNAMENT_ID,
} from '../data/seedData';
import type { Match, Team, TournamentInfo } from '../types/tournament';
import { db, handleFirestoreError, OperationType } from './firebase';

export function subscribeTournament(
  onData: (data: TournamentInfo | null) => void
): () => void {
  const path = `tournament/${TOURNAMENT_ID}`;
  return onSnapshot(
    doc(db, 'tournament', TOURNAMENT_ID),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(snap.data() as TournamentInfo);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeTeams(
  onData: (teams: Team[]) => void
): () => void {
  const path = 'teams';
  const q = query(
    collection(db, path),
    where('number', '>=', 1),
    where('number', '<=', 7),
    orderBy('number', 'asc'),
    limit(10)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => d.data() as Team);
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeMatches(
  onData: (matches: Match[]) => void
): () => void {
  const path = 'matches';
  const q = query(
    collection(db, path),
    where('matchNumber', '>=', 1),
    where('matchNumber', '<=', TOTAL_MATCHES),
    orderBy('matchNumber', 'asc'),
    limit(30)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => d.data() as Match);
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

function serializeMatch(m: Match) {
  return {
    id: m.id,
    matchNumber: m.matchNumber,
    round: m.round,
    leagueRound: m.leagueRound,
    roundLabel: m.roundLabel,
    court: m.court,
    scheduledDate: m.scheduledDate,
    scheduledTime: m.scheduledTime,
    status: m.status,
    teamAId: m.teamAId,
    teamBId: m.teamBId,
    teamALabel: m.teamALabel,
    teamBLabel: m.teamBLabel,
    sets: m.sets,
    scoreA: m.scoreA,
    scoreB: m.scoreB,
    pointsA: m.pointsA,
    pointsB: m.pointsB,
    winnerTeamId: m.winnerTeamId,
    nextMatchId: m.nextMatchId,
    nextSlot: m.nextSlot,
    notes: m.notes,
    updatedAt: serverTimestamp(),
  };
}

function serializeTeam(t: Team) {
  return {
    id: t.id,
    number: t.number,
    name: t.name.trim().slice(0, SCHEMA_LIMITS.teamName.max),
    player1: t.player1.trim().slice(0, SCHEMA_LIMITS.playerName.max),
    player2: t.player2.trim().slice(0, SCHEMA_LIMITS.playerName.max),
    tagline: t.tagline.trim().slice(0, SCHEMA_LIMITS.tagline.max),
    accentColor: PATTERNS.hexColor.test(t.accentColor) ? t.accentColor : '#F5B700',
    seedLabel: t.seedLabel,
    hasBye: t.hasBye,
    updatedAt: serverTimestamp(),
  };
}

/**
 * Atomically seeds or resets the entire 24-match Round Robin + Knockout tournament
 * (1 tournament doc + 7 team docs + 24 match docs = 32 docs in a single batch).
 */
export async function seedOrResetTournament(options?: {
  preserveTeams?: Team[];
  preserveTournamentMeta?: Pick<TournamentInfo, 'name' | 'venue' | 'season' | 'format'>;
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    const meta = options?.preserveTournamentMeta;
    const tournamentPayload = {
      id: TOURNAMENT_ID,
      name: (meta?.name || DEFAULT_TOURNAMENT.name).trim().slice(0, SCHEMA_LIMITS.tournamentName.max),
      venue: (meta?.venue || DEFAULT_TOURNAMENT.venue).trim().slice(0, SCHEMA_LIMITS.venue.max),
      season: (meta?.season || DEFAULT_TOURNAMENT.season).trim().slice(0, SCHEMA_LIMITS.season.max),
      format: (meta?.format || DEFAULT_TOURNAMENT.format).trim().slice(0, SCHEMA_LIMITS.format.max),
      formatMode: 'round_robin_knockout' as const,
      status: 'upcoming' as const,
      completedMatches: 0,
      leagueCompletedMatches: 0,
      championTeamId: '',
      runnerUpTeamId: '',
      updatedAt: serverTimestamp(),
    };
    batch.set(doc(db, 'tournament', TOURNAMENT_ID), tournamentPayload);

    const teamsToWrite = options?.preserveTeams?.length === 7 ? options.preserveTeams : DEFAULT_TEAMS;
    for (const team of teamsToWrite) {
      batch.set(doc(db, 'teams', team.id), serializeTeam({ ...team, seedLabel: 'RR', hasBye: false }));
    }

    for (const match of DEFAULT_MATCHES) {
      batch.set(doc(db, 'matches', match.id), serializeMatch(match));
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'tournament/seed');
  }
}

/**
 * Atomically saves updated match result(s), cascaded Top-4 knockout slots, and tournament summary.
 */
export async function commitBracketMatches(
  isSeeded: boolean,
  allMatches: Match[],
  updatedMatches: Match[],
  tournamentPatch: Pick<
    TournamentInfo,
    'status' | 'completedMatches' | 'leagueCompletedMatches' | 'championTeamId' | 'runnerUpTeamId'
  >,
  currentTournament: TournamentInfo,
  currentTeams: Team[]
): Promise<void> {
  try {
    const batch = writeBatch(db);

    if (!isSeeded) {
      for (const team of currentTeams) {
        batch.set(doc(db, 'teams', team.id), serializeTeam(team));
      }
      for (const m of allMatches) {
        batch.set(doc(db, 'matches', m.id), serializeMatch(m));
      }
      batch.set(doc(db, 'tournament', TOURNAMENT_ID), {
        id: currentTournament.id,
        name: currentTournament.name,
        venue: currentTournament.venue,
        season: currentTournament.season,
        format: currentTournament.format,
        formatMode: 'round_robin_knockout',
        status: tournamentPatch.status,
        completedMatches: tournamentPatch.completedMatches,
        leagueCompletedMatches: tournamentPatch.leagueCompletedMatches,
        championTeamId: tournamentPatch.championTeamId,
        runnerUpTeamId: tournamentPatch.runnerUpTeamId,
        updatedAt: serverTimestamp(),
      });
    } else {
      for (const m of updatedMatches) {
        batch.update(doc(db, 'matches', m.id), {
          court: m.court,
          scheduledDate: m.scheduledDate,
          scheduledTime: m.scheduledTime,
          status: m.status,
          teamAId: m.teamAId,
          teamBId: m.teamBId,
          teamALabel: m.teamALabel,
          teamBLabel: m.teamBLabel,
          sets: m.sets,
          scoreA: m.scoreA,
          scoreB: m.scoreB,
          pointsA: m.pointsA,
          pointsB: m.pointsB,
          winnerTeamId: m.winnerTeamId,
          notes: m.notes,
          updatedAt: serverTimestamp(),
        });
      }
      batch.update(doc(db, 'tournament', TOURNAMENT_ID), {
        formatMode: 'round_robin_knockout',
        status: tournamentPatch.status,
        completedMatches: tournamentPatch.completedMatches,
        leagueCompletedMatches: tournamentPatch.leagueCompletedMatches,
        championTeamId: tournamentPatch.championTeamId,
        runnerUpTeamId: tournamentPatch.runnerUpTeamId,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'matches/batch');
  }
}

export async function saveTeamDetails(
  isSeeded: boolean,
  team: Team,
  allTeams: Team[],
  allMatches: Match[],
  tournament: TournamentInfo
): Promise<void> {
  const sanitized = {
    ...team,
    name: team.name.trim().slice(0, SCHEMA_LIMITS.teamName.max),
    player1: team.player1.trim().slice(0, SCHEMA_LIMITS.playerName.max),
    player2: team.player2.trim().slice(0, SCHEMA_LIMITS.playerName.max),
    tagline: team.tagline.trim().slice(0, SCHEMA_LIMITS.tagline.max),
    accentColor: PATTERNS.hexColor.test(team.accentColor) ? team.accentColor : '#F5B700',
  };

  try {
    if (!isSeeded) {
      const mergedTeams = allTeams.map((t) => (t.id === sanitized.id ? sanitized : t));
      const batch = writeBatch(db);
      batch.set(doc(db, 'tournament', TOURNAMENT_ID), {
        id: tournament.id,
        name: tournament.name,
        venue: tournament.venue,
        season: tournament.season,
        format: tournament.format,
        formatMode: 'round_robin_knockout',
        status: tournament.status,
        completedMatches: tournament.completedMatches,
        leagueCompletedMatches: tournament.leagueCompletedMatches,
        championTeamId: tournament.championTeamId,
        runnerUpTeamId: tournament.runnerUpTeamId,
        updatedAt: serverTimestamp(),
      });
      for (const t of mergedTeams) {
        batch.set(doc(db, 'teams', t.id), serializeTeam(t));
      }
      for (const m of allMatches) {
        batch.set(doc(db, 'matches', m.id), serializeMatch(m));
      }
      await batch.commit();
      return;
    }

    await updateDoc(doc(db, 'teams', sanitized.id), {
      name: sanitized.name,
      player1: sanitized.player1,
      player2: sanitized.player2,
      tagline: sanitized.tagline,
      accentColor: sanitized.accentColor,
      seedLabel: sanitized.seedLabel,
      hasBye: sanitized.hasBye,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `teams/${team.id}`);
  }
}

export async function saveTournamentMeta(
  isSeeded: boolean,
  meta: Pick<TournamentInfo, 'name' | 'venue' | 'season' | 'format'>,
  currentTournament: TournamentInfo,
  allTeams: Team[],
  allMatches: Match[]
): Promise<void> {
  const sanitized = {
    name: meta.name.trim().slice(0, SCHEMA_LIMITS.tournamentName.max),
    venue: meta.venue.trim().slice(0, SCHEMA_LIMITS.venue.max),
    season: meta.season.trim().slice(0, SCHEMA_LIMITS.season.max),
    format: meta.format.trim().slice(0, SCHEMA_LIMITS.format.max),
  };

  try {
    if (!isSeeded) {
      const batch = writeBatch(db);
      batch.set(doc(db, 'tournament', TOURNAMENT_ID), {
        id: currentTournament.id,
        ...sanitized,
        formatMode: 'round_robin_knockout',
        status: currentTournament.status,
        completedMatches: currentTournament.completedMatches,
        leagueCompletedMatches: currentTournament.leagueCompletedMatches,
        championTeamId: currentTournament.championTeamId,
        runnerUpTeamId: currentTournament.runnerUpTeamId,
        updatedAt: serverTimestamp(),
      });
      for (const t of allTeams) {
        batch.set(doc(db, 'teams', t.id), serializeTeam(t));
      }
      for (const m of allMatches) {
        batch.set(doc(db, 'matches', m.id), serializeMatch(m));
      }
      await batch.commit();
      return;
    }

    await updateDoc(doc(db, 'tournament', TOURNAMENT_ID), {
      ...sanitized,
      formatMode: 'round_robin_knockout',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tournament/${TOURNAMENT_ID}`);
  }
}
