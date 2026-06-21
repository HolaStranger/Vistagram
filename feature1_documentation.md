# Feature 1: Real-Time Sentiment & Conflict Prevention System

## Overview
Feature 1 is a comprehensive AI-driven emotion analysis and conflict resolution system integrated seamlessly into the Vistagram real-time chat application. It actively monitors user inputs, analyzes emotional undertones, and provides both visual feedback and actionable interventions to foster healthier digital communication.

## Core Capabilities

### 1. Hybrid Sentiment Analysis Engine
The system utilizes a dual-layer approach for maximum speed and accuracy:
* **Local Lexical Analyzer (AFINN-165):** Provides zero-latency, client-side sentiment scoring. It includes a custom **Smart Text Normalizer** built specifically for internet chat slang, allowing it to correctly identify elongated words (e.g., `"soooo baaadddd"` → `"bad"`) and regional profanities.
* **Google Gemini 2.5 Flash API:** Acts as the deep-context evaluator. It processes complex sentence structures that local dictionaries miss (e.g., sarcasm) and returns a structured JSON payload detailing the exact emotion and label.

### 2. Live UI/UX Emotion Integration
The chat interface reacts organically to the user's emotional state in real-time:
* **Dynamic Backgrounds:** As the user types, the chat area's background gradient subtly shifts to reflect their mood (e.g., deep red for angry, dark blue for sad, green for happy).
* **Live Typing Indicators:** The standard "typing..." indicator is enhanced to show the current emotional state of the remote user before they even hit send.
* **Emotion Tagging:** Every sent and received message is permanently tagged with its corresponding emotion (e.g., `Neutral 😐`, `Happy 😊`), ensuring the emotional context of past messages is preserved.

### 3. Aggressive Message Interception (Conflict Prevention)
When a user attempts to send a message classified as highly aggressive or negative:
* The system temporarily intercepts the send action.
* The backend queries the **Gemini API** to generate a polite, casual alternative to the aggressive message.
* A warning modal appears, displaying the AI-suggested alternative.
* The user is given the agency to either **"Use suggestion"** (replacing their text) or **"Send anyway"**.
* **Dismissible Warning Banner:** A permanent tension alert banner appears if 3 out of the last 4 messages are negative. Users can manually dismiss ('X') this banner, which will remain hidden until the conversation escalates again.
* *Edge Case Handling:* If the API hits a rate limit or completely refuses to rewrite an extreme threat due to safety protocols, the system seamlessly defaults to a safe fallback: *"Let's take a break and talk about this later."*

### 4. Advanced Analytics & Emotion Timeline
The system provides deep conversational analytics through two distinct interfaces:
* **Sidebar Analytics Dashboard:** A dedicated "Details" sidebar tracking the precise emotional health of the entire active conversation in real-time. It provides granular emotion counts (`Happy`, `Excited`, `Sad`, `Angry`, `Frustrated`) and dynamically computes the overall conversational mood.
* **Emotion Timeline Modal:** A scrollable, historical ledger showing exactly how emotions changed over time. 
  * Sorts automatically in descending order (newest first).
  * Includes a toggle to switch between **"Today"** and **"All Time"** views.
  * Dynamically extracts and formats calendar dates for older messages to provide historical context.

### 5. Seamless Native UX Optimizations
* **Zero-Latency Sending:** Message sending operates with zero perceived latency by leveraging optimistically cached local sentiment verification, bypassing redundant network round-trips to the server.
* **Smart Read Receipts:** "Seen" receipts mimic native desktop clients (like WhatsApp Web) by only triggering if the browser window actively `hasFocus()`, preventing minimized tabs from accidentally marking messages as read.

### 6. Dynamic Color Psychology Mapping
The interface utilizes modern, vibrant CSS gradients (`radial-gradient` and `linear-gradient`) to subconsciously communicate emotional data:
* **Active Typing (Radial Glow):** As a user types, the bottom-right corner behind the chat input glows to reflect the current draft's emotion:
  * **Angry/Frustrated:** Crimson Red glow `rgba(239, 68, 68, 0.25)`
  * **Sad:** Ocean Blue glow `rgba(59, 130, 246, 0.25)`
  * **Happy/Excited:** Emerald Green glow `rgba(16, 185, 129, 0.25)`
* **Overall Chat Background:** If the conversation's mood shifts significantly, the entire background adopts a sweeping linear gradient:
  * **Negative Mood:** Deep Ruby Red sweep
  * **Positive Mood:** Deep Forest Green sweep
* **Timeline Indicators:** The left-borders of items in the Emotion Timeline are explicitly color-coded (Red for Angry, Blue for Sad, Green for Happy, Orange for Frustrated).

## Technical Architecture

### Frontend (`index.html`, `style.css`)
* **Real-time Event Listeners:** Tracks `input` events on the chat box to trigger immediate local sentiment checks.
* **Socket.IO Emitters:** Broadcasts `typing_sentiment` events to keep clients synchronized.
* **DOM Manipulation:** Dynamically renders the Instagram-inspired analytics sidebar, mock abstract user avatars, and the conflict prevention modal.

### Backend & Storage (`server.js`, `feature1/sentiment.js`, `db.json`)
* **Node.js & Express:** Serves the application and manages the Socket.io instance.
* **Lightweight NoSQL Database (`db.json`):** Data (including all messages, API sentiment scores, and user profiles) is persistently stored in a local `db.json` file. The Node.js `fs` module actively synchronizes memory caches to this file via `saveMessages()`, ensuring conversations and analytics survive server restarts without requiring a heavy SQL/Mongo deployment.
* **`sentiment.js` Module:** Contains the proprietary `normaliseSentence` logic and the core `analyseSentiment` dictionary mapping.
* **Google Generative AI SDK:** Integrates `@google/generative-ai` to handle `generateContent` requests for message rewriting, wrapped in extensive `try/catch` blocks to ensure UI stability during API failures.

## Future Enhancements
* **Voice Sentiment Analysis:** Analyzing the tone of voice inputs via the Web Speech API before converting them to text.
