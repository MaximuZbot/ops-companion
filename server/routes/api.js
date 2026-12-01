import express from 'express';
import db from '../db/index.js';
import { processUserQuery, handleQueryCommand } from '../services/geminiService.js';
import { completeTask, snoozeTask } from '../services/reminderEngine.js';
import { advanceWorkflowStage, createWorkflowInstance } from '../services/workflowEngine.js';
import { cryptoRandomId } from '../utils/helpers.js';

const router = express.Router();

// 1. Natural Language Parse / AI endpoint
router.post('/parse', async (req, res) => {
  try {
    const { input } = req.body;
    if (!input) return res.status(400).json({ error: 'Input text required' });

    const result = await processUserQuery(input);
    res.json(result);
  } catch (err) {
    console.error('API Parse Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 2. Tasks CRUD & Actions
router.get('/tasks', (req, res) => {
  try {
    const { status, category } = req.query;
    let query = `
      SELECT t.*, c.name as customer_name, c.company as customer_company, w.title as workflow_title
      FROM tasks t
      LEFT JOIN customers c ON t.customer_id = c.id
      LEFT JOIN workflows w ON t.workflow_id = w.id
    `;
    const conditions = [];
    const params = [];

    if (status) {
      conditions.push('t.status = ?');
      params.push(status);
    }
    if (category) {
      conditions.push('t.category = ?');
      params.push(category);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += " ORDER BY CASE WHEN t.status = 'Pending' THEN 1 WHEN t.status = 'Waiting' THEN 2 ELSE 3 END, t.due_at ASC";

    const tasks = db.prepare(query).all(...params);
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/tasks', (req, res) => {
  try {
    const { title, description, category, priority, due_at, reminder_mode, reminder_interval, customer_id, workflow_id, waiting_for, notes } = req.body;

    if (!title) return res.status(400).json({ error: 'Title is required' });

    const id = cryptoRandomId('task');
    const now = new Date().toISOString();
    const status = reminder_mode === 'FOLLOW_UP' ? 'Waiting' : 'Pending';

    db.prepare(`
      INSERT INTO tasks (
        id, title, description, category, priority, status, created_at, due_at,
        reminder_mode, reminder_interval, next_reminder_at, customer_id, workflow_id, waiting_for, notes, source
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Manual Form')
    `).run(
      id,
      title,
      description || '',
      category || 'General',
      priority || 'Normal',
      status,
      now,
      due_at || now,
      reminder_mode || 'NORMAL',
      reminder_interval || 0,
      due_at || now,
      customer_id || null,
      workflow_id || null,
      waiting_for || null,
      notes || ''
    );

    // Record activity
    db.prepare(`
      INSERT INTO activity_history (id, entity_type, entity_id, action, details, timestamp)
      VALUES (?, 'TASK', ?, 'CREATED', ?, ?)
    `).run(`act_${Date.now()}`, id, `Task created: ${title}`, now);

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/tasks/:id/complete', (req, res) => {
  try {
    const result = completeTask(req.params.id);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/tasks/:id/snooze', (req, res) => {
  try {
    const { durationHours, customIso } = req.body;
    const task = snoozeTask(req.params.id, durationHours || 2, customIso);
    res.json(task);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/tasks/:id/reschedule', (req, res) => {
  try {
    const { due_at } = req.body;
    if (!due_at) return res.status(400).json({ error: 'due_at is required' });

    db.prepare(`
      UPDATE tasks
      SET due_at = ?, next_reminder_at = ?, status = 'Pending', snoozed_until = NULL
      WHERE id = ?
    `).run(due_at, due_at, req.params.id);

    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO activity_history (id, entity_type, entity_id, action, details, timestamp)
      VALUES (?, 'TASK', ?, 'RESCHEDULED', ?, ?)
    `).run(`act_${Date.now()}`, req.params.id, `Task rescheduled to ${new Date(due_at).toLocaleString()}`, now);

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Customers
router.get('/customers', (req, res) => {
  try {
    const customers = db.prepare('SELECT * FROM customers ORDER BY name ASC').all();
    res.json(customers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/customers', (req, res) => {
  try {
    const { name, company, phone, email, location, gst, notes, tags } = req.body;
    if (!name) return res.status(400).json({ error: 'Customer name required' });

    const id = cryptoRandomId('cust');
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO customers (id, name, company, phone, email, location, gst, notes, tags, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, name, company || '', phone || '', email || '', location || '', gst || '', notes || '', tags || '', now);

    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
    res.status(201).json(customer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Workflows
router.get('/workflows', (req, res) => {
  try {
    const workflows = db.prepare(`
      SELECT w.*, c.name as customer_name, c.company as customer_company
      FROM workflows w
      LEFT JOIN customers c ON w.customer_id = c.id
      ORDER BY w.updated_at DESC
    `).all();

    const parsed = workflows.map(w => ({
      ...w,
      stages: JSON.parse(w.stages)
    }));

    res.json(parsed);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/workflows', (req, res) => {
  try {
    const { title, type, customer_id, reference } = req.body;
    if (!title || !type) return res.status(400).json({ error: 'Title and type are required' });

    const workflow = createWorkflowInstance({ title, type, customer_id, reference });
    res.status(201).json(workflow);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/workflows/:id/stage', (req, res) => {
  try {
    const { targetStage } = req.body;
    if (!targetStage) return res.status(400).json({ error: 'targetStage is required' });

    const result = advanceWorkflowStage(req.params.id, targetStage);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 5. Invoices
router.get('/invoices', (req, res) => {
  try {
    const invoices = db.prepare(`
      SELECT i.*, c.name as customer_name, c.company as customer_company
      FROM invoices i
      JOIN customers c ON i.customer_id = c.id
      ORDER BY i.created_at DESC
    `).all();
    res.json(invoices);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Query Commands ("What am I forgetting?", "What do I need to do today?", "What is stuck?")
router.get('/queries/:type', (req, res) => {
  try {
    const type = req.params.type.toUpperCase();
    const result = handleQueryCommand(type);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Activity History
router.get('/activity', (req, res) => {
  try {
    const logs = db.prepare('SELECT * FROM activity_history ORDER BY timestamp DESC LIMIT 50').all();
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Global Search
router.get('/search', (req, res) => {
  try {
    const q = req.query.q || '';
    if (!q) return res.json({ tasks: [], customers: [], workflows: [], invoices: [] });

    const pattern = `%${q}%`;

    const tasks = db.prepare('SELECT * FROM tasks WHERE title LIKE ? OR description LIKE ? OR notes LIKE ? OR category LIKE ?').all(pattern, pattern, pattern, pattern);
    const customers = db.prepare('SELECT * FROM customers WHERE name LIKE ? OR company LIKE ? OR email LIKE ? OR phone LIKE ?').all(pattern, pattern, pattern, pattern);
    const workflows = db.prepare('SELECT * FROM workflows WHERE title LIKE ? OR reference LIKE ?').all(pattern, pattern);
    const invoices = db.prepare('SELECT i.*, c.name as customer_name FROM invoices i JOIN customers c ON i.customer_id = c.id WHERE i.order_ref LIKE ? OR c.name LIKE ?').all(pattern, pattern);

    res.json({ tasks, customers, workflows, invoices });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
