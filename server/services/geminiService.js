import { GoogleGenerativeAI } from '@google/generative-ai';
import db from '../db/index.js';
import { parseNaturalLanguageInput } from './nlpParser.js';
import { completeTask, snoozeTask } from './reminderEngine.js';
import { advanceWorkflowStage, createWorkflowInstance } from './workflowEngine.js';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

// Tool declaration schemas for Gemini Function Calling
const toolDeclarations = [
  {
    name: 'create_task',
    description: 'Create a operational task or follow-up reminder in Ops Companion database.',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING', description: 'Concise task title' },
        category: { type: 'STRING', description: 'Sales, Invoice, Payment, Procurement, Corporate Gifting, General' },
        priority: { type: 'STRING', description: 'Low, Normal, High, Critical' },
        due_at: { type: 'STRING', description: 'ISO date string or relative due time' },
        reminder_mode: { type: 'STRING', description: 'NORMAL, PERSISTENT, DEADLINE, FOLLOW_UP' },
        reminder_interval: { type: 'NUMBER', description: 'Hours between persistent reminders (e.g. 6)' },
        customer_name: { type: 'STRING', description: 'Associated customer or supplier name' },
        waiting_for: { type: 'STRING', description: 'Person or event being waited on (if status is Waiting)' }
      },
      required: ['title']
    }
  },
  {
    name: 'get_overdue_tasks',
    description: 'Fetch all overdue tasks requiring urgent attention.',
    parameters: { type: 'OBJECT', properties: {} }
  },
  {
    name: 'get_pending_invoices',
    description: 'Fetch all invoices that need creation, dispatch, or payment follow-up.',
    parameters: { type: 'OBJECT', properties: {} }
  },
  {
    name: 'get_waiting_tasks',
    description: 'Fetch all tasks currently blocked or waiting on customer/supplier response.',
    parameters: { type: 'OBJECT', properties: {} }
  },
  {
    name: 'what_am_i_forgetting',
    description: 'Inspect database for overdue items, ignored persistent reminders, pending invoices, and stuck workflows.',
    parameters: { type: 'OBJECT', properties: {} }
  },
  {
    name: 'complete_task_tool',
    description: 'Mark a task as explicitly completed by title or customer name.',
    parameters: {
      type: 'OBJECT',
      properties: {
        task_identifier: { type: 'STRING', description: 'Task title or customer name' }
      },
      required: ['task_identifier']
    }
  }
];

export async function processUserQuery(userInput) {
  const text = userInput.trim();

  // If no API key configured or fallback preferred, use NLP engine directly
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    console.log('[GeminiService] No API key configured. Executing Rule-Based NLP Parser.');
    return executeNlpFallback(text);
  }

  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      tools: [{ functionDeclarations: toolDeclarations }]
    });

    const chat = model.startChat();
    const systemPrompt = `You are Ops Companion, an external operational memory system for Ops Companion.
Your primary job is to record tasks, follow-ups, invoices, and workflows, and query the real application SQLite database.
DO NOT invent financial data, customer details, or dates. Rely strictly on tools or database records.
User input: "${text}"`;

    const result = await chat.sendMessage(systemPrompt);
    const call = result.response.functionCalls()?.[0];

    if (call) {
      console.log(`[GeminiService] Function Call triggered: ${call.name}`, call.args);
      const toolOutput = await handleFunctionCall(call.name, call.args);
      return {
        type: 'AI_RESPONSE',
        toolCalled: call.name,
        result: toolOutput,
        summary: formatToolSummary(call.name, toolOutput)
      };
    } else {
      const responseText = result.response.text();
      return {
        type: 'AI_TEXT',
        message: responseText
      };
    }
  } catch (err) {
    console.warn('[GeminiService] Gemini API call failed or timed out. Falling back to NLP parser:', err.message);
    return executeNlpFallback(text);
  }
}

async function handleFunctionCall(name, args) {
  switch (name) {
    case 'create_task': {
      const customer = args.customer_name ? db.prepare('SELECT id FROM customers WHERE name LIKE ?').get(`%${args.customer_name}%`) : null;
      const taskId = `task_${Date.now()}`;
      const now = new Date().toISOString();

      db.prepare(`
        INSERT INTO tasks (id, title, category, priority, status, created_at, due_at, reminder_mode, reminder_interval, next_reminder_at, customer_id, waiting_for, source)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Gemini Tool')
      `).run(
        taskId,
        args.title,
        args.category || 'General',
        args.priority || 'Normal',
        args.reminder_mode === 'FOLLOW_UP' ? 'Waiting' : 'Pending',
        now,
        args.due_at || now,
        args.reminder_mode || 'NORMAL',
        args.reminder_interval || 0,
        args.due_at || now,
        customer ? customer.id : null,
        args.waiting_for || null
      );

      return db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    }
    case 'get_overdue_tasks': {
      return db.prepare("SELECT * FROM tasks WHERE status != 'Completed' AND due_at < datetime('now')").all();
    }
    case 'get_pending_invoices': {
      return db.prepare('SELECT i.*, c.name as customer_name FROM invoices i JOIN customers c ON i.customer_id = c.id WHERE i.payment_status != "RECEIVED"').all();
    }
    case 'get_waiting_tasks': {
      return db.prepare('SELECT * FROM tasks WHERE status = "Waiting"').all();
    }
    case 'what_am_i_forgetting': {
      const overdue = db.prepare("SELECT title, priority, due_at FROM tasks WHERE status != 'Completed' AND (due_at < datetime('now') OR next_reminder_at < datetime('now'))").all();
      const stuckWf = db.prepare("SELECT title, current_stage FROM workflows WHERE status = 'STUCK'").all();
      return { overdueTasks: overdue, stuckWorkflows: stuckWf };
    }
    case 'complete_task_tool': {
      const task = db.prepare('SELECT id FROM tasks WHERE title LIKE ? OR customer_id IN (SELECT id FROM customers WHERE name LIKE ?)').get(`%${args.task_identifier}%`, `%${args.task_identifier}%`);
      if (task) {
        return completeTask(task.id);
      }
      return { error: `Task matching '${args.task_identifier}' not found.` };
    }
    default:
      return { status: 'Executed', args };
  }
}

function formatToolSummary(name, output) {
  if (name === 'create_task') return `Task created: "${output.title}" (Due: ${output.due_at ? new Date(output.due_at).toLocaleDateString() : 'Today'})`;
  if (name === 'get_overdue_tasks') return `Found ${output.length} overdue operational tasks.`;
  if (name === 'what_am_i_forgetting') return `Analyzed database: ${output.overdueTasks?.length || 0} overdue items, ${output.stuckWorkflows?.length || 0} stuck workflows.`;
  return `Processed tool: ${name}`;
}

function executeNlpFallback(text) {
  const parsed = parseNaturalLanguageInput(text);
  if (parsed.type === 'QUERY_COMMAND') {
    return handleQueryCommand(parsed.command);
  }
  return {
    type: 'PARSED_CONFIRMATION',
    parsed: parsed.parsed,
    requiresConfirmation: parsed.requiresConfirmation,
    confirmationReason: parsed.confirmationReason
  };
}

export function handleQueryCommand(command) {
  const nowIso = new Date().toISOString();

  if (command === 'FORGETTING') {
    const overdue = db.prepare(`
      SELECT t.*, c.name as customer_name
      FROM tasks t LEFT JOIN customers c ON t.customer_id = c.id
      WHERE t.status != 'Completed'
        AND (t.due_at < ? OR t.next_reminder_at < ?)
      ORDER BY t.priority DESC, t.due_at ASC
    `).all(nowIso, nowIso);

    const stuckWorkflows = db.prepare(`
      SELECT w.*, c.name as customer_name
      FROM workflows w LEFT JOIN customers c ON w.customer_id = c.id
      WHERE w.status = 'STUCK' OR w.current_stage IN ('Delivery Completed', 'Sample Sent', 'Quotation Sent')
    `).all();

    const pendingInvoices = db.prepare(`
      SELECT i.*, c.name as customer_name
      FROM invoices i JOIN customers c ON i.customer_id = c.id
      WHERE i.payment_status != 'RECEIVED' OR i.created = 0
    `).all();

    return {
      type: 'QUERY_RESULT',
      title: 'What Am I Forgetting?',
      overdueTasks: overdue,
      stuckWorkflows,
      pendingInvoices,
      count: overdue.length + stuckWorkflows.length + pendingInvoices.length
    };
  }

  if (command === 'TODAY') {
    const todayTasks = db.prepare(`
      SELECT t.*, c.name as customer_name
      FROM tasks t LEFT JOIN customers c ON t.customer_id = c.id
      WHERE t.status != 'Completed'
      ORDER BY CASE WHEN t.priority = 'Critical' THEN 1 WHEN t.priority = 'High' THEN 2 ELSE 3 END, t.due_at ASC
    `).all();

    return {
      type: 'QUERY_RESULT',
      title: "Today's Operational Action List",
      tasks: todayTasks,
      count: todayTasks.length
    };
  }

  if (command === 'STUCK') {
    const stuckWorkflows = db.prepare(`
      SELECT w.*, c.name as customer_name
      FROM workflows w LEFT JOIN customers c ON w.customer_id = c.id
      WHERE w.status = 'STUCK' OR w.current_stage IN ('Quotation Sent', 'Delivery Completed', 'Sample Sent', 'Supplier Contacted')
    `).all();

    return {
      type: 'QUERY_RESULT',
      title: 'Stuck Business Workflows',
      stuckWorkflows,
      count: stuckWorkflows.length
    };
  }

  if (command === 'PENDING_INVOICES') {
    const pendingInvoices = db.prepare(`
      SELECT i.*, c.name as customer_name
      FROM invoices i JOIN customers c ON i.customer_id = c.id
      WHERE i.payment_status != 'RECEIVED' OR i.created = 0
    `).all();

    return {
      type: 'QUERY_RESULT',
      title: 'Pending Invoices & Payment Follow-ups',
      pendingInvoices,
      count: pendingInvoices.length
    };
  }

  return { type: 'QUERY_RESULT', title: 'Query Executed', data: [] };
}
