const { indexTool } = require('./_renaiss-index');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return out(405, { error: 'Method not allowed' });
  try {
    const { tool, args = {} } = JSON.parse(event.body || '{}');
    const result = await indexTool(tool, args);
    return out(200, { ok: true, tool, ...result, partnerAuth: Boolean(process.env.RENAISS_KEY_ID && process.env.RENAISS_SECRET) });
  } catch (error) {
    return out(error.status || 400, { ok: false, error: error.message, detail: error.data || null, rate: error.rate || null });
  }
};
function out(statusCode, payload) { return { statusCode, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify(payload) }; }
