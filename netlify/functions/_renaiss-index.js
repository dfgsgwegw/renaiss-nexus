const BASE = 'https://api.renaissos.com';

function authHeaders(extra = {}) {
  const headers = { accept: 'application/json', ...extra };
  if (process.env.RENAISS_KEY_ID && process.env.RENAISS_SECRET) {
    headers['X-Api-Key'] = process.env.RENAISS_KEY_ID;
    headers['X-Api-Secret'] = process.env.RENAISS_SECRET;
  }
  return headers;
}

async function renaissFetch(path, options = {}) {
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: authHeaders(options.headers || {})
  });
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : await response.text();
  if (!response.ok) {
    const err = new Error(data?.detail || data?.error || `Renaiss API ${response.status}`);
    err.status = response.status;
    err.data = data;
    err.rate = rateMeta(response);
    throw err;
  }
  return { data, rate: rateMeta(response), source: 'Renaiss OS Index' };
}

function rateMeta(response) {
  return {
    limit: response.headers.get('x-ratelimit-limit'),
    remaining: response.headers.get('x-ratelimit-remaining'),
    reset: response.headers.get('x-ratelimit-reset')
  };
}

function pathFromHref(href) {
  const m = String(href || '').match(/^\/card\/([^/]+)\/([^/]+)\/(.+)$/);
  return m ? { game: m[1], set: m[2], card: m[3] } : null;
}

function gradeLess(cardSlug) {
  return String(cardSlug || '').replace(/-(psa|bgs|cgc|sgc|raw|tag)-[^-]+(?:-[^-]+)*$/i, '');
}

async function indexTool(tool, args = {}) {
  const q = new URLSearchParams();
  switch (tool) {
    case 'health': return renaissFetch('/v1/health');
    case 'indices': return renaissFetch('/v1/indices');
    case 'index_detail': return renaissFetch(`/v1/indices/${encodeURIComponent(args.game || 'pokemon')}`);
    case 'featured':
      q.set('limit', String(Math.min(Number(args.limit) || 6, 24)));
      return renaissFetch(`/v1/cards/featured?${q}`);
    case 'search':
      q.set('q', String(args.q || '').slice(0, 80)); q.set('limit', String(Math.min(Number(args.limit) || 12, 30)));
      return renaissFetch(`/v1/search?${q}`);
    case 'recent_trades':
      q.set('limit', String(Math.min(Number(args.limit) || 12, 50)));
      return renaissFetch(`/v1/trades/recent?${q}`);
    case 'set': return renaissFetch(`/v1/sets/${encodeURIComponent(args.game)}/${encodeURIComponent(args.set)}`);
    case 'graded': return renaissFetch(`/v1/graded/${encodeURIComponent(args.cert)}`);
    case 'card': return cardRoute(args, '');
    case 'overview': return cardRoute(args, '/overview', true);
    case 'trades': {
      if (args.source) q.set('source', args.source);
      if (args.window) q.set('window', String(args.window));
      if (args.scope) q.set('scope', args.scope);
      q.set('limit', String(Math.min(Number(args.limit) || 50, 200)));
      return cardRoute(args, `/trades?${q}`);
    }
    case 'series':
      q.set('window', String(args.window || 30));
      return cardRoute(args, `/series?${q}`);
    case 'fmv_series':
      q.set('window', String(args.window || 30));
      return cardRoute(args, `/fmv-series?${q}`);
    default: throw new Error(`Unknown Index tool: ${tool}`);
  }
}

function cardRoute(args, suffix = '', overview = false) {
  if (args.id) return renaissFetch(`/v1/cards/by-id/${encodeURIComponent(args.id)}${suffix}`);
  if (args.rid) return renaissFetch(`/v1/cards/by-renaiss-id/${encodeURIComponent(args.rid)}${suffix}`);
  let parsed = pathFromHref(args.href);
  const game = args.game || parsed?.game;
  const set = args.set || parsed?.set;
  let card = args.card || parsed?.card;
  if (overview) card = gradeLess(card);
  if (!game || !set || !card) throw new Error('Card route needs href or game + set + card');
  return renaissFetch(`/v1/cards/${encodeURIComponent(game)}/${encodeURIComponent(set)}/${encodeURIComponent(card)}${suffix}`);
}

async function resolveFirstCard(query) {
  const searched = await indexTool('search', { q: query, limit: 5 });
  const first = searched.data?.results?.[0];
  return { first, searched };
}

module.exports = { renaissFetch, indexTool, resolveFirstCard, pathFromHref, authHeaders };
