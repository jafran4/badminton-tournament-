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
      <header className="sticky top-0 z-40 px-2.5 sm:px-4 lg:px-8 pt-2 sm:pt-3">
        <div className="glass-nav mx-auto flex h-13 sm:h-15 max-w-7xl items-center justify-between gap-3 sm:gap-8 rounded-2xl px-3 sm:px-5">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectView('dashboard')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer group min-h-[40px]"
          >
            <SafeImage
              src={ASSETS.emblem}
              alt="Bandar Upazila Badminton Tournament Season 3 Emblem"
              className="h-8 w-8 rounded-xl object-cover border border-white/25 shadow-sm"
            />
            <span className="font-display text-lg sm:text-xl font-bold tracking-wide text-white group-hover:text-[#F5B700] transition-colors whitespace-nowrap shrink-0">
              BANDAR <span className="text-[#F5B700]">S3</span>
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
                  className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-[#F5B700]' : 'text-zinc-200/85 hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'matches' && hasLiveMatch && (
                    <span className="ml-1.5 text-[11px] font-mono-num font-bold text-[#EF4444]">
                      LIVE
                    </span>
                  )}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-[#DC2626] via-[#F5B700] to-[#DC2626] transition-opacity duration-200 ${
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
              className={`inline-flex items-center gap-1.5 sm:gap-2 rounded-xl px-3.5 sm:px-4 py-2 text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] sm:min-h-[40px] ${
                activeView === 'admin' || isAdmin
                  ? 'liquid-btn-gold'
                  : 'glass-inset text-white hover:bg-white/[0.12]'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Admin</span>
            </button>
          </div>
        </div>
      </header>

      {/* Floating Liquid Glass Mobile Bottom Tab Bar */}
      <nav
        className="fixed left-2.5 right-2.5 z-40 md:hidden safe-bottom-float"
        aria-label="Mobile navigation"
      >
        <div className="glass-nav rounded-[24px] grid grid-cols-5 p-1">
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-[18px] min-h-[48px] transition-all cursor-pointer active:scale-95 ${
                  active
                    ? 'bg-gradient-to-b from-[#F5B700]/26 to-[#F5B700]/10 text-[#F5B700] shadow-[inset_0_1px_0_rgba(255,240,185,0.35)] border border-[#F5B700]/30'
                    : 'text-zinc-300/85 hover:text-white border border-transparent'
                }`}
              >
                <div className="relative">
                  <Icon className="h-[19px] w-[19px]" />
                  {item.id === 'matches' && hasLiveMatch && (
                    <span className="absolute -top-1 -right-1.5 h-2 w-2 rounded-full bg-[#EF4444]" />
                  )}
                </div>
                <span className="text-[11px] font-semibold whitespace-nowrap">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
