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
    where('matchNumber', '<=', 6),
    orderBy('matchNumber', 'asc'),
    limit(10)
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

/**
 * Atomically seeds or resets the entire tournament (1 tournament doc + 7 team docs + 6 match docs = 14 docs).
 */
export async function seedOrResetTournament(options?: {
  preserveTeams?: Team[];
  preserveTournamentMeta?: Pick<TournamentInfo, 'name' | 'venue' | 'season' | 'format'>;
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    const meta = options?.preserveTournamentMeta;
    const tournamentPayload: TournamentInfo = {
      ...DEFAULT_TOURNAMENT,
      name: (meta?.name || DEFAULT_TOURNAMENT.name).trim().slice(0, SCHEMA_LIMITS.tournamentName.max),
      venue: (meta?.venue || DEFAULT_TOURNAMENT.venue).trim().slice(0, SCHEMA_LIMITS.venue.max),
      season: (meta?.season || DEFAULT_TOURNAMENT.season).trim().slice(0, SCHEMA_LIMITS.season.max),
      format: (meta?.format || DEFAULT_TOURNAMENT.format).trim().slice(0, SCHEMA_LIMITS.format.max),
      status: 'upcoming',
      completedMatches: 0,
      championTeamId: '',
      runnerUpTeamId: '',
      updatedAt: serverTimestamp(),
    };
    batch.set(doc(db, 'tournament', TOURNAMENT_ID), tournamentPayload);

    const teamsToWrite = options?.preserveTeams?.length === 7 ? options.preserveTeams : DEFAULT_TEAMS;
    for (const team of teamsToWrite) {
      batch.set(doc(db, 'teams', team.id), {
        id: team.id,
        number: team.number,
        name: team.name.trim().slice(0, SCHEMA_LIMITS.teamName.max),
        player1: team.player1.trim().slice(0, SCHEMA_LIMITS.playerName.max),
        player2: team.player2.trim().slice(0, SCHEMA_LIMITS.playerName.max),
        tagline: team.tagline.trim().slice(0, SCHEMA_LIMITS.tagline.max),
        accentColor: PATTERNS.hexColor.test(team.accentColor) ? team.accentColor : '#00E676',
        seedLabel: team.seedLabel,
        hasBye: team.hasBye,
        updatedAt: serverTimestamp(),
      });
    }

    for (const match of DEFAULT_MATCHES) {
      batch.set(doc(db, 'matches', match.id), {
        id: match.id,
        matchNumber: match.matchNumber,
        round: match.round,
        roundLabel: match.roundLabel,
        court: match.court,
        scheduledDate: match.scheduledDate,
        scheduledTime: match.scheduledTime,
        status: 'upcoming',
        teamAId: match.teamAId,
        teamBId: match.teamBId,
        teamALabel: match.teamALabel,
        teamBLabel: match.teamBLabel,
        sets: [],
        scoreA: 0,
        scoreB: 0,
        pointsA: 0,
        pointsB: 0,
        winnerTeamId: '',
        nextMatchId: match.nextMatchId,
        nextSlot: match.nextSlot,
        notes: match.notes,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'tournament/seed');
  }
}

/**
 * Atomically saves updated match result(s), cascaded bracket slots, and tournament summary.
 */
export async function commitBracketMatches(
  isSeeded: boolean,
  allMatches: Match[],
  updatedMatches: Match[],
  tournamentPatch: Pick<TournamentInfo, 'status' | 'completedMatches' | 'championTeamId' | 'runnerUpTeamId'>,
  currentTournament: TournamentInfo,
  currentTeams: Team[]
): Promise<void> {
  try {
    const batch = writeBatch(db);

    if (!isSeeded) {
      for (const team of currentTeams) {
        batch.set(doc(db, 'teams', team.id), {
          ...team,
          updatedAt: serverTimestamp(),
        });
      }
      for (const m of allMatches) {
        batch.set(doc(db, 'matches', m.id), {
          id: m.id,
          matchNumber: m.matchNumber,
          round: m.round,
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
        });
      }
      batch.set(doc(db, 'tournament', TOURNAMENT_ID), {
        ...currentTournament,
        ...tournamentPatch,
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
        status: tournamentPatch.status,
        completedMatches: tournamentPatch.completedMatches,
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
  const sanitized: Team = {
    id: team.id,
    number: team.number,
    name: team.name.trim().slice(0, SCHEMA_LIMITS.teamName.max),
    player1: team.player1.trim().slice(0, SCHEMA_LIMITS.playerName.max),
    player2: team.player2.trim().slice(0, SCHEMA_LIMITS.playerName.max),
    tagline: team.tagline.trim().slice(0, SCHEMA_LIMITS.tagline.max),
    accentColor: PATTERNS.hexColor.test(team.accentColor) ? team.accentColor : '#00E676',
    seedLabel: team.seedLabel,
    hasBye: team.hasBye,
  };

  try {
    if (!isSeeded) {
      const mergedTeams = allTeams.map((t) => (t.id === sanitized.id ? sanitized : t));
      const batch = writeBatch(db);
      batch.set(doc(db, 'tournament', TOURNAMENT_ID), { ...tournament, updatedAt: serverTimestamp() });
      for (const t of mergedTeams) {
        batch.set(doc(db, 'teams', t.id), { ...t, updatedAt: serverTimestamp() });
      }
      for (const m of allMatches) {
        batch.set(doc(db, 'matches', m.id), { ...m, updatedAt: serverTimestamp() });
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
        ...currentTournament,
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
      for (const t of allTeams) {
        batch.set(doc(db, 'teams', t.id), { ...t, updatedAt: serverTimestamp() });
      }
      for (const m of allMatches) {
        batch.set(doc(db, 'matches', m.id), { ...m, updatedAt: serverTimestamp() });
      }
      await batch.commit();
      return;
    }

    await updateDoc(doc(db, 'tournament', TOURNAMENT_ID), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tournament/${TOURNAMENT_ID}`);
  }
}
