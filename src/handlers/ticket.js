const { Events } = require('discord.js');

// Auto-archive tickets that get manually closed
async function handleThreadUpdate(oldThread, newThread) {
  if (!oldThread.archived && newThread.archived) {
    const { ticketQueries } = require('../database');
    const ticket = ticketQueries.getByThread.get(newThread.id);
    if (ticket && ticket.status === 'open') {
      ticketQueries.updateStatus.run('closed', newThread.id);
    }
  }
}

module.exports = { handleThreadUpdate };
