import React, { useState } from 'react';
import { User, Phone, Mail, MapPin, FileText, Tag, Plus, CheckCircle, Clock } from 'lucide-react';

export default function CustomerCRM({ customers, tasks, workflows, invoices, onQuickTaskForCustomer }) {
  const [selectedCustomerId, setSelectedCustomerId] = useState(customers[0]?.id || null);

  const selectedCustomer = customers.find(c => c.id === selectedCustomerId);
  const customerTasks = tasks.filter(t => t.customer_id === selectedCustomerId);
  const customerWorkflows = workflows.filter(w => w.customer_id === selectedCustomerId);
  const customerInvoices = invoices.filter(i => i.customer_id === selectedCustomerId);

  return (
    <div className="glass-panel p-5 mt-6">
      <div className="flex items-center justify-between mb-4 border-b border-[var(--border-color)] pb-3">
        <div>
          <h3 className="font-extrabold text-base text-[var(--text-primary)] flex items-center gap-2">
            <User className="w-4 h-4 text-[var(--accent-gold)]" />
            Customer & Supplier Operations CRM
          </h3>
          <p className="text-xs text-[var(--text-muted)]">Operational history and pending tasks by contact</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Customer Sidebar List */}
        <div className="space-y-2 border-r border-[var(--border-color)] pr-4">
          {customers.map(c => (
            <button
              key={c.id}
              onClick={() => setSelectedCustomerId(c.id)}
              className={`w-full text-left p-3 rounded-xl transition ${
                selectedCustomerId === c.id
                  ? 'bg-[var(--accent-gold)] text-[var(--bg-primary)] font-bold shadow'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-elevated)] hover:text-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm block">{c.name}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/20 font-mono">
                  {tasks.filter(t => t.customer_id === c.id && t.status !== 'Completed').length} tasks
                </span>
              </div>
              <span className="text-xs opacity-80 block truncate">{c.company || 'Individual Client'}</span>
            </button>
          ))}
        </div>

        {/* Selected Customer Details Pane */}
        {selectedCustomer ? (
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-start justify-between bg-[var(--bg-surface-elevated)] p-4 rounded-xl border border-[var(--border-color)]">
              <div>
                <h4 className="font-extrabold text-lg text-[var(--text-primary)]">{selectedCustomer.name}</h4>
                <p className="text-xs text-[var(--accent-gold)] font-semibold">{selectedCustomer.company}</p>

                <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-[var(--text-secondary)]">
                  {selectedCustomer.phone && (
                    <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {selectedCustomer.phone}</span>
                  )}
                  {selectedCustomer.email && (
                    <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {selectedCustomer.email}</span>
                  )}
                  {selectedCustomer.location && (
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {selectedCustomer.location}</span>
                  )}
                </div>

                {selectedCustomer.notes && (
                  <p className="text-xs text-[var(--text-muted)] mt-2 bg-[var(--bg-surface)] p-2 rounded-lg italic">
                    "{selectedCustomer.notes}"
                  </p>
                )}
              </div>

              <button
                onClick={() => onQuickTaskForCustomer(selectedCustomer)}
                className="px-3 py-1.5 bg-[var(--accent-gold)] text-[var(--bg-primary)] font-bold text-xs rounded-lg hover:brightness-110 flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" /> + Task
              </button>
            </div>

            {/* Active Customer Workflows */}
            <div>
              <h5 className="font-bold text-xs uppercase text-[var(--text-muted)] tracking-wider mb-2">Active Workflows</h5>
              {customerWorkflows.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No active workflows for this customer.</p>
              ) : (
                customerWorkflows.map(w => (
                  <div key={w.id} className="p-3 bg-[var(--bg-surface)] rounded-xl border border-[var(--border-color)] mb-2 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-[var(--text-primary)] block">{w.title}</span>
                      <span className="text-[var(--accent-gold)]">Stage: {w.current_stage}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-900/50 text-amber-200">
                      {w.status}
                    </span>
                  </div>
                ))
              )}
            </div>

            {/* Customer Pending Tasks */}
            <div>
              <h5 className="font-bold text-xs uppercase text-[var(--text-muted)] tracking-wider mb-2">Pending Operational Follow-ups</h5>
              {customerTasks.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No pending operational tasks.</p>
              ) : (
                customerTasks.map(t => (
                  <div key={t.id} className="p-3 bg-[var(--bg-surface)] rounded-xl border border-[var(--border-color)] mb-2 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-[var(--text-primary)] block">{t.title}</span>
                      <span className="text-[var(--text-muted)]">Category: {t.category} • Mode: {t.reminder_mode}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      t.status === 'Completed' ? 'bg-emerald-900/50 text-emerald-300' : 'bg-rose-900/50 text-rose-300'
                    }`}>
                      {t.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
