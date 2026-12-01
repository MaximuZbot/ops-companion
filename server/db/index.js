import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, 'ops_companion.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      company TEXT,
      phone TEXT,
      email TEXT,
      location TEXT,
      gst TEXT,
      notes TEXT,
      tags TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workflows (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      current_stage TEXT NOT NULL,
      stages TEXT NOT NULL,
      customer_id TEXT,
      reference TEXT,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(customer_id) REFERENCES customers(id)
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT NOT NULL DEFAULT 'General',
      priority TEXT NOT NULL DEFAULT 'Normal',
      status TEXT NOT NULL DEFAULT 'Pending',
      created_at TEXT NOT NULL,
      due_at TEXT,
      reminder_mode TEXT NOT NULL DEFAULT 'NORMAL',
      reminder_interval INTEGER DEFAULT 0,
      next_reminder_at TEXT,
      deadline TEXT,
      customer_id TEXT,
      order_id TEXT,
      workflow_id TEXT,
      assigned_to TEXT,
      waiting_for TEXT,
      tags TEXT,
      notes TEXT,
      completed_at TEXT,
      snoozed_until TEXT,
      source TEXT DEFAULT 'User Input',
      FOREIGN KEY(customer_id) REFERENCES customers(id),
      FOREIGN KEY(workflow_id) REFERENCES workflows(id)
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      order_ref TEXT,
      required INTEGER DEFAULT 1,
      created INTEGER DEFAULT 0,
      sent INTEGER DEFAULT 0,
      amount REAL DEFAULT 0,
      invoice_date TEXT,
      payment_status TEXT DEFAULT 'PENDING',
      due_date TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(customer_id) REFERENCES customers(id)
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      fired_at TEXT NOT NULL,
      channel TEXT DEFAULT 'Browser',
      acknowledged INTEGER DEFAULT 0,
      status TEXT DEFAULT 'FIRED',
      created_at TEXT NOT NULL,
      FOREIGN KEY(task_id) REFERENCES tasks(id)
    );

    CREATE TABLE IF NOT EXISTS activity_history (
      id TEXT PRIMARY KEY,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      action TEXT NOT NULL,
      details TEXT,
      timestamp TEXT NOT NULL
    );
  `);

  seedInitialData();
}

function seedInitialData() {
  const customerCount = db.prepare('SELECT COUNT(*) as count FROM customers').get().count;
  if (customerCount > 0) return; // already seeded

  console.log('Seeding Ops Companion operational demo records...');

  const now = new Date();
  const iso = (d) => d.toISOString();
  const hoursAgo = (h) => new Date(now.getTime() - h * 3600 * 1000).toISOString();
  const hoursAhead = (h) => new Date(now.getTime() + h * 3600 * 1000).toISOString();
  const daysAgo = (d) => new Date(now.getTime() - d * 86400 * 1000).toISOString();
  const daysAhead = (d) => new Date(now.getTime() + d * 86400 * 1000).toISOString();

  // 1. Customers
  const insertCustomer = db.prepare(`
    INSERT INTO customers (id, name, company, phone, email, location, gst, notes, tags, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertCustomer.run(
    'cust_neha', 'Alice Carter', 'Boutique Delights', '+1-555-0101', 'alice@boutiquedelights.example', 'Metro District', '32AACCB1234F1Z5',
    'Frequent corporate sample client. Demands fast response.', 'Sample, Corporate, Priority', daysAgo(10)
  );

  insertCustomer.run(
    'cust_arun', 'Bob Patel', 'Malabar Retail Pvt Ltd', '+1-555-0102', 'bob@coastalretail.example', 'Westport District', '32AAACM5678E1Z9',
    'Retail distributor interested in 25g noir bars.', 'Distributor, Wholesale', daysAgo(7)
  );

  insertCustomer.run(
    'cust_northside', 'Northside Supply', 'Northside Raw Materials Co', '+1-555-0103', 'supply@northside.example', 'Highland Valley', '32AAACS9988D1Z2',
    'Primary raw product and cocoa butter supplier.', 'Supplier, Raw Material, Northside', daysAgo(30)
  );

  insertCustomer.run(
    'cust_harbor', 'Grand Harbor Hotel', 'Harbor Hospitality Group', '+1-555-0104', 'events@grandharbor.example', 'Harbor District', '32AAACT1010K1Z4',
    'Key corporate gifting account.', 'Corporate Gifting, VIP', daysAgo(15)
  );

  // 2. Workflows
  const insertWorkflow = db.prepare(`
    INSERT INTO workflows (id, title, type, current_stage, stages, customer_id, reference, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertWorkflow.run(
    'wf_neha_sample',
    'Alice - 5 Product Samples',
    'SAMPLE',
    'Sample Sent',
    JSON.stringify(['Sample Requested', 'Sample Prepared', 'Sample Sent', 'Invoice Required', 'Payment Pending', 'Closed']),
    'cust_neha',
    'SAMPLE-2026-089',
    'ACTIVE',
    daysAgo(3),
    hoursAgo(24)
  );

  insertWorkflow.run(
    'wf_arun_pricing',
    'Bob Wholesale Pricing Quote',
    'SALES_ORDER',
    'Quotation Sent',
    JSON.stringify(['Inquiry Received', 'Quotation Sent', 'Customer Response', 'Order Confirmed', 'Dispatched', 'Closed']),
    'cust_arun',
    'QUOTE-2026-042',
    'STUCK',
    daysAgo(5),
    daysAgo(2)
  );

  insertWorkflow.run(
    'wf_northside_procurement',
    'Batch A-104 Cocoa Batch Purchase',
    'PURCHASE',
    'Supplier Contacted',
    JSON.stringify(['Requirement Identified', 'Supplier Contacted', 'Stock Confirmed', 'PO Issued', 'Delivery & QC', 'Stock Recorded', 'Closed']),
    'cust_northside',
    'PO-SCARIA-112',
    'ACTIVE',
    daysAgo(2),
    hoursAgo(12)
  );

  insertWorkflow.run(
    'wf_harbor_hampers',
    'Harbor 50 Premium Hampers Gifting Project',
    'CORPORATE_GIFTING',
    'Delivery Completed',
    JSON.stringify(['Requirement', 'Proposal Approved', 'Procurement', 'Assembly & QC', 'Delivery Completed', 'Invoice Required', 'Payment Received', 'Closed']),
    'cust_harbor',
    'CG-TAJ-50',
    'STUCK',
    daysAgo(8),
    daysAgo(1)
  );

  // 3. Tasks
  const insertTask = db.prepare(`
    INSERT INTO tasks (id, title, description, category, priority, status, created_at, due_at, reminder_mode, reminder_interval, next_reminder_at, deadline, customer_id, workflow_id, waiting_for, notes, source)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Scenario 1: Alice invoice overdue (persistent reminder)
  insertTask.run(
    'task_neha_invoice',
    'Send Alice her sample invoice',
    'Samples were delivered yesterday. Generate and email the invoice for 5 sample bars.',
    'Invoice',
    'High',
    'Pending',
    daysAgo(2),
    daysAgo(1),
    'PERSISTENT',
    6,
    hoursAgo(2), // Overdue reminder
    hoursAhead(12),
    'cust_neha',
    'wf_neha_sample',
    null,
    'Persistent reminder active every 6h until marked done.',
    'User Command'
  );

  // Scenario 2: Bob follow-up waiting
  insertTask.run(
    'task_arun_followup',
    'Follow up with Bob on wholesale pricing quote',
    'Bob has not replied to the pricing proposal sent 2 days ago.',
    'Sales',
    'Normal',
    'Waiting',
    daysAgo(2),
    hoursAgo(4),
    'FOLLOW_UP',
    48,
    hoursAgo(4),
    daysAhead(2),
    'cust_arun',
    'wf_arun_pricing',
    'Bob Patel (Customer Response)',
    'Waiting for client decision before setting up order contract.',
    'User Command'
  );

  // Scenario 3: Northside stock confirmation overdue
  insertTask.run(
    'task_northside_stock',
    'Call Northside for raw cocoa batch arrival confirmation',
    'Need batch ETA confirmation for Batch A-104 production schedule.',
    'Procurement',
    'High',
    'Pending',
    daysAgo(1),
    hoursAgo(6),
    'PERSISTENT',
    12,
    hoursAgo(6),
    hoursAhead(24),
    'cust_northside',
    'wf_northside_procurement',
    'Northside Supply (Stock ETA)',
    'Need confirmation before planning hamper packaging line on Friday.',
    'User Command'
  );

  // Scenario 4: Taj Invoice creation
  insertTask.run(
    'task_harbor_invoice',
    'Create and send Harbor 50 Hampers Corporate Invoice',
    'Delivery marked complete yesterday. Final corporate invoice needs to be dispatched.',
    'Corporate Gifting',
    'Critical',
    'Pending',
    daysAgo(1),
    daysAhead(1),
    'DEADLINE',
    24,
    hoursAhead(4),
    daysAhead(1),
    'cust_harbor',
    'wf_harbor_hampers',
    null,
    'Follow up required 3 days after invoice is sent.',
    'Workflow Auto-Recommendation'
  );

  // Scenario 5: General Task - Office rental agreement
  insertTask.run(
    'task_rental_agreement',
    'Print and review office rental agreement',
    'Print physical copy of the renewed office lease agreement for signature.',
    'Legal/Admin',
    'Normal',
    'Pending',
    hoursAgo(12),
    hoursAhead(18),
    'NORMAL',
    0,
    hoursAhead(18),
    daysAhead(2),
    null,
    null,
    null,
    'Document sent by owner on WhatsApp.',
    'User Command'
  );

  // 4. Invoices
  const insertInvoice = db.prepare(`
    INSERT INTO invoices (id, customer_id, order_ref, required, created, sent, amount, invoice_date, payment_status, due_date, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertInvoice.run(
    'inv_neha_01', 'cust_neha', 'SAMPLE-2026-089', 1, 0, 0, 1250.00, null, 'PENDING', daysAgo(1), 'Sample product invoice pending creation', daysAgo(2)
  );

  insertInvoice.run(
    'inv_harbor_01', 'cust_harbor', 'CG-TAJ-50', 1, 0, 0, 47500.00, null, 'PENDING', daysAhead(2), '50 Hampers corporate delivery invoice pending dispatch', daysAgo(1)
  );

  // 5. Activity History
  const insertActivity = db.prepare(`
    INSERT INTO activity_history (id, entity_type, entity_id, action, details, timestamp)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertActivity.run('act_01', 'WORKFLOW', 'wf_neha_sample', 'CREATED', 'Sample workflow initiated for Alice', daysAgo(3));
  insertActivity.run('act_02', 'TASK', 'task_neha_invoice', 'CREATED', 'Task created: Send Alice her sample invoice (Persistent 6h)', daysAgo(2));
  insertActivity.run('act_03', 'TASK', 'task_neha_invoice', 'REMINDER_FIRED', 'Persistent reminder fired (Unresolved)', hoursAgo(8));
  insertActivity.run('act_04', 'WORKFLOW', 'wf_harbor_hampers', 'STAGE_CHANGED', 'Stage moved to Delivery Completed', daysAgo(1));
  insertActivity.run('act_05', 'TASK', 'task_harbor_invoice', 'CREATED', 'Recommended task added: Send Harbor Corporate Invoice', daysAgo(1));
}

export default db;
