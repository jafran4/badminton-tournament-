import React, { useMemo, useState } from 'react';
import { Calendar, ChevronDown, Edit3, ListOrdered, Lock, MapPin, Trophy } from 'lucide-react';
import { TOTAL_LEAGUE_MATCHES } from '../data/seedData';
import { useTournament } from '../context/TournamentContext';
import {
  formatSchedule,
  formatTeamDisplay,
  getTeamById,
} from '../lib/tournamentEngine';
import type { Match } from '../types/tournament';

interface LiveMatchCenterViewProps {
  onInspectMatch: (match: Match) => void;
}

type StageFilter = 'all' | 'league' | 'knockout' | 'live' | 'completed';

export const LiveMatchCenterView: React.FC<LiveMatchCenterViewProps> = ({
  onInspectMatch,
}) => {
  const { teams, matches, standings, leagueCompletedCount, leagueDone } = useTournament();
  const [filter, setFilter] = useState<StageFilter>('all');
  const [leagueRoundFilter, setLeagueRoundFilter] = useState<number>(0);
  const [showLiveTable, setShowLiveTable] = useState(true);

  const counts = useMemo(() => {
    return {
      all: matches.length,
      league: matches.filter((m) => m.round === 'league').length,
      knockout: matches.filter((m) => m.round !== 'league').length,
      live: matches.filter((m) => m.status === 'live').length,
      completed: matches.filter((m) => m.status === 'completed').length,
    };
  }, [matches]);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (filter === 'league') {
        if (m.round !== 'league') return false;
        if (leagueRoundFilter > 0 && m.leagueRound !== leagueRoundFilter) return false;
        return true;
      }
      if (filter === 'knockout') return m.round !== 'league';
      if (filter === 'live') return m.status === 'live';
      if (filter === 'completed') return m.status === 'completed';
      return true;
    });
  }, [matches, filter, leagueRoundFilter]);

  const tabs: { id: StageFilter; label: string }[] = [
    { id: 'all', label: `All (${counts.all})` },
    { id: 'league', label: `League (${counts.league})` },
    { id: 'knockout', label: `Knockout (${counts.knockout})` },
    { id: 'live', label: `Live (${counts.live})` },
    { id: 'completed', label: `Done (${counts.completed})` },
  ];

  return (
    <div className="space-y-6 pb-10 animate-fade-up">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 border-b border-white/[0.08] pb-6">
        <div>
          <div className="text-xs font-semibold text-[#7DD3FC]">
            21 Round Robin + 3 Knockout Fixtures
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white mt-1">
            Match Center
          </h1>
          <p className="mt-2 text-sm text-zinc-300 max-w-xl">
            Every team plays all 6 opponents exactly once across 7 balanced rounds. Select any match to enter or edit scores.
          </p>
        </div>

        <div
          className="glass-inset inline-flex items-center gap-1 rounded-2xl p-1 overflow-x-auto max-w-full"
          role="tablist"
          aria-label="Filter matches"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => {
                setFilter(tab.id);
                if (tab.id !== 'league') setLeagueRoundFilter(0);
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
                filter === tab.id
                  ? 'liquid-btn-ice'
                  : 'text-zinc-200/80 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Point Table Strip (Updates instantly after every completed match) */}
      <div className="glass-panel rounded-3xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowLiveTable((v) => !v)}
          className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors cursor-pointer min-h-[48px]"
        >
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-left min-w-0">
            <ListOrdered className="h-4 w-4 text-[#7DD3FC] shrink-0" />
            <span className="text-xs font-bold text-white">
              Live Point Table
            </span>
            <span className="text-[11px] sm:text-xs font-mono-num text-zinc-400">
              {leagueCompletedCount}/{TOTAL_LEAGUE_MATCHES} done
            </span>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 transition-transform duration-300 ${
              showLiveTable ? 'rotate-180 text-[#7DD3FC]' : 'text-zinc-400'
            }`}
          />
        </button>

        <div className="collapse-grid" data-open={showLiveTable ? 'true' : 'false'}>
          <div>
            <div className="overflow-x-auto border-t border-white/[0.06]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white/[0.02] text-[11px] font-medium text-zinc-400 border-b border-white/[0.06]">
                    <th className="py-2 pl-4 sm:pl-5 pr-1.5 w-8">#</th>
                    <th className="py-2 px-1.5">Team</th>
                    <th className="py-2 px-1.5 text-center hidden sm:table-cell">P</th>
                    <th className="py-2 px-1.5 text-center">W-L</th>
                    <th className="py-2 px-1.5 text-center">PD</th>
                    <th className="py-2 pl-1.5 pr-4 sm:pr-5 text-center text-[#7DD3FC]">PTS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04] text-xs">
                  {standings.map((row, idx) => (
                    <tr
                      key={row.team.id}
                      className={`${idx === 3 ? 'border-b border-b-[#7DD3FC]/50' : ''} ${
                        row.rank <= 4 && leagueCompletedCount > 0 ? 'bg-[#7DD3FC]/[0.04]' : ''
                      }`}
                    >
                      <td
                        className={`py-2.5 pl-4 sm:pl-5 pr-1.5 font-mono-num font-bold ${
                          row.rank <= 4 ? 'text-[#7DD3FC]' : 'text-zinc-500'
                        }`}
                      >
                        {row.rank}
                      </td>
                      <td className="py-2.5 px-1.5 font-medium text-white truncate max-w-[155px] sm:max-w-none">
                        {row.team.player1} + {row.team.player2}
                      </td>
                      <td className="py-2.5 px-1.5 text-center font-mono-num text-zinc-400 hidden sm:table-cell">
                        {row.played}
                      </td>
                      <td className="py-2.5 px-1.5 text-center font-mono-num text-zinc-200 whitespace-nowrap">
                        {row.wins}-{row.losses}
                      </td>
                      <td
                        className={`py-2.5 px-1.5 text-center font-mono-num font-semibold ${
                          row.pointDiff > 0
                            ? 'text-[#7DD3FC]'
                            : row.pointDiff < 0
                            ? 'text-rose-300'
                            : 'text-zinc-400'
                        }`}
                      >
                        {row.pointDiff > 0 ? `+${row.pointDiff}` : row.pointDiff}
                      </td>
                      <td className="py-2.5 pl-1.5 pr-4 sm:pr-5 text-center font-mono-num font-bold text-white">
                        {row.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Round 1–7 Sub-filter when viewing League */}
      {filter === 'league' && (
        <div className="animate-section-enter flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setLeagueRoundFilter(0)}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap cursor-pointer min-h-[38px] ${
              leagueRoundFilter === 0
                ? 'bg-white text-[#050A12] font-semibold'
                : 'border border-white/10 text-zinc-400 hover:text-white'
            }`}
          >
            All Rounds
          </button>
          {[1, 2, 3, 4, 5, 6, 7].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setLeagueRoundFilter(r)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap cursor-pointer min-h-[38px] ${
                leagueRoundFilter === r
                  ? 'bg-white text-[#050A12] font-semibold'
                  : 'border border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              Round {r}
            </button>
          ))}
        </div>
      )}

      <div key={`${filter}-${leagueRoundFilter}`} className="animate-section-enter">
        {filteredMatches.length === 0 ? (
          <div className="glass-panel rounded-3xl p-12 text-center">
            <p className="text-base font-medium text-white">No matching fixtures</p>
            <p className="mt-1 text-sm text-zinc-400">
              Switch filter tabs to browse all 24 championship matches.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilter('all');
                setLeagueRoundFilter(0);
              }}
              className="mt-5 rounded-xl bg-white/10 hover:bg-white/15 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Show All Matches
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredMatches.map((m) => {
            const teamA = getTeamById(teams, m.teamAId);
            const teamB = getTeamById(teams, m.teamBId);
            const aWon = m.status === 'completed' && m.winnerTeamId === m.teamAId && m.teamAId !== '';
            const bWon = m.status === 'completed' && m.winnerTeamId === m.teamBId && m.teamBId !== '';
            const locked = m.round !== 'league' && !leagueDone;

            return (
              <div
                key={m.id}
                className={`rounded-3xl overflow-hidden transition-all flex flex-col ${
                  m.status === 'live'
                    ? 'glass-panel-aurora'
                    : m.round === 'final'
                    ? 'glass-panel-ice'
                    : 'glass-panel'
                }`}
              >
                <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-white/[0.06] bg-white/[0.02]">
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <span className="font-mono-num font-semibold text-[#7DD3FC]">Match {m.matchNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-zinc-200 font-medium">{m.roundLabel}</span>
                  </div>
                  <div
                    className={`text-xs font-bold whitespace-nowrap inline-flex items-center gap-1 ${
                      locked
                        ? 'text-zinc-500'
                        : m.status === 'live'
                        ? 'text-[#67E8F9]'
                        : m.status === 'completed'
                        ? 'text-[#7DD3FC]'
                        : 'text-zinc-400'
                    }`}
                  >
                    {locked && <Lock className="h-3 w-3" />}
                    {locked
                      ? 'LOCKED'
                      : m.status === 'live'
                      ? 'LIVE'
                      : m.status === 'completed'
                      ? 'COMPLETED'
                      : 'UPCOMING'}
                  </div>
                </div>

                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div
                      className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 ${
                        aWon ? 'bg-[#7DD3FC]/[0.1]' : 'bg-white/[0.025]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <span
                          className="font-display text-2xl font-bold w-7 text-center shrink-0 tabular-nums"
                          style={{ color: teamA ? teamA.accentColor : '#52525b' }}
                        >
                          {teamA ? `0${teamA.number}` : '—'}
                        </span>
                        <div className="min-w-0 flex items-center gap-2">
                          <span
                            className={`text-sm sm:text-base font-semibold truncate ${
                              aWon ? 'text-white' : teamA ? 'text-zinc-100' : 'text-zinc-500 italic'
                            }`}
                          >
                            {formatTeamDisplay(teamA, m.teamALabel)}
                          </span>
                          {aWon && <Trophy className="h-3.5 w-3.5 text-[#7DD3FC] shrink-0" />}
                        </div>
                      </div>
                      <span
                        className={`font-mono-num text-xl font-bold w-7 text-right shrink-0 ${
                          aWon ? 'text-[#7DD3FC]' : m.status === 'upcoming' ? 'text-zinc-600' : 'text-white'
                        }`}
                      >
                        {m.status === 'upcoming' ? '–' : m.scoreA}
                      </span>
                    </div>

                    <div
                      className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 ${
                        bWon ? 'bg-[#7DD3FC]/[0.1]' : 'bg-white/[0.025]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <span
                          className="font-display text-2xl font-bold w-7 text-center shrink-0 tabular-nums"
                          style={{ color: teamB ? teamB.accentColor : '#52525b' }}
                        >
                          {teamB ? `0${teamB.number}` : '—'}
                        </span>
                        <div className="min-w-0 flex items-center gap-2">
                          <span
                            className={`text-sm sm:text-base font-semibold truncate ${
                              bWon ? 'text-white' : teamB ? 'text-zinc-100' : 'text-zinc-500 italic'
                            }`}
                          >
                            {formatTeamDisplay(teamB, m.teamBLabel)}
                          </span>
                          {bWon && <Trophy className="h-3.5 w-3.5 text-[#7DD3FC] shrink-0" />}
                        </div>
                      </div>
                      <span
                        className={`font-mono-num text-xl font-bold w-7 text-right shrink-0 ${
                          bWon ? 'text-[#7DD3FC]' : m.status === 'upcoming' ? 'text-zinc-600' : 'text-white'
                        }`}
                      >
                        {m.status === 'upcoming' ? '–' : m.scoreB}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-400">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                        {m.court}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono-num">
                        <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                        {formatSchedule(m.scheduledDate, m.scheduledTime)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onInspectMatch(m)}
                      className="liquid-btn-ice w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer whitespace-nowrap min-h-[42px]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      {locked ? 'Schedule' : m.status === 'completed' ? 'Edit Score' : 'Enter Score'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>
    </div>
  );
};
