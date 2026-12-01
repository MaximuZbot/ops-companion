import React, { useState } from 'react';
import { CheckCircle2, Clock, Calendar, AlertCircle, Play, Pause, ChevronRight, User, Tag, ArrowUpRight } from 'lucide-react';

export default function Dashboard({
  tasks,
  workflows,
  activeTab,
  setActiveTab,
  onCompleteTask,
  onSnoozeTask,
  onRescheduleTask,
  onAdvanceWorkflowStage
}) {
  const [snoozeMenuId, setSnoozeMenuId] = useState(null);

  // Compute counts
  const now = new Date();
  const overdueTasks = tasks.filter(t => t.status !== 'Completed' && (new Date(t.due_at) < now || (t.next_reminder_at && new Date(t.next_reminder_at) < now)));
  const dueTodayTasks = tasks.filter(t => t.status !== 'Completed' && new Date(t.due_at).toDateString() === now.toDateString());
  const waitingTasks = tasks.filter(t => t.status === 'Waiting');
  const unfinishedCount = tasks.filter(t => t.status !== 'Completed').length;

  const handleSnooze = (taskId, hours) => {
    onSnoozeTask(taskId, hours);
    setSnoozeMenuId(null);
  };

  return (
    <div>
      {/* Top Banner Count */}
      <div className="glass-panel p-4 mb-6 flex items-center justify-between border-l-4 border-l-[var(--accent-gold)]">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-2xl sm:text-3xl text-[var(--accent-gold)] tracking-tight">
              {unfinishedCount}
            </span>
            <span className="font-bold text-lg text-[var(--text-primary)]">Unfinished Operational Items</span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {overdueTasks.length > 0 ? (
              <span className="text-rose-400 font-semibold flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> {overdueTasks.length} items require urgent attention!
              </span>
            ) : (
              'All tasks are currently within operational deadlines.'
            )}
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2">
          <div className="text-right">
            <span className="text-xs text-[var(--text-muted)] block">Engine Status</span>
            <span className="text-xs font-semibold text-[var(--accent-emerald)] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-emerald)] inline-block"></span> Persistent Reminders Active
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-4 scrollbar-none">
        <button
          onClick={() => setActiveTab('OVERDUE')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'OVERDUE'
              ? 'bg-rose-600 text-white shadow-lg glow-urgent'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-white border border-[var(--border-color)]'
          }`}
        >
          <AlertCircle className="w-3.5 h-3.5" />
          OVERDUE ({overdueTasks.length})
        </button>

        <button
          onClick={() => setActiveTab('DUE_TODAY')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'DUE_TODAY'
              ? 'bg-amber-600 text-white shadow-lg'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-white border border-[var(--border-color)]'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          DUE TODAY ({dueTodayTasks.length})
        </button>

        <button
          onClick={() => setActiveTab('WAITING')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'WAITING'
              ? 'bg-sky-600 text-white shadow-lg'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-white border border-[var(--border-color)]'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          WAITING ({waitingTasks.length})
        </button>

        <button
          onClick={() => setActiveTab('WORKFLOWS')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'WORKFLOWS'
              ? 'bg-gradient-to-r from-[var(--accent-gold)] to-[var(--accent-amber)] text-[var(--bg-primary)] shadow-lg'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-white border border-[var(--border-color)]'
          }`}
        >
          <Play className="w-3.5 h-3.5" />
          WORKFLOWS ({workflows.length})
        </button>

        <button
          onClick={() => setActiveTab('ALL')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'ALL'
              ? 'bg-[var(--border-highlight)] text-white shadow-lg'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-white border border-[var(--border-color)]'
          }`}
        >
          ALL TASKS ({tasks.length})
        </button>
      </div>

      {/* Main Tab Content */}
      {activeTab === 'WORKFLOWS' ? (
        <div className="space-y-4">
          {workflows.map(wf => (
            <div key={wf.id} className="glass-panel p-4 sm:p-5 border-l-4 border-l-[var(--accent-gold)]">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[var(--accent-gold)]/20 text-[var(--accent-gold)] border border-[var(--accent-gold)]/30 uppercase">
                      {wf.type}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">Ref: {wf.reference || 'N/A'}</span>
                  </div>
                  <h3 className="font-bold text-base text-[var(--text-primary)] mt-1">{wf.title}</h3>
                  <p className="text-xs text-[var(--text-secondary)]">Client/Supplier: {wf.customer_name || 'N/A'}</p>
                </div>

                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                  wf.status === 'STUCK' ? 'bg-rose-900/50 text-rose-300 border border-rose-700/50' : 'bg-emerald-900/50 text-emerald-300 border border-emerald-700/50'
                }`}>
                  {wf.status}
                </span>
              </div>

              {/* Workflow Visual Progression Steps */}
              <div className="mt-4 pt-3 border-t border-[var(--border-color)]">
                <span className="text-[11px] text-[var(--text-muted)] font-semibold block mb-2">Stage Pipeline:</span>
                <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
                  {wf.stages?.map((stage, idx) => {
                    const isCurrent = stage === wf.current_stage;
                    const isPassed = wf.stages.indexOf(wf.current_stage) > idx;

                    return (
                      <div key={idx} className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => onAdvanceWorkflowStage(wf.id, stage)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                            isCurrent
                              ? 'bg-[var(--accent-gold)] text-[var(--bg-primary)] font-bold shadow'
                              : isPassed
                              ? 'bg-[var(--bg-surface-elevated)] text-emerald-400 border border-emerald-800/40'
                              : 'bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-white border border-[var(--border-color)]'
                          }`}
                        >
                          {stage}
                        </button>
                        {idx < wf.stages.length - 1 && (
                          <ChevronRight className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Task Cards List */
        <div className="space-y-3">
          {getFilteredTasks(tasks, activeTab).length === 0 ? (
            <div className="glass-panel p-8 text-center text-[var(--text-muted)]">
              <CheckCircle2 className="w-10 h-10 mx-auto text-[var(--accent-emerald)] mb-2 opacity-80" />
              <p className="font-semibold text-sm">No tasks in this category!</p>
              <p className="text-xs mt-1">All clear. Use the command box above to add new operational tasks.</p>
            </div>
          ) : (
            getFilteredTasks(tasks, activeTab).map(task => (
              <div
                key={task.id}
                className={`glass-panel p-4 transition-all border-l-4 ${
                  task.status === 'Completed'
                    ? 'border-l-emerald-600 opacity-60'
                    : task.priority === 'Critical' || task.priority === 'High'
                    ? 'border-l-rose-500'
                    : 'border-l-[var(--accent-gold)]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    {/* Header Badges */}
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide ${
                        task.reminder_mode === 'PERSISTENT'
                          ? 'bg-rose-900/60 text-rose-200 border border-rose-600/50 pulse-badge'
                          : task.reminder_mode === 'FOLLOW_UP'
                          ? 'bg-sky-900/60 text-sky-200 border border-sky-600/50'
                          : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]'
                      }`}>
                        {task.reminder_mode} {task.reminder_interval > 0 ? `(${task.reminder_interval}h)` : ''}
                      </span>

                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[var(--bg-surface-elevated)] text-[var(--accent-gold)] border border-[var(--border-color)]">
                        {task.category}
                      </span>

                      {task.priority !== 'Normal' && (
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          task.priority === 'Critical' ? 'bg-rose-600 text-white' : 'bg-amber-600 text-white'
                        }`}>
                          {task.priority}
                        </span>
                      )}

                      {task.customer_name && (
                        <span className="text-xs font-semibold text-sky-300 flex items-center gap-1">
                          <User className="w-3 h-3" /> {task.customer_name}
                        </span>
                      )}
                    </div>

                    {/* Task Title */}
                    <h4 className={`font-bold text-base ${task.status === 'Completed' ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}>
                      {task.title}
                    </h4>

                    {task.description && (
                      <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">{task.description}</p>
                    )}

                    {/* Details Footnote */}
                    <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-[var(--text-muted)]">
                      <span>Due: {task.due_at ? new Date(task.due_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'Today'}</span>
                      {task.waiting_for && <span className="text-amber-300 font-semibold">Waiting for: {task.waiting_for}</span>}
                    </div>
                  </div>

                  {/* Task Quick Action Buttons */}
                  {task.status !== 'Completed' && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {/* DONE Button */}
                      <button
                        onClick={() => onCompleteTask(task.id)}
                        className="px-3 py-1.5 bg-[var(--accent-emerald)] hover:brightness-110 text-white text-xs font-bold rounded-xl flex items-center gap-1 shadow transition"
                        title="Mark Done & Stop Reminders"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>DONE</span>
                      </button>

                      {/* SNOOZE Dropdown */}
                      <div className="relative">
                        <button
                          onClick={() => setSnoozeMenuId(snoozeMenuId === task.id ? null : task.id)}
                          className="px-2.5 py-1.5 bg-[var(--bg-surface-elevated)] hover:bg-[var(--border-highlight)] text-[var(--text-secondary)] hover:text-white text-xs font-semibold rounded-xl border border-[var(--border-color)] transition"
                          title="Snooze Reminder"
                        >
                          Snooze
                        </button>

                        {snoozeMenuId === task.id && (
                          <div className="absolute right-0 top-9 z-30 w-36 bg-[var(--bg-surface-elevated)] border border-[var(--border-highlight)] rounded-xl shadow-xl p-1 animate-fadeIn">
                            <button onClick={() => handleSnooze(task.id, 1)} className="w-full text-left px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--border-color)] rounded-lg">
                              1 Hour
                            </button>
                            <button onClick={() => handleSnooze(task.id, 2)} className="w-full text-left px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--border-color)] rounded-lg">
                              2 Hours
                            </button>
                            <button onClick={() => handleSnooze(task.id, 6)} className="w-full text-left px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--border-color)] rounded-lg">
                              6 Hours
                            </button>
                            <button onClick={() => handleSnooze(task.id, 24)} className="w-full text-left px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--border-color)] rounded-lg">
                              Tomorrow
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function getFilteredTasks(tasks, tab) {
  const now = new Date();
  if (tab === 'OVERDUE') {
    return tasks.filter(t => t.status !== 'Completed' && (new Date(t.due_at) < now || (t.next_reminder_at && new Date(t.next_reminder_at) < now)));
  }
  if (tab === 'DUE_TODAY') {
    return tasks.filter(t => t.status !== 'Completed' && new Date(t.due_at).toDateString() === now.toDateString());
  }
  if (tab === 'WAITING') {
    return tasks.filter(t => t.status === 'Waiting');
  }
  return tasks;
}
