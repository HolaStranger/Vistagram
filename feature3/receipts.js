// ═══════════════════════════════════════════════════════════════════
//  FEATURE 2 — Read Receipts (Delivered / Seen Status)
//  PURPOSE: Tracks and broadcasts the read status of messages.
// ═══════════════════════════════════════════════════════════════════

function registerReceiptHandlers(socket, io, getUsername, getMessages, saveMessages) {
  // When a user views the chat, they mark all unread messages as 'seen'
  socket.on('mark_seen', (activeChatUser) => {
    const username = getUsername();
    if (!username) return;

    let updated = false;
    const messages = getMessages();
    
    // Mark messages sent to THIS user as seen
    messages.forEach(msg => {
      if (msg.receiver === username && msg.status !== 'seen') {
        if (!activeChatUser || msg.sender === activeChatUser) {
          msg.status = 'seen';
          updated = true;
        }
      }
    });

    if (updated) {
      saveMessages(); // PERSIST TO DB
      // Broadcast the status update so senders see the "Seen" checkmarks
      io.emit('receipts_updated', { messages });
    }
  });

  // When a user successfully connects, mark messages as 'delivered'
  // (We simulate this by marking all sent messages as delivered when someone joins)
  socket.on('mark_delivered', () => {
    const username = getUsername();
    if (!username) return;

    let updated = false;
    const messages = getMessages();
    
    messages.forEach(msg => {
      if (msg.receiver === username && msg.status === 'sent') {
        msg.status = 'delivered';
        updated = true;
      }
    });

    if (updated) {
      saveMessages(); // PERSIST TO DB
      io.emit('receipts_updated', { messages });
    }
  });
}

module.exports = { registerReceiptHandlers };
