import React from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  GitBranch,
  MapPin,
  Radio,
  Trophy,
} from 'lucide-react';
import { ASSETS } from '../data/seedData';
import { useTournament } from '../context/TournamentContext';
import {
  formatSchedule,
  formatSetLine,
  formatTeamDisplay,
  getSpotlightMatch,
  getTeamById,
} from '../lib/tournamentEngine';
import type { AppView, Match } from '../types/tournament';
import { SafeImage } from './SafeImage';

interface DashboardViewProps {
  onSelectView: (view: AppView) => void;
  onInspectMatch: (match: Match) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onSelectView,
  onInspectMatch,
}) => {
  const { tournament, teams, matches, championTeam } = useTournament();

  const totalMatches = matches.length || 6;
  const completedCount = matches.filter((m) => m.status === 'completed').length;
  const liveMatches = matches.filter((m) => m.status === 'live');
  const progressPercent = Math.round((completedCount / totalMatches) * 100);
  const spotlightMatch = getSpotlightMatch(matches);

  const qfDone = matches.filter((m) => m.round === 'quarterfinal' && m.status === 'completed').length;
  const sfDone = matches.filter((m) => m.round === 'semifinal' && m.status === 'completed').length;
  const finalDone = matches.some((m) => m.round === 'final' && m.status === 'completed');

  const spotlightA = spotlightMatch ? getTeamById(teams, spotlightMatch.teamAId) : undefined;
  const spotlightB = spotlightMatch ? getTeamById(teams, spotlightMatch.teamBId) : undefined;
  const upcomingMatches = matches.filter((m) => m.status !== 'completed').slice(0, 4);

  return (
    <div className="space-y-10 sm:space-y-14 pb-10 animate-fade-up">
      {/* Full-Bleed Atmospheric Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#060807] min-h-[420px] sm:min-h-[470px] flex items-end">
        <SafeImage
          src={ASSETS.heroArena}
          alt="Feathered shuttlecock over a dark championship badminton court"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-85"
          fallbackLabel="Championship Court"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#060807] via-[#060807]/65 to-[#060807]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#060807]/90 via-[#060807]/45 to-transparent"
        />

        <div className="relative z-10 w-full p-6 sm:p-10 lg:p-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl">
              <div className="flex items-center gap-3 mb-4">
                <SafeImage
                  src={ASSETS.emblem}
                  alt="Championship Logo"
                  className="h-12 w-12 rounded-xl object-cover border border-white/15 shrink-0"
                />
                <div className="text-xs font-medium text-zinc-300">
                  <span>{tournament.venue}</span>
                  <span aria-hidden="true" className="mx-2 text-zinc-600">·</span>
                  <span className="text-[#00E676]">{tournament.format}</span>
                </div>
              </div>

              <h1
                className="font-display font-extrabold tracking-tight text-white leading-[0.95]"
                style={{ fontSize: 'clamp(2.5rem, 6vw, 4.75rem)', textWrap: 'balance' }}
              >
                {tournament.name}
              </h1>

              <p className="mt-4 max-w-xl text-sm sm:text-base text-zinc-300 leading-relaxed">
                Seven doubles pairs, one elimination bracket, six high-stakes matches. Track live scores, automatic bracket advancement, and the road to the 2026 trophy.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectView('bracket')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#00E676] hover:bg-[#00C853] px-6 py-3 text-sm font-semibold text-[#060807] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
                >
                  <GitBranch className="h-4 w-4" />
                  View Bracket
                </button>
                <button
                  type="button"
                  onClick={() => onSelectView(championTeam ? 'champion' : 'matches')}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] px-6 py-3 text-sm font-semibold text-white transition-colors cursor-pointer min-h-[44px] whitespace-nowrap backdrop-blur-md"
                >
                  {championTeam ? (
                    <>
                      <Trophy className="h-4 w-4 text-[#00E676]" />
                      See Champion
                    </>
                  ) : (
                    <>
                      <Radio className="h-4 w-4 text-[#00E676]" />
                      Live Match Center
                    </>
                  )}
                </button>
              </div>
            </div>

            {championTeam && (
              <button
                type="button"
                onClick={() => onSelectView('champion')}
                className="glass-panel rounded-xl p-5 text-left hover:border-[#00E676]/50 transition-colors cursor-pointer max-w-xs w-full shrink-0"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-[#00E676]">
                  <Trophy className="h-4 w-4" />
                  <span>2026 Champion</span>
                </div>
                <div className="font-display text-3xl font-bold text-white mt-2">
                  {championTeam.player1} + {championTeam.player2}
                </div>
                <div className="mt-1 text-xs text-zinc-400">
                  {championTeam.name} · View trophy podium
                </div>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section aria-label="Tournament overview statistics">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.08]">
          <div className="bg-[#0b0f0d] p-5 sm:p-6">
            <div className="text-xs text-zinc-400">Total Teams</div>
            <div className="mt-2 font-mono-num text-3xl sm:text-4xl font-bold text-white">7</div>
            <div className="mt-1 text-xs text-zinc-500">1 BYE · 6 in Quarter Finals</div>
          </div>
          <div className="bg-[#0b0f0d] p-5 sm:p-6">
            <div className="text-xs text-zinc-400">Total Players</div>
            <div className="mt-2 font-mono-num text-3xl sm:text-4xl font-bold text-white">14</div>
            <div className="mt-1 text-xs text-zinc-500">Doubles Championship</div>
          </div>
          <div className="bg-[#0b0f0d] p-5 sm:p-6">
            <div className="text-xs text-zinc-400">Total Matches</div>
            <div className="mt-2 font-mono-num text-3xl sm:text-4xl font-bold text-white">6</div>
            <div className="mt-1 text-xs text-zinc-500">3 QF · 2 SF · 1 Final</div>
          </div>
          <div className="bg-[#0b0f0d] p-5 sm:p-6">
            <div className="text-xs text-zinc-400">Progress</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono-num text-3xl sm:text-4xl font-bold text-[#00E676]">
                {progressPercent}%
              </span>
              <span className="font-mono-num text-xs text-zinc-400">
                {completedCount}/{totalMatches}
              </span>
            </div>
            <div className="mt-1 text-xs text-zinc-500">
              {liveMatches.length > 0
                ? `${liveMatches.length} live on court`
                : finalDone
                ? 'Tournament finished'
                : 'Knockout underway'}
            </div>
          </div>
        </div>
      </section>

      {/* Tournament Progress Tracker */}
      <section className="glass-panel rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Tournament Progress
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Team 1 (Shrabon + Likhon) holds the automatic Quarter Final BYE into Semi Final 1.
            </p>
          </div>
          <div className="font-mono-num text-sm text-[#00E676] whitespace-nowrap">
            {completedCount} of {totalMatches} Completed
          </div>
        </div>

        {/* Continuous progress rail */}
        <div className="mt-6 h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full rounded-full bg-[#00E676] transition-transform duration-500 origin-left"
            style={{ transform: `scaleX(${Math.max(0.02, completedCount / totalMatches)})` }}
          />
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="border-t border-white/[0.08] pt-4">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Round 1 · Quarter Finals</span>
              <span className="font-mono-num text-white">{qfDone}/3</span>
            </div>
            <p className="mt-2 text-sm text-zinc-200 font-medium">Matches 1, 2 & 3</p>
            <p className="mt-0.5 text-xs text-zinc-500">Team 1 advances automatically via BYE</p>
          </div>
          <div className="border-t border-white/[0.08] pt-4">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Round 2 · Semi Finals</span>
              <span className="font-mono-num text-white">{sfDone}/2</span>
            </div>
            <p className="mt-2 text-sm text-zinc-200 font-medium">Matches 4 & 5</p>
            <p className="mt-0.5 text-xs text-zinc-500">Winners meet in the Grand Final</p>
          </div>
          <div className="border-t border-white/[0.08] pt-4">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Round 3 · Grand Final</span>
              <span className="font-mono-num text-white">{finalDone ? '1/1' : '0/1'}</span>
            </div>
            <p className="mt-2 text-sm text-zinc-200 font-medium">Match 6 · Championship</p>
            <p className="mt-0.5 text-xs text-zinc-500">Decides the 2026 Friends Champion</p>
          </div>
        </div>
      </section>

      {/* Match Spotlight + Upcoming Fixtures Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Featured Spotlight Card */}
        {spotlightMatch && (
          <div className="lg:col-span-7 relative overflow-hidden rounded-2xl border border-white/[0.09] flex flex-col justify-between min-h-[300px]">
            <SafeImage
              src={ASSETS.courtBanner}
              alt="Illuminated badminton court net"
              className="absolute inset-0 h-full w-full object-cover opacity-65"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#060807] via-[#060807]/80 to-[#060807]/45"
            />

            <div className="relative z-10 p-6 sm:p-8 flex flex-col h-full justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium">
                  <span
                    className={
                      spotlightMatch.status === 'live'
                        ? 'text-[#00E676] font-semibold'
                        : 'text-zinc-300'
                    }
                  >
                    {spotlightMatch.status === 'live'
                      ? 'LIVE NOW'
                      : spotlightMatch.status === 'completed'
                      ? 'CHAMPIONSHIP RESULT'
                      : 'UP NEXT'}
                  </span>
                  <span aria-hidden="true" className="text-zinc-600">·</span>
                  <span className="text-zinc-300">{spotlightMatch.roundLabel}</span>
                </div>
                <span className="font-mono-num text-xs text-zinc-300">
                  Match {spotlightMatch.matchNumber}
                </span>
              </div>

              <div className="my-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                <div>
                  <div className="text-xs font-mono-num text-zinc-400">
                    {spotlightA ? spotlightA.name : 'TBD'}
                  </div>
                  <div className="font-display text-2xl sm:text-4xl font-bold text-white leading-tight mt-1">
                    {formatTeamDisplay(spotlightA, spotlightMatch.teamALabel)}
                  </div>
                </div>

                <div className="text-center px-2">
                  {spotlightMatch.status === 'upcoming' ? (
                    <span className="font-display text-2xl sm:text-3xl font-bold text-[#00E676]">
                      VS
                    </span>
                  ) : (
                    <div className="font-mono-num text-3xl sm:text-5xl font-bold text-white whitespace-nowrap">
                      {spotlightMatch.scoreA}
                      <span className="mx-1.5 text-zinc-600">:</span>
                      {spotlightMatch.scoreB}
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <div className="text-xs font-mono-num text-zinc-400">
                    {spotlightB ? spotlightB.name : 'TBD'}
                  </div>
                  <div className="font-display text-2xl sm:text-4xl font-bold text-white leading-tight mt-1">
                    {formatTeamDisplay(spotlightB, spotlightMatch.teamBLabel)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-300">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#00E676]" />
                    {spotlightMatch.court}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono-num">
                    <Calendar className="h-3.5 w-3.5 text-[#00E676]" />
                    {formatSchedule(spotlightMatch.scheduledDate, spotlightMatch.scheduledTime)}
                  </span>
                  {spotlightMatch.sets.length > 0 && (
                    <span className="font-mono-num text-zinc-400">
                      {formatSetLine(spotlightMatch.sets)}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onInspectMatch(spotlightMatch)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00E676] hover:text-[#33eb91] cursor-pointer whitespace-nowrap"
                >
                  Open Scoreboard
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Upcoming Fixture Queue */}
        <div className="lg:col-span-5 glass-panel rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-2xl font-bold text-white">
              {upcomingMatches.length > 0 ? 'Upcoming Schedule' : 'Completed Fixtures'}
            </h2>
            <button
              type="button"
              onClick={() => onSelectView('matches')}
              className="text-xs font-medium text-[#00E676] hover:text-[#33eb91] cursor-pointer whitespace-nowrap"
            >
              All 6 Matches
            </button>
          </div>

          <div className="divide-y divide-white/[0.06] flex-1">
            {(upcomingMatches.length > 0 ? upcomingMatches : matches.slice(0, 4)).map((m) => {
              const tA = getTeamById(teams, m.teamAId);
              const tB = getTeamById(teams, m.teamBId);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onInspectMatch(m)}
                  className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] -mx-2 px-2 rounded-lg transition-colors cursor-pointer group"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <span className="font-mono-num text-[#00E676]">M{m.matchNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span>{m.roundLabel}</span>
                      {m.status === 'live' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#00E676]">LIVE</span>
                        </>
                      )}
                    </div>
                    <div className="mt-1 text-sm font-medium text-white truncate">
                      {formatTeamDisplay(tA, m.teamALabel)} <span className="text-zinc-500">vs</span>{' '}
                      {formatTeamDisplay(tB, m.teamBLabel)}
                    </div>
                    <div className="mt-0.5 text-xs text-zinc-500 font-mono-num">
                      {m.court} · {formatSchedule(m.scheduledDate, m.scheduledTime)}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-zinc-600 group-hover:text-[#00E676] shrink-0 transition-colors" />
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
