import React, { useState } from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { BracketView } from './components/BracketView';
import { ChampionView } from './components/ChampionView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LiveMatchCenterView } from './components/LiveMatchCenterView';
import { MatchScoreModal } from './components/MatchScoreModal';
import { Navbar } from './components/Navbar';
import { StandingsView } from './components/StandingsView';
import { TeamsView } from './components/TeamsView';
import { TournamentProvider, useTournament } from './context/TournamentContext';
import type { AppView, Match } from './types/tournament';

const AppShell: React.FC = () => {
  const { tournament, matches, loading, isAdmin, toast, dismissToast } = useTournament();
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);

  const selectedMatch = selectedMatchId
    ? matches.find((m) => m.id === selectedMatchId) ?? null
    : null;
  const hasLiveMatch = matches.some((m) => m.status === 'live');

  const handleSelectView = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInspectMatch = (match: Match) => {
    setSelectedMatchId(match.id);
  };

  return (
    <div className="min-h-screen bg-[#060807] text-white flex flex-col">
      <Navbar
        activeView={activeView}
        onSelectView={handleSelectView}
        hasLiveMatch={hasLiveMatch}
        isAdmin={isAdmin}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-24 md:pb-10">
        {loading ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-[420px] rounded-2xl bg-white/[0.04] border border-white/[0.06]" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="h-28 rounded-2xl bg-white/[0.04]" />
              ))}
            </div>
          </div>
        ) : (
          <>
            {activeView === 'dashboard' && (
              <DashboardView
                onSelectView={handleSelectView}
                onInspectMatch={handleInspectMatch}
              />
            )}
            {activeView === 'standings' && (
              <StandingsView onSelectView={handleSelectView} />
            )}
            {activeView === 'bracket' && (
              <BracketView
                onInspectMatch={handleInspectMatch}
                onSelectChampionView={() => handleSelectView('champion')}
              />
            )}
            {activeView === 'matches' && (
              <LiveMatchCenterView onInspectMatch={handleInspectMatch} />
            )}
            {activeView === 'teams' && (
              <TeamsView onInspectMatch={handleInspectMatch} />
            )}
            {activeView === 'champion' && (
              <ChampionView onSelectView={handleSelectView} />
            )}
            {activeView === 'admin' && (
              <AdminDashboardView onInspectMatch={handleInspectMatch} />
            )}
          </>
        )}
      </main>

      <footer className="hidden md:block border-t border-white/[0.06] bg-[#060807]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 lg:px-8 py-6 text-xs text-zinc-500">
          <span>{tournament.name}</span>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => handleSelectView('standings')} className="hover:text-white transition-colors cursor-pointer">
              Standings
            </button>
            <button type="button" onClick={() => handleSelectView('matches')} className="hover:text-white transition-colors cursor-pointer">
              Live Matches
            </button>
            <button type="button" onClick={() => handleSelectView('bracket')} className="hover:text-white transition-colors cursor-pointer">
              Bracket
            </button>
            <button type="button" onClick={() => handleSelectView('teams')} className="hover:text-white transition-colors cursor-pointer">
              Teams
            </button>
            <button type="button" onClick={() => handleSelectView('champion')} className="hover:text-white transition-colors cursor-pointer">
              Champion
            </button>
          </div>
        </div>
      </footer>

      <MatchScoreModal
        match={selectedMatch}
        onClose={() => setSelectedMatchId(null)}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-sm"
        >
          <div
            className={`glass-panel-strong rounded-xl px-4 py-3 flex items-center gap-3 shadow-2xl border ${
              toast.tone === 'success'
                ? 'border-[#00E676]/40 text-white'
                : toast.tone === 'error'
                ? 'border-red-500/40 text-red-100'
                : 'border-white/15 text-zinc-100'
            }`}
          >
            {toast.tone === 'success' && <CheckCircle2 className="h-4 w-4 text-[#00E676] shrink-0" />}
            {toast.tone === 'error' && <XCircle className="h-4 w-4 text-red-400 shrink-0" />}
            {toast.tone === 'info' && <Info className="h-4 w-4 text-zinc-300 shrink-0" />}
            <span className="text-xs font-medium leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="text-zinc-500 hover:text-white cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <TournamentProvider>
        <AppShell />
      </TournamentProvider>
    </ErrorBoundary>
  );
}
