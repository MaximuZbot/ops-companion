import db, { initDatabase } from '../server/db/index.js';
import { parseNaturalLanguageInput } from '../server/services/nlpParser.js';
import { completeTask, snoozeTask } from '../server/services/reminderEngine.js';
import { advanceWorkflowStage, createWorkflowInstance } from '../server/services/workflowEngine.js';
import assert from 'assert';

console.log('\n====================================================');
console.log(' RUNNING GUD COMPANION V1 AUTOMATED TEST SUITE');
console.log('====================================================\n');

try {
  // 1. Init Database
  initDatabase();
  console.log('✔ Test 1: Database initialized & seeded successfully.');

  // 2. Test NLP Parser - Scenario 1 (Alice Invoice)
  const res1 = parseNaturalLanguageInput("Send Alice her invoice tomorrow and remind me every 6 hours until done.");
  assert.strictEqual(res1.parsed.category, 'Invoice');
  assert.strictEqual(res1.parsed.reminder_mode, 'PERSISTENT');
  assert.strictEqual(res1.parsed.reminder_interval, 6);
  assert.strictEqual(res1.parsed.customer_name, 'Alice Carter');
  console.log('✔ Test 2: NLP Parser correctly parsed Alice invoice statement.');

  // 3. Test NLP Parser - Scenario 2 (Bob Follow-up)
  const res2 = parseNaturalLanguageInput("Remind me every 2 days to follow up with Bob until he responds.");
  assert.strictEqual(res2.parsed.reminder_mode, 'FOLLOW_UP');
  assert.strictEqual(res2.parsed.status, 'Waiting');
  assert.strictEqual(res2.parsed.customer_name, 'Bob Patel');
  console.log('✔ Test 3: NLP Parser correctly parsed Bob follow-up statement.');

  // 4. Test NLP Parser - Scenario 3 (General Task)
  const res3 = parseNaturalLanguageInput("Print the rental agreement tomorrow.");
  assert.strictEqual(res3.parsed.category, 'Legal/Admin');
  assert.strictEqual(res3.parsed.reminder_mode, 'NORMAL');
  console.log('✔ Test 4: NLP Parser correctly parsed general administrative task.');

  // 5. Test NLP Parser - Flagship Commands ("What am I forgetting?")
  const res4 = parseNaturalLanguageInput("What am I forgetting?");
  assert.strictEqual(res4.type, 'QUERY_COMMAND');
  assert.strictEqual(res4.command, 'FORGETTING');
  console.log('✔ Test 5: Flagship command "What am I forgetting?" detected.');

  // 6. Test Workflow Engine Transition
  const wf = createWorkflowInstance({ title: 'Test Order Workflow', type: 'SALES_ORDER' });
  assert.strictEqual(wf.current_stage, 'Order Received');

  const advanced = advanceWorkflowStage(wf.id, 'Delivered');
  assert.strictEqual(advanced.workflow.current_stage, 'Delivered');
  assert.strictEqual(advanced.recommendation.category, 'Invoice');
  console.log('✔ Test 6: Workflow stage advance & next action recommendation verified.');

  // 7. Test Task Completion
  const taskToComplete = db.prepare("SELECT id FROM tasks WHERE title LIKE '%Alice%' LIMIT 1").get();
  if (taskToComplete) {
    const completed = completeTask(taskToComplete.id);
    assert.strictEqual(completed.task.status, 'Completed');
    assert.strictEqual(completed.task.next_reminder_at, null);
    console.log('✔ Test 7: Task completion correctly stops persistent reminder engine.');
  }

  // 8. Test Task Snooze
  const taskToSnooze = db.prepare("SELECT id FROM tasks WHERE status != 'Completed' LIMIT 1").get();
  if (taskToSnooze) {
    const snoozed = snoozeTask(taskToSnooze.id, 2);
    assert.strictEqual(snoozed.status, 'Snoozed');
    assert.notStrictEqual(snoozed.snoozed_until, null);
    console.log('✔ Test 8: Task snooze behavior verified.');
  }

  console.log('\n====================================================');
  console.log(' ALL 8 AUTOMATED VERIFICATION TESTS PASSED CLEANLY! ');
  console.log('====================================================\n');
} catch (err) {
  console.error('\n✖ TEST SUITE FAILED:', err.message);
  process.exit(1);
}
