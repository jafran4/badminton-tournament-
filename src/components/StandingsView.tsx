import React from 'react';
import { ArrowRight, GitBranch, Trophy } from 'lucide-react';
import { TOTAL_LEAGUE_MATCHES } from '../data/seedData';
import { useTournament } from '../context/TournamentContext';
import type { AppView } from '../types/tournament';

interface StandingsViewProps {
  onSelectView: (view: AppView) => void;
}

export const StandingsView: React.FC<StandingsViewProps> = ({ onSelectView }) => {
  const { standings, leagueCompletedCount, leagueDone } = useTournament();

  return (
    <div className="space-y-8 pb-10 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/[0.08] pb-5 sm:pb-6">
        <div>
          <div className="text-xs font-semibold text-[#F5B700]">
            Round Robin League · Win = 2 PTS · Loss = 0 PTS
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white mt-1">
            Live Point Table
          </h1>
          <p className="mt-2 text-sm text-zinc-300 max-w-2xl">
            Every team plays all 6 opponents once (21 league matches). The top 4 teams automatically qualify for the Semi Finals (Rank 1 vs 4 · Rank 2 vs 3).
          </p>
        </div>
        <div className="text-left md:text-right shrink-0">
          <div className="font-mono-num text-sm font-bold text-[#F5B700] whitespace-nowrap">
            {leagueCompletedCount} / {TOTAL_LEAGUE_MATCHES} League Matches Done
          </div>
          <div className="text-[11px] text-zinc-400 mt-0.5">
            Auto-updates immediately after every completed match
          </div>
        </div>
      </div>

      {/* Mobile Card List (Zero Horizontal Scroll) */}
      <div className="sm:hidden space-y-2.5">
        {standings.map((row, idx) => {
          const isTop4 = row.rank <= 4;
          const isCutoffRow = idx === 3;
          return (
            <div key={row.team.id}>
              <div
                className={`rounded-3xl p-4 ${
                  row.stage === 'Champion' || (isTop4 && leagueCompletedCount > 0)
                    ? 'glass-panel-gold'
                    : 'glass-panel'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`font-display text-2xl font-extrabold w-6 text-center shrink-0 ${
                        isTop4 ? 'text-[#F5B700]' : 'text-zinc-500'
                      }`}
                    >
                      {row.rank}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white flex items-center gap-1.5 truncate">
                        <span className="truncate">{row.team.player1} + {row.team.player2}</span>
                        {row.stage === 'Champion' && (
                          <Trophy className="h-3.5 w-3.5 text-[#F5B700] shrink-0" />
                        )}
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5">
                        {row.team.name} ·{' '}
                        <span
                          className={
                            row.stage === 'Champion' || row.stage === 'Qualified (SF)'
                              ? 'text-[#F5B700] font-semibold'
                              : row.eliminated
                              ? 'text-[#EF4444]'
                              : 'text-zinc-300'
                          }
                        >
                          {row.stage}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-num text-xl font-bold text-[#F5B700] leading-none">
                      {row.points}
                    </div>
                    <div className="text-[10px] text-zinc-400 mt-0.5">PTS</div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-white/[0.07] grid grid-cols-4 gap-2 text-center font-mono-num text-xs">
                  <div>
                    <div className="text-zinc-200 font-semibold">{row.played}</div>
                    <div className="text-[10px] text-zinc-500">P</div>
                  </div>
                  <div>
                    <div className="text-white font-semibold">{row.wins}-{row.losses}</div>
                    <div className="text-[10px] text-zinc-500">W-L</div>
                  </div>
                  <div>
                    <div className="text-zinc-300 font-semibold">{row.pointsFor}-{row.pointsAgainst}</div>
                    <div className="text-[10px] text-zinc-500">PF-PA</div>
                  </div>
                  <div>
                    <div
                      className={`font-bold ${
                        row.pointDiff > 0
                          ? 'text-[#F5B700]'
                          : row.pointDiff < 0
                          ? 'text-[#EF4444]'
                          : 'text-zinc-400'
                      }`}
                    >
                      {row.pointDiff > 0 ? `+${row.pointDiff}` : row.pointDiff}
                    </div>
                    <div className="text-[10px] text-zinc-500">PD</div>
                  </div>
                </div>

                {(row.h2hNote || (row.form && row.form.length > 0)) && (
                  <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#F5B700] truncate">{row.h2hNote || ''}</span>
                    {row.form && row.form.length > 0 && (
                      <div className="inline-flex items-center gap-1 font-mono-num font-bold shrink-0">
                        {row.form.slice(-5).map((res, rIdx) => (
                          <span key={rIdx} className={res === 'W' ? 'text-[#F5B700]' : 'text-[#EF4444]'}>
                            {res}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {isCutoffRow && (
                <div className="flex items-center gap-2 py-1.5 px-2">
                  <div className="h-[1px] flex-1 bg-gradient-to-r from-[#DC2626]/60 to-[#F5B700]/60" />
                  <span className="text-[10px] font-semibold text-[#F5B700] whitespace-nowrap">
                    Top 4 Semi Final Cutoff
                  </span>
                  <div className="h-[1px] flex-1 bg-gradient-to-l from-[#DC2626]/60 to-[#F5B700]/60" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Desktop / Tablet Full Points Table Card */}
      <div className="hidden sm:block glass-panel rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.02] text-xs font-medium text-zinc-400">
                <th className="py-3.5 pl-5 pr-2 w-14">#</th>
                <th className="py-3.5 px-3">Team</th>
                <th className="py-3.5 px-2 text-center">P</th>
                <th className="py-3.5 px-2 text-center">W</th>
                <th className="py-3.5 px-2 text-center">L</th>
                <th className="py-3.5 px-2 text-center">PF</th>
                <th className="py-3.5 px-2 text-center">PA</th>
                <th className="py-3.5 px-2 text-center">PD</th>
                <th className="py-3.5 px-2 text-center">Form</th>
                <th className="py-3.5 px-3 text-center text-[#F5B700]">PTS</th>
                <th className="py-3.5 pl-3 pr-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {standings.map((row, idx) => {
                const isCutoffRow = idx === 3;
                const isTop4 = row.rank <= 4;
                return (
                  <tr
                    key={row.team.id}
                    className={`transition-colors ${
                      isCutoffRow ? 'border-b-2 border-b-[#F5B700]/55' : ''
                    } ${
                      row.stage === 'Champion'
                        ? 'bg-[#F5B700]/[0.1]'
                        : isTop4 && leagueCompletedCount > 0
                        ? 'bg-[#F5B700]/[0.04] hover:bg-[#F5B700]/[0.08]'
                        : 'hover:bg-white/[0.02]'
                    }`}
                  >
                    <td className="py-4 pl-5 pr-2">
                      <span
                        className={`font-mono-num text-sm font-bold ${
                          isTop4 ? 'text-[#F5B700]' : 'text-zinc-500'
                        }`}
                      >
                        {row.rank}
                      </span>
                    </td>
                    <td className="py-4 px-3">
                      <div className="flex items-center gap-3">
                        <span
                          className="font-display text-xl font-bold w-6 text-center tabular-nums shrink-0"
                          style={{ color: row.team.accentColor }}
                        >
                          0{row.team.number}
                        </span>
                        <div>
                          <div className="font-semibold text-white flex items-center gap-2">
                            <span>{row.team.player1} + {row.team.player2}</span>
                            {row.stage === 'Champion' && (
                              <Trophy className="h-3.5 w-3.5 text-[#F5B700]" />
                            )}
                          </div>
                          <div className="text-xs text-zinc-400">
                            {row.team.name}
                            {row.h2hNote && (
                              <span className="text-[#F5B700]"> · {row.h2hNote}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-2 text-center font-mono-num text-zinc-300">
                      {row.played}
                    </td>
                    <td className="py-4 px-2 text-center font-mono-num font-semibold text-white">
                      {row.wins}
                    </td>
                    <td className="py-4 px-2 text-center font-mono-num text-zinc-400">
                      {row.losses}
                    </td>
                    <td className="py-4 px-2 text-center font-mono-num text-zinc-300">
                      {row.pointsFor}
                    </td>
                    <td className="py-4 px-2 text-center font-mono-num text-zinc-400">
                      {row.pointsAgainst}
                    </td>
                    <td
                      className={`py-4 px-2 text-center font-mono-num font-semibold ${
                        row.pointDiff > 0
                          ? 'text-[#F5B700]'
                          : row.pointDiff < 0
                          ? 'text-[#EF4444]'
                          : 'text-zinc-400'
                      }`}
                    >
                      {row.pointDiff > 0 ? `+${row.pointDiff}` : row.pointDiff}
                    </td>
                    <td className="py-4 px-2 text-center">
                      {row.form && row.form.length > 0 ? (
                        <div className="inline-flex items-center gap-1 font-mono-num text-[11px] font-bold">
                          {row.form.slice(-5).map((res, rIdx) => (
                            <span
                              key={rIdx}
                              className={res === 'W' ? 'text-[#F5B700]' : 'text-[#EF4444]'}
                            >
                              {res}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-zinc-600">—</span>
                      )}
                    </td>
                    <td className="py-4 px-3 text-center font-mono-num text-base font-bold text-white">
                      {row.points}
                    </td>
                    <td className="py-4 pl-3 pr-5 text-right text-xs whitespace-nowrap">
                      <span
                        className={
                          row.stage === 'Champion' || row.stage === 'Qualified (SF)'
                            ? 'font-semibold text-[#F5B700]'
                            : row.stage === 'Runner-Up'
                            ? 'font-semibold text-white'
                            : row.stage === 'Eliminated'
                            ? 'text-[#EF4444]'
                            : row.stage === 'Semi-Finalist'
                            ? 'text-zinc-400'
                            : isTop4 && leagueCompletedCount > 0
                            ? 'text-[#F5B700]/90'
                            : 'text-zinc-400'
                        }
                      >
                        {row.stage}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Semi Final Preview & Tiebreaker Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        <div className="lg:col-span-7 glass-panel rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-2xl font-bold text-white">
              {leagueDone ? 'Confirmed Semi Final Matchups' : 'Projected Semi Final Matchups'}
            </h2>
            <button
              type="button"
              onClick={() => onSelectView('bracket')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#F5B700] hover:text-[#FFD54F] cursor-pointer whitespace-nowrap"
            >
              Open Bracket
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="glass-inset rounded-2xl p-4">
              <div className="text-xs font-mono-num text-[#F5B700]">Semi Final 1 · Rank 1 vs Rank 4</div>
              <div className="mt-2.5 text-sm font-semibold text-white">
                {leagueCompletedCount > 0
                  ? `${standings[0].team.player1} + ${standings[0].team.player2}`
                  : 'Rank 1 (TBD)'}
              </div>
              <div className="text-xs text-[#EF4444] font-semibold my-1">vs</div>
              <div className="text-sm font-semibold text-zinc-200">
                {leagueCompletedCount > 0
                  ? `${standings[3].team.player1} + ${standings[3].team.player2}`
                  : 'Rank 4 (TBD)'}
              </div>
            </div>
            <div className="glass-inset rounded-2xl p-4">
              <div className="text-xs font-mono-num text-[#F5B700]">Semi Final 2 · Rank 2 vs Rank 3</div>
              <div className="mt-2.5 text-sm font-semibold text-white">
                {leagueCompletedCount > 0
                  ? `${standings[1].team.player1} + ${standings[1].team.player2}`
                  : 'Rank 2 (TBD)'}
              </div>
              <div className="text-xs text-[#EF4444] font-semibold my-1">vs</div>
              <div className="text-sm font-semibold text-zinc-200">
                {leagueCompletedCount > 0
                  ? `${standings[2].team.player1} + ${standings[2].team.player2}`
                  : 'Rank 3 (TBD)'}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 glass-panel rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Ranking & Tiebreaker Rules
            </h2>
            <ol className="mt-3 space-y-1.5 text-xs text-zinc-200/85 leading-relaxed list-decimal list-inside">
              <li>Total Points (PTS) — Win = 2 pts, Loss = 0 pts</li>
              <li>Point Difference (PD = PF − PA)</li>
              <li>Total Points Scored (PF)</li>
              <li>Head-to-head match result between tied teams</li>
            </ol>
          </div>
          <button
            type="button"
            onClick={() => onSelectView('matches')}
            className="liquid-btn-red w-full inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold cursor-pointer min-h-[44px]"
          >
            <GitBranch className="h-3.5 w-3.5 text-[#F5B700]" />
            View All 21 League Fixtures
          </button>
        </div>
      </div>
    </div>
  );
};
