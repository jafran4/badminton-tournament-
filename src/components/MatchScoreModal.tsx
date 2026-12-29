import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  Clock,
  MapPin,
  Plus,
  Shield,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useTournament } from '../context/TournamentContext';
import {
  computeMatchScore,
  formatSchedule,
  formatTeamDisplay,
  getTeamById,
} from '../lib/tournamentEngine';
import type { Match, MatchStatus, SetScore } from '../types/tournament';

interface MatchScoreModalProps {
  match: Match | null;
  onClose: () => void;
  onGoToAdmin: () => void;
}

const STATUS_OPTIONS: { id: MatchStatus; label: string }[] = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'live', label: 'Live' },
  { id: 'completed', label: 'Completed' },
];

export const MatchScoreModal: React.FC<MatchScoreModalProps> = ({
  match,
  onClose,
  onGoToAdmin,
}) => {
  const { teams, matches, isAdmin, busy, saveMatch } = useTournament();

  const [status, setStatus] = useState<MatchStatus>('upcoming');
  const [court, setCourt] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [notes, setNotes] = useState('');
  const [sets, setSets] = useState<SetScore[]>([{ a: 0, b: 0 }]);
  const [strictBwf, setStrictBwf] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [conflictIds, setConflictIds] = useState<string[]>([]);

  useEffect(() => {
    if (!match) return;
    setStatus(match.status);
    setCourt(match.court);
    setScheduledDate(match.scheduledDate);
    setScheduledTime(match.scheduledTime);
    setNotes(match.notes);
    setSets(match.sets.length > 0 ? match.sets.map((s) => ({ ...s })) : [{ a: 0, b: 0 }]);
    setValidationError(null);
    setConflictIds([]);
  }, [match]);

  useEffect(() => {
    if (!match) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [match, onClose]);

  const teamA = match ? getTeamById(teams, match.teamAId) : undefined;
  const teamB = match ? getTeamById(teams, match.teamBId) : undefined;
  const teamsReady = Boolean(match?.teamAId && match?.teamBId);

  const liveCalc = useMemo(
    () => computeMatchScore(sets, strictBwf, status === 'completed'),
    [sets, strictBwf, status]
  );

  if (!match) return null;

  const updateSetScore = (index: number, side: 'a' | 'b', raw: string) => {
    const parsed = raw === '' ? 0 : Math.max(0, Math.min(99, parseInt(raw, 10) || 0));
    setSets((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [side]: parsed } : item))
    );
    setValidationError(null);
    setConflictIds([]);
  };

  const addSet = () => {
    if (sets.length >= 3) return;
    setSets((prev) => [...prev, { a: 0, b: 0 }]);
  };

  const removeSet = (index: number) => {
    if (sets.length <= 1) {
      setSets([{ a: 0, b: 0 }]);
      return;
    }
    setSets((prev) => prev.filter((_, idx) => idx !== index));
    setValidationError(null);
    setConflictIds([]);
  };

  const handleSave = async (clearConflicts = false) => {
    if ((status === 'live' || status === 'completed') && !teamsReady) {
      setValidationError('Both teams must be determined before starting or completing this match.');
      return;
    }

    const calc = computeMatchScore(sets, strictBwf, status === 'completed');
    if (calc.error) {
      setValidationError(calc.error);
      return;
    }

    const winnerTeamId =
      status === 'completed'
        ? calc.winnerSide === 'A'
          ? match.teamAId
          : match.teamBId
        : '';

    const result = await saveMatch(
      match.id,
      {
        court: court.trim() || 'Court A',
        scheduledDate,
        scheduledTime,
        status,
        sets: status === 'upcoming' && calc.sanitizedSets.length === 0 ? [] : calc.sanitizedSets,
        scoreA: status === 'upcoming' && calc.sanitizedSets.length === 0 ? 0 : calc.scoreA,
        scoreB: status === 'upcoming' && calc.sanitizedSets.length === 0 ? 0 : calc.scoreB,
        pointsA: status === 'upcoming' && calc.sanitizedSets.length === 0 ? 0 : calc.pointsA,
        pointsB: status === 'upcoming' && calc.sanitizedSets.length === 0 ? 0 : calc.pointsB,
        winnerTeamId,
        notes,
      },
      clearConflicts
    );

    if (result.conflictingMatchIds && result.conflictingMatchIds.length > 0) {
      setConflictIds(result.conflictingMatchIds);
      return;
    }
    if (result.ok) {
      onClose();
    }
  };

  const predictedWinnerTeam =
    liveCalc.winnerSide === 'A' ? teamA : liveCalc.winnerSide === 'B' ? teamB : undefined;

  const conflictLabels = conflictIds
    .map((id) => matches.find((m) => m.id === id)?.roundLabel || id)
    .join(', ');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-panel-strong w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl shadow-2xl shadow-black/60"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-3">
          <div className="h-1 w-10 rounded-full bg-white/20" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-6 py-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <span className="font-mono-num text-[#00E676]">Match {match.matchNumber}</span>
              <span aria-hidden="true">·</span>
              <span>{match.roundLabel}</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  match.status === 'live'
                    ? 'text-[#00E676] font-semibold'
                    : match.status === 'completed'
                    ? 'text-white font-medium'
                    : 'text-zinc-400'
                }
              >
                {match.status === 'live'
                  ? 'Live'
                  : match.status === 'completed'
                  ? 'Completed'
                  : 'Upcoming'}
              </span>
            </div>
            <h2 id="match-modal-title" className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
              {match.roundLabel}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close match details"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scoreboard Face */}
        <div className="px-6 py-5 bg-white/[0.02] border-b border-white/[0.06]">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            {/* Team A */}
            <div className="text-left">
              <div className="text-xs font-mono-num text-zinc-400">
                {teamA ? teamA.name : 'TBD'}
              </div>
              <div className="font-display text-xl sm:text-2xl font-bold text-white leading-tight mt-0.5">
                {formatTeamDisplay(teamA, match.teamALabel)}
              </div>
              {match.winnerTeamId && match.winnerTeamId === match.teamAId && (
                <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#00E676]">
                  <Trophy className="h-3 w-3" /> Winner
                </div>
              )}
            </div>

            {/* Score Center */}
            <div className="text-center px-3">
              <div className="font-mono-num text-3xl sm:text-4xl font-bold tracking-tight text-white">
                <span className={liveCalc.scoreA > liveCalc.scoreB && isAdmin ? 'text-[#00E676]' : match.winnerTeamId === match.teamAId && match.winnerTeamId ? 'text-[#00E676]' : ''}>
                  {isAdmin ? liveCalc.scoreA : match.scoreA}
                </span>
                <span className="mx-2 text-zinc-600">:</span>
                <span className={liveCalc.scoreB > liveCalc.scoreA && isAdmin ? 'text-[#00E676]' : match.winnerTeamId === match.teamBId && match.winnerTeamId ? 'text-[#00E676]' : ''}>
                  {isAdmin ? liveCalc.scoreB : match.scoreB}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-zinc-400 font-mono-num">
                Sets Won
              </div>
            </div>

            {/* Team B */}
            <div className="text-right">
              <div className="text-xs font-mono-num text-zinc-400">
                {teamB ? teamB.name : 'TBD'}
              </div>
              <div className="font-display text-xl sm:text-2xl font-bold text-white leading-tight mt-0.5">
                {formatTeamDisplay(teamB, match.teamBLabel)}
              </div>
              {match.winnerTeamId && match.winnerTeamId === match.teamBId && (
                <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#00E676] justify-end">
                  <Trophy className="h-3 w-3" /> Winner
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-zinc-500" />
              {match.court}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 font-mono-num">
              <Calendar className="h-3.5 w-3.5 text-zinc-500" />
              {formatSchedule(match.scheduledDate, match.scheduledTime)}
            </span>
          </div>
        </div>

        {/* Body: Admin Editor vs Spectator View */}
        {isAdmin ? (
          <div className="p-6 space-y-5">
            {/* Match Status Selector */}
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-2">
                Match Status
              </label>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-black/40 p-1 border border-white/[0.06]">
                {STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={opt.id !== 'upcoming' && !teamsReady}
                    onClick={() => {
                      setStatus(opt.id);
                      setValidationError(null);
                      setConflictIds([]);
                    }}
                    className={`rounded-lg py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[40px] disabled:opacity-40 disabled:cursor-not-allowed ${
                      status === opt.id
                        ? opt.id === 'live'
                          ? 'bg-[#00E676] text-[#060807]'
                          : 'bg-white text-[#060807]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {!teamsReady && (
                <p className="mt-2 text-xs text-amber-300/90">
                  Complete previous round matches first to assign both teams.
                </p>
              )}
            </div>

            {/* Set-by-Set Score Entry */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-xs font-medium text-zinc-400">
                  Set Scores ({sets.length}/3)
                </span>
                <label className="inline-flex items-center gap-2 text-xs text-zinc-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={strictBwf}
                    onChange={(e) => {
                      setStrictBwf(e.target.checked);
                      setValidationError(null);
                    }}
                    className="h-3.5 w-3.5 accent-[#00E676] rounded"
                  />
                  Strict 21-pt BWF rules
                </label>
              </div>

              <div className="space-y-2.5">
                {sets.map((s, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-[58px_1fr_auto_1fr_36px] items-center gap-2.5"
                  >
                    <span className="text-xs font-mono-num text-zinc-400">
                      Set {idx + 1}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      aria-label={`Set ${idx + 1} score for ${formatTeamDisplay(teamA, match.teamALabel)}`}
                      value={s.a}
                      onChange={(e) => updateSetScore(idx, 'a', e.target.value)}
                      className="h-11 w-full rounded-lg border border-white/10 bg-black/50 px-3 text-center font-mono-num text-lg font-semibold text-white focus:border-[#00E676] focus:outline-none"
                    />
                    <span className="text-zinc-500 font-mono-num">—</span>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      aria-label={`Set ${idx + 1} score for ${formatTeamDisplay(teamB, match.teamBLabel)}`}
                      value={s.b}
                      onChange={(e) => updateSetScore(idx, 'b', e.target.value)}
                      className="h-11 w-full rounded-lg border border-white/10 bg-black/50 px-3 text-center font-mono-num text-lg font-semibold text-white focus:border-[#00E676] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeSet(idx)}
                      aria-label={`Remove set ${idx + 1}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-red-500/15 hover:text-red-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              {sets.length < 3 && (
                <button
                  type="button"
                  onClick={addSet}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#00E676] hover:text-[#33eb91] transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Set {sets.length + 1}
                </button>
              )}

              {/* Live winner preview */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-xs">
                <span className="text-zinc-400 font-mono-num">
                  Total Points: <strong className="text-white">{liveCalc.pointsA}</strong> – <strong className="text-white">{liveCalc.pointsB}</strong>
                </span>
                <span className="text-zinc-300">
                  {predictedWinnerTeam ? (
                    <>
                      Leading / Winner:{' '}
                      <strong className="text-[#00E676]">
                        {predictedWinnerTeam.name} ({predictedWinnerTeam.player1} + {predictedWinnerTeam.player2})
                      </strong>
                    </>
                  ) : (
                    'No decisive winner yet'
                  )}
                </span>
              </div>
            </div>

            {/* Court, Date & Time */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Court</label>
                <input
                  type="text"
                  maxLength={40}
                  value={court}
                  onChange={(e) => setCourt(e.target.value)}
                  className="h-10 w-full rounded-lg border border-white/10 bg-black/50 px-3 text-sm text-white focus:border-[#00E676] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Date</label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="h-10 w-full rounded-lg border border-white/10 bg-black/50 px-3 text-sm text-white focus:border-[#00E676] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Time</label>
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="h-10 w-full rounded-lg border border-white/10 bg-black/50 px-3 text-sm text-white focus:border-[#00E676] focus:outline-none"
                />
              </div>
            </div>

            {/* Match note */}
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Match Note (Optional)</label>
              <input
                type="text"
                maxLength={160}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Umpire: Rakib · Shuttle: Yonex AS-30"
                className="h-10 w-full rounded-lg border border-white/10 bg-black/50 px-3 text-sm text-white placeholder:text-zinc-600 focus:border-[#00E676] focus:outline-none"
              />
            </div>

            {/* Validation Error */}
            {validationError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-400 mt-0.5" />
                <span>{validationError}</span>
              </div>
            )}

            {/* Downstream Conflict Guard */}
            {conflictIds.length > 0 && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 space-y-3">
                <div className="flex items-start gap-2.5 text-xs text-amber-100 leading-relaxed">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                  <div>
                    <p className="font-semibold text-amber-200">
                      Conflict Detected in {conflictLabels}
                    </p>
                    <p className="mt-1 text-amber-100/80">
                      Changing this result alters the team advancing into a match that already has scores or progress. Confirm below to reset the affected downstream match and keep the bracket consistent.
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConflictIds([])}
                    className="rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-white/10 cursor-pointer"
                  >
                    Keep Existing
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSave(true)}
                    className="rounded-lg bg-amber-400 hover:bg-amber-300 px-3.5 py-2 text-xs font-semibold text-[#060807] cursor-pointer disabled:opacity-50"
                  >
                    Reset Downstream & Save
                  </button>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/12 px-4 py-2.5 text-xs font-medium text-zinc-300 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer min-h-[42px]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSave(false)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#00E676] hover:bg-[#00C853] px-5 py-2.5 text-xs font-semibold text-[#060807] transition-colors cursor-pointer min-h-[42px] disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                {busy ? 'Saving...' : 'Save Match Result'}
              </button>
            </div>
          </div>
        ) : (
          /* Read-Only Spectator View */
          <div className="p-6 space-y-5">
            {match.sets.length > 0 ? (
              <div>
                <div className="text-xs font-medium text-zinc-400 mb-3">Set-by-Set Breakdown</div>
                <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-black/30">
                  {match.sets.map((s, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-4 py-3 text-sm"
                    >
                      <span className="text-zinc-400">Set {idx + 1}</span>
                      <div className="font-mono-num font-semibold flex items-center gap-4">
                        <span className={s.a > s.b ? 'text-[#00E676]' : 'text-zinc-300'}>
                          {s.a}
                        </span>
                        <span className="text-zinc-600">—</span>
                        <span className={s.b > s.a ? 'text-[#00E676]' : 'text-zinc-300'}>
                          {s.b}
                        </span>
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center justify-between px-4 py-3 text-xs bg-white/[0.02] text-zinc-400">
                    <span>Total Points</span>
                    <span className="font-mono-num text-white">
                      {match.pointsA} — {match.pointsB}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-5 py-6 text-center">
                <Clock className="mx-auto h-6 w-6 text-zinc-500 mb-2" />
                <p className="text-sm text-zinc-300 font-medium">Awaiting match play</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Scores will appear live once the umpire starts this match.
                </p>
              </div>
            )}

            {match.notes && (
              <p className="text-xs text-zinc-400 leading-relaxed">
                {match.notes}
              </p>
            )}

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToAdmin();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#00E676] hover:text-[#33eb91] cursor-pointer"
              >
                <Shield className="h-3.5 w-3.5" />
                Sign in as Admin to enter scores
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/12 px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.08] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
