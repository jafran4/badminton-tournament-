import React from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  Database,
  ListOrdered,
  MapPin,
  Radio,
  Trophy,
} from 'lucide-react';
import { ASSETS, TOTAL_LEAGUE_MATCHES, TOTAL_MATCHES } from '../data/seedData';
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
  const {
    tournament,
    teams,
    matches,
    standings,
    leagueCompletedCount,
    leagueDone,
    championTeam,
    needsMigrationToRR,
    busy,
    syncInitialData,
  } = useTournament();

  const completedCount = matches.filter((m) => m.status === 'completed').length;
  const liveMatches = matches.filter((m) => m.status === 'live');
  const progressPercent = Math.round((completedCount / TOTAL_MATCHES) * 100);
  const spotlightMatch = getSpotlightMatch(matches);

  const koDone = matches.filter((m) => m.round !== 'league' && m.status === 'completed').length;
  const spotlightA = spotlightMatch ? getTeamById(teams, spotlightMatch.teamAId) : undefined;
  const spotlightB = spotlightMatch ? getTeamById(teams, spotlightMatch.teamBId) : undefined;
  const upcomingMatches = matches.filter((m) => m.status !== 'completed').slice(0, 5);

  return (
    <div className="space-y-10 sm:space-y-12 pb-10 animate-fade-up">
      {/* Migration banner if Firestore still holds legacy 6-match knockout */}
      {needsMigrationToRR && (
        <div className="glass-panel-gold rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="h-5 w-5 text-[#F5B700] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-white">
                Sync New Round Robin + Knockout Fixtures to Database
              </h2>
              <p className="mt-1 text-xs text-zinc-200/85 leading-relaxed">
                Your database has older knockout-only records. Click Sync to save all 21 unique Round Robin league matches + 3 knockout matches to Firestore.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={syncInitialData}
            className="liquid-btn-gold w-full sm:w-auto rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 min-h-[42px] disabled:opacity-50"
          >
            {busy ? 'Syncing...' : 'Sync 24 Matches Now'}
          </button>
        </div>
      )}

      {/* Full-Bleed Atmospheric Hero */}
      <section className="glass-panel relative overflow-hidden rounded-3xl min-h-[380px] sm:min-h-[460px] flex items-end">
        <SafeImage
          src={ASSETS.heroArena}
          alt="Feathered shuttlecock over a dark championship badminton court"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
          fallbackLabel="Championship Court"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#080405]/92 via-[#1c0a0d]/55 to-[#080405]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#080405]/88 via-[#260c10]/45 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/55 to-transparent"
        />

        <div className="relative z-10 w-full p-5 sm:p-10 lg:p-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 sm:gap-8">
            <div className="max-w-2xl">
              <div className="flex items-center gap-3 mb-4">
                <SafeImage
                  src={ASSETS.emblem}
                  alt="Championship Logo"
                  className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl object-cover border border-[#F5B700]/45 shrink-0"
                />
                <div className="text-xs font-medium text-zinc-200 leading-snug">
                  <span>{tournament.venue}</span>
                  <span aria-hidden="true" className="mx-2 text-zinc-500">·</span>
                  <span className="text-[#F5B700] font-semibold">{tournament.format}</span>
                </div>
              </div>

              <h1
                className="font-display font-extrabold tracking-tight text-white leading-[0.95]"
                style={{ fontSize: 'clamp(2.25rem, 6vw, 4.75rem)', textWrap: 'balance' }}
              >
                {tournament.name}
              </h1>

              <p className="mt-3 sm:mt-4 max-w-xl text-sm sm:text-base text-zinc-200/90 leading-relaxed">
                All 7 doubles pairs play every opponent once in a 21-match Round Robin league. The top 4 teams advance automatically to the Semi Finals and Grand Final.
              </p>

              <div className="mt-6 sm:mt-7 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectView('standings')}
                  className="liquid-btn-gold inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold cursor-pointer min-h-[46px] whitespace-nowrap"
                >
                  <ListOrdered className="h-4 w-4" />
                  Live Point Table
                </button>
                <button
                  type="button"
                  onClick={() => onSelectView(championTeam ? 'champion' : 'matches')}
                  className="liquid-btn-red inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-sm font-semibold cursor-pointer min-h-[46px] whitespace-nowrap"
                >
                  {championTeam ? (
                    <>
                      <Trophy className="h-4 w-4 text-[#F5B700]" />
                      See Champion
                    </>
                  ) : (
                    <>
                      <Radio className="h-4 w-4 text-[#F5B700]" />
                      All 24 Matches
                    </>
                  )}
                </button>
              </div>
            </div>

            {championTeam && (
              <button
                type="button"
                onClick={() => onSelectView('champion')}
                className="glass-panel-gold rounded-2xl p-5 text-left hover:border-[#F5B700] transition-colors cursor-pointer max-w-xs w-full shrink-0"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#F5B700]">
                  <Trophy className="h-4 w-4" />
                  <span>{tournament.season} Champion</span>
                </div>
                <div className="font-display text-3xl font-bold text-white mt-2">
                  {championTeam.player1} + {championTeam.player2}
                </div>
                <div className="mt-1 text-xs text-zinc-300">
                  {championTeam.name} · View trophy podium
                </div>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section aria-label="Tournament overview statistics">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="glass-panel rounded-2xl p-4 sm:p-6">
            <div className="text-xs text-zinc-300/80">Teams & Players</div>
            <div className="mt-1.5 sm:mt-2 font-mono-num text-3xl sm:text-4xl font-bold text-white">7</div>
            <div className="mt-1 text-[11px] sm:text-xs text-zinc-300/70">14 players · 6 games each</div>
          </div>
          <div className="glass-panel rounded-2xl p-4 sm:p-6">
            <div className="text-xs text-zinc-300/80">League Stage</div>
            <div className="mt-1.5 sm:mt-2 font-mono-num text-3xl sm:text-4xl font-bold text-white">
              {leagueCompletedCount}
              <span className="text-lg text-zinc-400">/{TOTAL_LEAGUE_MATCHES}</span>
            </div>
            <div className="mt-1 text-[11px] sm:text-xs text-zinc-300/70">Win = 2 PTS · Loss = 0</div>
          </div>
          <div className="glass-panel rounded-2xl p-4 sm:p-6">
            <div className="text-xs text-zinc-300/80">Knockout Stage</div>
            <div className="mt-1.5 sm:mt-2 font-mono-num text-3xl sm:text-4xl font-bold text-white">
              {koDone}
              <span className="text-lg text-zinc-400">/3</span>
            </div>
            <div className="mt-1 text-[11px] sm:text-xs text-zinc-300/70">
              {leagueDone ? 'Unlocked · Top 4 playing' : 'Unlocks after league'}
            </div>
          </div>
          <div className="glass-panel-gold rounded-2xl p-4 sm:p-6">
            <div className="text-xs text-amber-100/85">Total Progress</div>
            <div className="mt-1.5 sm:mt-2 flex items-baseline gap-2">
              <span className="font-mono-num text-3xl sm:text-4xl font-bold text-[#F5B700]">
                {progressPercent}%
              </span>
              <span className="font-mono-num text-xs text-zinc-200/80">
                {completedCount}/{TOTAL_MATCHES}
              </span>
            </div>
            <div className="mt-1 text-[11px] sm:text-xs text-amber-100/75">
              {liveMatches.length > 0
                ? `${liveMatches.length} live on court`
                : championTeam
                ? 'Champion crowned'
                : 'Round Robin + Top 4'}
            </div>
          </div>
        </div>
      </section>

      {/* Live Mini Point Table + Spotlight */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Compact Points Table */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-4 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Point Table Snapshot
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Top 4 advance to Semi Finals (R1 vs R4 · R2 vs R3).
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectView('standings')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#F5B700] hover:text-[#FFD54F] cursor-pointer whitespace-nowrap shrink-0 min-h-[36px]"
            >
              Full Table
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] sm:text-xs font-medium text-zinc-400">
                  <th className="py-2.5 pr-1.5 w-7">#</th>
                  <th className="py-2.5 px-1.5">Team</th>
                  <th className="py-2.5 px-1.5 text-center hidden sm:table-cell">P</th>
                  <th className="py-2.5 px-1.5 text-center">W-L</th>
                  <th className="py-2.5 px-1.5 text-center">PD</th>
                  <th className="py-2.5 pl-1.5 text-center text-[#F5B700]">PTS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-xs sm:text-sm">
                {standings.map((row, idx) => (
                  <tr
                    key={row.team.id}
                    className={`${idx === 3 ? 'border-b border-b-[#F5B700]/50' : ''} ${
                      row.rank <= 4 && leagueCompletedCount > 0 ? 'bg-[#F5B700]/[0.05]' : ''
                    }`}
                  >
                    <td className={`py-2.5 pr-1.5 font-mono-num text-xs font-bold ${row.rank <= 4 ? 'text-[#F5B700]' : 'text-zinc-500'}`}>
                      {row.rank}
                    </td>
                    <td className="py-2.5 px-1.5 font-medium text-white truncate max-w-[140px] sm:max-w-[220px]">
                      {row.team.player1} + {row.team.player2}
                    </td>
                    <td className="py-2.5 px-1.5 text-center font-mono-num text-xs text-zinc-400 hidden sm:table-cell">
                      {row.played}
                    </td>
                    <td className="py-2.5 px-1.5 text-center font-mono-num text-xs text-zinc-200 whitespace-nowrap">
                      {row.wins}-{row.losses}
                    </td>
                    <td className={`py-2.5 px-1.5 text-center font-mono-num text-xs font-semibold ${row.pointDiff > 0 ? 'text-[#F5B700]' : row.pointDiff < 0 ? 'text-[#EF4444]' : 'text-zinc-400'}`}>
                      {row.pointDiff > 0 ? `+${row.pointDiff}` : row.pointDiff}
                    </td>
                    <td className="py-2.5 pl-1.5 text-center font-mono-num text-sm font-bold text-white">
                      {row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Upcoming Fixture Queue */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-4 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-2xl font-bold text-white">
              {upcomingMatches.length > 0 ? 'Next Fixtures' : 'Recent Results'}
            </h2>
            <button
              type="button"
              onClick={() => onSelectView('matches')}
              className="text-xs font-semibold text-[#F5B700] hover:text-[#FFD54F] cursor-pointer whitespace-nowrap min-h-[36px]"
            >
              All 24 Matches
            </button>
          </div>

          <div className="divide-y divide-white/[0.06] flex-1">
            {(upcomingMatches.length > 0 ? upcomingMatches : matches.slice(-4)).map((m) => {
              const tA = getTeamById(teams, m.teamAId);
              const tB = getTeamById(teams, m.teamBId);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onInspectMatch(m)}
                  className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] -mx-2 px-2 rounded-lg transition-colors cursor-pointer group min-h-[56px]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <span className="font-mono-num text-[#F5B700]">M{m.matchNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span>{m.roundLabel}</span>
                      {m.status === 'live' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-[#EF4444]">LIVE</span>
                        </>
                      )}
                    </div>
                    <div className="mt-0.5 text-sm font-medium text-white truncate">
                      {formatTeamDisplay(tA, m.teamALabel)} <span className="text-zinc-500">vs</span>{' '}
                      {formatTeamDisplay(tB, m.teamBLabel)}
                    </div>
                    <div className="mt-0.5 text-xs text-zinc-400 font-mono-num">
                      {m.court} · {formatSchedule(m.scheduledDate, m.scheduledTime)}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-zinc-500 group-hover:text-[#F5B700] shrink-0 transition-colors" />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Court Banner */}
      {spotlightMatch && (
        <section className="glass-panel relative overflow-hidden rounded-3xl min-h-[220px]">
          <SafeImage
            src={ASSETS.courtBanner}
            alt="Illuminated badminton court net"
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#080405]/85 via-[#220b10]/65 to-[#080405]/50"
          />
          <div className="relative z-10 p-5 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                <span className={spotlightMatch.status === 'live' ? 'text-[#EF4444] font-bold' : 'text-[#F5B700] font-semibold'}>
                  {spotlightMatch.status === 'live'
                    ? 'LIVE NOW'
                    : spotlightMatch.status === 'completed'
                    ? 'FINAL RESULT'
                    : 'FEATURED FIXTURE'}
                </span>
                <span aria-hidden="true" className="text-zinc-500">·</span>
                <span className="text-zinc-200">Match {spotlightMatch.matchNumber} · {spotlightMatch.roundLabel}</span>
              </div>
              <div className="mt-2 font-display text-2xl sm:text-4xl font-bold text-white leading-tight">
                {formatTeamDisplay(spotlightA, spotlightMatch.teamALabel)}
                <span className="mx-2.5 sm:mx-3 text-[#F5B700]">
                  {spotlightMatch.status === 'upcoming'
                    ? 'VS'
                    : `${spotlightMatch.scoreA} : ${spotlightMatch.scoreB}`}
                </span>
                {formatTeamDisplay(spotlightB, spotlightMatch.teamBLabel)}
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-200">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#F5B700]" />
                  {spotlightMatch.court}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono-num">
                  <Calendar className="h-3.5 w-3.5 text-[#F5B700]" />
                  {formatSchedule(spotlightMatch.scheduledDate, spotlightMatch.scheduledTime)}
                </span>
                {spotlightMatch.sets.length > 0 && (
                  <span className="font-mono-num text-zinc-300">
                    {formatSetLine(spotlightMatch.sets)}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onInspectMatch(spotlightMatch)}
              className="liquid-btn-gold w-full md:w-auto inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
            >
              Open Scoreboard
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
