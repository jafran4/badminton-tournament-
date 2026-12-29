import React from 'react';
import { Award, Shield, Trophy } from 'lucide-react';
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

interface BracketCardProps {
  match: Match;
  teams: Team[];
  onClick: () => void;
  isFinal?: boolean;
}

const BracketMatchCard: React.FC<BracketCardProps> = ({
  match,
  teams,
  onClick,
  isFinal = false,
}) => {
  const teamA = getTeamById(teams, match.teamAId);
  const teamB = getTeamById(teams, match.teamBId);
  const aWon = match.status === 'completed' && match.winnerTeamId === match.teamAId && match.teamAId !== '';
  const bWon = match.status === 'completed' && match.winnerTeamId === match.teamBId && match.teamBId !== '';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left rounded-xl transition-all duration-150 cursor-pointer overflow-hidden border ${
        match.status === 'live'
          ? 'border-[#00E676]/70 bg-[#0e1713] shadow-lg shadow-[#00E676]/10'
          : isFinal
          ? 'border-white/20 bg-[#0f1512] hover:border-[#00E676]/60'
          : 'border-white/[0.09] bg-[#0c110e] hover:border-white/25'
      }`}
    >
      {/* Quiet metadata header */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-white/[0.06] bg-white/[0.02] text-[11px]">
        <span className="font-mono-num text-zinc-400">
          Match {match.matchNumber} · {match.court}
        </span>
        <span
          className={
            match.status === 'live'
              ? 'font-semibold text-[#00E676]'
              : match.status === 'completed'
              ? 'font-medium text-white'
              : 'text-zinc-500'
          }
        >
          {match.status === 'live'
            ? 'LIVE'
            : match.status === 'completed'
            ? 'FINAL'
            : formatSchedule(match.scheduledDate, match.scheduledTime)}
        </span>
      </div>

      {/* Team Rows */}
      <div className="divide-y divide-white/[0.05]">
        {/* Team A */}
        <div
          className={`flex items-center justify-between gap-3 px-3.5 py-3 ${
            aWon ? 'bg-[#00E676]/[0.08]' : ''
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="font-mono-num text-[11px] font-bold w-6 text-center shrink-0"
              style={{ color: teamA ? teamA.accentColor : '#52525b' }}
            >
              {teamA ? `0${teamA.number}` : '—'}
            </span>
            <div className="min-w-0">
              <div
                className={`text-sm truncate ${
                  aWon
                    ? 'font-semibold text-white'
                    : teamA
                    ? 'font-medium text-zinc-200'
                    : 'text-zinc-500 italic'
                }`}
              >
                {formatTeamDisplay(teamA, match.teamALabel)}
              </div>
              {teamA?.hasBye && match.round === 'semifinal' && (
                <div className="text-[10px] text-[#00E676]">BYE Entry</div>
              )}
            </div>
          </div>
          <span
            className={`font-mono-num text-sm font-bold shrink-0 ${
              aWon ? 'text-[#00E676]' : 'text-zinc-400'
            }`}
          >
            {match.status === 'upcoming' ? '–' : match.scoreA}
          </span>
        </div>

        {/* Team B */}
        <div
          className={`flex items-center justify-between gap-3 px-3.5 py-3 ${
            bWon ? 'bg-[#00E676]/[0.08]' : ''
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="font-mono-num text-[11px] font-bold w-6 text-center shrink-0"
              style={{ color: teamB ? teamB.accentColor : '#52525b' }}
            >
              {teamB ? `0${teamB.number}` : '—'}
            </span>
            <div
              className={`text-sm truncate ${
                bWon
                  ? 'font-semibold text-white'
                  : teamB
                  ? 'font-medium text-zinc-200'
                  : 'text-zinc-500 italic'
              }`}
            >
              {formatTeamDisplay(teamB, match.teamBLabel)}
            </div>
          </div>
          <span
            className={`font-mono-num text-sm font-bold shrink-0 ${
              bWon ? 'text-[#00E676]' : 'text-zinc-400'
            }`}
          >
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
  const { teams, matches, championTeam, isAdmin } = useTournament();

  const m1 = matches.find((m) => m.id === 'match-1');
  const m2 = matches.find((m) => m.id === 'match-2');
  const m3 = matches.find((m) => m.id === 'match-3');
  const m4 = matches.find((m) => m.id === 'match-4');
  const m5 = matches.find((m) => m.id === 'match-5');
  const m6 = matches.find((m) => m.id === 'match-6');
  const team1 = teams.find((t) => t.id === 'team-1');

  const qf1Done = m1?.status === 'completed';
  const qf2Done = m2?.status === 'completed';
  const qf3Done = m3?.status === 'completed';
  const sf1Done = m4?.status === 'completed';
  const sf2Done = m5?.status === 'completed';

  return (
    <div className="space-y-8 pb-10 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <div className="text-xs text-[#00E676] font-medium">
            7-Team Single Elimination
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white mt-1">
            Tournament Bracket
          </h1>
          <p className="mt-2 text-sm text-zinc-400 max-w-2xl">
            Click any match to inspect set-by-set details{isAdmin ? ' or enter live scores.' : '.'} Winners advance automatically through the Semi Finals into the Grand Final.
          </p>
        </div>
        {isAdmin && (
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#00E676] shrink-0">
            <Shield className="h-4 w-4" />
            <span>Admin scoring enabled</span>
          </div>
        )}
      </div>

      {/* Desktop Connected Knockout Tree */}
      <div className="hidden lg:block glass-panel rounded-2xl p-8 court-grid-bg overflow-x-auto">
        <div className="min-w-[980px]">
          {/* Column Labels */}
          <div className="grid grid-cols-[1fr_44px_1fr_44px_1fr_44px_220px] items-center mb-6 text-xs font-medium text-zinc-400">
            <div>Quarter Finals</div>
            <div />
            <div>Semi Finals</div>
            <div />
            <div>Grand Final</div>
            <div />
            <div className="text-center text-[#00E676]">Champion</div>
          </div>

          <div className="grid grid-cols-[1fr_44px_1fr_44px_1fr_44px_220px] items-center">
            {/* Column 1: Quarter Finals + BYE slot */}
            <div className="space-y-5">
              {/* Top pair feeds Match 5 (SF2) */}
              <div className="space-y-5">
                {m1 && (
                  <BracketMatchCard
                    match={m1}
                    teams={teams}
                    onClick={() => onInspectMatch(m1)}
                  />
                )}
                {m2 && (
                  <BracketMatchCard
                    match={m2}
                    teams={teams}
                    onClick={() => onInspectMatch(m2)}
                  />
                )}
              </div>

              <div className="h-4" />

              {/* Bottom pair: Team 1 BYE + Match 3 feeds Match 4 (SF1) */}
              <div className="space-y-5">
                <div className="rounded-xl border border-dashed border-[#00E676]/40 bg-[#00E676]/[0.04] px-4 py-4">
                  <div className="flex items-center justify-between text-[11px] text-[#00E676] font-medium">
                    <span>Quarter Final BYE</span>
                    <span className="font-mono-num">AUTO</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">
                        {team1 ? `${team1.player1} + ${team1.player2}` : 'Shrabon + Likhon'}
                      </div>
                      <div className="text-xs text-zinc-400 mt-0.5">
                        Team 1 · Direct to Semi Final 1
                      </div>
                    </div>
                    <Award className="h-4 w-4 text-[#00E676] shrink-0" />
                  </div>
                </div>

                {m3 && (
                  <BracketMatchCard
                    match={m3}
                    teams={teams}
                    onClick={() => onInspectMatch(m3)}
                  />
                )}
              </div>
            </div>

            {/* Connector 1: QF -> SF */}
            <svg viewBox="0 0 44 560" className="w-11 h-[540px] shrink-0" fill="none" aria-hidden="true">
              {/* M1 -> SF2 Top */}
              <path
                d="M0 70 H22 V145 H44"
                stroke={qf1Done ? '#00E676' : 'rgba(255,255,255,0.16)'}
                strokeWidth={qf1Done ? '2' : '1.5'}
              />
              {/* M2 -> SF2 Bottom */}
              <path
                d="M0 220 H22 V145 H44"
                stroke={qf2Done ? '#00E676' : 'rgba(255,255,255,0.16)'}
                strokeWidth={qf2Done ? '2' : '1.5'}
              />
              {/* Team 1 BYE -> SF1 Top */}
              <path
                d="M0 360 H22 V425 H44"
                stroke="#00E676"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              {/* M3 -> SF1 Bottom */}
              <path
                d="M0 490 H22 V425 H44"
                stroke={qf3Done ? '#00E676' : 'rgba(255,255,255,0.16)'}
                strokeWidth={qf3Done ? '2' : '1.5'}
              />
            </svg>

            {/* Column 2: Semi Finals */}
            <div className="flex flex-col justify-between h-[420px]">
              {m5 && (
                <BracketMatchCard
                  match={m5}
                  teams={teams}
                  onClick={() => onInspectMatch(m5)}
                />
              )}
              {m4 && (
                <BracketMatchCard
                  match={m4}
                  teams={teams}
                  onClick={() => onInspectMatch(m4)}
                />
              )}
            </div>

            {/* Connector 2: SF -> Grand Final */}
            <svg viewBox="0 0 44 420" className="w-11 h-[420px] shrink-0" fill="none" aria-hidden="true">
              <path
                d="M0 72 H22 V210 H44"
                stroke={sf2Done ? '#00E676' : 'rgba(255,255,255,0.16)'}
                strokeWidth={sf2Done ? '2' : '1.5'}
              />
              <path
                d="M0 348 H22 V210 H44"
                stroke={sf1Done ? '#00E676' : 'rgba(255,255,255,0.16)'}
                strokeWidth={sf1Done ? '2' : '1.5'}
              />
            </svg>

            {/* Column 3: Grand Final */}
            <div>
              {m6 && (
                <BracketMatchCard
                  match={m6}
                  teams={teams}
                  isFinal
                  onClick={() => onInspectMatch(m6)}
                />
              )}
            </div>

            {/* Connector 3: Final -> Champion */}
            <svg viewBox="0 0 44 80" className="w-11 h-20 shrink-0" fill="none" aria-hidden="true">
              <path
                d="M0 40 H44"
                stroke={championTeam ? '#00E676' : 'rgba(255,255,255,0.16)'}
                strokeWidth={championTeam ? '2.5' : '1.5'}
              />
            </svg>

            {/* Column 4: Champion Trophy Card */}
            <button
              type="button"
              onClick={onSelectChampionView}
              className={`rounded-2xl p-6 text-center transition-all cursor-pointer border ${
                championTeam
                  ? 'border-[#00E676]/60 bg-[#0d1812] shadow-lg shadow-[#00E676]/15 hover:border-[#00E676]'
                  : 'border-white/10 bg-black/40 hover:border-white/25'
              }`}
            >
              <div
                className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl mb-3 ${
                  championTeam
                    ? 'bg-[#00E676] text-[#060807]'
                    : 'bg-white/[0.06] text-zinc-400'
                }`}
              >
                <Trophy className="h-6 w-6" />
              </div>
              <div className="text-[11px] font-mono-num text-[#00E676]">
                {championTeam ? 'CHAMPIONS 2026' : 'AWAITING FINAL'}
              </div>
              <div className="mt-1.5 font-display text-2xl font-bold text-white leading-tight">
                {championTeam
                  ? `${championTeam.player1} + ${championTeam.player2}`
                  : 'Grand Final Winner'}
              </div>
              {championTeam && (
                <div className="mt-1 text-xs text-zinc-400">{championTeam.name}</div>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Tablet & Mobile Stacked Bracket */}
      <div className="lg:hidden space-y-8">
        <div>
          <h2 className="font-display text-2xl font-bold text-white mb-3">
            Round 1 · Quarter Finals
          </h2>
          <div className="space-y-3">
            {m1 && <BracketMatchCard match={m1} teams={teams} onClick={() => onInspectMatch(m1)} />}
            {m2 && <BracketMatchCard match={m2} teams={teams} onClick={() => onInspectMatch(m2)} />}
            {m3 && <BracketMatchCard match={m3} teams={teams} onClick={() => onInspectMatch(m3)} />}
            <div className="rounded-xl border border-dashed border-[#00E676]/40 bg-[#00E676]/[0.04] px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[#00E676]">BYE · Direct to Semi Final 1</div>
                <div className="text-sm font-semibold text-white mt-0.5">
                  Team 1 — {team1 ? `${team1.player1} + ${team1.player2}` : 'Shrabon + Likhon'}
                </div>
              </div>
              <Award className="h-4 w-4 text-[#00E676] shrink-0" />
            </div>
          </div>
        </div>

        <div>
          <h2 className="font-display text-2xl font-bold text-white mb-3">
            Round 2 · Semi Finals
          </h2>
          <div className="space-y-3">
            {m4 && <BracketMatchCard match={m4} teams={teams} onClick={() => onInspectMatch(m4)} />}
            {m5 && <BracketMatchCard match={m5} teams={teams} onClick={() => onInspectMatch(m5)} />}
          </div>
        </div>

        <div>
          <h2 className="font-display text-2xl font-bold text-white mb-3">
            Round 3 · Grand Final
          </h2>
          {m6 && (
            <BracketMatchCard
              match={m6}
              teams={teams}
              isFinal
              onClick={() => onInspectMatch(m6)}
            />
          )}
        </div>

        <button
          type="button"
          onClick={onSelectChampionView}
          className="w-full rounded-2xl border border-[#00E676]/40 bg-[#0d1812] p-5 flex items-center justify-between gap-4 text-left cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#00E676] text-[#060807] shrink-0">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-[#00E676] font-medium">
                {championTeam ? 'Champion 2026' : 'Trophy Podium'}
              </div>
              <div className="font-display text-2xl font-bold text-white">
                {championTeam
                  ? `${championTeam.player1} + ${championTeam.player2}`
                  : 'To Be Crowned'}
              </div>
            </div>
          </div>
        </button>
      </div>

      {/* Bracket Rules Footnote */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-white/[0.07] pt-6 text-xs text-zinc-400">
        <div>
          <strong className="text-white block mb-1">Semi Final 1 (Match 4)</strong>
          Team 1 (BYE) faces the winner of Match 3 (Team 4 vs Team 5).
        </div>
        <div>
          <strong className="text-white block mb-1">Semi Final 2 (Match 5)</strong>
          Winner of Match 1 (Team 2 vs Team 7) faces the winner of Match 2 (Team 3 vs Team 6).
        </div>
        <div>
          <strong className="text-white block mb-1">Grand Final (Match 6)</strong>
          Winner of Match 4 plays the winner of Match 5 for the championship title.
        </div>
      </div>
    </div>
  );
};
