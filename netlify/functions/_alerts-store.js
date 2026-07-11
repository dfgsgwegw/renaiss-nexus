
async function getAlertStore() {
  const { getStore } = await import('@netlify/blobs');
  return getStore('nexus-alerts');
}

async function getUserAlerts(chatId) {
  const store = await getAlertStore();
  const existing = await store.get(`chat/${chatId}`, { type: 'json' });
  return existing || {
    chatId: String(chatId),
    priceWatches: [],
    movers: false,
    radar: false,
    daily: false,
    featuredSnapshot: [],
    lastDailyDate: null
  };
}

async function saveUserAlerts(data) {
  const store = await getAlertStore();
  await store.setJSON(`chat/${data.chatId}`, data);
  return data;
}

module.exports = { getAlertStore, getUserAlerts, saveUserAlerts };


async function getChatHistory(chatId) {
  const store = await getAlertStore();
  const history = await store.get(`history/${chatId}`, { type: 'json' });
  return Array.isArray(history) ? history : [];
}

async function saveChatHistory(chatId, history) {
  const store = await getAlertStore();
  const clean = Array.isArray(history)
    ? history
        .filter(x => x && (x.role === 'user' || x.role === 'assistant') && typeof x.content === 'string')
        .slice(-12)
    : [];
  await store.setJSON(`history/${chatId}`, clean);
  return clean;
}

module.exports.getChatHistory = getChatHistory;
module.exports.saveChatHistory = saveChatHistory;
