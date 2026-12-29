import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { DEFAULT_MATCHES, DEFAULT_TEAMS, DEFAULT_TOURNAMENT } from '../data/seedData';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  testFirestoreConnection,
} from '../lib/firebase';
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

export interface AdminPasscodeStatus {
  loaded: boolean;
  envConfigured: boolean;
  claimed: boolean;
  authenticated: boolean;
  adminId: string | null;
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
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  adminPasscodeStatus: AdminPasscodeStatus;
  isPasscodeUnlocked: boolean;
  busy: boolean;
  toast: ToastNotice | null;
  dismissToast: () => void;
  notify: (message: string, tone?: ToastNotice['tone']) => void;
  signInAdmin: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  refreshAdminStatus: () => Promise<void>;
  setupAdminCredentials: (adminId: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginAdminCredentials: (adminId: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdminCredentials: () => Promise<void>;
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
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAllowlistAdmin, setIsAllowlistAdmin] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminPasscodeStatus, setAdminPasscodeStatus] = useState<AdminPasscodeStatus>({
    loaded: false,
    envConfigured: false,
    claimed: false,
    authenticated: false,
    adminId: null,
  });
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

  // Auth listener & optional /admins/{uid} lookup
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified) {
        if (nextUser.email?.toLowerCase() === ADMIN_EMAIL) {
          setIsAllowlistAdmin(true);
        } else {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
            setIsAllowlistAdmin(adminSnap.exists());
          } catch {
            setIsAllowlistAdmin(false);
          }
        }
      } else {
        setIsAllowlistAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshAdminStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/status', {
        cache: 'no-store',
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json',
          ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
        },
      });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        setAdminPasscodeStatus((prev) => ({ ...prev, loaded: true }));
        return;
      }
      const data = (await res.json()) as {
        envConfigured: boolean;
        claimed: boolean;
        authenticated: boolean;
        adminId: string | null;
      };
      setAdminPasscodeStatus({
        loaded: true,
        envConfigured: Boolean(data.envConfigured),
        claimed: Boolean(data.claimed),
        authenticated: Boolean(data.authenticated),
        adminId: data.adminId,
      });
    } catch {
      setAdminPasscodeStatus((prev) => ({ ...prev, loaded: true }));
    }
  }, [adminToken]);

  // Load server Admin ID/password setup status (never stores tokens in localStorage)
  useEffect(() => {
    void refreshAdminStatus();
  }, [refreshAdminStatus]);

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

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      (user.email?.toLowerCase() === ADMIN_EMAIL || isAllowlistAdmin)
  );

  const signInAdmin = useCallback(async () => {
    try {
      setBusy(true);
      await signInWithPopup(auth, googleProvider);
      notify('Signed in successfully.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        notify('Google sign-in could not be completed. Please try again.', 'error');
      }
    } finally {
      setBusy(false);
    }
  }, [notify]);

  const signOutAdmin = useCallback(async () => {
    try {
      setBusy(true);
      await signOut(auth);
      notify('Signed out of Google account.', 'info');
    } catch {
      notify('Unable to sign out right now.', 'error');
    } finally {
      setBusy(false);
    }
  }, [notify]);

  const setupAdminCredentials = useCallback(
    async (adminId: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        setBusy(true);
        const res = await fetch('/api/admin/setup', {
          method: 'POST',
          cache: 'no-store',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ adminId, password }),
        });
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          return {
            ok: false,
            error: `Server returned an unexpected response (HTTP ${res.status}). Refresh the page and try again.`,
          };
        }
        const data = (await res.json()) as {
          authenticated?: boolean;
          adminId?: string;
          token?: string;
          error?: string;
        };
        if (res.status === 409) {
          await refreshAdminStatus();
          return { ok: false, error: data.error || 'Admin credentials are already configured. Try signing in instead.' };
        }
        if (!res.ok || !data.token) {
          return { ok: false, error: data.error || 'Could not set up admin credentials.' };
        }
        setAdminToken(data.token);
        setAdminPasscodeStatus({
          loaded: true,
          envConfigured: false,
          claimed: true,
          authenticated: true,
          adminId: data.adminId || adminId.trim(),
        });
        notify('Admin credentials saved and signed in.', 'success');
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        return {
          ok: false,
          error: msg
            ? `Unable to reach server (${msg}). Make sure the app preview has finished reloading.`
            : 'Unable to reach server. Please try again.',
        };
      } finally {
        setBusy(false);
      }
    },
    [notify, refreshAdminStatus]
  );

  const loginAdminCredentials = useCallback(
    async (adminId: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        setBusy(true);
        const res = await fetch('/api/admin/login', {
          method: 'POST',
          cache: 'no-store',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ adminId, password }),
        });
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          return {
            ok: false,
            error: `Server returned an unexpected response (HTTP ${res.status}). Refresh the page and try again.`,
          };
        }
        const data = (await res.json()) as {
          authenticated?: boolean;
          adminId?: string;
          token?: string;
          error?: string;
        };
        if (res.status === 409) {
          await refreshAdminStatus();
          return { ok: false, error: data.error || 'Complete first-run setup first.' };
        }
        if (!res.ok || !data.token) {
          return { ok: false, error: data.error || 'Invalid Admin ID or password.' };
        }
        setAdminToken(data.token);
        setAdminPasscodeStatus((prev) => ({
          ...prev,
          loaded: true,
          authenticated: true,
          adminId: data.adminId || adminId.trim(),
        }));
        notify('Admin console unlocked.', 'success');
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        return {
          ok: false,
          error: msg
            ? `Unable to reach server (${msg}). Make sure the app preview has finished reloading.`
            : 'Unable to reach server. Please try again.',
        };
      } finally {
        setBusy(false);
      }
    },
    [notify, refreshAdminStatus]
  );

  const logoutAdminCredentials = useCallback(async () => {
    try {
      setBusy(true);
      if (adminToken) {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      }
    } catch {
      // Clear local in-memory token even if network call fails.
    } finally {
      setAdminToken(null);
      setAdminPasscodeStatus((prev) => ({
        ...prev,
        authenticated: false,
        adminId: null,
      }));
      setBusy(false);
      notify('Signed out of Admin ID session.', 'info');
    }
  }, [adminToken, notify]);

  const isPasscodeUnlocked = Boolean(adminToken && adminPasscodeStatus.authenticated);

  const saveMatch = useCallback(
    async (
      matchId: string,
      input: MatchUpdateInput,
      clearConflictingDownstream = false
    ): Promise<{ ok: boolean; conflictingMatchIds?: string[] }> => {
      if (!isAdmin) {
        notify('Admin sign-in is required to update match results.', 'error');
        return { ok: false };
      }

      const plan = planBracketUpdate(matches, matchId, input, clearConflictingDownstream);
      if (plan.conflictingMatchIds.length > 0 && !clearConflictingDownstream) {
        return { ok: false, conflictingMatchIds: plan.conflictingMatchIds };
      }

      try {
        setBusy(true);
        // Merge updated docs for initial seed safety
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
        notify('Could not save match update. Check permissions and try again.', 'error');
        return { ok: false };
      } finally {
        setBusy(false);
      }
    },
    [isAdmin, isSeeded, matches, notify, teams, tournament]
  );

  const saveTeam = useCallback(
    async (team: Team): Promise<boolean> => {
      if (!isAdmin) {
        notify('Admin sign-in is required to edit team information.', 'error');
        return false;
      }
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
    [isAdmin, isSeeded, matches, notify, teams, tournament]
  );

  const saveSettings = useCallback(
    async (meta: Pick<TournamentInfo, 'name' | 'venue' | 'season' | 'format'>): Promise<boolean> => {
      if (!isAdmin) {
        notify('Admin sign-in is required to change tournament settings.', 'error');
        return false;
      }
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
    [isAdmin, isSeeded, matches, notify, teams, tournament]
  );

  const syncInitialData = useCallback(async (): Promise<boolean> => {
    if (!isAdmin) {
      notify('Admin sign-in is required to initialize the database.', 'error');
      return false;
    }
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
  }, [isAdmin, notify]);

  const resetTournamentResults = useCallback(
    async (preserveTeams: boolean): Promise<boolean> => {
      if (!isAdmin) {
        notify('Admin sign-in is required to reset tournament results.', 'error');
        return false;
      }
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
    [isAdmin, notify, teams, tournament]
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
    authReady,
    user,
    isAdmin,
    adminPasscodeStatus,
    isPasscodeUnlocked,
    busy,
    toast,
    dismissToast,
    notify,
    signInAdmin,
    signOutAdmin,
    refreshAdminStatus,
    setupAdminCredentials,
    loginAdminCredentials,
    logoutAdminCredentials,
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
