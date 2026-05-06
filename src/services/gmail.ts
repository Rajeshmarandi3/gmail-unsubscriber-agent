// Service to interact with Gmail API

/**
 * Gets an OAuth2 token for the Gmail API using Chrome Identity.
 */
export const getAuthToken = (): Promise<string> => {
  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive: true }, (token: any) => {
      if (chrome.runtime.lastError || !token) {
        console.error("Auth error:", chrome.runtime.lastError);
        reject(chrome.runtime.lastError);
      } else {
        resolve(token);
      }
    });
  });
};

/**
 * Fetches recent messages from Gmail.
 */
export const fetchRecentEmails = async (token: string, maxResults = 50) => {
  try {
    // 1. Get message IDs
    const listRes = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}&q=in:inbox`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    const listData = await listRes.json();
    
    if (!listData.messages) return [];

    // 2. Fetch metadata for each message
    const messagePromises = listData.messages.map(async (msg: any) => {
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=List-Unsubscribe`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      return msgRes.json();
    });

    const messages = await Promise.all(messagePromises);
    return messages;
  } catch (error) {
    console.error("Error fetching emails:", error);
    throw error;
  }
};

/**
 * Parses the raw Gmail API messages into a clean, grouped format.
 */
export const parseAndGroupEmails = (rawMessages: any[]) => {
  const senders = new Map<string, any>();

  rawMessages.forEach((msg) => {
    if (!msg.payload || !msg.payload.headers) return;

    let from = '';
    let subject = '';
    let listUnsubscribe = '';

    msg.payload.headers.forEach((header: any) => {
      if (header.name.toLowerCase() === 'from') from = header.value;
      if (header.name.toLowerCase() === 'subject') subject = header.value;
      if (header.name.toLowerCase() === 'list-unsubscribe') listUnsubscribe = header.value;
    });

    // Clean up 'from' to just get the email address if possible
    const emailMatch = from.match(/<(.+)>/);
    const senderEmail = emailMatch ? emailMatch[1] : from;
    const senderName = from.split('<')[0].trim() || senderEmail;

    if (!senders.has(senderEmail)) {
      senders.set(senderEmail, {
        email: senderEmail,
        name: senderName,
        count: 1,
        unsubscribeLink: listUnsubscribe,
        subjects: [subject]
      });
    } else {
      const existing = senders.get(senderEmail);
      existing.count += 1;
      if (existing.subjects.length < 5) { // Keep up to 5 subjects for context
        existing.subjects.push(subject);
      }
      if (!existing.unsubscribeLink && listUnsubscribe) {
        existing.unsubscribeLink = listUnsubscribe;
      }
    }
  });

  return Array.from(senders.values());
};
