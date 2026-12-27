// Aviso de estado de pedidos de Robux vía Gamepass (webhook firmado del proveedor de entrega automática).
// URL neutra a propósito. Verifica la firma con la clave del servidor; sin firma válida responde 401.
const gp = require('./_rbxcrate');

async function readRaw(req) {
  const chunks = []; let n = 0;
  if (req.readable !== false && !req.readableEnded && typeof req[Symbol.asyncIterator] === 'function') {
    try { for await (const c of req) { chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)); n += c.length; if (n > 100000) return null; } } catch (_) {}
  }
  if (chunks.length) return Buffer.concat(chunks).toString('utf8');
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  if (req.body && typeof req.body === 'object') return JSON.stringify(req.body);
  return '';
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  let out;
  try {
    const raw = req.method === 'POST' ? await readRaw(req) : '';
    out = raw == null ? { status: 413, body: { ok: false } } : await gp.handleWebhook(req.method, raw);
  } catch (_) {
    out = { status: 500, body: { ok: false } };
  }
  res.statusCode = out.status;
  res.end(JSON.stringify(out.body));
};
