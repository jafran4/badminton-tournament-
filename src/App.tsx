import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { BracketView } from './components/BracketView';
import { ChampionView } from './components/ChampionView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LiveMatchCenterView } from './components/LiveMatchCenterView';
import { MatchScoreModal } from './components/MatchScoreModal';
import { Navbar } from './components/Navbar';
import { Snowfall } from './components/Snowfall';
import { StandingsView } from './components/StandingsView';
import { TeamsView } from './components/TeamsView';
import { TournamentProvider, useTournament } from './context/TournamentContext';
import type { AppView, Match } from './types/tournament';

const AppShell: React.FC = () => {
  const { tournament, matches, loading, isAdmin, toast, dismissToast } = useTournament();
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [displayedView, setDisplayedView] = useState<AppView>('dashboard');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const transitionTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const selectedMatch = selectedMatchId
    ? matches.find((m) => m.id === selectedMatchId) ?? null
    : null;
  const hasLiveMatch = matches.some((m) => m.status === 'live');

  const handleSelectView = (view: AppView) => {
    if (view === activeView && !isTransitioning) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setActiveView(view);
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setDisplayedView(view);
      window.scrollTo({ top: 0 });
      return;
    }

    setIsTransitioning(true);
    transitionTimerRef.current = window.setTimeout(() => {
      setDisplayedView(view);
      setIsTransitioning(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      transitionTimerRef.current = null;
    }, 150);
  };

  const handleInspectMatch = (match: Match) => {
    setSelectedMatchId(match.id);
  };

  return (
    <div className="relative min-h-screen bg-transparent text-white flex flex-col">
      {/* Ambient Winter Liquid Glass Light Field */}
      <div aria-hidden="true" className="liquid-backdrop">
        <div className="liquid-orb liquid-orb-ice" />
        <div className="liquid-orb liquid-orb-aurora" />
        <div className="liquid-orb liquid-orb-snow" />
      </div>

      {/* Real 60fps Animated Canvas Snowfall */}
      <Snowfall />

      <Navbar
        activeView={activeView}
        onSelectView={handleSelectView}
        hasLiveMatch={hasLiveMatch}
        isAdmin={isAdmin}
      />

      <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-7 pb-28 md:pb-12">
        {loading ? (
          <div className="space-y-6 animate-pulse">
            <div className="glass-panel h-[420px] rounded-3xl" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="glass-panel h-28 rounded-3xl" />
              ))}
            </div>
          </div>
        ) : (
          <div
            key={displayedView}
            className={`page-stage ${isTransitioning ? 'page-stage-exiting' : 'animate-page-enter'}`}
          >
            {displayedView === 'dashboard' && (
              <DashboardView
                onSelectView={handleSelectView}
                onInspectMatch={handleInspectMatch}
              />
            )}
            {displayedView === 'standings' && (
              <StandingsView onSelectView={handleSelectView} />
            )}
            {displayedView === 'bracket' && (
              <BracketView
                onInspectMatch={handleInspectMatch}
                onSelectChampionView={() => handleSelectView('champion')}
              />
            )}
            {displayedView === 'matches' && (
              <LiveMatchCenterView onInspectMatch={handleInspectMatch} />
            )}
            {displayedView === 'teams' && (
              <TeamsView onInspectMatch={handleInspectMatch} />
            )}
            {displayedView === 'champion' && (
              <ChampionView onSelectView={handleSelectView} />
            )}
            {displayedView === 'admin' && (
              <AdminDashboardView onInspectMatch={handleInspectMatch} />
            )}
          </div>
        )}
      </main>

      <footer className="relative z-10 hidden md:block border-t border-white/[0.12] bg-white/[0.03] backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 lg:px-8 py-6 text-xs text-zinc-400">
          <span className="font-medium text-white">{tournament.name}</span>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => handleSelectView('standings')} className="hover:text-[#7DD3FC] transition-colors cursor-pointer">
              Standings
            </button>
            <button type="button" onClick={() => handleSelectView('matches')} className="hover:text-[#7DD3FC] transition-colors cursor-pointer">
              Live Matches
            </button>
            <button type="button" onClick={() => handleSelectView('bracket')} className="hover:text-[#7DD3FC] transition-colors cursor-pointer">
              Bracket
            </button>
            <button type="button" onClick={() => handleSelectView('teams')} className="hover:text-[#7DD3FC] transition-colors cursor-pointer">
              Teams
            </button>
            <button type="button" onClick={() => handleSelectView('champion')} className="hover:text-[#7DD3FC] transition-colors cursor-pointer">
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
          className="fixed bottom-24 md:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 sm:max-w-sm animate-sheet-enter"
        >
          <div
            className={`glass-panel-strong rounded-2xl px-4 py-3 flex items-center gap-3 border ${
              toast.tone === 'success'
                ? 'border-[#7DD3FC]/55 text-white'
                : toast.tone === 'error'
                ? 'border-rose-300/50 text-rose-100'
                : 'border-white/20 text-zinc-100'
            }`}
          >
            {toast.tone === 'success' && <CheckCircle2 className="h-4 w-4 text-[#7DD3FC] shrink-0" />}
            {toast.tone === 'error' && <XCircle className="h-4 w-4 text-rose-300 shrink-0" />}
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
