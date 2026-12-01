import React, { useState } from 'react';
import { X, Plus, Calendar, Tag, AlertCircle } from 'lucide-react';

export default function QuickTaskModal({ customers, workflows, onClose, onAddTask }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('General');
  const [priority, setPriority] = useState('Normal');
  const [reminderMode, setReminderMode] = useState('NORMAL');
  const [reminderInterval, setReminderInterval] = useState(6);
  const [customerId, setCustomerId] = useState('');
  const [dueAt, setDueAt] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    onAddTask({
      title,
      category,
      priority,
      reminder_mode: reminderMode,
      reminder_interval: Number(reminderInterval),
      customer_id: customerId || null,
      due_at: dueAt ? new Date(dueAt).toISOString() : new Date().toISOString()
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="glass-panel w-full max-w-lg p-5">
        <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3 mb-4">
          <h3 className="font-extrabold text-base text-[var(--text-primary)]">Quick Add Operational Task</h3>
          <button onClick={onClose} className="p-1 rounded-lg text-[var(--text-muted)] hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-[var(--text-secondary)] block mb-1">Task Title / Action *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Call Bob for payment, Print rental agreement..."
              className="w-full bg-[var(--bg-surface)] text-[var(--text-primary)] p-2.5 rounded-xl border border-[var(--border-color)] focus:border-[var(--accent-gold)] focus:outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-[var(--text-secondary)] block mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-[var(--bg-surface)] text-[var(--text-primary)] p-2.5 rounded-xl border border-[var(--border-color)]"
              >
                <option value="General">General</option>
                <option value="Sales">Sales</option>
                <option value="Invoice">Invoice</option>
                <option value="Payment">Payment</option>
                <option value="Procurement">Procurement</option>
                <option value="Corporate Gifting">Corporate Gifting</option>
                <option value="Legal/Admin">Legal/Admin</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-[var(--text-secondary)] block mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full bg-[var(--bg-surface)] text-[var(--text-primary)] p-2.5 rounded-xl border border-[var(--border-color)]"
              >
                <option value="Low">Low</option>
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-[var(--text-secondary)] block mb-1">Reminder Mode</label>
              <select
                value={reminderMode}
                onChange={(e) => setReminderMode(e.target.value)}
                className="w-full bg-[var(--bg-surface)] text-[var(--text-primary)] p-2.5 rounded-xl border border-[var(--border-color)]"
              >
                <option value="NORMAL">NORMAL (Remind Once)</option>
                <option value="PERSISTENT">PERSISTENT (Repeat Until Done)</option>
                <option value="FOLLOW_UP">FOLLOW-UP (Until Response)</option>
                <option value="DEADLINE">DEADLINE (Escalate on Expiry)</option>
              </select>
            </div>

            {reminderMode === 'PERSISTENT' && (
              <div>
                <label className="font-bold text-[var(--text-secondary)] block mb-1">Repeat Every (Hours)</label>
                <input
                  type="number"
                  value={reminderInterval}
                  onChange={(e) => setReminderInterval(e.target.value)}
                  className="w-full bg-[var(--bg-surface)] text-[var(--text-primary)] p-2.5 rounded-xl border border-[var(--border-color)]"
                  min="1"
                />
              </div>
            )}
          </div>

          <div>
            <label className="font-bold text-[var(--text-secondary)] block mb-1">Associate Customer/Supplier (Optional)</label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full bg-[var(--bg-surface)] text-[var(--text-primary)] p-2.5 rounded-xl border border-[var(--border-color)]"
            >
              <option value="">None</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.company})</option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--text-muted)] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--accent-gold)] text-[var(--bg-primary)] hover:brightness-110 shadow"
            >
              Create Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
