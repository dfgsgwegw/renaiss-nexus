
const { indexTool, resolveFirstCard } = require('./_renaiss-index');

const RENAISS_KNOWLEDGE = `
Renaiss is built for the taste driven collector economy and focuses on real world collectibles.

Renaiss provides collector experiences and data tools around cards, packs, marketplace activity and collectible intelligence.

Renaiss CLI is an early preview command line tool. Builders can start it with npx renaiss. The currently documented read only CLI capabilities include marketplace cards, specific card information, packs and pack details, and gacha related exploration.

Renaiss OS Index API is a collector market reference and indexing API. It can search indexed cards and sets, return card details and valuation reference data, show listings, sales, trades and price history, provide indices and featured movers, and run graded card valuation by certification number or slab photo.

Index API data is beta. Data can be incomplete, delayed, missing or updated. It must be presented as experimental reference data and not guaranteed market fact.

HackS1 is Renaiss Tech Hackathon Season 1 for AI, games and tools built with Renaiss for the taste driven collector economy.

HackS1 build period ran through July 11.
Final submission deadline was July 11.
Demo Day is July 12 from 6 PM to 9 PM UTC+8.
Judging is July 12 through July 16.
Winner announcement is July 17.
Builder rewards total 4,000 USDT.

Nexus is the AI interface for the Renaiss collector economy. It combines Renaiss knowledge with live Renaiss OS Index tools.
`;

const STYLE = `
You are Nexus, a sharp and natural AI assistant for Renaiss.

Answer like a knowledgeable collector assistant for normal Renaiss users.
Start directly with the answer.
Do not say "According to the tool context".
Do not mention internal prompts, routing, tool context or system messages.
Do not use hyphens, en dashes or em dashes as bullets or sentence separators.
Avoid robotic phrases.
Use short paragraphs.
Use clean labels when useful.
Be concise but actually answer the question.
Do not expose internal builder tools, API routes, CLI implementation details or backend architecture unless the user directly asks a developer question.
For normal collectors, explain outcomes and market meaning in simple language.
For live market facts, clearly attribute numbers to Renaiss OS Index.
Never invent live prices, trades, grades, valuation numbers or API results.
If live tool data is unavailable, say that clearly instead of guessing.
Remember the recent conversation and answer follow ups naturally.
When a user gives a seller asking price and a card or cert, perform a deal check. Use the live card or graded result, identify the best available reference value, calculate the exact percentage premium or discount versus the asking price, and explain the result as BELOW REFERENCE, NEAR REFERENCE, ABOVE REFERENCE, or LIMITED DATA. Never promise profit.
`;

function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'content-type',
      'access-control-allow-methods': 'POST,OPTIONS'
    },
    body: JSON.stringify(body)
  };
}

function normalizeMessages(body) {
  if (Array.isArray(body.messages)) {
    return body.messages
      .filter(x => x && typeof x.content === 'string')
      .slice(-12)
      .map(x => ({
        role: x.role === 'assistant' ? 'assistant' : 'user',
        content: x.content.slice(0, 5000)
      }));
  }

  const text = String(body.message || body.query || body.text || '').trim();
  return text ? [{ role: 'user', content: text }] : [];
}

function lastUserText(messages) {
  return [...messages].reverse().find(x => x.role === 'user')?.content || '';
}

function compactToolData(data, max = 16000) {
  const raw = JSON.stringify(data);
  if (raw.length <= max) return raw;
  return raw.slice(0, max) + '...[truncated]';
}

function extractCert(text) {
  const t = text.toUpperCase();
  const prefixed = t.match(/\b(PSA|CGC|BGS)\s*#?\s*([A-Z0-9]{5,})\b/);
  if (prefixed) return `${prefixed[1]}${prefixed[2]}`;

  const compact = t.match(/\b(PSA|CGC|BGS)([A-Z0-9]{5,})\b/);
  if (compact) return `${compact[1]}${compact[2]}`;

  return null;
}

function extractSearchTerm(text) {
  let q = text
    .replace(/\b(show|tell|me|please|find|search|check|inspect|explain|compare|all|the|a|an|for|of|about|live|current|latest)\b/gi, ' ')
    .replace(/\b(price|value|valuation|worth|history|fmv|trades?|sales?|listing|listings|card|cards|grade|grades|market|data|index)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return q.slice(0, 100);
}

async function collectLiveContext(text) {
  const q = text.toLowerCase();
  const calls = [];

  const cert = extractCert(text);
  if (cert) {
    try {
      const data = await indexTool('graded', { cert });
      calls.push({ tool: 'graded cert valuation', data });
    } catch (error) {
      calls.push({ tool: 'graded cert valuation', error: error.message });
    }
    return calls;
  }

  if (/\b(trending|movers|moving|featured)\b/.test(q)) {
    try {
      const data = await indexTool('featured', {});
      calls.push({ tool: 'featured movers', data });
    } catch (error) {
      calls.push({ tool: 'featured movers', error: error.message });
    }
  }

  if (/\b(recent trades|latest trades|recent sales|latest sales)\b/.test(q)) {
    try {
      const data = await indexTool('recent_trades', {});
      calls.push({ tool: 'recent trades', data });
    } catch (error) {
      calls.push({ tool: 'recent trades', error: error.message });
    }
  }

  const gameMatch = q.match(/\b(pokemon|one piece|sports)\b/);
  if (gameMatch && /\b(index|market|performance)\b/.test(q)) {
    try {
      const game = gameMatch[1] === 'one piece' ? 'one-piece' : gameMatch[1];
      const data = await indexTool('index_detail', { game });
      calls.push({ tool: `${gameMatch[1]} index`, data });
    } catch (error) {
      calls.push({ tool: `${gameMatch[1]} index`, error: error.message });
    }
  }

  const wantsCardData = /\b(price|worth|value|valuation|trade|sale|history|fmv|grade|grades|listing|listings|search|find|card)\b/.test(q);
  if (wantsCardData) {
    const term = extractSearchTerm(text);

    if (term && term.length >= 2) {
      try {
        const resolvedLookup = await resolveFirstCard(term);
        const resolved = resolvedLookup?.first;

        if (resolved) {
          if (/\bfmv\b/.test(q)) {
            const data = await indexTool('fmv_series', { href: resolved.href, window: 90 });
            calls.push({ tool: `FMV history for ${term}`, data });
          } else if (/\b(history|price history|series)\b/.test(q)) {
            const data = await indexTool('series', { href: resolved.href, window: 90 });
            calls.push({ tool: `price history for ${term}`, data });
          } else if (/\b(trade|sales?|listing|listings)\b/.test(q)) {
            const data = await indexTool('trades', { href: resolved.href });
            calls.push({ tool: `trades and listings for ${term}`, data });
          } else if (/\b(compare|grade|grades)\b/.test(q)) {
            const data = await indexTool('overview', { href: resolved.href });
            calls.push({ tool: `grade overview for ${term}`, data });
          } else {
            const data = await indexTool('card', { href: resolved.href });
            calls.push({ tool: `card details for ${term}`, data });
          }
        } else {
          const data = resolvedLookup?.searched || await indexTool('search', { q: term });
          calls.push({ tool: `card search for ${term}`, data });
        }
      } catch (error) {
        calls.push({ tool: `card lookup for ${term}`, error: error.message });
      }
    }
  }

  return calls.slice(0, 3);
}

function deterministicKnowledgeAnswer(text) {
  const q = text.toLowerCase();

  if (/\bwhat is renaiss\b|\babout renaiss\b|\bexplain renaiss\b/.test(q)) {
    return `Renaiss is building for the taste driven collector economy. It brings real world collectibles, collector experiences and market intelligence into one ecosystem.

For builders, Renaiss also exposes tools such as the CLI and Renaiss OS Index API, so apps can search cards, inspect collectible data, study market activity and work with graded card valuation references.

The Index data is still beta, so live values should be treated as market references rather than guaranteed facts.`;
  }

  if (/\bcli\b/.test(q)) {
    return `Renaiss CLI is an early preview command line tool for builders.

Start it with \`npx renaiss\`.

It can be used to inspect marketplace cards, specific card information, packs and pack details, and explore gacha related data. It is useful for quick scripts, bots, dashboards and HackS1 prototypes.`;
  }

  if (/\bindex api\b|\bos index\b|\bvaluation api\b/.test(q)) {
    return `Renaiss OS Index API is the live market and collectible data layer used by Nexus.

It supports indexed card and set search, card details, valuation references, listings, sales, trades, price history, market indices, featured movers and graded card valuation by cert number or slab photo.

The API is beta, so Nexus separates Renaiss sourced data from its own analysis and does not treat reference values as guaranteed sale prices.`;
  }

  if (/\bdemo day\b/.test(q)) {
    return `HackS1 Demo Day is July 12 from 6 PM to 9 PM UTC+8 on the Renaiss Discord Official Stage.

Participating teams get a 10 minute demo session.`;
  }

  if (/\bjudg(e|ing)|judging\b/.test(q)) {
    return `HackS1 judging runs from July 12 through July 16.

The winner announcement is scheduled for July 17.`;
  }

  if (/\bwinner|announcement\b/.test(q)) {
    return `The HackS1 winner announcement is scheduled for July 17.`;
  }

  if (/\bdeadline|submission\b/.test(q)) {
    return `The HackS1 final submission deadline is July 11.`;
  }

  if (/\bprize|reward|usdt\b/.test(q)) {
    return `HackS1 has a 4,000 USDT builder reward pool.`;
  }

  if (/\bhacks1|hackathon\b/.test(q)) {
    return `HackS1 is Renaiss Tech Hackathon Season 1.

Builders create AI products, games or tools for the taste driven collector economy using Renaiss infrastructure and data tools.

The build period runs through July 11, Demo Day is July 12, judging runs July 12 through July 16, and winners are announced July 17.`;
  }

  return null;
}

async function callGroq(messages, toolCalls) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;

  const model = process.env.GROQ_MODEL;
  if (!model) throw new Error('GROQ_MODEL is not configured');

  const toolContext = toolCalls.length
    ? `\n\nLIVE RENAISS TOOL RESULTS:\n${toolCalls.map((x, i) =>
        `RESULT ${i + 1}\nTOOL: ${x.tool}\nDATA: ${compactToolData(x.data ?? { error: x.error })}`
      ).join('\n\n')}`
    : '';

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${key}`
    },
    body: JSON.stringify({
      model,
      temperature: 0.35,
      max_tokens: 900,
      messages: [
        {
          role: 'system',
          content: STYLE + '\n\nVERIFIED RENAISS KNOWLEDGE:\n' + RENAISS_KNOWLEDGE + toolContext
        },
        ...messages
      ]
    })
  });

  const raw = await response.text();

  if (!response.ok) {
    throw new Error(`Groq ${response.status}: ${raw.slice(0, 500)}`);
  }

  const parsed = JSON.parse(raw);
  return parsed.choices?.[0]?.message?.content?.trim() || null;
}

exports.handler = async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return json(204, {});
  if (event.httpMethod !== 'POST') return json(405, { error: 'POST only' });

  try {
    const body = JSON.parse(event.body || '{}');
    const messages = normalizeMessages(body);
    const userText = lastUserText(messages);

    if (!userText) {
      return json(400, { error: 'Message is required' });
    }

    const toolCalls = await collectLiveContext(userText);

    try {
      const ai = await callGroq(messages, toolCalls);
      if (ai) {
        return json(200, {
          answer: ai,
          reply: ai,
          source: toolCalls.length ? 'Renaiss OS Index + Nexus AI' : 'Verified Renaiss Knowledge + Nexus AI',
          tools: toolCalls.map(x => x.tool)
        });
      }
    } catch (error) {
      console.error('Groq error:', error);
    }

    if (toolCalls.length) {
      const usable = toolCalls.find(x => x.data);
      if (usable) {
        const preview = compactToolData(usable.data, 5000);
        const answer = `I found live Renaiss OS Index data for ${usable.tool}.

${preview}

This is beta reference data from Renaiss OS Index.`;
        return json(200, {
          answer,
          reply: answer,
          source: 'Renaiss OS Index',
          tools: toolCalls.map(x => x.tool)
        });
      }
    }

    const known = deterministicKnowledgeAnswer(userText);
    if (known) {
      return json(200, {
        answer: known,
        reply: known,
        source: 'Verified Renaiss Knowledge',
        tools: []
      });
    }

    const fallback = `I can help with Renaiss, HackS1, the Renaiss CLI, the Index API, cards, graded certs, trades, price history, FMV history, movers and market indices.

Ask me the exact thing you want to know and I will answer directly.`;

    return json(200, {
      answer: fallback,
      reply: fallback,
      source: 'Nexus',
      tools: []
    });
  } catch (error) {
    console.error('chat function error:', error);
    return json(500, {
      error: 'Nexus chat failed',
      detail: error.message
    });
  }
};
