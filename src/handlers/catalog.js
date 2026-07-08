// In-memory catalog pagination sessions
// Key: message ID, Value: { products: [], index: number, guildId: string }
const sessions = new Map();

function setCatalogSession(messageId, data) {
  sessions.set(messageId, data);
  // Auto-expire after 5 minutes
  setTimeout(() => sessions.delete(messageId), 5 * 60 * 1000);
}

function getCatalogSession(messageId) {
  return sessions.get(messageId);
}

function deleteCatalogSession(messageId) {
  sessions.delete(messageId);
}

module.exports = { setCatalogSession, getCatalogSession, deleteCatalogSession };
