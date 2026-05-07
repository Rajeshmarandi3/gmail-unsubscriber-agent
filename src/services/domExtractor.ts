export interface ExtractedEmail {
  senderName: string;
  senderEmail: string;
  subject: string;
}

export function extractVisibleEmails(): ExtractedEmail[] {
  const emails: ExtractedEmail[] = [];
  
  // Gmail uses 'tr' elements with class 'zA' for email rows
  const rows = document.querySelectorAll('tr.zA');
  
  rows.forEach(row => {
    // Attempt to extract sender info
    // Often in spans with 'email' attribute
    const senderSpan = row.querySelector('span[email]');
    let senderName = '';
    let senderEmail = '';
    
    if (senderSpan) {
      senderName = senderSpan.getAttribute('name') || senderSpan.textContent || '';
      senderEmail = senderSpan.getAttribute('email') || '';
    } else {
      // Fallback for sender name
      const fallbackSpan = row.querySelector('span.zF') || row.querySelector('span.yP');
      if (fallbackSpan) {
        senderName = fallbackSpan.textContent || '';
      }
    }
    
    // Attempt to extract subject
    // Usually in a span with class 'bog' inside the row
    const subjectSpan = row.querySelector('span.bog');
    const subject = subjectSpan ? (subjectSpan.textContent || '') : '';
    
    if (senderName || subject) {
      emails.push({ senderName, senderEmail, subject });
    }
  });
  
  // De-duplicate based on sender email/name
  const uniqueSenders = new Map<string, ExtractedEmail>();
  emails.forEach(email => {
    const key = email.senderEmail || email.senderName;
    if (key && !uniqueSenders.has(key)) {
      uniqueSenders.set(key, email);
    }
  });
  
  return Array.from(uniqueSenders.values());
}
