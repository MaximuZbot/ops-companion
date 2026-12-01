import React, { useState } from 'react';
import { Search, X, User, CheckCircle, Play } from 'lucide-react';

export default function SearchModal({ onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setResults(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="glass-panel w-full max-w-xl p-5 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-[var(--accent-gold)]" />
            <h3 className="font-extrabold text-base text-[var(--text-primary)]">Global Search Across External Memory</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-[var(--text-muted)] hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSearch} className="mb-4">
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tasks, customers (e.g. Alice, Bob), workflows, or unpaid invoices..."
              className="w-full bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder-[var(--text-muted)] text-sm rounded-xl p-3 pr-10 border border-[var(--border-color)] focus:border-[var(--accent-gold)] focus:outline-none"
              autoFocus
            />
            <button type="submit" className="absolute right-3 top-3 text-[var(--text-muted)] hover:text-white">
              <Search className="w-4 h-4" />
            </button>
          </div>
        </form>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {isSearching && <p className="text-xs text-[var(--text-muted)] text-center py-4">Searching database...</p>}

          {results && (
            <div>
              {results.tasks?.length > 0 && (
                <div className="mb-3">
                  <h4 className="text-xs font-bold text-[var(--accent-gold)] uppercase mb-1.5">Tasks</h4>
                  {results.tasks.map(t => (
                    <div key={t.id} className="p-2.5 bg-[var(--bg-surface)] rounded-lg text-xs mb-1 border border-[var(--border-color)]">
                      <span className="font-bold block">{t.title}</span>
                      <span className="text-[var(--text-muted)]">Category: {t.category} • Status: {t.status}</span>
                    </div>
                  ))}
                </div>
              )}

              {results.customers?.length > 0 && (
                <div className="mb-3">
                  <h4 className="text-xs font-bold text-[var(--accent-gold)] uppercase mb-1.5">Customers</h4>
                  {results.customers.map(c => (
                    <div key={c.id} className="p-2.5 bg-[var(--bg-surface)] rounded-lg text-xs mb-1 border border-[var(--border-color)]">
                      <span className="font-bold block">{c.name} ({c.company})</span>
                      <span className="text-[var(--text-muted)]">Phone: {c.phone} • Email: {c.email}</span>
                    </div>
                  ))}
                </div>
              )}

              {results.workflows?.length > 0 && (
                <div className="mb-3">
                  <h4 className="text-xs font-bold text-[var(--accent-gold)] uppercase mb-1.5">Workflows</h4>
                  {results.workflows.map(w => (
                    <div key={w.id} className="p-2.5 bg-[var(--bg-surface)] rounded-lg text-xs mb-1 border border-[var(--border-color)]">
                      <span className="font-bold block">{w.title}</span>
                      <span className="text-[var(--text-muted)]">Stage: {w.current_stage}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
