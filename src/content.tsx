import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './content.css';
import { Bot, MailX, X, Loader2, AlertCircle, Trash2, CheckCircle2 } from 'lucide-react';
import { extractVisibleEmails } from './services/domExtractor';

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [senders, setSenders] = useState<any[]>([]);

  const handleScan = () => {
    setIsScanning(true);
    setError(null);
    setSenders([]);

    // 1. Extract DOM elements directly
    const extractedEmails = extractVisibleEmails();
    
    if (extractedEmails.length === 0) {
      setError("No emails found on the page. Please ensure you are viewing your inbox.");
      setIsScanning(false);
      return;
    }

    // 2. Send to background script which will call our local backend
    chrome.runtime.sendMessage({ action: 'analyzeEmails', data: extractedEmails }, (response: any) => {
      setIsScanning(false);
      if (chrome.runtime.lastError) {
        setError("Extension error: " + chrome.runtime.lastError.message);
        return;
      }
      
      if (response && response.success) {
        // Sort by score descending
        const sorted = response.data.sort((a: any, b: any) => b.score - a.score);
        setSenders(sorted);
      } else {
        setError(response?.error || 'Unknown error occurred during backend analysis. Is the local server running?');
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
        title="Open Smart Unsub (Local)"
      >
        <Bot size={24} />
      </button>
    );
  }

  return (
    <div className="unsub-sidebar">
      <div className="unsub-sidebar-header">
        <h3><MailX size={18} style={{marginRight: '8px', verticalAlign: 'middle'}}/> Local Smart Unsub</h3>
        <button onClick={() => setIsOpen(false)} className="unsub-close-btn">
          <X size={20} />
        </button>
      </div>
      <div className="unsub-sidebar-content">
        {!senders.length && !isScanning && !error && (
          <div className="unsub-empty-state">
            <Bot size={48} color="#9aa0a6" style={{marginBottom: '16px'}}/>
            <p>Analyze visible inbox items to find newsletters.</p>
            <button className="unsub-action-btn" onClick={handleScan}>
              Scan Visible Emails
            </button>
          </div>
        )}

        {isScanning && (
          <div className="unsub-loading-state">
            <Loader2 className="unsub-spin" size={32} color="#1a73e8" />
            <p>Extracting DOM and running local AI analysis...</p>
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
              <span>Analyzed {senders.length} senders</span>
              <button className="unsub-text-btn" onClick={handleScan}>Rescan</button>
            </div>
            <ul className="unsub-sender-list">
              {senders.map((sender, idx) => (
                <li key={idx} className="unsub-sender-item" style={{ borderLeftColor: getScoreColor(sender.score) }}>
                  <div className="unsub-sender-info">
                    <strong>{sender.name || sender.email}</strong>
                    <span className="unsub-sender-email">{sender.email}</span>
                    <span className="unsub-sender-reason">{sender.reason}</span>
                  </div>
                  <div className="unsub-sender-actions">
                    <span className="unsub-score" style={{ color: getScoreColor(sender.score) }}>
                      {sender.score}
                    </span>
                    {sender.score >= 50 ? (
                      <button className="unsub-nuke-btn" title="Unsubscribe (Mock)">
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
  if (document.getElementById('smart-unsub-root')) return;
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
