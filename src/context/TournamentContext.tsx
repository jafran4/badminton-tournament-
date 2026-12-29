import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_MATCHES, DEFAULT_TEAMS, DEFAULT_TOURNAMENT } from '../data/seedData';
import { testFirestoreConnection } from '../lib/firebase';
import { computeTeamStandings, planBracketUpdate } from '../lib/tournamentEngine';
import {
  commitBracketMatches,
  saveTeamDetails,
  saveTournamentMeta,
  seedOrResetTournament,
  subscribeMatches,
  subscribeTeams,
  subscribeTournament,
} from '../lib/tournamentService';
import type { Match, MatchStatus, SetScore, Team, TeamStanding, TournamentInfo } from '../types/tournament';

export interface ToastNotice {
  id: number;
  tone: 'success' | 'error' | 'info';
  message: string;
}

export interface MatchUpdateInput {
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
}

interface TournamentContextValue {
  tournament: TournamentInfo;
  teams: Team[];
  matches: Match[];
  standings: TeamStanding[];
  championTeam: Team | undefined;
  runnerUpTeam: Team | undefined;
  isSeeded: boolean;
  loading: boolean;
  isAdmin: boolean;
  busy: boolean;
  toast: ToastNotice | null;
  dismissToast: () => void;
  notify: (message: string, tone?: ToastNotice['tone']) => void;
  saveMatch: (
    matchId: string,
    input: MatchUpdateInput,
    clearConflictingDownstream?: boolean
  ) => Promise<{ ok: boolean; conflictingMatchIds?: string[] }>;
  saveTeam: (team: Team) => Promise<boolean>;
  saveSettings: (meta: Pick<TournamentInfo, 'name' | 'venue' | 'season' | 'format'>) => Promise<boolean>;
  syncInitialData: () => Promise<boolean>;
  resetTournamentResults: (preserveTeams: boolean) => Promise<boolean>;
}

const TournamentContext = createContext<TournamentContextValue | null>(null);

export const TournamentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tournamentDoc, setTournamentDoc] = useState<TournamentInfo | null>(null);
  const [teamsDocs, setTeamsDocs] = useState<Team[]>([]);
  const [matchesDocs, setMatchesDocs] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const notify = useCallback((message: string, tone: ToastNotice['tone'] = 'info') => {
    setToast({ id: Date.now(), tone, message });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Firestore startup connection test & live listeners
  useEffect(() => {
    let active = true;
    let unsubTournament: (() => void) | undefined;
    let unsubTeams: (() => void) | undefined;
    let unsubMatches: (() => void) | undefined;

    (async () => {
      await testFirestoreConnection();
      if (!active) return;

      let gotTournament = false;
      let gotTeams = false;
      let gotMatches = false;
      const checkDone = () => {
        if (gotTournament && gotTeams && gotMatches && active) {
          setLoading(false);
        }
      };

      try {
        unsubTournament = subscribeTournament((data) => {
          if (!active) return;
          setTournamentDoc(data);
          gotTournament = true;
          checkDone();
        });
        unsubTeams = subscribeTeams((data) => {
          if (!active) return;
          setTeamsDocs(data);
          gotTeams = true;
          checkDone();
        });
        unsubMatches = subscribeMatches((data) => {
          if (!active) return;
          setMatchesDocs(data);
          gotMatches = true;
          checkDone();
        });
      } catch (err) {
        console.error('Failed to subscribe to Firestore:', err);
        if (active) setLoading(false);
      }
    })();

    const safetyTimeout = window.setTimeout(() => {
      if (active) setLoading(false);
    }, 5000);

    return () => {
      active = false;
      window.clearTimeout(safetyTimeout);
      unsubTournament?.();
      unsubTeams?.();
      unsubMatches?.();
    };
  }, []);

  const isSeeded = Boolean(tournamentDoc && teamsDocs.length === 7 && matchesDocs.length === 6);
  const tournament = tournamentDoc ?? DEFAULT_TOURNAMENT;
  const teams = useMemo(
    () => (teamsDocs.length === 7 ? teamsDocs : DEFAULT_TEAMS),
    [teamsDocs]
  );
  const matches = useMemo(
    () => (matchesDocs.length === 6 ? matchesDocs : DEFAULT_MATCHES),
    [matchesDocs]
  );
  const standings = useMemo(() => computeTeamStandings(teams, matches), [teams, matches]);

  const championTeam = useMemo(
    () => (tournament.championTeamId ? teams.find((t) => t.id === tournament.championTeamId) : undefined),
    [teams, tournament.championTeamId]
  );
  const runnerUpTeam = useMemo(
    () => (tournament.runnerUpTeamId ? teams.find((t) => t.id === tournament.runnerUpTeamId) : undefined),
    [teams, tournament.runnerUpTeamId]
  );

  // Open admin access as requested: no login or password required.
  const isAdmin = true;

  const saveMatch = useCallback(
    async (
      matchId: string,
      input: MatchUpdateInput,
      clearConflictingDownstream = false
    ): Promise<{ ok: boolean; conflictingMatchIds?: string[] }> => {
      const plan = planBracketUpdate(matches, matchId, input, clearConflictingDownstream);
      if (plan.conflictingMatchIds.length > 0 && !clearConflictingDownstream) {
        return { ok: false, conflictingMatchIds: plan.conflictingMatchIds };
      }

      try {
        setBusy(true);
        const updatedMap = new Map(plan.updatedMatches.map((m) => [m.id, m]));
        const fullMatches = matches.map((m) => updatedMap.get(m.id) ?? m);
        await commitBracketMatches(
          isSeeded,
          fullMatches,
          plan.updatedMatches,
          plan.tournamentPatch,
          tournament,
          teams
        );
        notify('Match result saved and bracket updated.', 'success');
        return { ok: true };
      } catch (err) {
        console.error(err);
        notify('Could not save match update. Please try again.', 'error');
        return { ok: false };
      } finally {
        setBusy(false);
      }
    },
    [isSeeded, matches, notify, teams, tournament]
  );

  const saveTeam = useCallback(
    async (team: Team): Promise<boolean> => {
      try {
        setBusy(true);
        await saveTeamDetails(isSeeded, team, teams, matches, tournament);
        notify(`${team.name} updated.`, 'success');
        return true;
      } catch (err) {
        console.error(err);
        notify('Failed to update team information.', 'error');
        return false;
      } finally {
        setBusy(false);
      }
    },
    [isSeeded, matches, notify, teams, tournament]
  );

  const saveSettings = useCallback(
    async (meta: Pick<TournamentInfo, 'name' | 'venue' | 'season' | 'format'>): Promise<boolean> => {
      try {
        setBusy(true);
        await saveTournamentMeta(isSeeded, meta, tournament, teams, matches);
        notify('Tournament details saved.', 'success');
        return true;
      } catch (err) {
        console.error(err);
        notify('Failed to save tournament details.', 'error');
        return false;
      } finally {
        setBusy(false);
      }
    },
    [isSeeded, matches, notify, teams, tournament]
  );

  const syncInitialData = useCallback(async (): Promise<boolean> => {
    try {
      setBusy(true);
      await seedOrResetTournament();
      notify('Tournament database initialized with all 7 teams and 6 matches.', 'success');
      return true;
    } catch (err) {
      console.error(err);
      notify('Failed to initialize database.', 'error');
      return false;
    } finally {
      setBusy(false);
    }
  }, [notify]);

  const resetTournamentResults = useCallback(
    async (preserveTeams: boolean): Promise<boolean> => {
      try {
        setBusy(true);
        await seedOrResetTournament({
          preserveTeams: preserveTeams ? teams : undefined,
          preserveTournamentMeta: preserveTeams
            ? {
                name: tournament.name,
                venue: tournament.venue,
                season: tournament.season,
                format: tournament.format,
              }
            : undefined,
        });
        notify(
          preserveTeams
            ? 'All match scores reset while keeping team info.'
            : 'Tournament fully reset to default teams and fixtures.',
          'success'
        );
        return true;
      } catch (err) {
        console.error(err);
        notify('Failed to reset tournament.', 'error');
        return false;
      } finally {
        setBusy(false);
      }
    },
    [notify, teams, tournament]
  );

  const value: TournamentContextValue = {
    tournament,
    teams,
    matches,
    standings,
    championTeam,
    runnerUpTeam,
    isSeeded,
    loading,
    isAdmin,
    busy,
    toast,
    dismissToast,
    notify,
    saveMatch,
    saveTeam,
    saveSettings,
    syncInitialData,
    resetTournamentResults,
  };

  return <TournamentContext.Provider value={value}>{children}</TournamentContext.Provider>;
};

export function useTournament(): TournamentContextValue {
  const ctx = useContext(TournamentContext);
  if (!ctx) {
    throw new Error('useTournament must be used inside TournamentProvider');
  }
  return ctx;
}
