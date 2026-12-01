import db from '../db/index.js';

export function parseNaturalLanguageInput(input) {
  if (!input || typeof input !== 'string') {
    throw new Error('Input text is required');
  }

  const text = input.trim();
  const lower = text.toLowerCase();

  // 1. Check for special query commands first
  if (lower.includes('what am i forgetting') || lower.includes('forgetting')) {
    return { type: 'QUERY_COMMAND', command: 'FORGETTING', raw: text };
  }
  if (lower.includes('what do i need to do today') || lower.includes('due today') || lower.includes('today\'s tasks')) {
    return { type: 'QUERY_COMMAND', command: 'TODAY', raw: text };
  }
  if (lower.includes('what is stuck') || lower.includes('what\'s stuck')) {
    return { type: 'QUERY_COMMAND', command: 'STUCK', raw: text };
  }
  if (lower.includes('pending invoices') || lower.includes('unpaid invoices') || lower.includes('what invoices are still pending')) {
    return { type: 'QUERY_COMMAND', command: 'PENDING_INVOICES', raw: text };
  }

  // 2. Identify entities: Customer, Supplier, Priority, Category, Dates, Reminders
  const customers = db.prepare('SELECT id, name, company FROM customers').all();
  let matchedCustomer = null;
  for (const c of customers) {
    const firstName = c.name.split(' ')[0].toLowerCase();
    if (lower.includes(c.name.toLowerCase()) || lower.includes(firstName) || (c.company && lower.includes(c.company.toLowerCase()))) {
      matchedCustomer = c;
      break;
    }
  }

  // Categories inference
  let category = 'General';
  if (lower.includes('invoice') || lower.includes('bill') || lower.includes('invoice her') || lower.includes('invoice him')) {
    category = 'Invoice';
  } else if (lower.includes('payment') || lower.includes('paid') || lower.includes('remind to pay')) {
    category = 'Payment';
  } else if (lower.includes('sample') || lower.includes('samples')) {
    category = 'Sales';
  } else if (lower.includes('stock') || lower.includes('northside') || lower.includes('procurement') || lower.includes('po') || lower.includes('supplier')) {
    category = 'Procurement';
  } else if (lower.includes('hamper') || lower.includes('gifting') || lower.includes('harbor')) {
    category = 'Corporate Gifting';
  } else if (lower.includes('agreement') || lower.includes('lease') || lower.includes('legal') || lower.includes('print')) {
    category = 'Legal/Admin';
  }

  // Priority inference
  let priority = 'Normal';
  if (lower.includes('urgent') || lower.includes('asap') || lower.includes('immediately') || lower.includes('critical')) {
    priority = 'Critical';
  } else if (lower.includes('high priority') || lower.includes('important') || lower.includes('every 6 hours') || lower.includes('every 2 hours')) {
    priority = 'High';
  }

  // Reminder mode & interval inference
  let reminderMode = 'NORMAL';
  let reminderInterval = 0;
  let waitingFor = null;

  if (lower.includes('until done') || lower.includes('keep reminding') || lower.includes('persist') || lower.includes('every 6 hours') || lower.includes('every six hours')) {
    reminderMode = 'PERSISTENT';
    reminderInterval = extractHours(lower) || 6;
  } else if (lower.includes('until he responds') || lower.includes('until she responds') || lower.includes('until reply') || lower.includes('follow up')) {
    reminderMode = 'FOLLOW_UP';
    reminderInterval = extractHours(lower) || 48; // default 2 days
    waitingFor = matchedCustomer ? `${matchedCustomer.name} (Response)` : 'Response';
  } else if (lower.includes('deadline') || lower.includes('before')) {
    reminderMode = 'DEADLINE';
  }

  // Due Date inference
  const dueAt = extractDueDate(lower);

  // Workflow detection
  let workflowType = null;
  if (category === 'Invoice' || lower.includes('delivered') || lower.includes('order')) {
    workflowType = 'SALES_ORDER';
  } else if (category === 'Sales' || lower.includes('sample')) {
    workflowType = 'SAMPLE';
  } else if (category === 'Procurement') {
    workflowType = 'PURCHASE';
  } else if (category === 'Corporate Gifting') {
    workflowType = 'CORPORATE_GIFTING';
  }

  // Format a clean, human-readable Title
  let title = text;
  // Clean command prefixes if present
  title = title.replace(/^(remind me to|i need to|please|can you)\s+/i, '');
  title = title.charAt(0).toUpperCase() + title.slice(1);

  // High Impact / Ambiguity safety check
  const isAmbiguousOrHighImpact = checkAmbiguity({ lower, matchedCustomer, text });

  return {
    type: 'TASK_PARSED',
    raw: text,
    parsed: {
      title,
      description: text,
      category,
      priority,
      status: reminderMode === 'FOLLOW_UP' ? 'Waiting' : 'Pending',
      due_at: dueAt,
      reminder_mode: reminderMode,
      reminder_interval: reminderInterval,
      next_reminder_at: dueAt || new Date().toISOString(),
      customer_id: matchedCustomer ? matchedCustomer.id : null,
      customer_name: matchedCustomer ? matchedCustomer.name : null,
      waiting_for: waitingFor,
      workflow_type: workflowType,
      source: 'Natural Language Parser'
    },
    requiresConfirmation: isAmbiguousOrHighImpact.requiresConfirmation,
    confirmationReason: isAmbiguousOrHighImpact.reason
  };
}

function extractHours(text) {
  if (text.includes('every 6 hours') || text.includes('every six hours')) return 6;
  if (text.includes('every 2 hours') || text.includes('every two hours')) return 2;
  if (text.includes('every hour') || text.includes('every 1 hour')) return 1;
  if (text.includes('every 12 hours') || text.includes('every twelve hours')) return 12;
  if (text.includes('every 2 days') || text.includes('every two days')) return 48;
  if (text.includes('every day') || text.includes('daily')) return 24;
  return 6;
}

function extractDueDate(text) {
  const now = new Date();
  if (text.includes('tomorrow')) {
    const d = new Date(now.getTime() + 24 * 3600 * 1000);
    d.setHours(10, 0, 0, 0);
    return d.toISOString();
  }
  if (text.includes('today')) {
    const d = new Date(now.getTime() + 4 * 3600 * 1000);
    return d.toISOString();
  }
  if (text.includes('friday')) {
    const d = new Date();
    const day = d.getDay();
    const diff = (5 - day + 7) % 7 || 7;
    d.setDate(d.getDate() + diff);
    d.setHours(10, 0, 0, 0);
    return d.toISOString();
  }
  if (text.includes('in 2 days') || text.includes('in two days') || text.includes('two days after')) {
    const d = new Date(now.getTime() + 48 * 3600 * 1000);
    return d.toISOString();
  }
  if (text.includes('in four days') || text.includes('in 4 days')) {
    const d = new Date(now.getTime() + 96 * 3600 * 1000);
    return d.toISOString();
  }
  if (text.includes('in 6 hours') || text.includes('in six hours')) {
    const d = new Date(now.getTime() + 6 * 3600 * 1000);
    return d.toISOString();
  }
  // Default to tomorrow 10 AM if no explicit date mentioned but reminder requested
  const defaultDate = new Date(now.getTime() + 24 * 3600 * 1000);
  defaultDate.setHours(10, 0, 0, 0);
  return defaultDate.toISOString();
}

function checkAmbiguity({ lower, matchedCustomer, text }) {
  if (lower.startsWith('mark ') && lower.includes(' paid')) {
    return {
      requiresConfirmation: true,
      reason: `Marking financial payment as received requires explicit confirmation. Please confirm marking ${matchedCustomer ? matchedCustomer.name : 'client'} as paid.`
    };
  }
  if (lower.startsWith('delete ') || lower.startsWith('cancel project')) {
    return {
      requiresConfirmation: true,
      reason: 'Deleting records or cancelling active workflows requires explicit confirmation.'
    };
  }
  return { requiresConfirmation: false, reason: null };
}
