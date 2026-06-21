// ═══════════════════════════════════════════════════════════════════
//  FEATURE 1 — Standalone Test Server (Member A only)
//  Run: node feature1-server.js
//  Open: http://localhost:3001
// ═══════════════════════════════════════════════════════════════════
const express = require('express');
const http    = require('http');
const { Server } = require('socket.io');
const path    = require('path');
const { analyseSentiment, registerSentimentHandlers } = require('./sentiment');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server);

app.use(express.static(path.join(__dirname, '../public')));

// Serve the Feature 1 standalone test page
app.get('/', (_req, res) =>
  res.sendFile(path.join(__dirname, 'test.html'))
);

// Shared state (minimal — only what Feature 1 needs)
const connectedUsers = new Set();
let   messages       = [];

io.on('connection', (socket) => {
  let username = '';
  const getUsername = () => username;           // closure for feature module

  // ── Join ──────────────────────────────────────────────────────
  socket.on('join', (name) => {
    username = name.trim() || `User_${socket.id.slice(0, 4)}`;
    connectedUsers.add(username);
    socket.emit('init', { messages, users: [...connectedUsers] });
    io.emit('user_joined', { username, userCount: connectedUsers.size });
    io.emit('users_updated', { users: [...connectedUsers] });
  });

  // ── Feature 1 handlers ────────────────────────────────────────
  registerSentimentHandlers(socket, io, getUsername);

  // ── Send message (attaches sentiment) ────────────────────────
  socket.on('send_message', ({ text }) => {
    if (!username || !text.trim()) return;
    const sentiment = analyseSentiment(text);      // Feature 1 call
    const message   = {
      id:        Date.now(),
      username,
      text:      text.trim(),
      sentiment,
      timestamp: new Date().toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' })
    };
    messages.push(message);
    if (messages.length > 100) messages.shift();   // keep history capped
    io.emit('new_message', message);
    // Clear the live sentiment indicator after message is sent
    socket.broadcast.emit('live_sentiment', { username, sentiment: null, isTyping: false });
  });

  // ── Disconnect ────────────────────────────────────────────────
  socket.on('disconnect', () => {
    if (username) {
      connectedUsers.delete(username);
      io.emit('user_left', { username });
      io.emit('users_updated', { users: [...connectedUsers] });
    }
  });
});

const PORT = 3001;
server.listen(PORT, () =>
  console.log(`🧠 Feature 1 (Sentiment) test server → http://localhost:${PORT}`)
);
