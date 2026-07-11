const { authHeaders } = require('./_renaiss-index');
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method not allowed' };
  try {
    const contentType = event.headers['content-type'] || event.headers['Content-Type'];
    if (!contentType?.includes('multipart/form-data')) return json(400, { error: 'multipart/form-data required' });
    const body = Buffer.from(event.body || '', event.isBase64Encoded ? 'base64' : 'utf8');
    const res = await fetch('https://api.renaissos.com/v1/graded/by-image', {
      method: 'POST', headers: authHeaders({ 'content-type': contentType }), body
    });
    const text = await res.text();
    return { statusCode: res.status, headers: { 'content-type': res.headers.get('content-type') || 'text/event-stream', 'cache-control': 'no-store' }, body: text };
  } catch (e) { return json(500, { error: e.message }); }
};
function json(statusCode, payload) { return { statusCode, headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }; }
