# Vistagram 💬

> A real-time, AI-powered chat application with emotion-aware messaging, intelligent conflict prevention, and automated event scheduling.

---

## Overview

Vistagram is a full-stack, Instagram-inspired messaging platform built on **Node.js**, **Socket.IO**, and the **Google Gemini AI API**. It goes beyond conventional chat by actively analysing the emotional tone of conversations, intervening before conflicts escalate, and automatically extracting scheduling information from natural language — all in real time.

---

## Features

### Feature 1 — Real-Time Sentiment & Conflict Prevention
The core AI module that monitors every message for emotional content and reacts accordingly.

- **Hybrid Sentiment Engine** — Combines a zero-latency local AFINN-165 lexical analyser (with a custom normaliser for internet slang) and the Google Gemini 2.5 Flash API for deep-context analysis including sarcasm detection.
- **Live Emotion UI** — The chat interface dynamically updates as you type: background gradients shift (red for anger, blue for sadness, green for happiness), and the typing indicator shows the other user's emotional state before they send.
- **Conflict Interception** — Aggressive messages are intercepted before delivery. Gemini generates a polite alternative, giving the user the choice to use the suggestion or send the original.
- **Tension Banner** — A dismissible alert banner appears automatically when 3 of the last 4 messages in a conversation are classified as negative.
- **Analytics Dashboard** — A sidebar tracks granular emotion counts (`Happy`, `Sad`, `Angry`, `Excited`, `Frustrated`) and computes the overall conversational health score in real time.
- **Emotion Timeline** — A scrollable modal log of how emotions evolved over the conversation, with a toggle for *Today* vs *All Time* views.

### Feature 2 — AI Event Extraction & Smart Scheduling
Passively monitors messages for event-related language and auto-generates calendar reminders.

- **Gemini-Powered Extraction** — On every sent message, the server asynchronously queries Gemini to identify meetings, appointments, or plans and extracts the event name, time, and place into a structured object.
- **Regex Fallback** — If the Gemini API is unavailable (e.g., rate-limited), a regex engine catches common patterns (`meet`, `tomorrow` + a time like `3pm`) to ensure reminders are never missed.
- **Real-Time Delivery** — Extracted reminders are pushed to both conversation participants via Socket.IO and rendered live in a dedicated *Schedule* page with badge notifications.

### Feature 3 — Smart Read Receipts & Voice Input
Quality-of-life features that enhance native messaging fidelity.

- **Smart Read Receipts** — Messages are only marked as *Seen* when the recipient's browser window is actively focused (`document.hasFocus()`), mimicking the behaviour of native desktop clients like WhatsApp Web. Status progresses from `Sent` → `Delivered` → `Seen`.
- **Voice Dictation** — Users can compose messages using the Web Speech API, with the transcribed text populating the chat input for review before sending.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Runtime** | Node.js |
| **Web Framework** | Express.js |
| **Real-Time Transport** | Socket.IO |
| **AI / NLP** | Google Gemini 2.5 Flash (`@google/generative-ai`) |
| **Local Sentiment** | AFINN-165 (`sentiment` npm package) |
| **Persistence** | JSON flat-file database (`db.json`) via Node.js `fs` |
| **Frontend** | Vanilla HTML, CSS, JavaScript |
| **Environment** | `dotenv` |

---

## Project Structure

```
vistagram/
├── feature1/
│   ├── sentiment.js          # Hybrid sentiment engine (AFINN + Gemini)
│   ├── server.js             # Standalone feature1 server (for isolated testing)
│   └── test.html             # Feature 1 test harness
├── feature2/
│   ├── extraction.js         # AI event extraction module
│   ├── feature2_cfg.md       # Control Flow Graphs (CFG) documentation
│   └── test.html             # Feature 2 test harness
├── feature3/
│   ├── receipts.js           # Read receipt socket handlers
│   └── voice.js              # Voice dictation socket handlers
├── public/                   # Static assets (CSS, images)
├── db.json                   # Persistent data store (messages, profiles, reminders)
├── index.html                # Main application UI
├── server.js                 # Combined production server
├── feature1_documentation.md # Feature 1 technical documentation
├── package.json
└── .env                      # Environment variables (not committed)
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- A [Google Gemini API Key](https://aistudio.google.com/app/apikey) (free tier supported)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/vistagram.git
   cd vistagram
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**

   Create a `.env` file in the project root:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

4. **Start the server**
   ```bash
   npm start
   ```

5. **Open the application**

   Navigate to [http://localhost:3000](http://localhost:3000) in your browser.  
   Open a second tab or a different browser to simulate a second user.

> **Note:** The application works without a Gemini API key. Sentiment analysis will fall back to the local AFINN-165 engine, conflict rewrite suggestions will use a static fallback message, and event extraction will use the regex fallback engine.

---

## Configuration

| Variable | Description | Required |
|---|---|---|
| `GEMINI_API_KEY` | Google Gemini API key for AI features | No (degrades gracefully) |

---

## Architecture Notes

- **Persistence** — All messages, user profiles, and reminders are stored in `db.json` via Node.js's `fs` module. The server synchronises its in-memory state to disk via `saveMessages()` after every state-changing event, ensuring data survives server restarts without requiring a database server.
- **Non-Blocking AI** — Event extraction (Feature 2) runs as a non-blocking `.then()` promise chain, so it never delays message delivery to recipients.
- **Optimistic UI** — Message sending uses a locally cached sentiment result from the pre-send analysis, so the UI updates instantly without waiting for a round-trip to the server.
- **Graceful Degradation** — Every Gemini API call is wrapped in a `try/catch` block. The application is fully functional without an API key; AI-powered features fall back to safe, rule-based defaults.

---

## License

This project is licensed under the [MIT License](LICENSE).
