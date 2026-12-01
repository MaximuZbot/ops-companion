import db from '../db/index.js';
import { cryptoRandomId } from '../utils/helpers.js';

export const WORKFLOW_TEMPLATES = {
  SALES_ORDER: {
    name: 'Sales / Customer Order',
    stages: ['Order Received', 'Stock Checked', 'Dispatched', 'Delivered', 'Invoice Required', 'Invoice Sent', 'Payment Received', 'Closed'],
    nextActions: {
      'Delivered': { action: 'Create Invoice', recommendedTask: 'Create and send customer invoice', category: 'Invoice' },
      'Invoice Sent': { action: 'Payment Follow-up', recommendedTask: 'Follow up for customer payment', category: 'Payment' }
    }
  },
  SAMPLE: {
    name: 'Sample Request',
    stages: ['Sample Requested', 'Sample Prepared', 'Sample Sent', 'Invoice Required', 'Payment Pending', 'Closed'],
    nextActions: {
      'Sample Sent': { action: 'Follow-up & Invoice', recommendedTask: 'Create invoice and schedule follow-up for feedback/order', category: 'Invoice' }
    }
  },
  PURCHASE: {
    name: 'Procurement / Purchase',
    stages: ['Requirement Identified', 'Supplier Contacted', 'Stock Confirmed', 'PO Issued', 'Delivery & QC', 'Stock Recorded', 'Closed'],
    nextActions: {
      'Supplier Contacted': { action: 'Confirm ETA & PO', recommendedTask: 'Follow up with supplier for delivery confirmation', category: 'Procurement' }
    }
  },
  CORPORATE_GIFTING: {
    name: 'Corporate Gifting Project',
    stages: ['Requirement', 'Proposal Approved', 'Procurement', 'Assembly & QC', 'Delivery Completed', 'Invoice Required', 'Payment Received', 'Closed'],
    nextActions: {
      'Delivery Completed': { action: 'Send Corporate Invoice', recommendedTask: 'Generate and send corporate invoice', category: 'Invoice' }
    }
  }
};

export function createWorkflowInstance({ title, type, customer_id, reference }) {
  const template = WORKFLOW_TEMPLATES[type] || WORKFLOW_TEMPLATES.SALES_ORDER;
  const id = `wf_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
  const now = new Date().toISOString();
  const stagesJson = JSON.stringify(template.stages);

  db.prepare(`
    INSERT INTO workflows (id, title, type, current_stage, stages, customer_id, reference, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
  `).run(id, title, type, template.stages[0], stagesJson, customer_id || null, reference || '', now, now);

  db.prepare(`
    INSERT INTO activity_history (id, entity_type, entity_id, action, details, timestamp)
    VALUES (?, 'WORKFLOW', ?, 'CREATED', ?, ?)
  `).run(cryptoRandomId('act'), id, `Workflow created: ${title} (${template.stages[0]})`, now);

  return db.prepare('SELECT * FROM workflows WHERE id = ?').get(id);
}

export function advanceWorkflowStage(workflowId, targetStage) {
  const wf = db.prepare('SELECT * FROM workflows WHERE id = ?').get(workflowId);
  if (!wf) throw new Error('Workflow not found');

  const stages = JSON.parse(wf.stages);
  if (!stages.includes(targetStage)) {
    throw new Error(`Invalid stage ${targetStage} for workflow type ${wf.type}`);
  }

  const now = new Date().toISOString();
  const isFinal = targetStage === 'Closed' || targetStage === stages[stages.length - 1];
  const newStatus = isFinal ? 'COMPLETED' : wf.status;

  db.prepare(`
    UPDATE workflows
    SET current_stage = ?, status = ?, updated_at = ?
    WHERE id = ?
  `).run(targetStage, newStatus, now, workflowId);

  // Log activity
  db.prepare(`
    INSERT INTO activity_history (id, entity_type, entity_id, action, details, timestamp)
    VALUES (?, 'WORKFLOW', ?, 'STAGE_CHANGED', ?, ?)
  `).run(cryptoRandomId('act'), workflowId, `Moved stage to '${targetStage}'`, now);

  // Check recommended next actions
  const template = WORKFLOW_TEMPLATES[wf.type];
  const recommendation = template?.nextActions?.[targetStage];

  return {
    workflow: db.prepare('SELECT * FROM workflows WHERE id = ?').get(workflowId),
    recommendation: recommendation ? {
      workflowId,
      customerId: wf.customer_id,
      stage: targetStage,
      suggestedTask: recommendation.recommendedTask,
      category: recommendation.category
    } : null
  };
}
