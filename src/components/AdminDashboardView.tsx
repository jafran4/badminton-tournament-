import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Database,
  Edit3,
  LogOut,
  RotateCcw,
  Shield,
  Trophy,
} from 'lucide-react';
import { TEAM_COLOR_SWATCHES } from '../data/seedData';
import { useTournament } from '../context/TournamentContext';
import { ADMIN_EMAIL } from '../lib/firebase';
import {
  formatSchedule,
  formatTeamDisplay,
  getTeamById,
} from '../lib/tournamentEngine';
import type { Match, Team } from '../types/tournament';

interface AdminDashboardViewProps {
  onInspectMatch: (match: Match) => void;
}

type AdminTab = 'matches' | 'teams' | 'settings';

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  onInspectMatch,
}) => {
  const {
    tournament,
    teams,
    matches,
    isSeeded,
    user,
    isAdmin,
    busy,
    signInAdmin,
    signOutAdmin,
    saveTeam,
    saveSettings,
    syncInitialData,
    resetTournamentResults,
  } = useTournament();

  const [tab, setTab] = useState<AdminTab>('matches');
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [resetConfirmMode, setResetConfirmMode] = useState<'scores' | 'full' | null>(null);

  const [settingsForm, setSettingsForm] = useState({
    name: tournament.name,
    venue: tournament.venue,
    season: tournament.season,
    format: tournament.format,
  });

  useEffect(() => {
    setSettingsForm({
      name: tournament.name,
      venue: tournament.venue,
      season: tournament.season,
      format: tournament.format,
    });
  }, [tournament.name, tournament.venue, tournament.season, tournament.format]);

  if (!user) {
    return (
      <div className="py-12 sm:py-20 flex items-center justify-center animate-fade-up">
        <div className="glass-panel-strong max-w-md w-full rounded-2xl p-8 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#00E676]/30 bg-[#00E676]/10 text-[#00E676]">
            <Shield className="h-7 w-7" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
            Admin Console
          </h1>
          <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
            Sign in with your authorized Google account to enter match scores, control match statuses, manage team details, and reset tournament fixtures.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={signInAdmin}
            className="mt-7 w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#00E676] hover:bg-[#00C853] px-5 py-3 text-sm font-semibold text-[#060807] transition-colors cursor-pointer min-h-[48px] disabled:opacity-50"
          >
            <Shield className="h-4 w-4" />
            {busy ? 'Opening Google Sign-In...' : 'Sign in with Google'}
          </button>
          <p className="mt-4 text-xs text-zinc-500">
            Protected by Firebase Authentication & Firestore rules.
          </p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="py-12 sm:py-20 flex items-center justify-center animate-fade-up">
        <div className="glass-panel-strong max-w-md w-full rounded-2xl p-8 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h1 className="font-display text-3xl font-bold text-white">
            Viewer Access Only
          </h1>
          <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
            Signed in as <strong className="text-white">{user.email}</strong>. Only the configured tournament administrator ({ADMIN_EMAIL}) can modify scores and tournament data.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={signOutAdmin}
            className="mt-6 inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer min-h-[44px]"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const handleSaveTeamSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeam) return;
    if (!editingTeam.player1.trim() || !editingTeam.player2.trim()) return;
    const ok = await saveTeam(editingTeam);
    if (ok) setEditingTeam(null);
  };

  const handleSaveSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm.name.trim()) return;
    await saveSettings(settingsForm);
  };

  return (
    <div className="space-y-8 pb-10 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <div className="text-xs font-medium text-[#00E676]">
            Authenticated Admin · {user.email}
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white mt-1">
            Admin Dashboard
          </h1>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={signOutAdmin}
          className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] px-4 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer min-h-[40px] self-start sm:self-auto"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>

      {/* First-Time Firestore Initialization Prompt */}
      {!isSeeded && (
        <div className="rounded-2xl border border-[#00E676]/40 bg-[#0d1812] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="h-5 w-5 text-[#00E676] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-white">
                Initialize Cloud Database
              </h2>
              <p className="mt-1 text-xs text-zinc-300 leading-relaxed">
                Your Firestore database is ready. Click Initialize to persist all 7 teams and 6 knockout fixtures so updates sync live for everyone.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={syncInitialData}
            className="rounded-lg bg-[#00E676] hover:bg-[#00C853] px-4 py-2.5 text-xs font-semibold text-[#060807] transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] disabled:opacity-50"
          >
            {busy ? 'Syncing...' : 'Initialize Database'}
          </button>
        </div>
      )}

      {/* Admin Sub-Navigation */}
      <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-black/40 p-1 overflow-x-auto max-w-full">
        {(
          [
            { id: 'matches', label: 'Matches & Scores' },
            { id: 'teams', label: 'Manage Teams' },
            { id: 'settings', label: 'Settings & Reset' },
          ] as { id: AdminTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer min-h-[38px] ${
              tab === item.id
                ? 'bg-[#00E676] text-[#060807]'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Matches & Scores */}
      {tab === 'matches' && (
        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.02] text-xs font-medium text-zinc-400">
                  <th className="py-3.5 pl-5 pr-3">Match</th>
                  <th className="py-3.5 px-3">Pairing</th>
                  <th className="py-3.5 px-3">Schedule</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-3 text-center">Score</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {matches.map((m) => {
                  const tA = getTeamById(teams, m.teamAId);
                  const tB = getTeamById(teams, m.teamBId);
                  const winner = getTeamById(teams, m.winnerTeamId);
                  return (
                    <tr key={m.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-4 pl-5 pr-3">
                        <div className="font-mono-num text-xs text-[#00E676]">M{m.matchNumber}</div>
                        <div className="text-xs text-zinc-400">{m.roundLabel}</div>
                      </td>
                      <td className="py-4 px-3">
                        <div className="font-medium text-white">
                          {formatTeamDisplay(tA, m.teamALabel)}
                        </div>
                        <div className="text-xs text-zinc-500 mt-0.5">
                          vs {formatTeamDisplay(tB, m.teamBLabel)}
                        </div>
                        {winner && (
                          <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#00E676]">
                            <Trophy className="h-3 w-3" />
                            Winner: {winner.player1} + {winner.player2}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-3 text-xs text-zinc-300 font-mono-num whitespace-nowrap">
                        <div>{m.court}</div>
                        <div className="text-zinc-500 mt-0.5">
                          {formatSchedule(m.scheduledDate, m.scheduledTime)}
                        </div>
                      </td>
                      <td className="py-4 px-3 text-xs whitespace-nowrap">
                        <span
                          className={
                            m.status === 'live'
                              ? 'font-semibold text-[#00E676]'
                              : m.status === 'completed'
                              ? 'font-medium text-white'
                              : 'text-zinc-400'
                          }
                        >
                          {m.status === 'live'
                            ? 'Live'
                            : m.status === 'completed'
                            ? 'Completed'
                            : 'Upcoming'}
                        </span>
                      </td>
                      <td className="py-4 px-3 text-center font-mono-num font-bold text-white whitespace-nowrap">
                        {m.status === 'upcoming' ? '– : –' : `${m.scoreA} : ${m.scoreB}`}
                      </td>
                      <td className="py-4 pl-3 pr-5 text-right">
                        <button
                          type="button"
                          onClick={() => onInspectMatch(m)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#00E676] hover:bg-[#00C853] px-3.5 py-2 text-xs font-semibold text-[#060807] cursor-pointer whitespace-nowrap min-h-[36px]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Manage Teams */}
      {tab === 'teams' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {teams.map((team) => (
            <div
              key={team.id}
              className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono-num text-xs font-semibold"
                    style={{ color: team.accentColor }}
                  >
                    {team.name} · {team.seedLabel}
                  </span>
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-white/20"
                    style={{ backgroundColor: team.accentColor }}
                  />
                </div>
                <div className="font-display text-2xl font-bold text-white mt-2">
                  {team.player1} + {team.player2}
                </div>
                <p className="text-xs text-zinc-400 mt-1">{team.tagline}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingTeam({ ...team })}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/12 hover:bg-white/[0.08] py-2 text-xs font-semibold text-white cursor-pointer min-h-[40px]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Team Info
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Settings & Reset */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveSettingsSubmit}
            className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-5"
          >
            <h2 className="font-display text-2xl font-bold text-white">
              Tournament Details
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Tournament Title</label>
                <input
                  type="text"
                  maxLength={100}
                  value={settingsForm.name}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, name: e.target.value }))}
                  className="h-11 w-full rounded-lg border border-white/10 bg-black/50 px-3.5 text-sm text-white focus:border-[#00E676] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Venue / Court</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={settingsForm.venue}
                    onChange={(e) => setSettingsForm((s) => ({ ...s, venue: e.target.value }))}
                    className="h-11 w-full rounded-lg border border-white/10 bg-black/50 px-3.5 text-sm text-white focus:border-[#00E676] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Season</label>
                  <input
                    type="text"
                    maxLength={16}
                    value={settingsForm.season}
                    onChange={(e) => setSettingsForm((s) => ({ ...s, season: e.target.value }))}
                    className="h-11 w-full rounded-lg border border-white/10 bg-black/50 px-3.5 text-sm text-white focus:border-[#00E676] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Match Format Label</label>
                <input
                  type="text"
                  maxLength={80}
                  value={settingsForm.format}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, format: e.target.value }))}
                  className="h-11 w-full rounded-lg border border-white/10 bg-black/50 px-3.5 text-sm text-white focus:border-[#00E676] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-[#00E676] hover:bg-[#00C853] px-5 py-2.5 text-xs font-semibold text-[#060807] cursor-pointer min-h-[42px] disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              {busy ? 'Saving...' : 'Save Details'}
            </button>
          </form>

          <div className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-5 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                Reset Tournament
              </h2>
              <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                Clear all entered scores and bracket progressions to start a fresh knockout run. Team 1 automatically stays seeded with a Quarter Final BYE.
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => setResetConfirmMode('scores')}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 px-4 py-3 text-xs font-semibold text-amber-200 cursor-pointer min-h-[44px] disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Match Results (Keep Teams)
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setResetConfirmMode('full')}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-red-500/35 bg-red-500/10 hover:bg-red-500/20 px-4 py-3 text-xs font-semibold text-red-200 cursor-pointer min-h-[44px] disabled:opacity-50"
              >
                <AlertTriangle className="h-4 w-4" />
                Full Reset to Official Defaults
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Team Modal */}
      {editingTeam && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-6"
          onClick={() => setEditingTeam(null)}
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveTeamSubmit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel-strong w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-2xl font-bold text-white">
              Edit {editingTeam.name}
            </h2>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Player 1</label>
              <input
                type="text"
                maxLength={50}
                required
                value={editingTeam.player1}
                onChange={(e) => setEditingTeam({ ...editingTeam, player1: e.target.value })}
                className="h-10 w-full rounded-lg border border-white/10 bg-black/50 px-3 text-sm text-white focus:border-[#00E676] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Player 2</label>
              <input
                type="text"
                maxLength={50}
                required
                value={editingTeam.player2}
                onChange={(e) => setEditingTeam({ ...editingTeam, player2: e.target.value })}
                className="h-10 w-full rounded-lg border border-white/10 bg-black/50 px-3 text-sm text-white focus:border-[#00E676] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Team Tagline</label>
              <input
                type="text"
                maxLength={80}
                value={editingTeam.tagline}
                onChange={(e) => setEditingTeam({ ...editingTeam, tagline: e.target.value })}
                className="h-10 w-full rounded-lg border border-white/10 bg-black/50 px-3 text-sm text-white focus:border-[#00E676] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-2">Accent Color</label>
              <div className="flex flex-wrap gap-2">
                {TEAM_COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select color ${hex}`}
                    onClick={() => setEditingTeam({ ...editingTeam, accentColor: hex })}
                    className={`h-8 w-8 rounded-full border-2 cursor-pointer transition-transform ${
                      editingTeam.accentColor === hex
                        ? 'border-white scale-110'
                        : 'border-transparent hover:scale-105'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => setEditingTeam(null)}
                className="rounded-lg border border-white/12 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-[#00E676] hover:bg-[#00C853] px-4 py-2 text-xs font-semibold text-[#060807] cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Saving...' : 'Save Team'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {resetConfirmMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-6"
          onClick={() => setResetConfirmMode(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel-strong max-w-sm w-full rounded-2xl p-6 text-center"
          >
            <AlertTriangle className="mx-auto h-8 w-8 text-amber-400 mb-3" />
            <h2 className="font-display text-2xl font-bold text-white">
              {resetConfirmMode === 'scores'
                ? 'Reset All Match Results?'
                : 'Full Tournament Reset?'}
            </h2>
            <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
              {resetConfirmMode === 'scores'
                ? 'Every match score, winner, and bracket progression will be cleared back to Upcoming while preserving your current team names.'
                : 'All scores, custom team edits, and tournament details will revert to the original Friends Badminton Championship 2026 defaults.'}
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setResetConfirmMode(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-white hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const preserve = resetConfirmMode === 'scores';
                  setResetConfirmMode(null);
                  await resetTournamentResults(preserve);
                }}
                className="rounded-lg bg-red-500 hover:bg-red-400 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
