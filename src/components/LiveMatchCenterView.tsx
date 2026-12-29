import React, { useMemo, useState } from 'react';
import { Calendar, Edit3, Eye, MapPin, Trophy } from 'lucide-react';
import { useTournament } from '../context/TournamentContext';
import {
  formatSchedule,
  formatTeamDisplay,
  getTeamById,
} from '../lib/tournamentEngine';
import type { Match, MatchStatus } from '../types/tournament';

interface LiveMatchCenterViewProps {
  onInspectMatch: (match: Match) => void;
}

type FilterTab = 'all' | MatchStatus;

export const LiveMatchCenterView: React.FC<LiveMatchCenterViewProps> = ({
  onInspectMatch,
}) => {
  const { teams, matches, isAdmin } = useTournament();
  const [filter, setFilter] = useState<FilterTab>('all');

  const counts = useMemo(() => {
    return {
      all: matches.length,
      live: matches.filter((m) => m.status === 'live').length,
      upcoming: matches.filter((m) => m.status === 'upcoming').length,
      completed: matches.filter((m) => m.status === 'completed').length,
    };
  }, [matches]);

  const filteredMatches = useMemo(() => {
    if (filter === 'all') return matches;
    return matches.filter((m) => m.status === filter);
  }, [matches, filter]);

  const tabs: { id: FilterTab; label: string }[] = [
    { id: 'all', label: `All (${counts.all})` },
    { id: 'live', label: `Live (${counts.live})` },
    { id: 'upcoming', label: `Upcoming (${counts.upcoming})` },
    { id: 'completed', label: `Completed (${counts.completed})` },
  ];

  return (
    <div className="space-y-8 pb-10 animate-fade-up">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 border-b border-white/[0.08] pb-6">
        <div>
          <div className="text-xs font-medium text-[#00E676]">
            Real-Time Scoreboard
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white mt-1">
            Live Match Center
          </h1>
          <p className="mt-2 text-sm text-zinc-400 max-w-xl">
            Follow every match pairing, set score, and automatic advancement.
            {isAdmin
              ? ' Select any match to enter live scores or update schedules.'
              : ' Live updates sync automatically from the umpire desk.'}
          </p>
        </div>

        {/* Interactive segmented filter bar */}
        <div
          className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-black/40 p-1 overflow-x-auto max-w-full"
          role="tablist"
          aria-label="Filter matches by status"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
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

      {/* Match Cards */}
      {filteredMatches.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center">
          <p className="text-base font-medium text-white">No {filter} matches right now</p>
          <p className="mt-1 text-sm text-zinc-400">
            Switch filters to browse all 6 championship fixtures.
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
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
                {/* Header Metadata */}
                <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-white/[0.06] bg-white/[0.02]">
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <span className="font-mono-num text-[#00E676]">Match {m.matchNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-zinc-200 font-medium">{m.roundLabel}</span>
                  </div>
                  <div
                    className={`text-xs font-semibold whitespace-nowrap ${
                      m.status === 'live'
                        ? 'text-[#00E676]'
                        : m.status === 'completed'
                        ? 'text-white'
                        : 'text-zinc-400'
                    }`}
                  >
                    {m.status === 'live'
                      ? 'LIVE'
                      : m.status === 'completed'
                      ? 'COMPLETED'
                      : 'UPCOMING'}
                  </div>
                </div>

                {/* Scoreboard Rows */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    {/* Team A Row */}
                    <div
                      className={`flex items-center justify-between gap-4 rounded-xl px-3.5 py-3 ${
                        aWon ? 'bg-[#00E676]/[0.09]' : 'bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="font-display text-2xl font-bold w-8 text-center shrink-0 tabular-nums"
                          style={{ color: teamA ? teamA.accentColor : '#52525b' }}
                        >
                          {teamA ? `0${teamA.number}` : '—'}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-base font-semibold truncate ${
                                aWon ? 'text-white' : teamA ? 'text-zinc-100' : 'text-zinc-500 italic'
                              }`}
                            >
                              {formatTeamDisplay(teamA, m.teamALabel)}
                            </span>
                            {aWon && <Trophy className="h-3.5 w-3.5 text-[#00E676] shrink-0" />}
                          </div>
                          <div className="text-xs text-zinc-500">
                            {teamA ? teamA.name : 'Pending previous match'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {m.sets.length > 0 && (
                          <div className="hidden sm:flex items-center gap-2 font-mono-num text-xs text-zinc-400">
                            {m.sets.map((s, idx) => (
                              <span
                                key={idx}
                                className={`w-6 text-center ${
                                  s.a > s.b ? 'text-[#00E676] font-semibold' : ''
                                }`}
                              >
                                {s.a}
                              </span>
                            ))}
                          </div>
                        )}
                        <span
                          className={`font-mono-num text-2xl font-bold w-7 text-right ${
                            aWon ? 'text-[#00E676]' : m.status === 'upcoming' ? 'text-zinc-600' : 'text-white'
                          }`}
                        >
                          {m.status === 'upcoming' ? '–' : m.scoreA}
                        </span>
                      </div>
                    </div>

                    {/* Team B Row */}
                    <div
                      className={`flex items-center justify-between gap-4 rounded-xl px-3.5 py-3 ${
                        bWon ? 'bg-[#00E676]/[0.09]' : 'bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="font-display text-2xl font-bold w-8 text-center shrink-0 tabular-nums"
                          style={{ color: teamB ? teamB.accentColor : '#52525b' }}
                        >
                          {teamB ? `0${teamB.number}` : '—'}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-base font-semibold truncate ${
                                bWon ? 'text-white' : teamB ? 'text-zinc-100' : 'text-zinc-500 italic'
                              }`}
                            >
                              {formatTeamDisplay(teamB, m.teamBLabel)}
                            </span>
                            {bWon && <Trophy className="h-3.5 w-3.5 text-[#00E676] shrink-0" />}
                          </div>
                          <div className="text-xs text-zinc-500">
                            {teamB ? teamB.name : 'Pending previous match'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {m.sets.length > 0 && (
                          <div className="hidden sm:flex items-center gap-2 font-mono-num text-xs text-zinc-400">
                            {m.sets.map((s, idx) => (
                              <span
                                key={idx}
                                className={`w-6 text-center ${
                                  s.b > s.a ? 'text-[#00E676] font-semibold' : ''
                                }`}
                              >
                                {s.b}
                              </span>
                            ))}
                          </div>
                        )}
                        <span
                          className={`font-mono-num text-2xl font-bold w-7 text-right ${
                            bWon ? 'text-[#00E676]' : m.status === 'upcoming' ? 'text-zinc-600' : 'text-white'
                          }`}
                        >
                          {m.status === 'upcoming' ? '–' : m.scoreB}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3.5">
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
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[38px] ${
                        isAdmin
                          ? 'bg-[#00E676] text-[#060807] hover:bg-[#00C853]'
                          : 'border border-white/12 text-white hover:bg-white/[0.08]'
                      }`}
                    >
                      {isAdmin ? (
                        <>
                          <Edit3 className="h-3.5 w-3.5" />
                          Update Score
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          Match Details
                        </>
                      )}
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
