# Ops Companion — AI Operational Memory & Follow-Up System

A lightweight, local-first operational memory and follow-up system built with **Node.js**, **Express**, **SQLite (`better-sqlite3`)**, **React**, and **Gemini Function Calling** (with a built-in zero-API rule-based NLP fallback).

---

## How It Works (Architecture)

```mermaid
flowchart LR
    A[Command Box / Voice Input] --> B{server/services/geminiService.js}
    B -->|GEMINI_API_KEY present| C[Gemini Tool Calling]
    B -->|Offline / No API Key| D[server/services/nlpParser.js\nRule-Based Entity & Intent Parser]
    C --> E[SQLite WAL Database\ntasks, customers, workflows, invoices, activity_history]
    D --> E
    E --> F[server/services/reminderEngine.js & workflowEngine.js\n30s Ticker + Stage Recommendations]
    F --> G[React Operational Dashboard]
```

### Core Capabilities
- **Dual AI + Offline NLP:** Uses Gemini function calling when `GEMINI_API_KEY` is provided and falls back cleanly to deterministic rule-based NLP (`server/services/nlpParser.js`) when offline.
- **Persistent Reminder Modes:** Supports `PERSISTENT` (repeats every N hours until resolved), `FOLLOW_UP` (tracks waiting-on-client blockers), `DEADLINE`, and `NORMAL`.
- **Workflow State Machines (`workflowEngine.js`):** Tracks multi-stage orders, samples, procurement, and corporate gifting workflows with automated next-action recommendations.
- **Flagship Queries:** Handles *"What am I forgetting?"*, *"What is stuck?"*, *"What do I need to do today?"*, and *"Pending invoices"*.

---

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
```

### Run Automated Tests
```bash
node tests/run-tests.js
```

---

## License
Released under the [MIT License](LICENSE).
