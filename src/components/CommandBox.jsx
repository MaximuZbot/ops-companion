import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Send, Sparkles, Check, X, AlertTriangle, HelpCircle } from 'lucide-react';

export default function CommandBox({ onParseCommand, onConfirmTask, isProcessing }) {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [parsedCard, setParsedCard] = useState(null);
  const [queryResult, setQueryResult] = useState(null);
  const [recognition, setRecognition] = useState(null);

  // Initialize Web Speech API for voice recognition if available
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map(r => r[0].transcript)
          .join('');
        setInput(transcript);
      };

      rec.onerror = (err) => {
        console.error('Speech recognition error:', err);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      setRecognition(rec);
    }
  }, []);

  const toggleVoice = () => {
    if (!recognition) {
      alert('Speech recognition is not supported in this browser environment. Please type your command.');
      return;
    }

    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      setInput('');
      recognition.start();
      setIsListening(true);
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!input.trim() || isProcessing) return;

    setParsedCard(null);
    setQueryResult(null);

    const result = await onParseCommand(input);

    if (result) {
      if (result.type === 'PARSED_CONFIRMATION') {
        setParsedCard(result);
      } else if (result.type === 'QUERY_RESULT') {
        setQueryResult(result);
      } else if (result.type === 'AI_RESPONSE' || result.type === 'AI_TEXT') {
        // Direct tool result or text response
        setInput('');
      }
    }
  };

  const handleQuickPill = (text) => {
    setInput(text);
    onParseCommand(text).then(res => {
      if (res?.type === 'QUERY_RESULT') setQueryResult(res);
      if (res?.type === 'PARSED_CONFIRMATION') setParsedCard(res);
    });
  };

  const confirmAction = () => {
    if (parsedCard?.parsed) {
      onConfirmTask(parsedCard.parsed);
      setParsedCard(null);
      setInput('');
    }
  };

  return (
    <div className="glass-panel p-4 sm:p-6 mb-6 glow-gold">
      <div className="flex items-center justify-between mb-3">
        <label className="font-extrabold text-sm uppercase tracking-wider text-[var(--accent-gold)] flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          What Do You Need To Do?
        </label>
        <span className="text-xs text-[var(--text-muted)]">Voice & Natural Language Interface</span>
      </div>

      {/* Input Box Form */}
      <form onSubmit={handleSubmit} className="relative flex items-center gap-2">
        <div className="relative flex-1">
          <textarea
            rows="2"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder='Try: "Send Alice her invoice tomorrow", "Remind me every 6 hours to call Bob until he responds", or "What am I forgetting?"'
            className="w-full bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder-[var(--text-muted)] text-sm rounded-xl p-3.5 pr-12 border border-[var(--border-color)] focus:border-[var(--accent-gold)] focus:outline-none resize-none transition"
          />
          
          <button
            type="button"
            onClick={toggleVoice}
            className={`absolute right-3 top-3.5 p-2 rounded-lg transition ${
              isListening
                ? 'bg-red-600 text-white recording-pulse'
                : 'text-[var(--text-muted)] hover:text-white hover:bg-[var(--bg-surface-elevated)]'
            }`}
            title={isListening ? 'Stop Listening' : 'Speak Command'}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        </div>

        <button
          type="submit"
          disabled={!input.trim() || isProcessing}
          className="h-full px-5 py-3.5 bg-gradient-to-r from-[var(--accent-gold)] to-[var(--accent-amber)] text-[var(--bg-primary)] font-bold rounded-xl flex items-center justify-center gap-1.5 hover:brightness-110 active:scale-95 disabled:opacity-50 transition shadow-md"
        >
          <Send className="w-4 h-4 stroke-[2.5]" />
          <span className="hidden sm:inline">Submit</span>
        </button>
      </form>

      {/* Quick Command Pills */}
      <div className="flex flex-wrap gap-2 mt-3.5">
        <button
          onClick={() => handleQuickPill('What am I forgetting?')}
          className="text-xs bg-[var(--bg-surface-elevated)] hover:bg-[var(--border-highlight)] text-[var(--accent-gold)] border border-[var(--accent-gold)]/30 font-semibold px-3 py-1.5 rounded-lg transition"
        >
          🔍 What am I forgetting?
        </button>
        <button
          onClick={() => handleQuickPill('What do I need to do today?')}
          className="text-xs bg-[var(--bg-surface-elevated)] hover:bg-[var(--border-highlight)] text-amber-300 border border-amber-500/30 font-semibold px-3 py-1.5 rounded-lg transition"
        >
          📅 Due Today
        </button>
        <button
          onClick={() => handleQuickPill('What is stuck?')}
          className="text-xs bg-[var(--bg-surface-elevated)] hover:bg-[var(--border-highlight)] text-rose-300 border border-rose-500/30 font-semibold px-3 py-1.5 rounded-lg transition"
        >
          🛑 What's Stuck?
        </button>
        <button
          onClick={() => handleQuickPill('What invoices are still pending?')}
          className="text-xs bg-[var(--bg-surface-elevated)] hover:bg-[var(--border-highlight)] text-sky-300 border border-sky-500/30 font-semibold px-3 py-1.5 rounded-lg transition"
        >
          🧾 Pending Invoices
        </button>
      </div>

      {/* Confirmation Card Overlay */}
      {parsedCard && (
        <div className="mt-4 p-4 rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--accent-gold)]/40 animate-fadeIn">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-bold text-sm text-[var(--accent-gold)] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> Parsed Command Confirmation
            </h4>
            <button onClick={() => setParsedCard(null)} className="text-[var(--text-muted)] hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs mb-3 bg-[var(--bg-surface)] p-3 rounded-lg border border-[var(--border-color)]">
            <div>
              <span className="text-[var(--text-muted)] block">Task Title:</span>
              <span className="font-semibold text-[var(--text-primary)]">{parsedCard.parsed.title}</span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] block">Category:</span>
              <span className="font-semibold text-[var(--accent-gold)]">{parsedCard.parsed.category}</span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] block">Reminder Mode:</span>
              <span className="font-semibold text-amber-400">
                {parsedCard.parsed.reminder_mode} {parsedCard.parsed.reminder_interval > 0 ? `(${parsedCard.parsed.reminder_interval}h)` : ''}
              </span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] block">Customer:</span>
              <span className="font-semibold text-sky-300">{parsedCard.parsed.customer_name || 'None'}</span>
            </div>
          </div>

          {parsedCard.requiresConfirmation && (
            <div className="mb-3 p-2.5 rounded-lg bg-amber-900/30 border border-amber-600/50 text-amber-200 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
              <div>
                <strong className="block font-bold">Confirmation Required:</strong>
                {parsedCard.confirmationReason}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => setParsedCard(null)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-white"
            >
              Cancel
            </button>
            <button
              onClick={confirmAction}
              className="px-4 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent-emerald)] text-white hover:brightness-110 flex items-center gap-1 shadow"
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" />
              Confirm & Add Task
            </button>
          </div>
        </div>
      )}

      {/* Query Result Overlay */}
      {queryResult && (
        <div className="mt-4 p-4 rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-color)] animate-fadeIn">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-bold text-sm text-[var(--accent-gold)] flex items-center gap-2">
              <span>📋</span> {queryResult.title}
            </h4>
            <button onClick={() => setQueryResult(null)} className="text-[var(--text-muted)] hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          {queryResult.count === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-2">No pending items found for this query!</p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {queryResult.overdueTasks?.map((t, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-rose-900/40 text-xs flex items-center justify-between">
                  <div>
                    <span className="font-bold text-rose-300 block">{t.title}</span>
                    <span className="text-[var(--text-muted)]">Customer: {t.customer_name || 'N/A'} • Due: {new Date(t.due_at).toLocaleDateString()}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-900/60 text-rose-200 border border-rose-700/50 uppercase">
                    Overdue
                  </span>
                </div>
              ))}

              {queryResult.stuckWorkflows?.map((w, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-amber-900/40 text-xs flex items-center justify-between">
                  <div>
                    <span className="font-bold text-amber-300 block">{w.title}</span>
                    <span className="text-[var(--text-muted)]">Stage: {w.current_stage} • Customer: {w.customer_name || 'N/A'}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-900/60 text-amber-200 border border-amber-700/50 uppercase">
                    Stuck
                  </span>
                </div>
              ))}

              {queryResult.pendingInvoices?.map((inv, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-sky-900/40 text-xs flex items-center justify-between">
                  <div>
                    <span className="font-bold text-sky-300 block">Invoice for {inv.customer_name} (₹{inv.amount})</span>
                    <span className="text-[var(--text-muted)]">Ref: {inv.order_ref} • Status: {inv.payment_status}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-900/60 text-sky-200 border border-sky-700/50 uppercase">
                    Pending Payment
                  </span>
                </div>
              ))}

              {queryResult.tasks?.map((t, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] text-xs flex items-center justify-between">
                  <div>
                    <span className="font-bold text-[var(--text-primary)] block">{t.title}</span>
                    <span className="text-[var(--text-muted)]">Category: {t.category} • Priority: {t.priority}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]">
                    {t.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
