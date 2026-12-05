const clients = new Set();

function addClient({ res, userId, role }) {
  const client = { res, userId, role };
  clients.add(client);

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, userId, role, timestamp: new Date().toISOString() })}\n\n`);

  const keepAlive = setInterval(() => {
    try {
      res.write(`: heartbeat\n\n`);
    } catch {
      clearInterval(keepAlive);
      clients.delete(client);
    }
  }, 25000);

  res.on('close', () => {
    clearInterval(keepAlive);
    clients.delete(client);
  });
}

function sendEvent(client, eventName, payload) {
  try {
    client.res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
  } catch {
    clients.delete(client);
  }
}

function emitToUser(userId, eventName, payload) {
  for (const client of clients) {
    if (Number(client.userId) === Number(userId)) {
      sendEvent(client, eventName, payload);
    }
  }
}

function emitToAdmins(eventName, payload) {
  for (const client of clients) {
    if (client.role === 'admin') {
      sendEvent(client, eventName, payload);
    }
  }
}

module.exports = {
  addClient,
  emitToUser,
  emitToAdmins,
};
