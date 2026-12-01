import React from 'react';
import { X, Clock, CheckCircle, AlertTriangle, Shield } from 'lucide-react';

export default function ActivityLogModal({ logs, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="glass-panel w-full max-w-xl p-5 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-[var(--accent-gold)]" />
            <h3 className="font-extrabold text-base text-[var(--text-primary)]">Operational Activity Timeline</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-[var(--text-muted)] hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {logs.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] text-center py-6">No activity recorded yet.</p>
          ) : (
            logs.map(log => (
              <div key={log.id} className="p-3 bg-[var(--bg-surface)] rounded-xl border border-[var(--border-color)] text-xs flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[var(--accent-gold)]/20 text-[var(--accent-gold)] uppercase">
                      {log.entity_type}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {new Date(log.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                    </span>
                  </div>
                  <p className="font-bold text-[var(--text-primary)]">{log.action}</p>
                  <p className="text-[var(--text-secondary)] mt-0.5">{log.details}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
