import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Database,
  Edit3,
  Lock,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { TEAM_COLOR_SWATCHES, TOTAL_LEAGUE_MATCHES, TOTAL_MATCHES } from '../data/seedData';
import { useTournament } from '../context/TournamentContext';
import {
  formatSchedule,
  formatTeamDisplay,
  getTeamById,
  hasDuplicateLeaguePairings,
} from '../lib/tournamentEngine';
import type { Match, Team } from '../types/tournament';

interface AdminDashboardViewProps {
  onInspectMatch: (match: Match) => void;
}

type AdminTab = 'matches' | 'teams' | 'settings';
type MatchFilter = 'all' | 'league' | 'knockout';

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  onInspectMatch,
}) => {
  const {
    tournament,
    teams,
    matches,
    leagueCompletedCount,
    leagueDone,
    isSeeded,
    needsMigrationToRR,
    busy,
    saveTeam,
    saveSettings,
    syncInitialData,
    resetTournamentResults,
  } = useTournament();

  const [tab, setTab] = useState<AdminTab>('matches');
  const [matchFilter, setMatchFilter] = useState<MatchFilter>('all');
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [resetConfirmMode, setResetConfirmMode] = useState<'scores' | 'full' | null>(null);

  const hasDuplicates = hasDuplicateLeaguePairings(matches);
  const filteredMatches =
    matchFilter === 'league'
      ? matches.filter((m) => m.round === 'league')
      : matchFilter === 'knockout'
      ? matches.filter((m) => m.round !== 'league')
      : matches;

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
          <div className="text-xs font-semibold text-[#7DD3FC]">
            Open Tournament Desk
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white mt-1">
            Admin Dashboard
          </h1>
          <p className="mt-2 text-sm text-zinc-300">
            Update match scores, statuses, schedules, team details, or reset tournament results directly. Changes sync live to Firestore.
          </p>
        </div>
      </div>

      {/* First-Time / Legacy Migration Firestore Initialization Prompt */}
      {(!isSeeded || needsMigrationToRR) && (
        <div className="glass-panel-ice rounded-3xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="h-5 w-5 text-[#7DD3FC] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-white">
                {needsMigrationToRR
                  ? 'Upgrade Database to Round Robin + Knockout'
                  : 'Initialize Cloud Database'}
              </h2>
              <p className="mt-1 text-xs text-zinc-200/85 leading-relaxed">
                {needsMigrationToRR
                  ? `Your database currently holds the older knockout-only format. Sync now to write all 7 teams, ${TOTAL_LEAGUE_MATCHES} unique Round Robin league matches, and 3 knockout fixtures (${TOTAL_MATCHES} total) to Firestore.`
                  : `Click Initialize to save all 7 teams, ${TOTAL_LEAGUE_MATCHES} unique Round Robin league fixtures, and 3 knockout matches (${TOTAL_MATCHES} total) to Firestore so updates sync live across devices.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={syncInitialData}
            className="liquid-btn-ice w-full sm:w-auto rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 min-h-[42px] disabled:opacity-50"
          >
            {busy ? 'Syncing...' : needsMigrationToRR ? 'Sync 24 Matches Now' : 'Initialize Database'}
          </button>
        </div>
      )}

      {/* Admin Sub-Navigation */}
      <div className="glass-inset inline-flex items-center gap-1 rounded-2xl p-1 overflow-x-auto max-w-full">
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
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all whitespace-nowrap cursor-pointer min-h-[40px] ${
              tab === item.id
                ? 'liquid-btn-ice'
                : 'text-zinc-200/80 hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Matches & Scores */}
      {tab === 'matches' && (
        <div key="tab-matches" className="animate-section-enter space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="glass-inset inline-flex items-center gap-1 rounded-2xl p-1">
              {(
                [
                  { id: 'all', label: `All (${matches.length})` },
                  { id: 'league', label: `League (${TOTAL_LEAGUE_MATCHES})` },
                  { id: 'knockout', label: 'Knockout (3)' },
                ] as { id: MatchFilter; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMatchFilter(item.id)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer min-h-[34px] ${
                    matchFilter === item.id
                      ? 'bg-white/15 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 ${
                  hasDuplicates ? 'text-rose-300' : 'text-[#7DD3FC]'
                }`}
              >
                {hasDuplicates ? (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Duplicate fixture detected
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    21 unique league pairings
                  </>
                )}
              </span>
              <span className="inline-flex items-center gap-1.5 text-zinc-300 font-mono-num">
                {leagueDone ? (
                  'Knockout unlocked'
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5 text-[#7DD3FC]" />
                    League {leagueCompletedCount}/{TOTAL_LEAGUE_MATCHES} · Knockout locked
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Mobile Card List (Zero Horizontal Scroll) */}
          <div className="md:hidden space-y-2.5">
            {filteredMatches.map((m) => {
              const tA = getTeamById(teams, m.teamAId);
              const tB = getTeamById(teams, m.teamBId);
              const winner = getTeamById(teams, m.winnerTeamId);
              const isKnockoutLocked = m.round !== 'league' && !leagueDone;
              return (
                <div
                  key={m.id}
                  className={`rounded-3xl p-4 space-y-3 ${
                    m.status === 'live'
                      ? 'glass-panel-aurora'
                      : m.round === 'final'
                      ? 'glass-panel-ice'
                      : 'glass-panel'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num font-bold text-[#7DD3FC]">M{m.matchNumber}</span>
                      <span className="text-zinc-400">{m.roundLabel}</span>
                    </div>
                    {isKnockoutLocked ? (
                      <span className="inline-flex items-center gap-1 text-[#7DD3FC] font-semibold">
                        <Lock className="h-3 w-3" /> Locked
                      </span>
                    ) : (
                      <span
                        className={
                          m.status === 'live'
                            ? 'font-bold text-[#67E8F9]'
                            : m.status === 'completed'
                            ? 'font-semibold text-[#7DD3FC]'
                            : 'text-zinc-400'
                        }
                      >
                        {m.status === 'live' ? 'LIVE' : m.status === 'completed' ? 'Completed' : 'Upcoming'}
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="text-sm font-semibold text-white">
                      {formatTeamDisplay(tA, m.teamALabel)}
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      vs {formatTeamDisplay(tB, m.teamBLabel)}
                    </div>
                    {winner && (
                      <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#7DD3FC]">
                        <Trophy className="h-3 w-3" />
                        Winner: {winner.player1} + {winner.player2}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] pt-3">
                    <div className="text-xs text-zinc-400 font-mono-num">
                      {m.status === 'upcoming' ? '– : –' : `${m.scoreA} : ${m.scoreB}`} · {m.court}
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectMatch(m)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap min-h-[40px] ${
                        isKnockoutLocked
                          ? 'glass-inset text-zinc-200'
                          : 'liquid-btn-ice'
                      }`}
                    >
                      {isKnockoutLocked ? (
                        <>
                          <Lock className="h-3.5 w-3.5" /> View
                        </>
                      ) : (
                        <>
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop / Tablet Full Table */}
          <div className="hidden md:block glass-panel rounded-3xl overflow-hidden">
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
                  {filteredMatches.map((m) => {
                    const tA = getTeamById(teams, m.teamAId);
                    const tB = getTeamById(teams, m.teamBId);
                    const winner = getTeamById(teams, m.winnerTeamId);
                    const isKnockoutLocked = m.round !== 'league' && !leagueDone;
                    return (
                      <tr key={m.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-4 pl-5 pr-3">
                          <div className="font-mono-num text-xs font-bold text-[#7DD3FC]">M{m.matchNumber}</div>
                          <div className="text-xs text-zinc-400">{m.roundLabel}</div>
                        </td>
                        <td className="py-4 px-3">
                          <div className="font-medium text-white">
                            {formatTeamDisplay(tA, m.teamALabel)}
                          </div>
                          <div className="text-xs text-zinc-400 mt-0.5">
                            vs {formatTeamDisplay(tB, m.teamBLabel)}
                          </div>
                          {winner && (
                            <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#7DD3FC]">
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
                          {isKnockoutLocked ? (
                            <span className="inline-flex items-center gap-1 text-[#7DD3FC] font-medium">
                              <Lock className="h-3 w-3" />
                              Locked
                            </span>
                          ) : (
                            <span
                              className={
                                m.status === 'live'
                                  ? 'font-bold text-[#67E8F9]'
                                  : m.status === 'completed'
                                  ? 'font-semibold text-[#7DD3FC]'
                                  : 'text-zinc-400'
                              }
                            >
                              {m.status === 'live'
                                ? 'Live'
                                : m.status === 'completed'
                                ? 'Completed'
                                : 'Upcoming'}
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-3 text-center font-mono-num font-bold text-white whitespace-nowrap">
                          {m.status === 'upcoming' ? '– : –' : `${m.scoreA} : ${m.scoreB}`}
                        </td>
                        <td className="py-4 pl-3 pr-5 text-right">
                          <button
                            type="button"
                            onClick={() => onInspectMatch(m)}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap min-h-[36px] ${
                              isKnockoutLocked
                                ? 'glass-inset text-zinc-200 hover:bg-white/[0.12]'
                                : 'liquid-btn-ice'
                            }`}
                          >
                            {isKnockoutLocked ? (
                              <>
                                <Lock className="h-3.5 w-3.5" />
                                View
                              </>
                            ) : (
                              <>
                                <Edit3 className="h-3.5 w-3.5" />
                                Edit
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Manage Teams */}
      {tab === 'teams' && (
        <div key="tab-teams" className="animate-section-enter grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {teams.map((team) => (
            <div
              key={team.id}
              className="glass-panel rounded-3xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono-num text-xs font-semibold"
                    style={{ color: team.accentColor }}
                  >
                    {team.name} · Round Robin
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
        <div key="tab-settings" className="animate-section-enter grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveSettingsSubmit}
            className="lg:col-span-7 glass-panel rounded-3xl p-6 space-y-5"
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
                  className="glass-input h-11 w-full rounded-xl px-3.5 text-sm text-white focus:outline-none"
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
                    className="glass-input h-11 w-full rounded-xl px-3.5 text-sm text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Season</label>
                  <input
                    type="text"
                    maxLength={16}
                    value={settingsForm.season}
                    onChange={(e) => setSettingsForm((s) => ({ ...s, season: e.target.value }))}
                    className="glass-input h-11 w-full rounded-xl px-3.5 text-sm text-white focus:outline-none"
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
                  className="glass-input h-11 w-full rounded-xl px-3.5 text-sm text-white focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="liquid-btn-ice w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-xs font-bold cursor-pointer min-h-[44px] disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              {busy ? 'Saving...' : 'Save Details'}
            </button>
          </form>

          <div className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-5 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                Reset Tournament
              </h2>
              <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                Clear all entered scores, live standings, and knockout progressions to regenerate a fresh set of 21 unique Round Robin league matches and 3 knockout fixtures.
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => setResetConfirmMode('scores')}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-sky-300/40 bg-sky-400/12 hover:bg-sky-400/22 px-4 py-3 text-xs font-semibold text-sky-200 cursor-pointer min-h-[44px] disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Match Results (Keep Teams)
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setResetConfirmMode('full')}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-rose-300/35 bg-rose-400/12 hover:bg-rose-400/22 px-4 py-3 text-xs font-semibold text-rose-200 cursor-pointer min-h-[44px] disabled:opacity-50"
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
          className="animate-backdrop-enter fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-md p-0 sm:p-6"
          onClick={() => setEditingTeam(null)}
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveTeamSubmit}
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet-enter glass-panel-strong w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4"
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
                className="glass-input h-11 w-full rounded-xl px-3 text-sm text-white focus:outline-none"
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
                className="glass-input h-11 w-full rounded-xl px-3 text-sm text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Team Tagline</label>
              <input
                type="text"
                maxLength={80}
                value={editingTeam.tagline}
                onChange={(e) => setEditingTeam({ ...editingTeam, tagline: e.target.value })}
                className="glass-input h-11 w-full rounded-xl px-3 text-sm text-white focus:outline-none"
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
                    className={`h-9 w-9 rounded-full border-2 cursor-pointer transition-transform ${
                      editingTeam.accentColor === hex
                        ? 'border-white scale-110'
                        : 'border-transparent hover:scale-105'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/[0.08] safe-pb">
              <button
                type="button"
                onClick={() => setEditingTeam(null)}
                className="rounded-lg border border-white/12 px-4 py-2.5 text-xs font-medium text-zinc-300 hover:bg-white/[0.08] cursor-pointer min-h-[42px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="liquid-btn-ice rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer min-h-[42px] disabled:opacity-50"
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
          className="animate-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-md p-6"
          onClick={() => setResetConfirmMode(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet-enter glass-panel-strong max-w-sm w-full rounded-3xl p-6 text-center"
          >
            <AlertTriangle className="mx-auto h-8 w-8 text-sky-300 mb-3" />
            <h2 className="font-display text-2xl font-bold text-white">
              {resetConfirmMode === 'scores'
                ? 'Reset All Match Results?'
                : 'Full Tournament Reset?'}
            </h2>
            <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
              {resetConfirmMode === 'scores'
                ? 'Every match score, winner, and bracket progression will be cleared back to Upcoming while preserving your current team names.'
                : 'All scores, custom team edits, and tournament details will revert to the original Bandar Upazila Badminton Tournament Season 3 defaults.'}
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
                className="rounded-lg bg-rose-500/85 hover:bg-rose-400/90 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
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
