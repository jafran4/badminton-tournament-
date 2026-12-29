import React from 'react';
import { Lock, Trophy } from 'lucide-react';
import { TOTAL_LEAGUE_MATCHES } from '../data/seedData';
import { useTournament } from '../context/TournamentContext';
import {
  formatSchedule,
  formatTeamDisplay,
  getTeamById,
} from '../lib/tournamentEngine';
import type { Match, Team } from '../types/tournament';

interface BracketViewProps {
  onInspectMatch: (match: Match) => void;
  onSelectChampionView: () => void;
}

const KnockoutCard: React.FC<{
  match: Match;
  teams: Team[];
  locked: boolean;
  isFinal?: boolean;
  onClick: () => void;
}> = ({ match, teams, locked, isFinal = false, onClick }) => {
  const teamA = getTeamById(teams, match.teamAId);
  const teamB = getTeamById(teams, match.teamBId);
  const aWon = match.status === 'completed' && match.winnerTeamId === match.teamAId && match.teamAId !== '';
  const bWon = match.status === 'completed' && match.winnerTeamId === match.teamBId && match.teamBId !== '';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left rounded-2xl transition-all duration-150 cursor-pointer overflow-hidden ${
        match.status === 'live'
          ? 'glass-panel-crimson'
          : isFinal
          ? 'glass-panel-gold hover:border-[#F5B700]'
          : 'glass-panel hover:border-white/30'
      }`}
    >
      <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-white/[0.06] bg-white/[0.02] text-[11px]">
        <span className="font-mono-num text-zinc-400">
          {match.roundLabel} · M{match.matchNumber}
        </span>
        <span
          className={
            locked
              ? 'inline-flex items-center gap-1 text-zinc-500'
              : match.status === 'live'
              ? 'font-bold text-[#EF4444]'
              : match.status === 'completed'
              ? 'font-semibold text-[#F5B700]'
              : 'text-zinc-400'
          }
        >
          {locked ? (
            <>
              <Lock className="h-3 w-3" /> Locked
            </>
          ) : match.status === 'live' ? (
            'LIVE'
          ) : match.status === 'completed' ? (
            'FINAL'
          ) : (
            formatSchedule(match.scheduledDate, match.scheduledTime)
          )}
        </span>
      </div>

      <div className="divide-y divide-white/[0.06]">
        <div className={`flex items-center justify-between gap-3 px-4 py-3.5 ${aWon ? 'bg-[#F5B700]/[0.1]' : ''}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="font-mono-num text-[11px] font-bold w-6 text-center shrink-0"
              style={{ color: teamA ? teamA.accentColor : '#52525b' }}
            >
              {teamA ? `0${teamA.number}` : '—'}
            </span>
            <span
              className={`text-sm truncate ${
                aWon ? 'font-bold text-white' : teamA ? 'font-medium text-zinc-200' : 'text-zinc-500 italic'
              }`}
            >
              {formatTeamDisplay(teamA, match.teamALabel)}
            </span>
          </div>
          <span className={`font-mono-num text-sm font-bold shrink-0 ${aWon ? 'text-[#F5B700]' : 'text-zinc-400'}`}>
            {match.status === 'upcoming' ? '–' : match.scoreA}
          </span>
        </div>

        <div className={`flex items-center justify-between gap-3 px-4 py-3.5 ${bWon ? 'bg-[#F5B700]/[0.1]' : ''}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="font-mono-num text-[11px] font-bold w-6 text-center shrink-0"
              style={{ color: teamB ? teamB.accentColor : '#52525b' }}
            >
              {teamB ? `0${teamB.number}` : '—'}
            </span>
            <span
              className={`text-sm truncate ${
                bWon ? 'font-bold text-white' : teamB ? 'font-medium text-zinc-200' : 'text-zinc-500 italic'
              }`}
            >
              {formatTeamDisplay(teamB, match.teamBLabel)}
            </span>
          </div>
          <span className={`font-mono-num text-sm font-bold shrink-0 ${bWon ? 'text-[#F5B700]' : 'text-zinc-400'}`}>
            {match.status === 'upcoming' ? '–' : match.scoreB}
          </span>
        </div>
      </div>
    </button>
  );
};

export const BracketView: React.FC<BracketViewProps> = ({
  onInspectMatch,
  onSelectChampionView,
}) => {
  const { teams, matches, standings, leagueCompletedCount, leagueDone, championTeam } = useTournament();

  const sf1 = matches.find((m) => m.id === 'match-22');
  const sf2 = matches.find((m) => m.id === 'match-23');
  const finalMatch = matches.find((m) => m.id === 'match-24');

  const sf1Done = sf1?.status === 'completed';
  const sf2Done = sf2?.status === 'completed';
  const eliminatedLeagueTeams = leagueDone ? standings.slice(4) : [];

  return (
    <div className="space-y-8 pb-10 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <div className="text-xs font-semibold text-[#F5B700]">
            Top 4 Knockout Stage
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white mt-1">
            Knockout Bracket
          </h1>
          <p className="mt-2 text-sm text-zinc-300 max-w-2xl">
            After all 21 Round Robin league matches finish, the top 4 teams automatically enter the Semi Finals: Rank 1 vs Rank 4 and Rank 2 vs Rank 3.
          </p>
        </div>
        <div className="font-mono-num text-xs text-zinc-300 whitespace-nowrap shrink-0">
          {leagueDone ? (
            <span className="text-[#F5B700] font-semibold">Knockout Stage Unlocked</span>
          ) : (
            <span>League Progress: {leagueCompletedCount}/{TOTAL_LEAGUE_MATCHES}</span>
          )}
        </div>
      </div>

      {/* Desktop Connected Knockout Tree */}
      <div className="hidden lg:block glass-panel rounded-3xl p-8 court-grid-bg overflow-x-auto">
        <div className="min-w-[820px]">
          <div className="grid grid-cols-[1fr_56px_1fr_56px_240px] items-center mb-6 text-xs font-medium text-zinc-400">
            <div>Semi Finals</div>
            <div />
            <div>Grand Final</div>
            <div />
            <div className="text-center text-[#F5B700] font-semibold">Champion</div>
          </div>

          <div className="grid grid-cols-[1fr_56px_1fr_56px_240px] items-center">
            {/* Semi Finals */}
            <div className="space-y-16">
              {sf1 && (
                <KnockoutCard
                  match={sf1}
                  teams={teams}
                  locked={!leagueDone}
                  onClick={() => onInspectMatch(sf1)}
                />
              )}
              {sf2 && (
                <KnockoutCard
                  match={sf2}
                  teams={teams}
                  locked={!leagueDone}
                  onClick={() => onInspectMatch(sf2)}
                />
              )}
            </div>

            {/* Connector SF -> Final */}
            <svg viewBox="0 0 56 320" className="w-14 h-[320px] shrink-0" fill="none" aria-hidden="true">
              <path
                d="M0 64 H28 V160 H56"
                stroke={sf1Done ? '#F5B700' : 'rgba(255,255,255,0.18)'}
                strokeWidth={sf1Done ? '2' : '1.5'}
              />
              <path
                d="M0 256 H28 V160 H56"
                stroke={sf2Done ? '#F5B700' : 'rgba(255,255,255,0.18)'}
                strokeWidth={sf2Done ? '2' : '1.5'}
              />
            </svg>

            {/* Grand Final */}
            <div>
              {finalMatch && (
                <KnockoutCard
                  match={finalMatch}
                  teams={teams}
                  locked={!leagueDone}
                  isFinal
                  onClick={() => onInspectMatch(finalMatch)}
                />
              )}
            </div>

            {/* Connector Final -> Champion */}
            <svg viewBox="0 0 56 60" className="w-14 h-15 shrink-0" fill="none" aria-hidden="true">
              <path
                d="M0 30 H56"
                stroke={championTeam ? '#F5B700' : 'rgba(255,255,255,0.18)'}
                strokeWidth={championTeam ? '2.5' : '1.5'}
              />
            </svg>

            {/* Champion Card */}
            <button
              type="button"
              onClick={onSelectChampionView}
              className={`rounded-3xl p-6 text-center transition-all cursor-pointer ${
                championTeam
                  ? 'glass-panel-gold hover:border-[#FFD54F]'
                  : 'glass-panel hover:border-[#F5B700]/45'
              }`}
            >
              <div
                className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl mb-3 ${
                  championTeam ? 'bg-[#F5B700] text-[#0B0708]' : 'bg-[#DC2626]/20 text-[#F5B700]'
                }`}
              >
                <Trophy className="h-6 w-6" />
              </div>
              <div className="text-[11px] font-mono-num font-semibold text-[#F5B700]">
                {championTeam ? 'SEASON 3 CHAMPION' : 'AWAITING FINAL'}
              </div>
              <div className="mt-1.5 font-display text-2xl font-bold text-white leading-tight">
                {championTeam
                  ? `${championTeam.player1} + ${championTeam.player2}`
                  : 'Grand Final Winner'}
              </div>
              {championTeam && (
                <div className="mt-1 text-xs text-zinc-300">{championTeam.name}</div>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Tablet / Mobile Stacked Bracket */}
      <div className="lg:hidden space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-white mb-3">Semi Finals</h2>
          <div className="space-y-3">
            {sf1 && <KnockoutCard match={sf1} teams={teams} locked={!leagueDone} onClick={() => onInspectMatch(sf1)} />}
            {sf2 && <KnockoutCard match={sf2} teams={teams} locked={!leagueDone} onClick={() => onInspectMatch(sf2)} />}
          </div>
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold text-white mb-3">Grand Final</h2>
          {finalMatch && <KnockoutCard match={finalMatch} teams={teams} locked={!leagueDone} isFinal onClick={() => onInspectMatch(finalMatch)} />}
        </div>
        <button
          type="button"
          onClick={onSelectChampionView}
          className="glass-panel-gold w-full rounded-3xl p-5 flex items-center gap-3 text-left cursor-pointer"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5B700] text-[#0B0708] shrink-0">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-[#F5B700] font-semibold">
              {championTeam ? 'Season 3 Champion' : 'Trophy Podium'}
            </div>
            <div className="font-display text-2xl font-bold text-white">
              {championTeam ? `${championTeam.player1} + ${championTeam.player2}` : 'To Be Crowned'}
            </div>
          </div>
        </button>
      </div>

      {/* Qualified & Eliminated Teams Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
        <div className="glass-panel rounded-3xl p-5 sm:p-6">
          <h2 className="font-display text-2xl font-bold text-white mb-3">
            {leagueDone ? 'Qualified Top 4' : 'Current Top 4 Pace'}
          </h2>
          <div className="divide-y divide-white/[0.06]">
            {standings.slice(0, 4).map((row) => (
              <div key={row.team.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-xs font-bold text-[#F5B700] w-5">
                    #{row.rank}
                  </span>
                  <span className="font-medium text-white">
                    {row.team.player1} + {row.team.player2}
                  </span>
                </div>
                <span className="font-mono-num text-xs text-zinc-300">
                  {row.points} PTS · {row.pointDiff >= 0 ? `+${row.pointDiff}` : row.pointDiff} PD
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5 sm:p-6">
          <h2 className="font-display text-2xl font-bold text-white mb-3">
            {leagueDone ? 'Eliminated After League' : 'League Status (Ranks 5–7)'}
          </h2>
          {leagueDone ? (
            <div className="divide-y divide-white/[0.06]">
              {eliminatedLeagueTeams.map((row) => (
                <div key={row.team.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-xs text-zinc-500 w-5">#{row.rank}</span>
                    <span className="text-zinc-400">
                      {row.team.player1} + {row.team.player2}
                    </span>
                  </div>
                  <span className="font-mono-num text-xs text-zinc-500">
                    Eliminated · {row.points} PTS
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-400 leading-relaxed">
              No team is eliminated during the Round Robin league stage. Every team plays all 6 matches before the bottom 3 are eliminated and the top 4 enter the Semi Finals.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
