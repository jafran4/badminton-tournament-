import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let display = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(display) as { error?: string; operationType?: string; path?: string };
      if (parsed.error) {
        display = `${parsed.error}${parsed.path ? ` (${parsed.operationType || 'op'} on ${parsed.path})` : ''}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: display };
  }

  public componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="relative min-h-screen bg-transparent text-white flex items-center justify-center p-6">
          <div aria-hidden="true" className="liquid-backdrop">
            <div className="liquid-orb liquid-orb-gold" />
            <div className="liquid-orb liquid-orb-crimson" />
          </div>
          <div className="glass-panel-strong max-w-md w-full rounded-3xl p-8 text-center">
            <div className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-[#DC2626]/20 border border-[#EF4444]/40 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-[#EF4444]" />
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white">
              Something Interrupted Sync
            </h1>
            <p className="mt-3 text-sm text-zinc-300 leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="liquid-btn-gold mt-6 inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold cursor-pointer whitespace-nowrap min-h-[44px]"
            >
              <RotateCcw className="w-4 h-4" />
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
