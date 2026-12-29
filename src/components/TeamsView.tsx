import React, { useState } from 'react';
import { Award, ChevronRight, Trophy, X } from 'lucide-react';
import { useTournament } from '../context/TournamentContext';
import { formatSchedule, formatTeamDisplay, getTeamById } from '../lib/tournamentEngine';
import type { Match, TeamStanding } from '../types/tournament';

interface TeamsViewProps {
  onInspectMatch: (match: Match) => void;
}

export const TeamsView: React.FC<TeamsViewProps> = ({ onInspectMatch }) => {
  const { teams, matches, standings } = useTournament();
  const [selected, setSelected] = useState<TeamStanding | null>(null);

  const selectedMatches = selected
    ? matches.filter((m) => m.teamAId === selected.team.id || m.teamBId === selected.team.id)
    : [];

  return (
    <div className="space-y-8 pb-10 animate-fade-up">
      <div className="border-b border-white/[0.08] pb-6">
        <div className="text-xs font-medium text-[#00E676]">7 Doubles Teams · 14 Players</div>
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white mt-1">
          Participating Teams
        </h1>
        <p className="mt-2 text-sm text-zinc-400 max-w-2xl">
          All 7 pairs play 6 Round Robin league matches before the Top 4 advance to the Semi Finals. Select a team card to inspect their league standing and complete fixture list.
        </p>
      </div>

      {/* Team Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {standings.map((entry) => {
          const { team } = entry;
          const isChampion = entry.stage === 'Champion';
          const isQualified = entry.qualified && !entry.eliminated;
          const pdLabel = entry.pointDiff > 0 ? `+${entry.pointDiff}` : `${entry.pointDiff}`;
          return (
            <button
              key={team.id}
              type="button"
              onClick={() => setSelected(entry)}
              className={`group relative overflow-hidden rounded-2xl p-6 text-left transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[240px] border ${
                isChampion
                  ? 'border-[#00E676]/60 bg-[#0d1812]'
                  : isQualified
                  ? 'border-[#00E676]/25 bg-[#0c130f] hover:border-[#00E676]/50'
                  : 'border-white/[0.08] bg-[#0c110e] hover:border-white/25'
              }`}
            >
              {/* Subtle corner geometric accent */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full opacity-[0.14] blur-2xl transition-opacity group-hover:opacity-25"
                style={{ backgroundColor: team.accentColor }}
              />

              <div className="relative z-10 flex items-start justify-between gap-3">
                <div>
                  <span
                    className="font-mono-num text-xs font-semibold"
                    style={{ color: team.accentColor }}
                  >
                    #{entry.rank} · {team.name}
                  </span>
                  <div className="mt-1 flex items-center gap-2 text-xs text-zinc-400">
                    <span
                      className={
                        isChampion
                          ? 'text-[#00E676] font-semibold'
                          : isQualified
                          ? 'text-[#00E676] font-medium'
                          : entry.stage === 'Top 4 Pace'
                          ? 'text-emerald-300'
                          : entry.eliminated
                          ? 'text-zinc-500'
                          : 'text-zinc-300'
                      }
                    >
                      {entry.stage}
                    </span>
                  </div>
                </div>
                <span
                  className="font-display text-4xl font-extrabold leading-none tabular-nums opacity-90"
                  style={{ color: team.accentColor }}
                >
                  0{team.number}
                </span>
              </div>

              <div className="relative z-10 my-6">
                <div className="font-display text-3xl font-bold tracking-tight text-white leading-[1.05]">
                  {team.player1}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-mono-num text-zinc-500">&</span>
                  <span className="font-display text-3xl font-bold tracking-tight text-zinc-100 leading-[1.05]">
                    {team.player2}
                  </span>
                </div>
                <p className="mt-3 text-xs text-zinc-400 line-clamp-1">{team.tagline}</p>
              </div>

              <div className="relative z-10 flex items-center justify-between border-t border-white/[0.07] pt-3.5 text-xs">
                <div className="font-mono-num text-zinc-400">
                  <span className="text-white font-semibold">{entry.wins}-{entry.losses}</span>
                  <span className="mx-2 text-zinc-600">·</span>
                  PD{' '}
                  <span
                    className={`font-semibold ${
                      entry.pointDiff > 0
                        ? 'text-[#00E676]'
                        : entry.pointDiff < 0
                        ? 'text-red-300'
                        : 'text-zinc-300'
                    }`}
                  >
                    {pdLabel}
                  </span>
                  <span className="mx-2 text-zinc-600">·</span>
                  <span className="text-[#00E676] font-bold">{entry.points} PTS</span>
                </div>
                {isChampion ? (
                  <Trophy className="h-4 w-4 text-[#00E676]" />
                ) : entry.qualified ? (
                  <Award className="h-4 w-4 text-[#00E676]/80" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-zinc-600 group-hover:text-[#00E676] transition-colors" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Team Detail Drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-6"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="glass-panel-strong w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl p-6 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <div className="text-xs font-mono-num" style={{ color: selected.team.accentColor }}>
                  Rank #{selected.rank} · {selected.team.name} · {selected.stage}
                </div>
                <h2 className="font-display text-3xl font-bold text-white mt-1">
                  {selected.team.player1} + {selected.team.player2}
                </h2>
                <p className="text-xs text-zinc-400 mt-1">{selected.team.tagline}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close team details"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-3 my-5 text-center">
              <div className="rounded-xl bg-black/35 border border-white/[0.06] py-3">
                <div className="font-mono-num text-xl font-bold text-white">#{selected.rank}</div>
                <div className="text-[11px] text-zinc-500">Rank</div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/[0.06] py-3">
                <div className="font-mono-num text-xl font-bold text-white">
                  {selected.wins}-{selected.losses}
                </div>
                <div className="text-[11px] text-zinc-500">W-L</div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/[0.06] py-3">
                <div
                  className={`font-mono-num text-xl font-bold ${
                    selected.pointDiff > 0
                      ? 'text-[#00E676]'
                      : selected.pointDiff < 0
                      ? 'text-red-300'
                      : 'text-white'
                  }`}
                >
                  {selected.pointDiff > 0 ? `+${selected.pointDiff}` : selected.pointDiff}
                </div>
                <div className="text-[11px] text-zinc-500">PD</div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/[0.06] py-3">
                <div className="font-mono-num text-xl font-bold text-[#00E676]">{selected.points}</div>
                <div className="text-[11px] text-zinc-500">PTS</div>
              </div>
            </div>

            <div className="text-xs font-medium text-zinc-400 mb-2">
              Tournament Matches ({selectedMatches.length})
            </div>
            <div className="space-y-2.5">
              {selectedMatches.length === 0 ? (
                <p className="text-sm text-zinc-500 py-4">No matches currently assigned.</p>
              ) : (
                selectedMatches.map((m) => {
                  const oppId = m.teamAId === selected.team.id ? m.teamBId : m.teamAId;
                  const opp = getTeamById(teams, oppId);
                  const oppFallback = m.teamAId === selected.team.id ? m.teamBLabel : m.teamALabel;
                  const won = m.status === 'completed' && m.winnerTeamId === selected.team.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setSelected(null);
                        onInspectMatch(m);
                      }}
                      className="w-full rounded-xl border border-white/[0.08] bg-white/[0.02] hover:border-[#00E676]/40 px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs text-zinc-400">
                          {m.roundLabel} · {formatSchedule(m.scheduledDate, m.scheduledTime)}
                        </div>
                        <div className="text-sm font-medium text-white truncate mt-0.5">
                          vs {formatTeamDisplay(opp, oppFallback)}
                        </div>
                      </div>
                      <span
                        className={`font-mono-num text-xs font-semibold shrink-0 ${
                          won ? 'text-[#00E676]' : m.status === 'completed' ? 'text-zinc-400' : 'text-zinc-500'
                        }`}
                      >
                        {m.status === 'completed'
                          ? `${m.scoreA}:${m.scoreB} ${won ? 'W' : 'L'}`
                          : m.status === 'live'
                          ? 'LIVE'
                          : 'Upcoming'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
