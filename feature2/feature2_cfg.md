# Feature 2: AI Event Extraction Control Flow Graphs (CFG)

## 1. Backend AI Extraction Engine
**File Name:** `feature2/extraction.js`
**Important Part:** AI Event Extraction & Regex Fallback Logic (`extractEventFromMessage`)

```mermaid
graph TD
    1((1)) --> 2((2))
    1 -.->|Exception| 4((4))
    
    2 -->|True| 3((3))
    2 -->|False| 8((8))
    
    3 --> 9((9))
    
    4 --> 5((5))
    
    5 -->|True| 6((6))
    5 -->|False| 8
    
    6 --> 9
    
    8 --> 9
```

### Node Legend (`feature2/extraction.js`)
| Node | Line Numbers | Description |
| :--- | :--- | :--- |
| **1** | `6-10` | `try { ... }` block: API request execution and JSON parsing |
| **2** | `12` | `if (parsed.hasEvent)` |
| **3** | `13-21` | `return` the AI reminder object |
| **4** | `23-27` | `catch(e) { ... }` block: Fallback Regex engine initiation |
| **5** | `28` | `if ((lowerText.includes('meet') ... ) && timeMatch)` |
| **6** | `29-37` | `return` the Fallback reminder object |
| **8** | `40` | `return null` (No event found) |
| **9** | N/A | End of Extraction Function |

---

## 2. Server Event Handler
**File Name:** `server.js`
**Important Part:** Handling the returned extraction Promise

```mermaid
graph TD
    1((1)) -->|True| 2((2))
    1 -->|False| 5((5))
    
    2 -->|True| 3((3))
    2 -->|False| 5
    
    3 --> 5
```

### Node Legend (`server.js`)
| Node | Line Numbers | Description |
| :--- | :--- | :--- |
| **1** | `154` | `if (text && GEMINI_API_KEY !== 'YOUR_GEMINI_API_KEY_HERE')` |
| **2** | `156` | `if (reminder)` returned from `extractEventFromMessage()` |
| **3** | `157-161` | `reminders.push()`, `saveMessages()`, and `emit('new_reminder')` |
| **5** | N/A | End of Execution |

---

## 3. Frontend UI Update
**File Name:** `index.html`
**Important Part:** Real-time Schedule & Badge Injection (`new_reminder` event)

```mermaid
graph TD
    1((1)) --> 2((2))
    
    2 -->|True| 3((3))
    2 -->|False| 4((4))
    
    3 --> 4
    
    4 -->|True| 5((5))
    4 -->|False| 6((6))
    
    5 --> 6
    
    6 -->|True| 7((7))
    6 -->|False| 8((8))
    
    7 --> 8
    
    8 --> 9((9))
```

### Node Legend (`index.html`)
| Node | Line Numbers | Description |
| :--- | :--- | :--- |
| **1** | `746-747` | `socket.on('new_reminder')` triggered, `allReminders.push(reminder)` |
| **2** | `748` | `if (document.getElementById('schedule-page').style.display !== 'none')` |
| **3** | `749` | `renderSchedulePage()` |
| **4** | `751` | `if (document.getElementById('info-sidebar').style.display === 'flex' && ... )` |
| **5** | `752` | `renderAnalytics()` |
| **6** | `754` | `if (activeChatUser)` |
| **7** | `754` | `renderMessages()` (Injects the "Reminder Extracted" badge) |
| **8** | `756` | `alert(...)` toast notification |
| **9** | `757` | End of event handler |
