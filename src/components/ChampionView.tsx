import React from 'react';
import { Award, GitBranch, Trophy } from 'lucide-react';
import { ASSETS } from '../data/seedData';
import { useTournament } from '../context/TournamentContext';
import { formatSetLine } from '../lib/tournamentEngine';
import type { AppView } from '../types/tournament';
import { SafeImage } from './SafeImage';

interface ChampionViewProps {
  onSelectView: (view: AppView) => void;
}

const CONFETTI_PIECES = [
  { left: '8%', drift: '26px', delay: '0s', duration: '5.2s', color: '#7DD3FC' },
  { left: '16%', drift: '-22px', delay: '1.1s', duration: '6.1s', color: '#F0F9FF' },
  { left: '25%', drift: '30px', delay: '0.4s', duration: '5.6s', color: '#A5F3FC' },
  { left: '36%', drift: '-18px', delay: '2.0s', duration: '6.4s', color: '#38BDF8' },
  { left: '47%', drift: '20px', delay: '0.8s', duration: '5.4s', color: '#E0F2FE' },
  { left: '58%', drift: '-30px', delay: '1.6s', duration: '5.9s', color: '#C7D2FE' },
  { left: '68%', drift: '24px', delay: '0.2s', duration: '6.2s', color: '#F8FAFC' },
  { left: '78%', drift: '-24px', delay: '2.3s', duration: '5.3s', color: '#7DD3FC' },
  { left: '88%', drift: '18px', delay: '1.0s', duration: '5.8s', color: '#BAE6FD' },
  { left: '93%', drift: '-28px', delay: '0.6s', duration: '6.0s', color: '#F0F9FF' },
];

export const ChampionView: React.FC<ChampionViewProps> = ({ onSelectView }) => {
  const { tournament, championTeam, runnerUpTeam, matches, standings } = useTournament();
  const finalMatch = matches.find((m) => m.id === 'match-24');
  const activeContenders = standings.filter((s) => !s.eliminated);

  return (
    <div className="space-y-8 pb-10 animate-fade-up">
      {/* Main Trophy Stage */}
      <section className="glass-panel relative overflow-hidden rounded-3xl min-h-[460px] sm:min-h-[520px] flex flex-col items-center justify-center text-center px-5 sm:px-6 py-12 sm:py-16">
        <SafeImage
          src={ASSETS.trophyStage}
          alt="Bandar Upazila Badminton Tournament Season 3 trophy on dark spotlight stage"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-60"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#050A12]/92 via-[#0c1e38]/55 to-[#050A12]/55"
        />

        {/* Subtle glacier-ice ambient halo behind trophy */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-300/25 blur-3xl animate-halo-pulse"
        />

        {/* Celebratory drift particles when champion is crowned */}
        {championTeam && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {CONFETTI_PIECES.map((piece, idx) => (
              <span
                key={idx}
                className="absolute top-0 h-2.5 w-1.5 rounded-sm animate-confetti-drift"
                style={
                  {
                    left: piece.left,
                    backgroundColor: piece.color,
                    '--drift-x': piece.drift,
                    '--delay': piece.delay,
                    '--duration': piece.duration,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}

        <div className="relative z-10 max-w-2xl mx-auto">
          <div className="glass-panel-ice mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl text-[#7DD3FC] animate-trophy-float">
            <Trophy className="h-10 w-10" />
          </div>

          {championTeam ? (
            <>
              <div className="text-xs font-mono-num font-bold tracking-wider text-[#7DD3FC]">
                CHAMPIONS · {tournament.season}
              </div>
              <h1
                className="font-display font-extrabold text-white tracking-tight mt-2 leading-[0.95]"
                style={{ fontSize: 'clamp(2.5rem, 6.5vw, 5.25rem)', textWrap: 'balance' }}
              >
                {championTeam.player1} & {championTeam.player2}
              </h1>
              <p className="mt-3 text-base text-zinc-200 font-medium">
                {championTeam.name} · Winners of {tournament.name}
              </p>

              {finalMatch && finalMatch.sets.length > 0 && (
                <div className="glass-panel-ice mt-8 inline-flex flex-col sm:flex-row items-center gap-3 sm:gap-5 rounded-2xl px-6 py-4 text-sm">
                  <span className="text-zinc-300">Grand Final Score</span>
                  <span className="font-mono-num text-2xl font-bold text-[#7DD3FC]">
                    {finalMatch.scoreA} : {finalMatch.scoreB}
                  </span>
                  <span className="font-mono-num text-xs text-zinc-200">
                    {formatSetLine(finalMatch.sets)}
                  </span>
                </div>
              )}

              {runnerUpTeam && (
                <div className="mt-6 flex items-center justify-center gap-2 text-sm text-zinc-300">
                  <Award className="h-4 w-4 text-[#7DD3FC]" />
                  <span>
                    Runner-Up: <strong className="text-white">{runnerUpTeam.player1} + {runnerUpTeam.player2}</strong> ({runnerUpTeam.name})
                  </span>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="text-xs font-mono-num font-semibold text-[#7DD3FC]">
                {tournament.name}
              </div>
              <h1
                className="font-display font-extrabold text-white tracking-tight mt-2 leading-[0.98]"
                style={{ fontSize: 'clamp(2.25rem, 5.5vw, 4.5rem)', textWrap: 'balance' }}
              >
                The Trophy Awaits Its Champions
              </h1>
              <p className="mt-4 text-sm sm:text-base text-zinc-200 max-w-lg mx-auto leading-relaxed">
                Complete all 21 Round Robin league matches, the Top 4 Semi Finals, and the Grand Final (Match 24) to officially crown the winning doubles team here.
              </p>
              <button
                type="button"
                onClick={() => onSelectView('bracket')}
                className="liquid-btn-ice mt-8 w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold cursor-pointer min-h-[46px]"
              >
                <GitBranch className="h-4 w-4" />
                Track the Bracket
              </button>
            </>
          )}
        </div>
      </section>

      {/* Remaining Contenders / Final Standings */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {championTeam ? 'Final Tournament Standings' : 'Still in Contention'}
          </h2>
          <span className="font-mono-num text-xs text-zinc-400">
            {championTeam ? 'All 7 Teams' : `${activeContenders.length} Active`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-zinc-400">
                <th className="py-3 pr-3 w-12">Rank</th>
                <th className="py-3 pr-4">Team</th>
                <th className="py-3 pr-4">Players</th>
                <th className="py-3 pr-4">Stage</th>
                <th className="py-3 pr-4 text-right">W-L</th>
                <th className="py-3 pr-4 text-right">PD</th>
                <th className="py-3 text-right">PTS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-sm">
              {(championTeam ? standings : activeContenders)
                .slice()
                .sort((a, b) => {
                  const stageOrder = (s: string) =>
                    s === 'Champion'
                      ? 0
                      : s === 'Runner-Up'
                      ? 1
                      : s === 'Semi-Finalist'
                      ? 2
                      : s === 'Qualified (SF)' || s === 'Top 4 Pace'
                      ? 3
                      : s === 'In League'
                      ? 4
                      : 5;
                  const diff = stageOrder(a.stage) - stageOrder(b.stage);
                  if (diff !== 0) return diff;
                  return a.rank - b.rank;
                })
                .map((row) => {
                  const pdLabel = row.pointDiff > 0 ? `+${row.pointDiff}` : `${row.pointDiff}`;
                  return (
                    <tr key={row.team.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 pr-3 font-mono-num text-xs font-semibold text-zinc-300">
                        #{row.rank}
                      </td>
                      <td className="py-3.5 pr-4 font-mono-num text-xs font-semibold" style={{ color: row.team.accentColor }}>
                        {row.team.name}
                      </td>
                      <td className="py-3.5 pr-4 font-medium text-white">
                        {row.team.player1} + {row.team.player2}
                      </td>
                      <td
                        className={`py-3.5 pr-4 text-xs ${
                          row.stage === 'Champion' || row.stage === 'Qualified (SF)'
                            ? 'text-[#7DD3FC] font-semibold'
                            : row.eliminated
                            ? 'text-rose-300'
                            : 'text-zinc-300'
                        }`}
                      >
                        {row.stage}
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono-num text-zinc-200">
                        {row.wins}-{row.losses}
                      </td>
                      <td
                        className={`py-3.5 pr-4 text-right font-mono-num ${
                          row.pointDiff > 0
                            ? 'text-[#7DD3FC]'
                            : row.pointDiff < 0
                            ? 'text-rose-300'
                            : 'text-zinc-400'
                        }`}
                      >
                        {pdLabel}
                      </td>
                      <td className="py-3.5 text-right font-mono-num font-bold text-white">
                        {row.points}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
