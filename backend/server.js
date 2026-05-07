const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Gemini
let genAI = null;
if (process.env.GEMINI_API_KEY) {
  genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
}

app.post('/api/analyze', async (req, res) => {
  try {
    if (!genAI) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured on the backend." });
    }

    const { emails } = req.body;
    
    if (!emails || !Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({ error: "Invalid input: expected an array of emails." });
    }

    // Limit input size
    const limitedEmails = emails.slice(0, 50);

    const prompt = `
You are an AI assistant designed to help users identify newsletters, promotional emails, and spam in their Gmail inbox.
I will provide a list of senders extracted from the visible inbox.
Your task is to score each sender on a scale of 0 to 100 on how likely it is to be a newsletter/promotional email that the user might want to unsubscribe from.

Score guidelines:
0-20: Personal email, critical alert, work communication.
50-70: Weekly digest, promotional offer, generic update.
80-100: Spammy newsletter, daily blast, pure marketing.

Return ONLY a JSON array of objects. Do not use markdown blocks. Each object must have:
- email: The sender's email (if available)
- name: The sender's name
- score: Number (0-100)
- reason: Short 1-sentence explanation of why it got this score.

Senders to analyze:
${JSON.stringify(limitedEmails, null, 2)}
`;

    // Timeout handling using Promise.race
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error("AI Analysis Timeout")), 15000)
    );
    
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    
    const analyzePromise = model.generateContent(prompt).then(result => {
      const text = result.response.text();
      // Clean up markdown if model ignored instructions
      let cleaned = text.trim();
      if (cleaned.startsWith('```json')) cleaned = cleaned.replace(/```json/g, '');
      if (cleaned.startsWith('```')) cleaned = cleaned.replace(/```/g, '');
      if (cleaned.endsWith('```')) cleaned = cleaned.replace(/```/g, '');
      
      return JSON.parse(cleaned);
    });

    const parsedResponse = await Promise.race([analyzePromise, timeoutPromise]);
    
    res.json(parsedResponse);
    
  } catch (error) {
    console.error("Analysis Error:", error);
    res.status(500).json({ error: error.message || "An error occurred during analysis." });
  }
});

app.listen(PORT, () => {
  console.log(`Local Gmail Cleaner Backend running on http://localhost:${PORT}`);
  if (!process.env.GEMINI_API_KEY) {
    console.warn("WARNING: GEMINI_API_KEY is not set in .env");
  }
});
