chrome.runtime.onInstalled.addListener(() => {
  console.log("Smart Gmail Unsubscriber (Local) installed!");
});

chrome.runtime.onMessage.addListener((request: any, sender: any, sendResponse: any) => {
  if (request.action === 'analyzeEmails') {
    handleAnalyze(request.data)
      .then(data => sendResponse({ success: true, data }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Indicates asynchronous response
  }
});

async function handleAnalyze(emails: any[]) {
  console.log(`Forwarding ${emails.length} emails to local backend...`);
  
  try {
    const response = await fetch('http://localhost:3000/api/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ emails })
    });
    
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Backend error (${response.status}): ${errText}`);
    }
    
    const data = await response.json();
    return data;
  } catch (err: any) {
    console.error("Failed to connect to local backend:", err);
    throw new Error("Could not reach local backend at http://localhost:3000/api/analyze. Is the server running?");
  }
}
