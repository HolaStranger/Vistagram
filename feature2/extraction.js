/**
 * Feature 2: AI Event Extraction
 * Non-blocking module to parse chat messages and extract dates/locations using Gemini AI.
 */
async function extractEventFromMessage(text, messageId, username, receiver, genAI) {
  try {
    const prompt = `Extract event/meeting details from this message. Return strictly ONLY JSON: {"hasEvent": boolean, "eventName": "string", "time": "string", "place": "string"}. Message: "${text}"`;
    const result = await genAI.getGenerativeModel({ model: 'gemini-2.5-flash' }).generateContent(prompt);
    let respText = result.response.text().replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(respText);
    
    if (parsed.hasEvent) {
      return {
        id: Date.now().toString(),
        messageId: messageId,
        eventName: parsed.eventName || 'Meeting',
        time: parsed.time || 'TBD',
        place: parsed.place || 'TBD',
        participants: [username, receiver],
        createdAt: new Date().toISOString()
      };
    }
  } catch (e) {
    console.log('Gemini API quota exceeded or extraction failed. Using fallback.');
    // Simple Fallback if Gemini Free Tier rate limit is hit
    const lowerText = text.toLowerCase();
    const timeMatch = lowerText.match(/\\b(1[0-2]|[1-9])\\s*(am|pm)\\b/i);
    if ((lowerText.includes('meet') || lowerText.includes('tomorrow')) && timeMatch) {
      return {
        id: Date.now().toString(),
        messageId: messageId,
        eventName: 'Meeting (Auto-Fallback)',
        time: timeMatch[0],
        place: 'TBD',
        participants: [username, receiver],
        createdAt: new Date().toISOString()
      };
    }
  }
  return null;
}

module.exports = { extractEventFromMessage };
