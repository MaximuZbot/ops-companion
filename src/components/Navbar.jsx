import React from 'react';
import { ShieldCheck, Search, Clock, Plus, Zap } from 'lucide-react';

export default function Navbar({ unfinishedCount, onOpenSearch, onOpenActivity, onOpenQuickAdd }) {
  return (
    <header className="sticky top-0 z-40 bg-[var(--bg-glass)] backdrop-blur-md border-b border-[var(--border-color)] px-4 py-3 shadow-lg">
      <div className="max-w-5xl mx-auto flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--accent-gold)] to-[var(--accent-amber)] flex items-center justify-center shadow-md">
            <span className="text-xl">🍫</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-lg text-[var(--text-primary)] tracking-tight">Ops Companion</h1>
              <span className="bg-[var(--accent-amber)]/20 text-[var(--accent-gold)] text-xs font-semibold px-2 py-0.5 rounded-full border border-[var(--accent-gold)]/30">
                V1 MASTER
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[var(--accent-emerald)] inline-block animate-pulse"></span>
              External Operational Memory
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenSearch}
            className="p-2.5 rounded-xl bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:text-white hover:bg-[var(--border-highlight)] transition"
            title="Global Search"
          >
            <Search className="w-5 h-5" />
          </button>

          <button
            onClick={onOpenActivity}
            className="p-2.5 rounded-xl bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:text-white hover:bg-[var(--border-highlight)] transition"
            title="Activity Timeline Log"
          >
            <Clock className="w-5 h-5" />
          </button>

          <button
            onClick={onOpenQuickAdd}
            className="flex items-center gap-1.5 bg-gradient-to-r from-[var(--accent-gold)] to-[var(--accent-amber)] text-[var(--bg-primary)] font-bold text-sm px-3.5 py-2 rounded-xl shadow-md hover:brightness-110 active:scale-95 transition"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span className="hidden sm:inline">New Item</span>
          </button>
        </div>
      </div>
    </header>
  );
}
