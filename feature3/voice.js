// ═══════════════════════════════════════════════════════════════════
//  FEATURE 3 — Live Voice-to-Text Dictation Broadcast
//  PURPOSE: Broadcasts live speech-to-text transcriptions to other
//           users in real-time before the message is even sent.
// ═══════════════════════════════════════════════════════════════════

function registerVoiceHandlers(socket, io, getUsername) {
  // Broadcast live transcription to others
  socket.on('live_dictation', ({ text }) => {
    const username = getUsername();
    if (!username) return;
    
    // Broadcast the live transcription string
    socket.broadcast.emit('user_dictating', {
      username,
      text
    });
  });
}

module.exports = { registerVoiceHandlers };
