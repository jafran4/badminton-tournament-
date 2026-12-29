import React from 'react';
import {
  GitBranch,
  Home,
  ListOrdered,
  Radio,
  Shield,
  Users,
} from 'lucide-react';
import { ASSETS } from '../data/seedData';
import type { AppView } from '../types/tournament';
import { SafeImage } from './SafeImage';

interface NavbarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  hasLiveMatch: boolean;
  isAdmin: boolean;
}

const DESKTOP_NAV: { id: AppView; label: string }[] = [
  { id: 'standings', label: 'Standings' },
  { id: 'matches', label: 'Matches' },
  { id: 'bracket', label: 'Bracket' },
  { id: 'teams', label: 'Teams' },
  { id: 'champion', label: 'Champion' },
];

const MOBILE_NAV: { id: AppView; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', shortLabel: 'Home', icon: Home },
  { id: 'standings', shortLabel: 'Table', icon: ListOrdered },
  { id: 'matches', shortLabel: 'Matches', icon: Radio },
  { id: 'bracket', shortLabel: 'Bracket', icon: GitBranch },
  { id: 'teams', shortLabel: 'Teams', icon: Users },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onSelectView,
  hasLiveMatch,
  isAdmin,
}) => {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#060807]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectView('dashboard')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer group"
          >
            <SafeImage
              src={ASSETS.emblem}
              alt="Friends Badminton Championship Emblem"
              className="h-8 w-8 rounded-lg object-cover border border-white/10"
            />
            <span className="font-display text-xl font-bold tracking-wide text-white group-hover:text-[#00E676] transition-colors whitespace-nowrap shrink-0">
              FRIENDS 2026
            </span>
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            {DESKTOP_NAV.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'matches' && hasLiveMatch && (
                    <span className="ml-1.5 text-[11px] font-mono-num font-semibold text-[#00E676]">
                      LIVE
                    </span>
                  )}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#00E676] transition-opacity duration-200 ${
                      active ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onSelectView('admin')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                activeView === 'admin' || isAdmin
                  ? 'bg-[#00E676] text-[#060807] hover:bg-[#00C853]'
                  : 'border border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.1]'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Admin</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.08] bg-[#060807]/95 backdrop-blur-xl md:hidden"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5 h-15">
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors cursor-pointer ${
                  active ? 'text-[#00E676]' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" />
                <span className="text-[11px] font-medium whitespace-nowrap">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
