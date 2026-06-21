const { GoogleGenerativeAI } = require("@google/generative-ai");

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const allowCors = fn => async (req, res) => {
  res.setHeader('Access-Control-Allow-Credentials', true)
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT')
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  )
  if (req.method === 'OPTIONS') {
    res.status(200).end()
    return
  }
  return await fn(req, res)
}

const handler = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');
  
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'Text input is required' });

  // Use environment variable for the API key (configured in Vercel)
  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: "GEMINI_API_KEY environment variable is not set." });
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });

  const prompt = `
    You are an assistant for a subscription tracking app. 
    A user has provided the following text describing a subscription they want to add: "${text}"
    
    Extract the information and output ONLY a valid JSON object matching this structure:
    {
      "name": "Service Name (string)",
      "amount": "Price as a number without currency symbols (string)",
      "currency": "Currency symbol like $, ₹, £, € (string, default to $)",
      "billingCycle": "One of: weekly, monthly, quarterly, yearly, custom",
      "isTrial": boolean (true if it's a free trial),
      "trialDurationValue": "Number of trial units if stated, otherwise null",
      "trialDurationUnit": "One of: day, week, month, year, otherwise null",
      "remindDaysBefore": number (default to 3)
    }

    If the user says something like "trial for 3 months", set:
    "isTrial": true,
    "trialDurationValue": 3,
    "trialDurationUnit": "month"
    
    Do not include any markdown formatting, backticks, or extra text. Just the raw JSON object.
  `;

  try {
    const result = await model.generateContent(prompt);
    let responseText = result.response.text().trim();
    
    // Strip markdown formatting if present
    if (responseText.startsWith('\`\`\`')) {
        const lines = responseText.split('\n');
        lines.shift();
        if (lines[lines.length - 1].startsWith('\`\`\`')) lines.pop();
        responseText = lines.join('\n');
    }
    
    const parsed = JSON.parse(responseText);
    res.status(200).json(parsed);
  } catch (error) {
    console.error(`Gemini API Error [model=${GEMINI_MODEL}]:`, error);
    res.status(500).json({
      error: "Failed to parse subscription data",
      model: GEMINI_MODEL,
      details: error.message,
    });
  }
};

module.exports = allowCors(handler);
