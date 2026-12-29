import React, { useMemo, useState } from 'react';
import { Calendar, ChevronDown, ChevronUp, Edit3, ListOrdered, Lock, MapPin, Trophy } from 'lucide-react';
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
          <div className="text-xs font-medium text-[#00E676]">
            21 Round Robin + 3 Knockout Fixtures
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white mt-1">
            Match Center
          </h1>
          <p className="mt-2 text-sm text-zinc-400 max-w-xl">
            Every team plays all 6 opponents exactly once across 7 balanced rounds. Select any match to enter or edit scores.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-black/40 p-1 overflow-x-auto max-w-full"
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
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
                filter === tab.id
                  ? 'bg-[#00E676] text-[#060807]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Point Table Strip (Updates instantly after every completed match) */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowLiveTable((v) => !v)}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 text-left">
            <ListOrdered className="h-4 w-4 text-[#00E676] shrink-0" />
            <span className="text-xs font-semibold text-white">
              Live Point Table
            </span>
            <span className="text-xs font-mono-num text-zinc-400">
              {leagueCompletedCount}/{TOTAL_LEAGUE_MATCHES} league done · updates automatically
            </span>
          </div>
          {showLiveTable ? (
            <ChevronUp className="h-4 w-4 text-zinc-400 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-zinc-400 shrink-0" />
          )}
        </button>

        {showLiveTable && (
          <div className="overflow-x-auto border-t border-white/[0.06]">
            <table className="w-full text-left border-collapse min-w-[520px]">
              <thead>
                <tr className="bg-white/[0.02] text-[11px] font-medium text-zinc-400 border-b border-white/[0.06]">
                  <th className="py-2 pl-5 pr-2 w-10">#</th>
                  <th className="py-2 px-2">Team</th>
                  <th className="py-2 px-2 text-center">P</th>
                  <th className="py-2 px-2 text-center">W</th>
                  <th className="py-2 px-2 text-center">L</th>
                  <th className="py-2 px-2 text-center">PD</th>
                  <th className="py-2 pl-2 pr-5 text-center text-white">PTS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04] text-xs">
                {standings.map((row, idx) => (
                  <tr
                    key={row.team.id}
                    className={`${idx === 3 ? 'border-b border-b-[#00E676]/45' : ''} ${
                      row.rank <= 4 && leagueCompletedCount > 0 ? 'bg-[#00E676]/[0.03]' : ''
                    }`}
                  >
                    <td
                      className={`py-2 pl-5 pr-2 font-mono-num font-bold ${
                        row.rank <= 4 ? 'text-[#00E676]' : 'text-zinc-500'
                      }`}
                    >
                      {row.rank}
                    </td>
                    <td className="py-2 px-2 font-medium text-white">
                      {row.team.player1} + {row.team.player2}
                    </td>
                    <td className="py-2 px-2 text-center font-mono-num text-zinc-400">{row.played}</td>
                    <td className="py-2 px-2 text-center font-mono-num text-white">{row.wins}</td>
                    <td className="py-2 px-2 text-center font-mono-num text-zinc-500">{row.losses}</td>
                    <td
                      className={`py-2 px-2 text-center font-mono-num ${
                        row.pointDiff > 0
                          ? 'text-[#00E676]'
                          : row.pointDiff < 0
                          ? 'text-red-300'
                          : 'text-zinc-400'
                      }`}
                    >
                      {row.pointDiff > 0 ? `+${row.pointDiff}` : row.pointDiff}
                    </td>
                    <td className="py-2 pl-2 pr-5 text-center font-mono-num font-bold text-white">
                      {row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Round 1–7 Sub-filter when viewing League */}
      {filter === 'league' && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setLeagueRoundFilter(0)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
              leagueRoundFilter === 0
                ? 'bg-white text-[#060807]'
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
              className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                leagueRoundFilter === r
                  ? 'bg-white text-[#060807]'
                  : 'border border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              Round {r}
            </button>
          ))}
        </div>
      )}

      {filteredMatches.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center">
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
            className="mt-5 rounded-lg bg-white/10 hover:bg-white/15 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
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
                className={`rounded-2xl border overflow-hidden transition-colors flex flex-col ${
                  m.status === 'live'
                    ? 'border-[#00E676]/60 bg-[#0d1712]'
                    : m.round === 'final'
                    ? 'border-white/20 bg-[#0d1310]'
                    : 'border-white/[0.08] bg-[#0b100d]'
                }`}
              >
                <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-white/[0.06] bg-white/[0.02]">
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <span className="font-mono-num text-[#00E676]">Match {m.matchNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-zinc-200 font-medium">{m.roundLabel}</span>
                  </div>
                  <div
                    className={`text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1 ${
                      locked
                        ? 'text-zinc-500'
                        : m.status === 'live'
                        ? 'text-[#00E676]'
                        : m.status === 'completed'
                        ? 'text-white'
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

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div
                      className={`flex items-center justify-between gap-4 rounded-xl px-3.5 py-2.5 ${
                        aWon ? 'bg-[#00E676]/[0.09]' : 'bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="font-display text-2xl font-bold w-7 text-center shrink-0 tabular-nums"
                          style={{ color: teamA ? teamA.accentColor : '#52525b' }}
                        >
                          {teamA ? `0${teamA.number}` : '—'}
                        </span>
                        <div className="min-w-0 flex items-center gap-2">
                          <span
                            className={`text-base font-semibold truncate ${
                              aWon ? 'text-white' : teamA ? 'text-zinc-100' : 'text-zinc-500 italic'
                            }`}
                          >
                            {formatTeamDisplay(teamA, m.teamALabel)}
                          </span>
                          {aWon && <Trophy className="h-3.5 w-3.5 text-[#00E676] shrink-0" />}
                        </div>
                      </div>
                      <span
                        className={`font-mono-num text-xl font-bold w-7 text-right shrink-0 ${
                          aWon ? 'text-[#00E676]' : m.status === 'upcoming' ? 'text-zinc-600' : 'text-white'
                        }`}
                      >
                        {m.status === 'upcoming' ? '–' : m.scoreA}
                      </span>
                    </div>

                    <div
                      className={`flex items-center justify-between gap-4 rounded-xl px-3.5 py-2.5 ${
                        bWon ? 'bg-[#00E676]/[0.09]' : 'bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="font-display text-2xl font-bold w-7 text-center shrink-0 tabular-nums"
                          style={{ color: teamB ? teamB.accentColor : '#52525b' }}
                        >
                          {teamB ? `0${teamB.number}` : '—'}
                        </span>
                        <div className="min-w-0 flex items-center gap-2">
                          <span
                            className={`text-base font-semibold truncate ${
                              bWon ? 'text-white' : teamB ? 'text-zinc-100' : 'text-zinc-500 italic'
                            }`}
                          >
                            {formatTeamDisplay(teamB, m.teamBLabel)}
                          </span>
                          {bWon && <Trophy className="h-3.5 w-3.5 text-[#00E676] shrink-0" />}
                        </div>
                      </div>
                      <span
                        className={`font-mono-num text-xl font-bold w-7 text-right shrink-0 ${
                          bWon ? 'text-[#00E676]' : m.status === 'upcoming' ? 'text-zinc-600' : 'text-white'
                        }`}
                      >
                        {m.status === 'upcoming' ? '–' : m.scoreB}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400">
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
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#00E676] text-[#060807] hover:bg-[#00C853] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[38px]"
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
  );
};
