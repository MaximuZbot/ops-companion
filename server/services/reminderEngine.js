import db from '../db/index.js';
import { calculateNextReminder } from '../utils/helpers.js';

class ReminderEngine {
  constructor() {
    this.timer = null;
    this.listeners = [];
  }

  start(intervalMs = 30000) {
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), intervalMs);
    console.log(`[ReminderEngine] Started ticker (interval: ${intervalMs / 1000}s)`);
    // Run an initial check on start
    this.tick();
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  tick() {
    try {
      const nowIso = new Date().toISOString();
      // Find active tasks where next_reminder_at <= NOW and status is actionable
      const pendingReminders = db.prepare(`
        SELECT t.*, c.name as customer_name, w.title as workflow_title
        FROM tasks t
        LEFT JOIN customers c ON t.customer_id = c.id
        LEFT JOIN workflows w ON t.workflow_id = w.id
        WHERE (t.status = 'Pending' OR t.status = 'In Progress' OR t.status = 'Waiting')
          AND t.next_reminder_at IS NOT NULL
          AND t.next_reminder_at <= ?
          AND (t.snoozed_until IS NULL OR t.snoozed_until <= ?)
      `).all(nowIso, nowIso);

      for (const task of pendingReminders) {
        this.processTaskReminder(task, nowIso);
      }
    } catch (err) {
      console.error('[ReminderEngine] Error in tick loop:', err);
    }
  }

  processTaskReminder(task, nowIso) {
    const reminderId = `rem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    // 1. Record reminder event in database
    db.prepare(`
      INSERT INTO reminders (id, task_id, fired_at, channel, acknowledged, status, created_at)
      VALUES (?, ?, ?, 'Browser', 0, 'FIRED', ?)
    `).run(reminderId, task.id, nowIso, nowIso);

    // 2. Log activity entry
    db.prepare(`
      INSERT INTO activity_history (id, entity_type, entity_id, action, details, timestamp)
      VALUES (?, 'TASK', ?, 'REMINDER_FIRED', ?, ?)
    `).run(`act_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`, task.id, `Reminder fired for task: ${task.title} (Mode: ${task.reminder_mode})`, nowIso);

    // 3. Compute next reminder time based on mode
    let nextTime = null;
    if (task.reminder_mode === 'PERSISTENT' || task.reminder_mode === 'FOLLOW_UP') {
      const interval = task.reminder_interval || 6;
      nextTime = new Date(Date.now() + interval * 3600 * 1000).toISOString();
    } else if (task.reminder_mode === 'DEADLINE' && task.deadline) {
      const deadlineDate = new Date(task.deadline);
      if (deadlineDate > new Date()) {
        nextTime = deadlineDate.toISOString();
      }
    }

    db.prepare(`
      UPDATE tasks
      SET next_reminder_at = ?
      WHERE id = ?
    `).run(nextTime, task.id);

    console.log(`[ReminderEngine] Fired reminder for task "${task.title}" (Next: ${nextTime || 'None'})`);

    // Notify listeners (WebSockets/SSE or active client pool)
    this.listeners.forEach(fn => fn({ reminderId, task, firedAt: nowIso }));
  }

  onReminder(callback) {
    this.listeners.push(callback);
  }
}

export const reminderEngine = new ReminderEngine();

export function snoozeTask(taskId, durationHours, customIso = null) {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
  if (!task) throw new Error('Task not found');

  const now = new Date();
  let snoozeUntil;
  if (customIso) {
    snoozeUntil = new Date(customIso).toISOString();
  } else {
    snoozeUntil = new Date(now.getTime() + durationHours * 3600 * 1000).toISOString();
  }

  db.prepare(`
    UPDATE tasks
    SET status = 'Snoozed',
        snoozed_until = ?,
        next_reminder_at = ?
    WHERE id = ?
  `).run(snoozeUntil, snoozeUntil, taskId);

  db.prepare(`
    INSERT INTO activity_history (id, entity_type, entity_id, action, details, timestamp)
    VALUES (?, 'TASK', ?, 'SNOOZED', ?, ?)
  `).run(`act_${Date.now()}_${Math.random().toString(36).substr(2,4)}`, taskId, `Task snoozed until ${new Date(snoozeUntil).toLocaleString()}`, now.toISOString());

  return db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
}

export function completeTask(taskId) {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
  if (!task) throw new Error('Task not found');

  const now = new Date().toISOString();

  db.prepare(`
    UPDATE tasks
    SET status = 'Completed',
        completed_at = ?,
        next_reminder_at = NULL,
        snoozed_until = NULL
    WHERE id = ?
  `).run(now, taskId);

  db.prepare(`
    INSERT INTO activity_history (id, entity_type, entity_id, action, details, timestamp)
    VALUES (?, 'TASK', ?, 'COMPLETED', ?, ?)
  `).run(`act_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`, taskId, `Task completed: ${task.title}`, now);

  // If task is tied to workflow, inspect workflow progression
  let workflowResult = null;
  if (task.workflow_id) {
    const wf = db.prepare('SELECT * FROM workflows WHERE id = ?').get(task.workflow_id);
    if (wf) {
      workflowResult = { workflowId: wf.id, title: wf.title, currentStage: wf.current_stage };
    }
  }

  return { task: db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId), workflow: workflowResult };
}
