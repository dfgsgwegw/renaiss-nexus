
const {
  getUserAlerts,
  saveUserAlerts,
  getChatHistory,
  saveChatHistory
} = require('./_alerts-store');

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

function siteOrigin(event) {
  const host = event.headers['x-forwarded-host'] || event.headers.host;
  const proto = event.headers['x-forwarded-proto'] || 'https';
  return `${proto}://${host}`;
}

async function telegram(method, payload) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN is missing');

  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await response.json();
  if (!data.ok) throw new Error(data.description || `Telegram ${method} failed`);
  return data.result;
}

async function send(chatId, text, replyTo) {
  const payload = {
    chat_id: chatId,
    text: String(text).slice(0, 4000),
    disable_web_page_preview: true
  };

  if (replyTo) payload.reply_to_message_id = replyTo;
  return telegram('sendMessage', payload);
}

async function setMenu() {
  return telegram('setMyCommands', { commands: COMMANDS });
}

async function askNexus(event, chatId, userText) {
  let history = [];

  try {
    history = await getChatHistory(chatId);
  } catch (error) {
    console.error('history read failed', error);
  }

  const messages = [
    ...history,
    { role: 'user', content: userText }
  ].slice(-12);

  const response = await fetch(
    `${siteOrigin(event)}/.netlify/functions/chat`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages })
    }
  );

  const raw = await response.text();
  let data;

  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error(`Nexus returned invalid response: ${raw.slice(0, 250)}`);
  }

  if (!response.ok) {
    throw new Error(data.detail || data.error || `Nexus HTTP ${response.status}`);
  }

  const answer = data.answer || data.reply;

  if (!answer) {
    throw new Error('Nexus returned no answer');
  }

  try {
    await saveChatHistory(chatId, [
      ...messages,
      { role: 'assistant', content: answer }
    ]);
  } catch (error) {
    console.error('history save failed', error);
  }

  return answer;
}

function parsePriceWatch(input) {
  const match = input.match(/^(.+?)\s+\$?(\d+(?:\.\d+)?)$/);
  return match
    ? { query: match[1].trim(), targetUsd: Number(match[2]) }
    : null;
}

async function replyWithAI(event, msg, chatId, text) {
  try {
    const answer = await askNexus(event, chatId, text);
    await send(chatId, answer, msg.message_id);
  } catch (error) {
    console.error('Nexus AI failed', error);

    await send(
      chatId,
      `Nexus could not complete that answer right now.

Error: ${error.message}

Try the same question again or use /start to see shortcuts.`,
      msg.message_id
    );
  }
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 200, body: 'ok' };
  }

  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;

  if (
    expected &&
    event.headers['x-telegram-bot-api-secret-token'] !== expected
  ) {
    return { statusCode: 403, body: 'forbidden' };
  }

  if (!process.env.TELEGRAM_BOT_TOKEN) {
    return { statusCode: 200, body: 'telegram disabled' };
  }

  let msg;
  let chatId;

  try {
    const update = JSON.parse(event.body || '{}');
    msg = update.message;
    const text = msg?.text?.trim();

    if (!msg || !text) {
      return { statusCode: 200, body: 'ok' };
    }

    chatId = String(msg.chat.id);

    const commandMatch = text.match(
      /^\/([a-z_]+)(?:@\w+)?(?:\s+([\s\S]+))?$/i
    );

    const command = commandMatch?.[1]?.toLowerCase();
    const input = commandMatch?.[2]?.trim() || '';

    if (command === 'start') {
      await setMenu();

      await send(
        chatId,
`NEXUS COLLECTOR COPILOT

Talk to me normally.

Try:

What can you do?

Is Pikachu PSA 10 moving right now?

Seller wants $900 for PSA52269439. Is that expensive?

What about recent trades?

Compare it with Charizard PSA 10.

Shortcuts:
/deal
/cert
/watch
/watchlist
/movers
/movers_on
/radar_on
/daily_on`,
        msg.message_id
      );

      return { statusCode: 200, body: 'ok' };
    }

    if (command === 'deal') {
      if (!input) {
        await send(
          chatId,
          'Usage: /deal <card or cert> <seller price>\nExample: /deal PSA52269439 900',
          msg.message_id
        );
      } else {
        await replyWithAI(
          event,
          msg,
          chatId,
          `Seller offer deal check: ${input}. Compare the seller asking price with the available Renaiss reference. Calculate the premium or discount percentage and explain the market context. Do not promise profit.`
        );
      }

      return { statusCode: 200, body: 'ok' };
    }

    if (command === 'cert') {
      if (!input) {
        await send(
          chatId,
          'Usage: /cert <PSA, CGC or BGS cert>\nExample: /cert PSA52269439',
          msg.message_id
        );
      } else {
        await replyWithAI(event, msg, chatId, input);
      }

      return { statusCode: 200, body: 'ok' };
    }

    if (command === 'watch') {
      const watch = parsePriceWatch(input);

      if (!watch) {
        await send(
          chatId,
          'Usage: /watch <card> <target USD>\nExample: /watch Pikachu PSA 10 700',
          msg.message_id
        );

        return { statusCode: 200, body: 'ok' };
      }

      try {
        const alerts = await getUserAlerts(chatId);

        alerts.priceWatches.push({
          id: Date.now().toString(36),
          query: watch.query,
          targetUsd: watch.targetUsd,
          lastReferenceUsd: null,
          createdAt: new Date().toISOString()
        });

        alerts.priceWatches = alerts.priceWatches.slice(-10);

        await saveUserAlerts(alerts);

        await send(
          chatId,
          `Price watch active for ${watch.query} at $${watch.targetUsd}.

I will check the available Renaiss reference every hour and message you when the target is reached.`,
          msg.message_id
        );
      } catch (error) {
        console.error('watch save failed', error);

        await send(
          chatId,
          `I could not save that watch yet.

Error: ${error.message}`,
          msg.message_id
        );
      }

      return { statusCode: 200, body: 'ok' };
    }

    if (command === 'watchlist') {
      try {
        const alerts = await getUserAlerts(chatId);

        if (!alerts.priceWatches.length) {
          await send(
            chatId,
            'No price watches yet.\n\nAdd one with:\n/watch Pikachu PSA 10 700',
            msg.message_id
          );
        } else {
          const lines = alerts.priceWatches.map(
            (w, i) =>
              `${i + 1}. ${w.query}\nTarget $${w.targetUsd}${
                w.lastReferenceUsd
                  ? `\nLast reference $${w.lastReferenceUsd}`
                  : ''
              }`
          );

          await send(
            chatId,
            `Your watchlist\n\n${lines.join('\n\n')}`,
            msg.message_id
          );
        }
      } catch (error) {
        await send(
          chatId,
          `I could not load your watchlist.

Error: ${error.message}`,
          msg.message_id
        );
      }

      return { statusCode: 200, body: 'ok' };
    }

    if (command === 'unwatch') {
      try {
        const index = Number(input) - 1;
        const alerts = await getUserAlerts(chatId);

        if (
          !Number.isInteger(index) ||
          index < 0 ||
          index >= alerts.priceWatches.length
        ) {
          await send(
            chatId,
            'Usage: /unwatch <watch number>\nSee numbers with /watchlist',
            msg.message_id
          );
        } else {
          const [removed] = alerts.priceWatches.splice(index, 1);
          await saveUserAlerts(alerts);
          await send(
            chatId,
            `Removed watch: ${removed.query}`,
            msg.message_id
          );
        }
      } catch (error) {
        await send(
          chatId,
          `I could not update the watchlist.

Error: ${error.message}`,
          msg.message_id
        );
      }

      return { statusCode: 200, body: 'ok' };
    }

    if (command === 'movers') {
      await replyWithAI(
        event,
        msg,
        chatId,
        'Show current featured market movers and tell me what stands out. Keep it compact for Telegram.'
      );

      return { statusCode: 200, body: 'ok' };
    }

    if (
      ['movers_on', 'radar_on', 'daily_on', 'alerts_off'].includes(command)
    ) {
      try {
        const alerts = await getUserAlerts(chatId);

        if (command === 'movers_on') alerts.movers = true;
        if (command === 'radar_on') alerts.radar = true;
        if (command === 'daily_on') alerts.daily = true;

        if (command === 'alerts_off') {
          alerts.movers = false;
          alerts.radar = false;
          alerts.daily = false;
        }

        await saveUserAlerts(alerts);

        const labels = {
          movers_on: 'Market mover alerts enabled.',
          radar_on: 'New card radar enabled.',
          daily_on: 'Daily market pulse enabled.',
          alerts_off: 'Proactive alerts disabled. Price watches remain saved.'
        };

        await send(chatId, labels[command], msg.message_id);
      } catch (error) {
        console.error('alert settings failed', error);

        await send(
          chatId,
          `I could not save that alert setting yet.

Error: ${error.message}`,
          msg.message_id
        );
      }

      return { statusCode: 200, body: 'ok' };
    }

    const botUsername = process.env.TELEGRAM_BOT_USERNAME || '';

    const mentioned =
      botUsername &&
      text.toLowerCase().includes('@' + botUsername.toLowerCase());

    const directPrivateChat = msg.chat?.type === 'private';
    const repliedToBot = msg.reply_to_message?.from?.is_bot;

    const triggered =
      directPrivateChat ||
      command === 'nexus' ||
      repliedToBot ||
      mentioned ||
      /renaiss|psa|cgc|bgs|card|price|worth|trade|fmv|collector|seller|deal|cheap|expensive|moving|movers/i.test(text);

    if (!triggered) {
      return { statusCode: 200, body: 'ignored' };
    }

    const clean = text
      .replace(/^\/nexus(@\w+)?/i, '')
      .replace(
        botUsername ? new RegExp('@' + botUsername, 'ig') : /$^/,
        ''
      )
      .trim() || 'What can you help me with?';

    await replyWithAI(event, msg, chatId, clean);

    return { statusCode: 200, body: 'ok' };
  } catch (error) {
    console.error('telegram handler error', error);

    if (chatId && msg) {
      try {
        await send(
          chatId,
          `Nexus bot hit an error.

${error.message}`,
          msg.message_id
        );
      } catch (_) {}
    }

    return { statusCode: 200, body: 'error handled' };
  }
};
