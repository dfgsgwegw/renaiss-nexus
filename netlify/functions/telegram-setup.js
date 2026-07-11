
const COMMANDS = [
  { command: 'start', description: 'Open Nexus command menu' },
  { command: 'deal', description: 'Check a seller offer' },
  { command: 'cert', description: 'Check PSA, CGC or BGS cert' },
  { command: 'watch', description: 'Alert when card hits target USD' },
  { command: 'watchlist', description: 'Show your price watches' },
  { command: 'unwatch', description: 'Remove a price watch by number' },
  { command: 'movers', description: 'Show current featured movers' },
  { command: 'movers_on', description: 'Enable mover alerts' },
  { command: 'radar_on', description: 'Enable new card radar' },
  { command: 'daily_on', description: 'Enable daily market pulse' },
  { command: 'alerts_off', description: 'Disable proactive alerts' },
  { command: 'nexus', description: 'Ask Nexus anything' }
];

async function callTelegram(method, payload = {}) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN is missing');

  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await response.json();
  if (!data.ok) throw new Error(data.description || `${method} failed`);
  return data.result;
}

exports.handler = async (event) => {
  try {
    const host = event.headers['x-forwarded-host'] || event.headers.host;
    const proto = event.headers['x-forwarded-proto'] || 'https';
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET || '';
    const webhookUrl = `${proto}://${host}/.netlify/functions/telegram`;

    const me = await callTelegram('getMe');
    const webhook = await callTelegram('setWebhook', {
      url: webhookUrl,
      secret_token: secret || undefined,
      allowed_updates: ['message'],
      drop_pending_updates: true
    });

    const commands = await callTelegram('setMyCommands', {
      commands: COMMANDS
    });

    const info = await callTelegram('getWebhookInfo');

    return {
      statusCode: 200,
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        ok: true,
        bot: {
          id: me.id,
          username: me.username,
          first_name: me.first_name
        },
        webhook_set: webhook,
        commands_set: commands,
        webhook_info: info
      }, null, 2)
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        ok: false,
        error: error.message
      }, null, 2)
    };
  }
};
