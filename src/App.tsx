import { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [apiKey, setApiKey] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    // Load the saved key when the component mounts
    chrome.storage.local.get(['geminiApiKey'], (result: any) => {
      if (result.geminiApiKey) {
        setApiKey(result.geminiApiKey);
      }
    });
  }, []);

  const saveOptions = () => {
    chrome.storage.local.set({ geminiApiKey: apiKey }, () => {
      setStatus('Options saved.');
      setTimeout(() => setStatus(''), 2000);
    });
  };

  return (
    <div style={{ padding: '20px', maxWidth: '400px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <h2>Smart Gmail Unsubscriber Settings</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <label htmlFor="apiKey" style={{ fontWeight: 'bold' }}>Gemini API Key</label>
        <p style={{ margin: 0, fontSize: '0.9em', color: '#666' }}>
          This key is stored locally in your browser and is used to score senders.
        </p>
        <input
          type="password"
          id="apiKey"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="AIzaSy..."
          style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
        />
        <button 
          onClick={saveOptions}
          style={{
            padding: '10px',
            backgroundColor: '#1a73e8',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          Save
        </button>
        {status && <div style={{ color: 'green', marginTop: '10px' }}>{status}</div>}
      </div>
    </div>
  );
}

export default App;
