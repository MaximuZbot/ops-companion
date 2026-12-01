import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import CommandBox from './components/CommandBox';
import Dashboard from './components/Dashboard';
import CustomerCRM from './components/CustomerCRM';
import ActivityLogModal from './components/ActivityLogModal';
import SearchModal from './components/SearchModal';
import QuickTaskModal from './components/QuickTaskModal';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#120e0c] text-amber-200 flex flex-col items-center justify-center p-6 text-center">
          <div className="glass-panel p-6 max-w-md border-amber-600">
            <h2 className="text-xl font-bold text-rose-400 mb-2">Ops Companion Error Recovery</h2>
            <p className="text-xs text-[var(--text-secondary)] mb-4">{this.state.error?.toString()}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-[var(--accent-gold)] text-[#120e0c] font-bold text-xs rounded-xl hover:brightness-110"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function AppWrapper() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}

function App() {
  const [tasks, setTasks] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);

  const [activeTab, setActiveTab] = useState('OVERDUE');
  const [isProcessing, setIsProcessing] = useState(false);

  // Modals
  const [showSearch, setShowSearch] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);

  // Fetch live state
  const fetchData = async () => {
    try {
      const [tRes, wRes, cRes, iRes, aRes] = await Promise.all([
        fetch('/api/tasks'),
        fetch('/api/workflows'),
        fetch('/api/customers'),
        fetch('/api/invoices'),
        fetch('/api/activity')
      ]);

      const [tData, wData, cData, iData, aData] = await Promise.all([
        tRes.json(),
        wRes.json(),
        cRes.json(),
        iRes.json(),
        aRes.json()
      ]);

      setTasks(Array.isArray(tData) ? tData : []);
      setWorkflows(Array.isArray(wData) ? wData : []);
      setCustomers(Array.isArray(cData) ? cData : []);
      setInvoices(Array.isArray(iData) ? iData : []);
      setActivityLogs(Array.isArray(aData) ? aData : []);
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000); // 10s live sync
    return () => clearInterval(interval);
  }, []);

  // Natural Language Command Handler
  const handleParseCommand = async (inputText) => {
    setIsProcessing(true);
    try {
      const res = await fetch('/api/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: inputText })
      });
      const data = await res.json();
      return data;
    } catch (err) {
      console.error('Parse error:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  // Confirm Parsed Task
  const handleConfirmTask = async (parsedData) => {
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsedData)
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Task Actions
  const handleCompleteTask = async (taskId) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/complete`, { method: 'PATCH' });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSnoozeTask = async (taskId, hours) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/snooze`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ durationHours: hours })
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Workflow Actions
  const handleAdvanceWorkflowStage = async (workflowId, targetStage) => {
    try {
      const res = await fetch(`/api/workflows/${workflowId}/stage`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetStage })
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen pb-16">
      <Navbar
        unfinishedCount={tasks.filter(t => t.status !== 'Completed').length}
        onOpenSearch={() => setShowSearch(true)}
        onOpenActivity={() => setShowActivity(true)}
        onOpenQuickAdd={() => setShowQuickAdd(true)}
      />

      <main className="max-w-5xl mx-auto px-4 pt-6">
        {/* Command Box Section */}
        <CommandBox
          onParseCommand={handleParseCommand}
          onConfirmTask={handleConfirmTask}
          isProcessing={isProcessing}
        />

        {/* Operational Command Dashboard */}
        <Dashboard
          tasks={tasks}
          workflows={workflows}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onCompleteTask={handleCompleteTask}
          onSnoozeTask={handleSnoozeTask}
          onAdvanceWorkflowStage={handleAdvanceWorkflowStage}
        />

        {/* Customer & Supplier CRM Module */}
        <CustomerCRM
          customers={customers}
          tasks={tasks}
          workflows={workflows}
          invoices={invoices}
          onQuickTaskForCustomer={(cust) => setShowQuickAdd(true)}
        />
      </main>

      {/* Modals */}
      {showActivity && (
        <ActivityLogModal logs={activityLogs} onClose={() => setShowActivity(false)} />
      )}
      {showSearch && (
        <SearchModal onClose={() => setShowSearch(false)} />
      )}
      {showQuickAdd && (
        <QuickTaskModal
          customers={customers}
          workflows={workflows}
          onClose={() => setShowQuickAdd(false)}
          onAddTask={handleConfirmTask}
        />
      )}
    </div>
  );
}
