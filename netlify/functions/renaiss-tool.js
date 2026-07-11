const { execFile } = require('node:child_process');
const path = require('node:path');
const { promisify } = require('node:util');
const execFileAsync = promisify(execFile);

const bin = path.join(process.cwd(), 'node_modules', '.bin', process.platform === 'win32' ? 'renaiss.cmd' : 'renaiss');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method not allowed' };
  try {
    const body = JSON.parse(event.body || '{}');
    const tool = String(body.tool || '');
    const value = String(body.value || '').trim();
    let args = [];
    if (tool === 'marketplace') {
      if (value.length < 3) throw new Error('Search must be at least 3 characters.');
      args = ['marketplace', '--search', value, '--limit', '8', '--json'];
    } else if (tool === 'card') {
      if (!value) throw new Error('Enter a token ID.');
      args = ['card', value, '--price', '--activities', '--json'];
    } else if (tool === 'packs') {
      args = value ? ['packs', value, '--json'] : ['packs', '--json'];
    } else {
      throw new Error('Unknown Renaiss tool.');
    }
    const { stdout } = await execFileAsync(bin, args, { timeout: 15000, maxBuffer: 1024 * 1024 * 4 });
    let data;
    try { data = JSON.parse(stdout); } catch { data = { raw: stdout.trim() }; }
    return json(200, { ok: true, source: 'Renaiss CLI', tool, data });
  } catch (error) {
    return json(400, { ok: false, error: error.message || 'Tool call failed' });
  }
};

function json(statusCode, payload) {
  return { statusCode, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify(payload) };
}
