// Entrega automática de Robux vía Gamepass con el proveedor configurado en RBXCRATE_API_KEY (solo servidor).
// El nombre del proveedor NO debe salir en respuestas públicas: este archivo es interno (prefijo "_", no es una función de Vercel).
// Tablas privadas (solo service_role): kiwi_gp_dispatch (estado por pedido) y kiwi_gp_dispatch_cfg (since = desde cuándo se despacha).
const crypto = require('crypto');

const BASE = 'https://rbxcrate.com/api';
const TABLE = 'kiwi_gp_dispatch';
const MAX_ATTEMPTS = 6;
const LOCK_MS = 90000;

const env = k => String(process.env[k] || '').trim();
const apiKey = () => env('RBXCRATE_API_KEY');
const enabled = () => !!apiKey();
const SB_URL = () => {
  let u = env('SUPABASE_URL') || 'https://ykxyiamlvlppcyfzyvzr.supabase.co';
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  return u.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
};

let _fetch = (...a) => fetch(...a);
const setFetch = f => { _fetch = f || ((...a) => fetch(...a)); };

async function fetchJson(url, opts, ms) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms || 15000);
  try {
    const r = await _fetch(url, Object.assign({}, opts, { signal: ctrl.signal }));
    const text = await r.text();
    let json = null; try { json = text ? JSON.parse(text) : null; } catch (_) { json = { raw: String(text).slice(0, 300) }; }
    return { ok: r.ok, status: r.status, json };
  } finally { clearTimeout(t); }
}

// ---------- Supabase (service role, REST) ----------
async function sbRest(path, opts, ms) {
  const key = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!key) throw new Error('Falta SUPABASE_SERVICE_ROLE_KEY');
  const o = Object.assign({}, opts || {});
  o.headers = Object.assign({ apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, o.headers || {});
  const r = await fetchJson(SB_URL() + '/rest/v1/' + path, o, ms || 10000);
  if (!r.ok) throw new Error('Supabase ' + r.status + ' ' + String((r.json && (r.json.message || r.json.error)) || '').slice(0, 160));
  return r.json;
}
const q = s => encodeURIComponent(String(s));

// ---------- Proveedor ----------
async function provCall(method, path, body, ms) {
  const key = apiKey();
  if (!key) return { ok: false, status: 0, json: null, skipped: true };
  const opts = { method, headers: { 'api-key': key, Accept: 'application/json' } };
  if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  try { return await fetchJson(BASE + path, opts, ms || 20000); }
  catch (e) { return { ok: false, status: 0, json: null, network: true, error: String(e && e.name === 'AbortError' ? 'timeout' : (e && e.message) || 'network') }; }
}
const getStock = () => provCall('GET', '/orders/stock');
const getBalance = () => provCall('GET', '/shared/balance');
const getOrderInfo = orderId => provCall('POST', '/orders/info', { orderId: String(orderId) });

function unwrapOrder(j) {
  if (!j || typeof j !== 'object') return null;
  if (j.data && typeof j.data === 'object') {
    if (j.data.order && typeof j.data.order === 'object') return j.data.order;
    if (j.data.uuid || j.data.status) return j.data;
  }
  if (j.order && typeof j.order === 'object') return j.order;
  if (j.uuid || j.status) return j;
  return null;
}

// ---------- Reglas de Robux vía Gamepass ----------
// Kiwii vende Robux "netos": el comprador crea un pase de ceil(neto / 0.7) para recibir el total (la tienda cubre el 30%).
// El proveedor espera en robuxAmount el PRECIO DEL PASE (con el 30%), según su ejemplo de integración.
function gamepassPriceForNet(net) {
  const n = Math.floor(Number(net));
  if (!(n > 0)) return 0;
  let p = Math.ceil(n / 0.7 - 1e-9);
  while (Math.floor(p * 0.7 + 1e-9) < n) p++;
  while (p > 1 && Math.floor((p - 1) * 0.7 + 1e-9) >= n) p--;
  return p;
}
function robuxInfo(title) {
  const t = String(title || '').trim();
  let m = /^(\d+)\s*Robux\s*\(\s*(V[ií]a Gamepass|Oferta especial · Gamepass)\s*\)\s*$/i.exec(t);
  if (m) return { qty: Number(m[1]) };
  m = /^(\d+)\s+Robux via Gamepass(?:\s*\([^)]*\))?\s*$/i.exec(t);
  return m ? { qty: Number(m[1]) } : null;
}
function isGamepassOrder(o) {
  if (!o) return false;
  if (robuxInfo(o.title)) return true;
  return /robux via gamepass/i.test(String(o.method || '')) && /^\s*\d+\s/.test(String(o.title || ''));
}
function netRobux(o) {
  const a = robuxInfo(o && o.title);
  if (a && a.qty > 0) return a.qty;
  const m = /^\s*(\d+)\s/.exec(String((o && o.title) || ''));
  return m ? Number(m[1]) : 0;
}
const extOrderId = id => 'kiwii-' + String(id).trim();
function orderIdFromExt(ext) {
  const m = /^kiwii-(.+)$/.exec(String(ext || '').trim());
  return m ? m[1] : null;
}

// Link opcional que deja el comprador: pase (game-pass/<id>), experiencia (games/<id> o experiences/<id>) o un número suelto.
function parseExtra(extra) {
  const s = String(extra || '').trim();
  if (!s || s.length > 300) return {};
  // Solo un ID numérico suelto (5 a 15 dígitos) ...
  let m = /^#?\s*(\d{5,15})$/.exec(s);
  if (m) return { bareId: Number(m[1]) };
  // ... o un link de Roblox. Cualquier otro texto (correos, teléfonos, texto libre) se ignora.
  if (/\s/.test(s) || s.includes('@')) return {};
  let u;
  try { u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : 'https://' + s); } catch (_) { return {}; }
  if (!/^https?:$/.test(u.protocol)) return {};
  const host = u.hostname.toLowerCase();
  if (host !== 'roblox.com' && !host.endsWith('.roblox.com')) return {};
  const path = u.pathname;
  m = /\/game-?pass(?:es)?\/(\d{1,15})(?:\/|$)/i.exec(path);
  if (m) return { gamepassId: Number(m[1]) };
  // Panel de creador: create.roblox.com/dashboard/creations/experiences/<universo>/passes/<pase>/...
  m = /\/passes\/(\d{1,15})(?:\/|$)/i.exec(path);
  if (m) return { gamepassId: Number(m[1]) };
  m = /\/(?:games|experiences)\/(\d{1,15})(?:\/|$)/i.exec(path);
  if (m) return { placeId: Number(m[1]) };
  return {};
}

async function gamepassInfo(id) {
  try {
    const r = await fetchJson('https://apis.roblox.com/game-passes/v1/game-passes/' + q(id) + '/product-info', { headers: { Accept: 'application/json' } }, 8000);
    if (r.ok && r.json && (r.json.TargetId || r.json.PriceInRobux != null)) return { id: Number(id), price: Number(r.json.PriceInRobux), forSale: r.json.IsForSale !== false };
  } catch (_) {}
  return null;
}
async function placeExists(id) {
  try {
    const r = await fetchJson('https://apis.roblox.com/universes/v1/places/' + q(id) + '/universe', { headers: { Accept: 'application/json' } }, 8000);
    return !!(r.ok && r.json && Number(r.json.universeId) > 0);
  } catch (_) { return false; }
}

// Devuelve { payload } o { skip: motivo } (no se envía; queda para entrega manual).
async function buildPayload(order) {
  const net = netRobux(order);
  if (!(net >= 5)) return { skip: 'cantidad de Robux inválida (' + net + ')' };
  const username = String(order.target_user || '').trim().replace(/^@/, '');
  const ex = parseExtra(order.extra);
  let gamepassId = ex.gamepassId || null, placeId = ex.placeId || null;
  if (ex.bareId) {
    const gp = await gamepassInfo(ex.bareId);
    if (gp) gamepassId = ex.bareId;
    else if (await placeExists(ex.bareId)) placeId = ex.bareId;
  }
  if (!gamepassId && !/^[A-Za-z0-9_]{3,32}$/.test(username)) return { skip: 'usuario de Roblox inválido' };
  let amount = gamepassPriceForNet(net);
  if (gamepassId) {
    const gp = await gamepassInfo(gamepassId);
    if (gp && gp.price > 0) {
      // Si el pase cuesta exactamente lo que la tienda indicó, se usa ese precio; si no, se manda el esperado y el proveedor valida.
      if (gp.price === amount || Math.floor(gp.price * 0.7 + 1e-9) >= net) amount = gp.price === amount ? amount : gp.price;
      if (Math.floor(gp.price * 0.7 + 1e-9) < net) return { skip: 'el pase indicado cuesta ' + gp.price + ' Robux, menos de lo necesario para ' + net + ' netos' };
    }
  }
  const payload = { orderId: extOrderId(order.id), robuxAmount: amount, isPreOrder: true, checkOwnership: false };
  if (username && /^[A-Za-z0-9_]{3,32}$/.test(username)) payload.robloxUsername = username;
  if (gamepassId) payload.gamepassId = gamepassId;
  else if (placeId) payload.placeId = placeId;
  if (!payload.robloxUsername && !payload.gamepassId) return { skip: 'faltan usuario de Roblox y pase' };
  return { payload, net, gamepassId, placeId };
}

async function createGamepassOrder(payload) {
  const r = await provCall('POST', '/orders/gamepass', payload, 25000);
  if (r.skipped) return { ok: false, skipped: true };
  const code = r.json && (r.json.code || (r.json.data && r.json.data.code));
  if (r.status === 201 || r.status === 200) {
    const o = unwrapOrder(r.json) || {};
    return { ok: true, uuid: o.uuid || null, status: o.status || 'Pending', order: o };
  }
  if (r.status === 409 || code === 'ORDER_ALREADY_EXISTS') {
    const o = unwrapOrder(r.json) || {};
    return { ok: true, duplicate: true, uuid: o.uuid || null, status: o.status || null, order: o };
  }
  const msg = String((r.json && (r.json.message || r.json.error)) || r.error || ('HTTP ' + r.status)).slice(0, 200);
  // Reintentables: red/timeout, 402 sin stock (aunque con isPreOrder no debería), 429 límite diario, 5xx
  const retry = r.network || r.status === 0 || r.status === 402 || r.status === 429 || r.status >= 500;
  return { ok: false, retry, status: r.status, code: code || null, error: msg };
}

// ---------- Estado privado ----------
async function getDispatch(orderId) {
  const rows = await sbRest(TABLE + '?order_id=eq.' + q(orderId) + '&limit=1');
  return Array.isArray(rows) && rows[0] ? rows[0] : null;
}
async function patchDispatch(orderId, patch, extraFilter) {
  return sbRest(TABLE + '?order_id=eq.' + q(orderId) + (extraFilter || ''), {
    method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(Object.assign({ updated_at: new Date().toISOString() }, patch))
  });
}
async function getSince() {
  const rows = await sbRest('kiwi_gp_dispatch_cfg?id=eq.1&select=since');
  return Array.isArray(rows) && rows[0] ? Date.parse(rows[0].since) : null;
}
async function getOrder(orderId) {
  const rows = await sbRest('compras?id=eq.' + q(orderId) + '&select=id,title,method,status,target_user,extra,category,created_at,paid_usdt,refunded_at&limit=1');
  return Array.isArray(rows) && rows[0] ? rows[0] : null;
}

const FINAL_STATES = new Set(['sent', 'completed', 'failed', 'skipped', 'provider_error', 'provider_cancelled']);

// Despacha UN pedido si corresponde. Idempotente: la fila en kiwi_gp_dispatch + orderId determinístico evitan duplicados.
async function dispatchOrder(orderId, opts) {
  opts = opts || {};
  if (!enabled()) return { order_id: orderId, result: 'disabled' };
  const order = await getOrder(orderId);
  if (!order) return { order_id: orderId, result: 'not_found' };
  if (!isGamepassOrder(order)) return { order_id: orderId, result: 'not_gamepass' };
  if (String(order.status) !== 'confirmed' || order.refunded_at) return { order_id: orderId, result: 'status_' + order.status };
  if (!(Number(order.paid_usdt) > 0)) return { order_id: orderId, result: 'unpaid' };
  const since = opts.since !== undefined ? opts.since : await getSince();
  if (!since || !(Date.parse(order.created_at) >= since)) return { order_id: orderId, result: 'before_activation' };

  const now = Date.now();
  let rec = await getDispatch(orderId);
  if (!rec) {
    const ins = await sbRest(TABLE + '?on_conflict=order_id', {
      method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
      body: JSON.stringify({ order_id: String(orderId), ext_order_id: extOrderId(orderId), state: 'sending', attempts: 1, locked_at: new Date(now).toISOString() })
    });
    if (Array.isArray(ins) && ins[0]) rec = Object.assign({}, ins[0], { _claimed: true });
    else rec = await getDispatch(orderId);
  }
  if (!rec) return { order_id: orderId, result: 'claim_failed' };
  if (!rec._claimed) {
    if (FINAL_STATES.has(rec.state)) return { order_id: orderId, result: 'already_' + rec.state };
    const locked = rec.locked_at ? Date.parse(rec.locked_at) : 0;
    if (rec.state === 'sending' && now - locked < LOCK_MS) return { order_id: orderId, result: 'in_progress' };
    if (rec.state === 'retry' && rec.next_try_at && Date.parse(rec.next_try_at) > now) return { order_id: orderId, result: 'retry_later' };
    // tomar el lock de forma condicional (solo si nadie lo cambió)
    const claimed = await patchDispatch(orderId, { state: 'sending', locked_at: new Date(now).toISOString(), attempts: (Number(rec.attempts) || 0) + 1 },
      '&state=eq.' + q(rec.state) + (rec.locked_at ? '&locked_at=eq.' + q(rec.locked_at) : '&locked_at=is.null'));
    if (!Array.isArray(claimed) || !claimed[0]) return { order_id: orderId, result: 'in_progress' };
    rec = claimed[0];
  }

  const built = await buildPayload(order);
  if (built.skip) {
    await patchDispatch(orderId, { state: 'skipped', last_error: built.skip, locked_at: null });
    return { order_id: orderId, result: 'skipped', reason: built.skip };
  }
  const r = await createGamepassOrder(built.payload);
  const base = { robux_net: built.net, robux_sent: built.payload.robuxAmount, gamepass_id: built.gamepassId || null, place_id: built.placeId || null, locked_at: null };
  if (r.ok) {
    await patchDispatch(orderId, Object.assign(base, { state: 'sent', provider_uuid: r.uuid, provider_status: r.status, last_error: null }));
    if (r.status === 'Completed') await applyProviderStatus(orderId, 'Completed', null, r.uuid);
    return { order_id: orderId, result: r.duplicate ? 'duplicate' : 'sent', provider_status: r.status };
  }
  const attempts = Number(rec.attempts) || 1;
  if (r.retry && attempts < MAX_ATTEMPTS) {
    const wait = Math.min(30, 2 * Math.pow(2, attempts - 1)) * 60000;
    await patchDispatch(orderId, Object.assign(base, { state: 'retry', last_error: ('HTTP ' + r.status + ' ' + (r.code || '') + ' ' + r.error).trim(), next_try_at: new Date(now + wait).toISOString() }));
    return { order_id: orderId, result: 'retry', error: r.error };
  }
  await patchDispatch(orderId, Object.assign(base, { state: 'failed', last_error: ('HTTP ' + r.status + ' ' + (r.code || '') + ' ' + r.error).trim() }));
  return { order_id: orderId, result: 'failed', error: r.error };
}

// Revisa pedidos de Robux vía Gamepass pagados (confirmed) creados después de la activación y despacha los que falten.
async function sweep(limit) {
  if (!enabled()) return { skipped: 'disabled' };
  const since = await getSince();
  if (!since) return { skipped: 'no_cfg' };
  const sinceIso = new Date(since).toISOString();
  const rows = await sbRest('compras?status=eq.confirmed&refunded_at=is.null&created_at=gte.' + q(sinceIso)
    + '&or=(title.ilike.*gamepass*,method.ilike.*gamepass*)&select=id,title,method&order=created_at.asc&limit=' + (limit || 10) * 3);
  const out = [];
  for (const o of (Array.isArray(rows) ? rows : [])) {
    if (!isGamepassOrder(o)) continue;
    if (out.length >= (limit || 10)) break;
    try { out.push(await dispatchOrder(o.id, { since })); } catch (e) { out.push({ order_id: o.id, result: 'error', error: String(e.message).slice(0, 160) }); }
  }
  // reintentos pendientes
  try {
    const rt = await sbRest(TABLE + '?state=eq.retry&next_try_at=lte.' + q(new Date().toISOString()) + '&select=order_id&limit=5');
    for (const d of (Array.isArray(rt) ? rt : [])) { try { out.push(await dispatchOrder(d.order_id, { since })); } catch (_) {} }
  } catch (_) {}
  return { checked: out.length, results: out };
}

// ---------- Webhook ----------
function signPayload(obj, key) {
  return crypto.createHash('md5').update(Buffer.from(JSON.stringify(obj), 'utf8').toString('base64') + key).digest('hex');
}
function verifyWebhookSign(body, key) {
  key = key == null ? apiKey() : String(key);
  if (!key || !body || typeof body !== 'object' || Array.isArray(body)) return false;
  const sign = typeof body.sign === 'string' ? body.sign.trim().toLowerCase() : '';
  if (!/^[0-9a-f]{32}$/.test(sign)) return false;
  const data = Object.assign({}, body); delete data.sign;
  const expected = signPayload(data, key);
  const a = Buffer.from(expected), b = Buffer.from(sign);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Aplica el estado informado por el proveedor. Idempotente (los avisos pueden repetirse).
async function applyProviderStatus(orderId, status, error, uuid) {
  const order = await getOrder(orderId);
  if (!order || !isGamepassOrder(order)) return { ok: true, ignored: 'unknown_order' };
  let rec = await getDispatch(orderId);
  if (!rec) {
    // Pedido que no despachamos nosotros (p. ej. creado a mano en el panel del proveedor): solo se registra si es nuestro id.
    const ins = await sbRest(TABLE + '?on_conflict=order_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
      body: JSON.stringify({ order_id: String(orderId), ext_order_id: extOrderId(orderId), state: 'sent', provider_uuid: uuid || null }) });
    rec = Array.isArray(ins) && ins[0] ? ins[0] : await getDispatch(orderId);
  }
  const st = String(status || '');
  if (st === 'Completed') {
    await patchDispatch(orderId, { state: 'completed', provider_status: st, provider_uuid: uuid || (rec && rec.provider_uuid) || null, last_error: null });
    if (!['delivered', 'accredited', 'cancelled'].includes(String(order.status))) {
      await sbRest('compras?id=eq.' + q(orderId) + '&status=not.in.(delivered,accredited,cancelled)', { method: 'PATCH', body: JSON.stringify({ status: 'delivered' }) });
      return { ok: true, applied: 'delivered' };
    }
    return { ok: true, applied: 'noop_' + order.status };
  }
  if (st === 'Error' || st === 'Cancelled') {
    const reason = error && typeof error === 'object' ? [error.reason, error.message].filter(Boolean).join(': ') : (error ? String(error) : '');
    await patchDispatch(orderId, { state: st === 'Error' ? 'provider_error' : 'provider_cancelled', provider_status: st,
      provider_uuid: uuid || (rec && rec.provider_uuid) || null, last_error: (st + (reason ? ' - ' + reason : '')).slice(0, 300) });
    return { ok: true, applied: 'recorded_' + st };
  }
  if (st) await patchDispatch(orderId, { provider_status: st.slice(0, 40) });
  return { ok: true, applied: 'ignored_' + st };
}

async function handleWebhook(method, raw) {
  if (method !== 'POST') return { status: 405, body: { ok: false } };
  if (!enabled()) return { status: 503, body: { ok: false } };
  let body;
  try { body = JSON.parse(String(raw || '').trim() || 'null'); } catch (_) { return { status: 400, body: { ok: false } }; }
  // "Check Callback" del panel del proveedor: manda un cuerpo vacío {}. No trae firma; solo confirma que la URL responde.
  if (body && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length === 0) return { status: 200, body: { ok: true } };
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { status: 401, body: { ok: false } };
  if (!verifyWebhookSign(body)) return { status: 401, body: { ok: false } };
  const orderId = orderIdFromExt(body.orderId);
  if (!orderId) return { status: 200, body: { ok: true, ignored: true } };
  try {
    const r = await applyProviderStatus(orderId, body.status, body.error, body.uuid);
    return { status: 200, body: { ok: true, applied: r.applied || r.ignored } };
  } catch (e) {
    return { status: 500, body: { ok: false } };   // 500 => el proveedor reintenta
  }
}

module.exports = {
  enabled, getStock, getBalance, getOrderInfo, createGamepassOrder, verifyWebhookSign, signPayload, handleWebhook,
  dispatchOrder, sweep, applyProviderStatus, buildPayload, gamepassPriceForNet, isGamepassOrder, netRobux, parseExtra,
  extOrderId, orderIdFromExt, unwrapOrder, setFetch
};
