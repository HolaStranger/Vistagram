// ═══════════════════════════════════════════════════════════════════
//  FEATURE 1 — Real-Time Message Sentiment Indicator
//  MEMBER: [Member A Name]
//  PURPOSE: Analyse message text and return a live sentiment label
//           (positive / negative / neutral) with score using AFINN-165.
//  METHOD : npm 'sentiment' package (3,382 words) + text normaliser
//           for chat-style stretched words (e.g. "goooodddddd" → "good")
//  TEST:  Run `node feature1/server.js` then open http://localhost:3001
// ═══════════════════════════════════════════════════════════════════

const Sentiment = require('sentiment');
const analyser  = new Sentiment();

// ── 1A. Smart Text Normaliser ──────────────────────────────────────
// Reconstructs sentences by finding the correct spelling of stretched words.
function normaliseSentence(text) {
  const words = text.toLowerCase().split(/([\s.,!?]+)/); // split but keep punctuation/spaces
  
  const mapped = words.map(word => {
    if (!word.trim()) return word;
    
    // Quick check if original word is already a sentiment word
    if (analyser.analyze(word).score !== 0) return word;
    
    // Generate all 1-char and 2-char combinations for repeated letters
    // "pretttyyyyyy" -> sequences of t and y -> ["prety", "pretty", "pretyy", "prettyy"]
    const parts = word.match(/(.)\1*/g);
    if (!parts) return word;
    
    let variants = [''];
    for (let part of parts) {
      const char = part[0];
      if (part.length > 1) {
        const newV = [];
        for (let v of variants) {
          newV.push(v + char);        // Try 1 char
          newV.push(v + char + char); // Try 2 chars
        }
        variants = newV;
      } else {
        for (let i = 0; i < variants.length; i++) {
          variants[i] += char;
        }
      }
    }
    
    // Return the first variant that actually has a sentiment score
    for (let v of variants) {
      if (analyser.analyze(v).score !== 0) return v;
    }
    
    // Fallback: just collapse 3+ repeated characters to 1
    return word.replace(/(.)\1{2,}/g, '$1');
  });
  
  return mapped.join('');
}

const emotionKeywords = {
  angry: [
    // English
    'hate', 'stupid', 'idiot', 'always', 'never', 'shut up', 'dumb', 'angry', 'mad', 'furious', 'sick of', 'annoying', 'bastard', 'bitch', 'fuck', 'asshole', 'hell', 'damn', 'go die', 'kill yourself', 'kys', 'trash', 'loser', 'ugly', 'mf',
    // Malaysian / Regional Slang
    'pukmak', 'pukimak', 'puki', 'babi', 'bodoh', 'bodo', 'sial', 'bangsat', 'kimak', 'lancau', 'cibai', 'chibai', 'anjing', 'gampang', 'celaka', 'punde', 'pundek', 'pariah'
  ],
  sad: ['sad', 'depressed', 'cry', 'crying', 'lonely', 'miss', 'sorry', 'heartbreak', 'alone', 'scared', 'die', 'disease'],
  excited: ['omg', 'wow', 'amazing', 'yay', 'excited', 'cant wait', 'love', 'perfect', 'best'],
  frustrated: ['annoying', 'frustrating', 'tired', 'exhausted', 'give up', 'whatever', 'ugh', 'pointless']
};

// ── 1B. Core sentiment analysis function ─────────────────────────
function analyseSentiment(text) {
  if (!text || text.trim().length === 0) {
    return { label: 'neutral', score: 0, emotion: 'neutral', isAggressive: false, suggestion: null };
  }

  const normalisedText = normaliseSentence(text);
  const result = analyser.analyze(normalisedText);
  const score = result.score;
  const lowerText = normalisedText.toLowerCase();
  
  let emotion = 'neutral';
  let isAggressive = false;
  
  if (score > 0) {
    emotion = 'happy';
    if (score >= 3 || emotionKeywords.excited.some(k => lowerText.includes(k))) emotion = 'excited';
  } else {
    // Check aggressive words first regardless of AFINN score (since AFINN might give 0 for slang)
    if (score <= -3 || emotionKeywords.angry.some(k => lowerText.includes(k))) {
      emotion = 'angry';
      isAggressive = true;
    } else if (score < 0) {
      if (emotionKeywords.frustrated.some(k => lowerText.includes(k))) {
        emotion = 'frustrated';
        isAggressive = true;
      } else {
        emotion = 'sad';
      }
    }
  }

  return { 
    label: score > 0 ? 'positive' : (score < 0 ? 'negative' : 'neutral'), 
    score,
    emotion,
    isAggressive,
    suggestion: null 
  };
}

async function analyseSentimentAI(text) {
  if (!text || text.trim().length === 0) {
    return { label: 'neutral', score: 0, emotion: 'neutral', isAggressive: false, suggestion: null };
  }

  const GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'YOUR_GEMINI_API_KEY_HERE';
  if (GEMINI_API_KEY !== 'YOUR_GEMINI_API_KEY_HERE') {
    try {
      const { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } = require('@google/generative-ai');
      const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ 
        model: 'gemini-2.5-flash',
        safetySettings: [
          { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
          { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
          { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
          { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
        ]
      });
      const prompt = `Analyze this short chat message: "${text}". 
Assume a completely neutral context unless there are clear positive/negative words. Ambiguous slang like 'speechless' or 'ok' should be neutral.
Respond ONLY with a valid JSON object matching exactly this structure, no markdown formatting or backticks:
{"label": "positive" or "negative" or "neutral", "score": -5 to 5, "emotion": "happy" or "excited" or "sad" or "angry" or "frustrated" or "neutral", "isAggressive": true or false}`;
      
      const result = await model.generateContent(prompt);
      const jsonStr = result.response.text().replace(/```json/gi, '').replace(/```/g, '').trim();
      return JSON.parse(jsonStr);
    } catch (e) {
      console.error("AI Classification Error:", e.message);
    }
  }
  return analyseSentiment(text); // Fallback to local
}

// ── 1C. Socket.IO event handlers for Feature 1 ───────────────────
function registerSentimentHandlers(socket, io, getUsername) {
  socket.on('typing_status', ({ isTyping }) => {
    const username = getUsername();
    if (!username) return;
    socket.broadcast.emit('typing_status', { username, isTyping });
  });

  socket.on('typing_sentiment', ({ sentiment, isTyping }) => {
    const username = getUsername();
    if (!username) return;
    socket.broadcast.emit('live_sentiment', {
      username,
      sentiment,
      isTyping
    });
  });

  socket.on('request_sentiment', ({ text }, callback) => {
    const result = analyseSentiment(text);
    if (typeof callback === 'function') callback(result);
  });

  socket.on('request_ai_sentiment', async ({ text }, callback) => {
    const result = await analyseSentimentAI(text);
    if (typeof callback === 'function') callback(result);
  });
}

module.exports = { analyseSentiment, analyseSentimentAI, registerSentimentHandlers };
