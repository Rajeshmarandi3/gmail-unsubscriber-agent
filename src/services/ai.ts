import { GoogleGenerativeAI } from '@google/generative-ai';

export interface ScoredSender {
  email: string;
  name: string;
  count: number;
  unsubscribeLink: string;
  subjects: string[];
  score: number;
  reason: string;
}

/**
 * Scores a list of senders using the Gemini API.
 */
export const scoreSenders = async (apiKey: string, senders: any[]): Promise<ScoredSender[]> => {
  if (!apiKey) throw new Error("Gemini API key is required");
  if (senders.length === 0) return [];

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const prompt = `
    You are an intelligent email inbox cleaner assistant. Your job is to analyze a list of email senders and their recent email subjects to determine an "Unsubscription Score" from 0 to 100.
    
    A score of 100 means "DEFINITELY UNSUBSCRIBE" (high frequency, spammy, purely promotional, useless).
    A score of 0 means "DEFINITELY KEEP" (important, personal, highly valuable).
    
    Here is the JSON list of senders:
    ${JSON.stringify(senders, null, 2)}
    
    For each sender, analyze the frequency (count) and the subjects.
    Respond ONLY with a valid JSON array of objects. Do not include markdown formatting or backticks.
    Each object must have exactly these keys:
    - "email": the exact email string provided
    - "score": the integer score from 0-100
    - "reason": a short, 1-sentence explanation for the score
  `;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    
    // Clean up potential markdown formatting if the model still includes it
    const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const scoredData = JSON.parse(cleanText);

    // Merge the scores back into the original senders list
    return senders.map(sender => {
      const aiScore = scoredData.find((s: any) => s.email === sender.email);
      return {
        ...sender,
        score: aiScore ? aiScore.score : 50, // Default to 50 if missing
        reason: aiScore ? aiScore.reason : "Analysis failed"
      };
    });
  } catch (error) {
    console.error("Error scoring senders with Gemini:", error);
    throw error;
  }
};
