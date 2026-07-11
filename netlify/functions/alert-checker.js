
const { getAlertStore } = require('./_alerts-store');
const { indexTool, resolveFirstCard } = require('./_renaiss-index');

async function tgSend(chatId, text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: String(text).slice(0, 4000),
      disable_web_page_preview: true
    })
  });
  if (!response.ok) console.error('Telegram send failed', response.status, await response.text());
}

function cardId(card) {
  return card?.href || card?.id || card?.renaissId || `${card?.name || ''}:${card?.grade || card?.gradeLabel || ''}`;
}

function cardPriceUsd(card) {
  const cents = Number(card?.priceUsdCents);
  return Number.isFinite(cents) ? cents / 100 : null;
}

async function resolveReferenceUsd(query) {
  const lookup = await resolveFirstCard(query);
  const first = lookup?.first;
  if (!first) return { first: null, priceUsd: null };

  let detail = null;
  try {
    detail = (await indexTool('card', { href: first.href })).data;
  } catch (_) {}

  const candidates = [
    detail?.priceUsdCents,
    detail?.bestEstimateUsdCents,
    detail?.fmvUsdCents,
    first?.priceUsdCents
  ].map(Number).filter(Number.isFinite);

  return {
    first,
    detail,
    priceUsd: candidates.length ? candidates[0] / 100 : null
  };
}

exports.handler = async () => {
  const store = await getAlertStore();
  const listing = await store.list({ prefix: 'chat/' });
  const featuredResponse = await indexTool('featured', { limit: 24 });
  const featured = featuredResponse.data?.cards || [];
  const featuredIds = featured.map(cardId).filter(Boolean);
  const today = new Date().toISOString().slice(0, 10);

  for (const blob of listing.blobs) {
    try {
      const alerts = await store.get(blob.key, { type: 'json', consistency: 'strong' });
      if (!alerts?.chatId) continue;
      let changed = false;

      for (const watch of alerts.priceWatches || []) {
        try {
          const resolved = await resolveReferenceUsd(watch.query);
          if (resolved.priceUsd === null) continue;

          watch.lastReferenceUsd = Number(resolved.priceUsd.toFixed(2));
          changed = true;

          if (resolved.priceUsd <= Number(watch.targetUsd) && !watch.triggeredAt) {
            watch.triggeredAt = new Date().toISOString();
            await tgSend(alerts.chatId,
`PRICE TARGET HIT

${resolved.first?.name || watch.query}

Current Renaiss reference: $${resolved.priceUsd.toFixed(2)}
Your target: $${Number(watch.targetUsd).toFixed(2)}

Nexus found the available reference at or below your target. Renaiss Index data is beta reference data, not a guaranteed sale price.`);
          }
        } catch (error) {
          console.error('watch failed', watch.query, error.message);
        }
      }

      const previous = Array.isArray(alerts.featuredSnapshot) ? alerts.featuredSnapshot : [];
      const added = featured.filter(card => !previous.includes(cardId(card)));

      if (previous.length && added.length && alerts.radar) {
        const lines = added.slice(0, 5).map(card => {
          const price = cardPriceUsd(card);
          return `${card.name}${card.gradeLabel || card.grade ? ` · ${card.gradeLabel || card.grade}` : ''}${price !== null ? ` · $${price.toFixed(0)}` : ''}`;
        });
        await tgSend(alerts.chatId, `NEW CARD RADAR\n\n${lines.join('\n')}\n\nNew cards appeared in the latest featured Renaiss Index snapshot.`);
      }

      if (previous.length && added.length && alerts.movers) {
        const top = featured.slice(0, 5).map((card, i) => {
          const price = cardPriceUsd(card);
          return `${i + 1}. ${card.name}${price !== null ? ` · $${price.toFixed(0)}` : ''}`;
        });
        await tgSend(alerts.chatId, `MARKET SNAPSHOT CHANGED\n\n${top.join('\n')}\n\nThe live featured Renaiss Index snapshot changed. Open /movers for a Nexus explanation.`);
      }

      if (alerts.daily && alerts.lastDailyDate !== today) {
        const recent = await indexTool('recent_trades', { limit: 5 });
        const tradeCount = recent.data?.trades?.length || recent.data?.items?.length || recent.data?.sales?.length || 0;
        const top = featured.slice(0, 3).map((card, i) => {
          const price = cardPriceUsd(card);
          return `${i + 1}. ${card.name}${price !== null ? ` · $${price.toFixed(0)}` : ''}`;
        });
        await tgSend(alerts.chatId,
`DAILY NEXUS PULSE

Featured now
${top.join('\n') || 'No featured cards returned'}

Recent activity records loaded: ${tradeCount}

Use /movers for a live explanation or /deal to check an offer.`);
        alerts.lastDailyDate = today;
        changed = true;
      }

      alerts.featuredSnapshot = featuredIds;
      changed = true;

      if (changed) await store.setJSON(blob.key, alerts);
    } catch (error) {
      console.error('alert user failed', blob.key, error);
    }
  }
};

exports.config = { schedule: '@hourly' };
