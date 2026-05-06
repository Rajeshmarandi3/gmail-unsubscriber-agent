import { getAuthToken, fetchRecentEmails, parseAndGroupEmails } from './services/gmail';
import { scoreSenders } from './services/ai';

chrome.runtime.onInstalled.addListener(() => {
  console.log("Smart Gmail Unsubscriber installed!");
});

chrome.runtime.onMessage.addListener((request: any, sender: any, sendResponse: any) => {
  if (request.action === 'scanInbox') {
    handleScan()
      .then(data => sendResponse({ success: true, data }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Indicates asynchronous response
  }
});

async function handleScan() {
  console.log("Starting inbox scan...");
  
  // 1. Get auth token
  const token = await getAuthToken();
  console.log("Got auth token");

  // 2. Fetch emails
  const rawMessages = await fetchRecentEmails(token, 50); // Fetch last 50 for quick test
  console.log("Fetched raw messages", rawMessages.length);

  // 3. Group and extract senders with unsubscribe links
  const senders = parseAndGroupEmails(rawMessages);
  
  // Filter for potential newsletters (ones with unsubscribe links or high counts)
  // For now, we'll just keep ones with unsubscribe links
  const newsletters = senders.filter(s => s.unsubscribeLink);
  console.log("Found newsletters:", newsletters.length);

  // 4. Get Gemini API Key
  const { geminiApiKey } = (await chrome.storage.local.get(['geminiApiKey'])) as any;
  
  if (!geminiApiKey) {
    throw new Error("Gemini API key is not configured. Please set it in the extension options.");
  }

  // 5. Score senders
  console.log("Scoring senders...");
  const scoredSenders = await scoreSenders(geminiApiKey, newsletters);
  console.log("Scoring complete:", scoredSenders);

  return scoredSenders;
}
