import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './content.css';
import { Bot, MailX, X, Loader2, AlertCircle, Trash2, CheckCircle2 } from 'lucide-react';

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [senders, setSenders] = useState<any[]>([]);

  const handleScan = () => {
    setIsScanning(true);
    setError(null);
    setSenders([]);

    chrome.runtime.sendMessage({ action: 'scanInbox' }, (response: any) => {
      setIsScanning(false);
      if (response && response.success) {
        // Sort by score descending (highest score = worst offender = at top)
        const sorted = response.data.sort((a: any, b: any) => b.score - a.score);
        setSenders(sorted);
      } else {
        setError(response?.error || 'Unknown error occurred during scan.');
      }
    });
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#ef4444'; // Red
    if (score >= 50) return '#f59e0b'; // Amber
    return '#10b981'; // Green
  };

  if (!isOpen) {
    return (
      <button 
        className="unsub-floating-btn"
        onClick={() => setIsOpen(true)}
        title="Open Smart Unsub"
      >
        <Bot size={24} />
      </button>
    );
  }

  return (
    <div className="unsub-sidebar">
      <div className="unsub-sidebar-header">
        <h3><MailX size={18} style={{marginRight: '8px', verticalAlign: 'middle'}}/> Smart Unsub</h3>
        <button onClick={() => setIsOpen(false)} className="unsub-close-btn">
          <X size={20} />
        </button>
      </div>
      <div className="unsub-sidebar-content">
        {!senders.length && !isScanning && !error && (
          <div className="unsub-empty-state">
            <Bot size={48} color="#9aa0a6" style={{marginBottom: '16px'}}/>
            <p>Analyze your inbox to find newsletters and junk mail.</p>
            <button className="unsub-action-btn" onClick={handleScan}>
              Scan Inbox (Last 50 emails)
            </button>
          </div>
        )}

        {isScanning && (
          <div className="unsub-loading-state">
            <Loader2 className="unsub-spin" size={32} color="#1a73e8" />
            <p>Scanning inbox and AI is analyzing senders...</p>
          </div>
        )}

        {error && (
          <div className="unsub-error-state">
            <AlertCircle size={32} color="#ef4444" style={{marginBottom: '8px'}} />
            <p>{error}</p>
            <button className="unsub-action-btn" onClick={handleScan} style={{marginTop: '12px'}}>
              Retry
            </button>
          </div>
        )}

        {senders.length > 0 && !isScanning && (
          <div className="unsub-results">
            <div className="unsub-results-header">
              <span>Found {senders.length} subscriptions</span>
              <button className="unsub-text-btn" onClick={handleScan}>Rescan</button>
            </div>
            <ul className="unsub-sender-list">
              {senders.map((sender, idx) => (
                <li key={idx} className="unsub-sender-item" style={{ borderLeftColor: getScoreColor(sender.score) }}>
                  <div className="unsub-sender-info">
                    <strong>{sender.name}</strong>
                    <span className="unsub-sender-email">{sender.email}</span>
                    <span className="unsub-sender-reason">{sender.reason}</span>
                  </div>
                  <div className="unsub-sender-actions">
                    <span className="unsub-score" style={{ color: getScoreColor(sender.score) }}>
                      {sender.score}
                    </span>
                    {sender.score >= 50 ? (
                      <button className="unsub-nuke-btn" title="Unsubscribe" onClick={() => alert('Unsubscribe logic would fire here: ' + sender.unsubscribeLink)}>
                        <Trash2 size={16} />
                      </button>
                    ) : (
                      <button className="unsub-keep-btn" title="Keep">
                        <CheckCircle2 size={16} />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

// Inject the React app into the page
const init = () => {
  const container = document.createElement('div');
  container.id = 'smart-unsub-root';
  document.body.appendChild(container);
  
  const root = createRoot(container);
  root.render(<Sidebar />);
};

// Wait for the body to be ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
