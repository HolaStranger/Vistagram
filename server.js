// ═══════════════════════════════════════════════════════════════════
//  Vistagram — Combined Production Server
//  Integrates Feature 1 (Sentiment) + Feature 2 (Heatmap)
//  Run: node server.js  →  http://localhost:3000
// ═══════════════════════════════════════════════════════════════════
const express = require('express');
const http    = require('http');
const { Server } = require('socket.io');
const path    = require('path');
const fs      = require('fs');
require('dotenv').config();

// ── Import feature modules ────────────────────────────────────────
const { analyseSentiment, analyseSentimentAI, registerSentimentHandlers } = require('./feature1/sentiment');
const { extractEventFromMessage } = require('./feature2/extraction');
const { registerReceiptHandlers } = require('./feature3/receipts');
const { registerVoiceHandlers } = require('./feature3/voice');

// ── Gemini AI Integration ─────────────────────────────────────────
const { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } = require('@google/generative-ai');
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'YOUR_GEMINI_API_KEY_HERE';
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

const app    = express();
const server = http.createServer(app);
const io     = new Server(server);

// Serve static assets (CSS)
app.use(express.static(path.join(__dirname, 'public')));
app.use('/feature2', express.static(path.join(__dirname, 'feature2')));

// Serve combined UI
app.get('/', (_req, res) =>
  res.sendFile(path.join(__dirname, 'index.html'))
);

// ── Shared state ──────────────────────────────────────────────────
// We map username -> socket ID to send direct messages
const usersMap = new Map();
let userProfiles = new Map(); // username -> { fullName, bio }

// ── Persistent Storage ────────────────────────────────────────────
const dbPath = path.join(__dirname, 'db.json');
let messages = [];
let reminders = [];

try {
  if (fs.existsSync(dbPath)) {
    const parsed = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    if (Array.isArray(parsed)) {
      messages = parsed; // Backwards compatible with old array format
    } else {
      messages = parsed.messages || [];
      if (parsed.profiles) {
        userProfiles = new Map(Object.entries(parsed.profiles));
      }
      reminders = parsed.reminders || [];
    }
  }
} catch (err) {
  console.error("Error reading db.json, starting fresh.", err);
}

function saveMessages() {
  const dbData = {
    messages: messages,
    profiles: Object.fromEntries(userProfiles),
    reminders: reminders
  };
  fs.writeFile(dbPath, JSON.stringify(dbData, null, 2), (err) => {
    if (err) console.error("Error saving to db.json:", err);
  });
}

// ── Socket.IO connection handler ──────────────────────────────────
io.on('connection', (socket) => {
  let username = '';
  const getUsername = () => username;
  const getMessages = () => messages;

  // ── Login / Join ────────────────────────────────────────────────
  socket.on('join', (name) => {
    username = name.trim();
    if (!username) return;
    
    usersMap.set(username, socket.id);
    
    if (!userProfiles.has(username)) {
      userProfiles.set(username, { fullName: username, bio: 'Hey there! I am using Vistagram.' });
      saveMessages();
    }
    
    // Send initial data to the user who just logged in
    socket.emit('init', {
      messages: messages.filter(m => m.sender === username || m.receiver === username),
      users: Array.from(usersMap.keys()),
      profiles: Object.fromEntries(userProfiles),
      reminders: reminders.filter(r => r.participants && r.participants.includes(username)),
      myUsername: username
    });
    
    // Broadcast updated user list to everyone
    io.emit('users_updated', { 
      users: Array.from(usersMap.keys()),
      profiles: Object.fromEntries(userProfiles)
    });
  });

  // ── Profile Updates ─────────────────────────────────────────────
  socket.on('update_profile', ({ fullName, bio }) => {
    if (!username) return;
    const profile = userProfiles.get(username) || {};
    profile.fullName = fullName;
    profile.bio = bio;
    userProfiles.set(username, profile);
    saveMessages(); // Save profiles to disk immediately
    
    io.emit('users_updated', { 
      users: Array.from(usersMap.keys()),
      profiles: Object.fromEntries(userProfiles)
    });
  });

  // ── Feature 1: register sentiment socket handlers ───────────────
  registerSentimentHandlers(socket, io, getUsername);

  // ── Feature 2: register read receipt handlers ───────────────────
  registerReceiptHandlers(socket, io, getUsername, getMessages, saveMessages);

  // ── Feature 3: register voice dictation handlers ──────────────────
  registerVoiceHandlers(socket, io, getUsername);

  // ── Send Private Message ────────────────────────────────────────
  socket.on('send_message', async ({ text, receiver, image }) => {
    if (!username || !receiver) return;
    if (!text && !image) return;

    const sentiment = text ? await analyseSentimentAI(text) : { label: 'neutral', score: 0, emotion: 'neutral' };

    const message = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      sender: username,
      receiver: receiver,
      text: text ? text.trim() : '',
      image: image || null,
      sentiment,
      status: 'sent',
      reaction: null,
      timestamp: new Date().toLocaleTimeString('en-MY', {
        hour: '2-digit', minute: '2-digit'
      })
    };
    messages.push(message);
    if (messages.length > 500) messages.shift();
    
    // Feature 2: AI Event Extraction (Non-blocking)
    if (text && GEMINI_API_KEY !== 'YOUR_GEMINI_API_KEY_HERE') {
      extractEventFromMessage(text, message.id, username, receiver, genAI).then(reminder => {
        if (reminder) {
          reminders.push(reminder);
          saveMessages(); // Persist the new reminder
          const rSocket = usersMap.get(receiver);
          if (rSocket) io.to(rSocket).emit('new_reminder', reminder);
          socket.emit('new_reminder', reminder);
        }
      });
    }

    saveMessages(); // PERSIST TO DB

    // Send to receiver if they are online
    const receiverSocketId = usersMap.get(receiver);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('new_message', message);
    }
    
    // Send back to sender
    socket.emit('new_message', message);
    
    // Clear live typing for receiver
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('live_sentiment', { username, sentiment: null, isTyping: false });
    }
  });

  // ── React to Message ────────────────────────────────────────────
  socket.on('react_message', ({ messageId, reaction }) => {
    const msg = messages.find(m => m.id === messageId);
    if (msg) {
      msg.reaction = msg.reaction === reaction ? null : reaction; // Toggle off if same
      saveMessages();
      io.emit('message_reacted', { messageId: msg.id, reaction: msg.reaction });
    }
  });

  // ── Generative AI: Unlimited Rewrites ───────────────────────────
  socket.on('generate_ai_suggestion', async ({ text }, callback) => {
    try {
      if (GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY_HERE') {
        // Fallback if they haven't set up the API key yet
        return callback({ suggestion: "I think we might be misunderstanding each other. Let's talk calmly." });
      }

      const model = genAI.getGenerativeModel({ 
        model: 'gemini-2.5-flash',
        generationConfig: {
          maxOutputTokens: 25, // Forces lightning-fast generation
          temperature: 0.7
        },
        safetySettings: [
          { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
          { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
          { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
          { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
        ]
      });
      const prompt = `You are a chat assistant. Rewrite this aggressive message so it expresses the same point but politely. 
Rules: Maximum 10 words. No quotes. Casual tone.
Original: "${text}"`;
      
      const result = await model.generateContent(prompt);
      let suggestion = result.response.text().trim().replace(/^"|"$/g, '');
      if (!suggestion || suggestion.length < 2 || suggestion === '/') {
        suggestion = "Let's take a break and talk about this later.";
      }
      
      callback({ suggestion });
    } catch (error) {
      console.error("Gemini API Error:", error.message);
      callback({ suggestion: `Let's take a break and talk about this later.` });
    }
  });

  // ── Disconnect ──────────────────────────────────────────────────
  socket.on('disconnect', () => {
    if (!username) return;
    usersMap.delete(username);
    io.emit('users_updated', { 
      users: Array.from(usersMap.keys()),
      profiles: Object.fromEntries(userProfiles)
    });
  });
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`💬 Vistagram running at http://localhost:${PORT}`);
});
