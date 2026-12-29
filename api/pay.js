// KIWII STORE v60 (+v78 Chile/Costa Rica, +v108 ARQ México con monto único) - Recargas de saldo automáticas (Vercel serverless, Node 18+, sin dependencias)
// UNA sola función con acciones (?action=... o { action } en el JSON):
//   GET  config                                  -> métodos activos y datos para pagar (salen de variables de entorno)
//   POST create  { token, method, usdt, purpose? } -> crea la recarga con monto único y tasa congelada
//                purpose:'reseller' = recarga del Panel de revendedores (mínimo 50 USDT, suma al plan)
//   POST reseller { token }                      -> estado del plan de revendedor (kiwi_reseller_status)
//   POST confirm { token, id, reference, payer_name?, proof? } -> "Ya pagué" (+ verificación automática USDT/Binance Pay)
//   POST check   { token, id }                   -> vuelve a verificar / devuelve el estado
//   POST notif   (header x-pay-secret)           -> notificación reenviada por el celular (transferencias)
//   POST notify  { token, ids[], src? }          -> v72: aviso por Telegram al dueño (pedido verificado en la base, uno por pedido)
//   GET  tgchat  (header x-pay-secret)           -> v72: devuelve el chat id de los últimos mensajes al bot (para TG_CHAT_ID)
// El saldo SOLO lo suma la base (kiwi_pay_credit). Este archivo nunca confía en la imagen del comprobante.
const crypto = require('crypto');

const SUPABASE_URL = (function () {
  let u = String(process.env.SUPABASE_URL || '').trim().replace(/^["']|["']$/g, '');
  if (!u) return 'https://ykxyiamlvlppcyfzyvzr.supabase.co';
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  return u.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
})();
const env = (k, d) => { const v = process.env[k]; return v == null || String(v).trim() === '' ? (d === undefined ? '' : d) : String(v).trim(); };
const USDT_TRC20_CONTRACT = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
const BINANCE_BASE = 'https://api.binance.com';

// ---------- Métodos ----------
// step = "centavo único" que se suma para distinguir pagos; round = redondeo del monto base
const METHODS = {
  usdt:           { label: 'USDT (TRC20 / BEP20)', currency: 'USDT', step: 0.01, round: 0.01, kind: 'crypto' },
  binance_pay:    { label: 'Binance Pay',          currency: 'USDT', step: 0.01, round: 0.01, kind: 'binance_pay' },
  ar_transfer:    { label: 'Transferencia Argentina (alias)', currency: 'ARS', step: 1, round: 10, kind: 'notif' },
  mx_hey:         { label: 'Hey Banco (SPEI)',      currency: 'MXN', step: 0.01, round: 0.1, kind: 'notif' },
  mx_nu:          { label: 'Nu México (SPEI)',      currency: 'MXN', step: 0.01, round: 0.1, kind: 'notif' },
  co_bancolombia: { label: 'Bancolombia (Colombia)',   currency: 'COP', step: 1, round: 100, kind: 'notif' },
  pe_yape:        { label: 'Yape (Perú)',           currency: 'PEN', step: 0.01, round: 0.1, kind: 'notif' },
  // v70: USD (ACH, Takenos) y EUR (SEPA, Wise). El cliente escribe el monto en su moneda; centavo único igual que el resto.
  us_takenos:     { label: 'Dólares (USD) · Takenos', currency: 'USD', step: 0.01, round: 0.01, kind: 'notif' },
  eu_wise:        { label: 'Euros (EUR) · Wise',      currency: 'EUR', step: 0.01, round: 0.01, kind: 'notif' },
  // v78: Chile (CLP, sin decimales: "últimos pesos" únicos) y Costa Rica (CRC, colones enteros por SINPE Móvil)
  // v80: el id sigue siendo cl_bancoestado (compatibilidad), pero la cuenta puede ser de cualquier banco/billetera (Tenpo, BancoEstado…): se define en PAY_CL_*
  cl_bancoestado: { label: 'Transferencia Chile (CLP)', currency: 'CLP', step: 1, round: 10, kind: 'notif' },
  cr_sinpe:       { label: 'SINPE Móvil (Costa Rica)', currency: 'CRC', step: 1, round: 10, kind: 'notif' },
  // v81: Uruguay (UYU, pesos enteros: "últimos pesos" únicos). Cuenta Prex; se transfiere desde cualquier banco uruguayo o desde Prex.
  uy_prex:        { label: 'Prex (Uruguay)', currency: 'UYU', step: 1, round: 10, kind: 'notif' },
  // v108: ARQ (México, SPEI a CLABE). La notificación NO trae el nombre de quien paga: se reconoce SOLO por un monto único
  // (pesos + centavos al azar que ninguna recarga ARQ usó en 24 h) dentro de la ventana de 15 min. Lo dudoso va a revisión.
  mx_arq:         { label: 'ARQ · SPEI (México)', currency: 'MXN', step: 0.01, round: 1, kind: 'notif', noName: true },
};
// Comisiones iguales a las del modal "Cargar Saldo" (BALANCE_COMMISSION). Se pueden cambiar con PAY_COMMISSION_JSON.
const DEFAULT_COMMISSION = { USDT: 0, ARS: 0, MXN: 4, COP: 4, PEN: 4, USD: 2, EUR: 2, CLP: 4, CRC: 5, UYU: 2 };
// Margen sobre P2P igual al de la web (KIWI_RATE_MARGIN)
const RATE_MARGIN = { ARS: 1.016, MXN: 1.016, COP: 1.016, PEN: 1.016, CLP: 1.016, CRC: 1.016, UYU: 1.016, USD: 1.00, EUR: 1.01 };
const P2P = { ARS: { payTypes: [], transAmount: 16500 }, MXN: { payTypes: [], transAmount: 190 },
  COP: { payTypes: [], transAmount: 32000 }, PEN: { payTypes: [], transAmount: 35 },
  CLP: { payTypes: [], transAmount: 9800 }, CRC: { payTypes: [], transAmount: 4500 },   // v78 (~10 USDT)
  UYU: { payTypes: [], transAmount: 430 } };   // v81: Uruguay (~10 USDT), igual que /api/binance-p2p

// v108: datos de cobro guardados en la base (tabla kiwi_pay_accounts, solo service role). Caché 60 s por instancia.
let _dbAcc = null, _dbAccAt = 0;
async function loadDbAccounts() {
  if (_dbAcc && Date.now() - _dbAccAt < 60000) return _dbAcc;
  const key = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!key) return _dbAcc || {};
  try {
    const r = await fetchJson(SUPABASE_URL + '/rest/v1/kiwi_pay_accounts?select=method,rows&active=eq.true',
      { headers: { 'apikey': key, 'Authorization': 'Bearer ' + key } }, 6000);
    if (r.ok && Array.isArray(r.json)) {
      const out = {};
      for (const x of r.json) if (x && x.method && Array.isArray(x.rows)) out[x.method] = x.rows.filter(a => Array.isArray(a) && a.length >= 2).map(a => [clean(a[0], 60), clean(a[1], 120)]);
      _dbAcc = out; _dbAccAt = Date.now();
    }
  } catch (_) {}
  return _dbAcc || {};
}
function jsonEnv(k, d) { try { const v = env(k); return v ? Object.assign({}, d, JSON.parse(v)) : d; } catch (_) { return d; } }
function accountData(m) {
  // Datos de cobro: SOLO desde variables de entorno. Si faltan, el método no se muestra.
  switch (m) {
    case 'usdt': {
      const rows = [];
      if (env('PAY_DEPOSIT_ADDRESS_TRC20')) rows.push(['Red TRON (TRC20)', env('PAY_DEPOSIT_ADDRESS_TRC20')]);
      if (env('PAY_DEPOSIT_ADDRESS_BEP20')) rows.push(['Red BNB Smart Chain (BEP20)', env('PAY_DEPOSIT_ADDRESS_BEP20')]);
      const verifiable = !!((env('BINANCE_API_KEY') && env('BINANCE_API_SECRET')) || env('PAY_DEPOSIT_ADDRESS_TRC20'));
      return rows.length && verifiable ? rows : null;
    }
    case 'binance_pay':
      return env('PAY_BINANCE_PAY_ID') && env('BINANCE_API_KEY') && env('BINANCE_API_SECRET')
        ? [['Binance Pay ID', env('PAY_BINANCE_PAY_ID')]].concat(env('PAY_BINANCE_PAY_NAME') ? [['Nombre', env('PAY_BINANCE_PAY_NAME')]] : []) : null;
    case 'ar_transfer':
      return env('PAY_AR_ALIAS') ? [['Alias', env('PAY_AR_ALIAS')]].concat(env('PAY_AR_CVU') ? [['CVU/CBU', env('PAY_AR_CVU')]] : [], env('PAY_AR_TITULAR') ? [['Titular', env('PAY_AR_TITULAR')]] : [], env('PAY_AR_BANCO') ? [['Banco / billetera', env('PAY_AR_BANCO')]] : []) : null;
    case 'mx_nu': return null; // Retirado: solo se conservan filas históricas.
    case 'mx_arq': {
      // v108: PAY_ARQ_CLABE/BANCO/TITULAR en Vercel (si están) o, si no, la fila mx_arq de kiwi_pay_accounts
      if (env('PAY_ARQ_CLABE')) return [['CLABE', env('PAY_ARQ_CLABE')]].concat(env('PAY_ARQ_BANCO') ? [['Banco', env('PAY_ARQ_BANCO')]] : [], env('PAY_ARQ_TITULAR') ? [['Titular', env('PAY_ARQ_TITULAR')]] : []);
      const rows = _dbAcc && _dbAcc.mx_arq;
      return rows && rows.some(([k]) => /clabe/i.test(k)) ? rows : null;
    }
    case 'mx_hey':
      return env('PAY_MX_CLABE') ? [['CLABE', env('PAY_MX_CLABE')], ['Banco', env('PAY_MX_BANCO', 'Hey Banco')]].concat(env('PAY_MX_TITULAR') ? [['Titular', env('PAY_MX_TITULAR')]] : []) : null;
    case 'co_bancolombia':
      // v69: se recibe en Bancolombia (antes Global66) (clave interna co_bancolombia se mantiene). Se muestran solo los datos cargados.
      // v64: PAY_CO_LLAVE (llave Bre-B) alcanza sola para activar el método.
      // v66: DOS modos con la misma clave/monto/notificación. Cada línea lleva un 3er dato con el modo ('normal' | 'breb');
      // clientes viejos leen solo [etiqueta, valor] y siguen andando. "Titular" va sin modo (vale para los dos).
      if (!env('PAY_CO_LLAVE') && !env('PAY_CO_CUENTA') && !env('PAY_CO_USUARIO') && !env('PAY_CO_EMAIL')) return null;
      {
        const out = [];
        if (env('PAY_CO_LLAVE')) out.push(['Llave Bre-B', env('PAY_CO_LLAVE'), 'breb']);
        if (env('PAY_CO_CUENTA') || env('PAY_CO_USUARIO') || env('PAY_CO_EMAIL')) {
          const cta = env('PAY_CO_CUENTA');
          out.push(['Banco', env('PAY_CO_BANCO') || 'Bancolombia', 'normal']);
          if (cta) {
            out.push(['Número de cuenta', cta, 'normal']);
            if (env('PAY_CO_DOCUMENTO')) out.push(['Cédula de Ciudadanía', env('PAY_CO_DOCUMENTO'), 'normal']); // v69: cédula ≠ cuenta
            out.push(['Tipo de cuenta', env('PAY_CO_TIPO') || 'Ahorros', 'normal']);
          }
          if (env('PAY_CO_USUARIO')) out.push(['Usuario / celular', env('PAY_CO_USUARIO'), 'normal']);
          if (env('PAY_CO_EMAIL')) out.push(['Email', env('PAY_CO_EMAIL'), 'normal']);
        } else if (env('PAY_CO_DOCUMENTO')) out.push(['Documento', env('PAY_CO_DOCUMENTO')]);
        if (env('PAY_CO_TITULAR')) out.push(['Titular', env('PAY_CO_TITULAR')]);
        return out;
      }
    case 'us_takenos':
      // v70: cuenta USD (ACH) de Takenos. Hacen falta cuenta + ruta; el resto se muestra si está cargado.
      if (!env('PAY_US_CUENTA') || !env('PAY_US_RUTA')) return null;
      return [['Número de cuenta', env('PAY_US_CUENTA')], ['Routing number (ACH)', env('PAY_US_RUTA')]]
        .concat(env('PAY_US_TIPO') ? [['Tipo de cuenta', env('PAY_US_TIPO')]] : [], env('PAY_US_BANCO') ? [['Banco y dirección', env('PAY_US_BANCO')]] : [],
                env('PAY_US_TITULAR') ? [['Titular', env('PAY_US_TITULAR')]] : []);
    case 'eu_wise':
      // v70: cuenta EUR (SEPA) de Wise. Hace falta el IBAN.
      if (!env('PAY_EU_IBAN')) return null;
      return [['IBAN', env('PAY_EU_IBAN')]]
        .concat(env('PAY_EU_BIC') ? [['Swift / BIC', env('PAY_EU_BIC')]] : [], env('PAY_EU_BANCO') ? [['Banco y dirección', env('PAY_EU_BANCO')]] : [],
                env('PAY_EU_TITULAR') ? [['Titular', env('PAY_EU_TITULAR')]] : []);
    case 'cl_bancoestado':
      // v78/v80: cuenta en Chile (Tenpo, BancoEstado u otra). Hace falta el número de cuenta; banco, tipo, RUT, email y titular se muestran si están cargados.
      if (!env('PAY_CL_CUENTA')) return null;
      return [].concat(env('PAY_CL_BANCO') ? [['Banco', env('PAY_CL_BANCO')]] : [], env('PAY_CL_TIPO') ? [['Tipo de cuenta', env('PAY_CL_TIPO')]] : [], [['Número de cuenta', env('PAY_CL_CUENTA')]],env('PAY_CL_RUT') ? [['RUT', env('PAY_CL_RUT')]] : [], env('PAY_CL_EMAIL') ? [['Email', env('PAY_CL_EMAIL')]] : [],
                env('PAY_CL_TITULAR') ? [['Titular', env('PAY_CL_TITULAR')]] : []);
    case 'cr_sinpe':
      // v78: SINPE Móvil (número de celular). Hace falta el número.
      if (!env('PAY_CR_SINPE_NUMERO')) return null;
      return [['Número SINPE Móvil', env('PAY_CR_SINPE_NUMERO')]]
        .concat(env('PAY_CR_BANCO') ? [['Banco', env('PAY_CR_BANCO')]] : [], env('PAY_CR_TITULAR') ? [['Titular', env('PAY_CR_TITULAR')]] : []);
    case 'uy_prex':
      // v81: cuenta Prex Uruguay. Hace falta el número de cuenta (PAY_UY_CUENTA); el titular se muestra si está cargado.
      if (!env('PAY_UY_CUENTA')) return null;
      return [['Banco de destino', env('PAY_UY_BANCO', 'Prex')], ['Número de cuenta', env('PAY_UY_CUENTA')]]
        .concat(env('PAY_UY_TITULAR') ? [['Titular (nombre completo)', env('PAY_UY_TITULAR')]] : []);
    case 'pe_yape':
      return env('PAY_PE_YAPE_NUMERO') ? [['Celular Yape', env('PAY_PE_YAPE_NUMERO')]].concat(env('PAY_PE_TITULAR') ? [['Titular', env('PAY_PE_TITULAR')]] : []) : null;
  }
  return null;
}
// v66: Colombia (transferencia normal Bancolombia/otros bancos) puede tardar ~1 día → la recarga queda abierta 24 h (PAY_CO_MINUTES, máx. 1500).
function methodMinutes(method, def) {
  if (method === 'mx_hey') { const m = Number(env('PAY_MX_MINUTES', '15')); return m >= 10 ? Math.min(4320, m) : 15; }
  if (method === 'mx_arq') { const m = Number(env('PAY_ARQ_MINUTES', '15')); return m >= 10 ? Math.min(120, m) : 15; }   // v108
  // v78: Chile (TEF) y Costa Rica (SINPE Móvil) son inmediatos → 15 min como Hey Banco
  if (method === 'cl_bancoestado') { const m = Number(env('PAY_CL_MINUTES', '15')); return m >= 10 ? Math.min(4320, m) : 15; }
  if (method === 'cr_sinpe') { const m = Number(env('PAY_CR_MINUTES', '15')); return m >= 10 ? Math.min(4320, m) : 15; }
  if (method === 'uy_prex') { const m = Number(env('PAY_UY_MINUTES', '15')); return m >= 10 ? Math.min(4320, m) : 15; }   // v81
  if (method === 'co_bancolombia') { const m = Number(env('PAY_CO_MINUTES', '1440')); return m >= 10 ? Math.min(1500, m) : def; }
  // v70: ACH puede tardar hasta 48 h hábiles → 2 días por defecto (máx. 4320 = 3 días, mismo tope que kiwi_pay_create v70)
  if (method === 'us_takenos') { const m = Number(env('PAY_US_MINUTES', '2880')); return m >= 10 ? Math.min(4320, m) : def; }
  if (method === 'eu_wise') { const m = Number(env('PAY_EU_MINUTES', '1440')); return m >= 10 ? Math.min(4320, m) : def; }
  return def;
}
// v86: monedas de recarga desactivadas (por defecto MXN). Para volver a activarlas: PAY_DISABLED_CURRENCIES=NONE en Vercel.
// Solo afecta recargas NUEVAS: las recargas MXN ya abiertas o viejas se siguen pudiendo verificar y quedan en el historial.
// v95: MXN apagado SIEMPRE (la tienda ya no recibe pesos mexicanos): no depende de la variable de entorno.
const ALWAYS_OFF = ['MXN'];
function disabledCurrencies() { return Array.from(new Set(ALWAYS_OFF.concat(env('PAY_DISABLED_CURRENCIES', 'MXN').toUpperCase().split(/[\s,;]+/).filter(c => /^[A-Z]{3,4}$/.test(c) && c !== 'NONE')))); }
// v108: ARQ es la única vía MXN habilitada (Hey/Nu siguen apagados). Se apaga con PAY_ARQ_ENABLED=off.
function methodDisabled(id) {
  const m = METHODS[id]; if (!m) return true;
  if (id === 'mx_arq') return /^(off|0|false|no)$/i.test(env('PAY_ARQ_ENABLED'));
  return disabledCurrencies().includes(m.currency);
}
// v108: los datos de ARQ no van en la config pública: se entregan al crear la recarga (y al retomarla mientras está pendiente)
const ACCOUNT_ON_CREATE = ['mx_arq'];
const needsName = id => !!(METHODS[id] && METHODS[id].kind === 'notif' && !METHODS[id].noName);
function publicConfig() {
  const comm = jsonEnv('PAY_COMMISSION_JSON', DEFAULT_COMMISSION);
  const methods = [];
  for (const [id, m] of Object.entries(METHODS)) {
    if (methodDisabled(id)) continue;
    const acc = accountData(id);
    if (acc) methods.push({ id, label: m.label, currency: m.currency, commission_pct: Number(comm[m.currency]) || 0,
      account: ACCOUNT_ON_CREATE.includes(id) ? [] : acc, account_on_create: ACCOUNT_ON_CREATE.includes(id) || undefined,
      unique_amount: m.noName ? true : undefined, minutes: methodMinutes(id, Number(env('PAY_EXPIRY_MINUTES', '15')) || 15) });
  }
  return { ok: true, methods, min_usdt: Number(env('PAY_MIN_USDT', '1')) || 1, max_usdt: Number(env('PAY_MAX_USDT', '500')) || 500,
           minutes: Number(env('PAY_EXPIRY_MINUTES', '15')) || 15 };
}

// ---------- HTTP helpers (mismo estilo que api/ra.js) ----------
function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}
async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (_) { return { _raw: req.body }; } }
  const chunks = []; let n = 0;
  for await (const c of req) { chunks.push(c); n += c.length; if (n > 900000) return null; }
  const s = Buffer.concat(chunks).toString('utf8');
  try { return JSON.parse(s || '{}'); } catch (_) { return { _raw: s }; }
}
let _fetch = (...a) => fetch(...a);
async function fetchJson(url, opts, ms) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms || 15000);
  try {
    const r = await _fetch(url, Object.assign({}, opts, { signal: ctrl.signal }));
    const text = await r.text();
    let json; try { json = JSON.parse(text); } catch (_) { json = { raw: text.slice(0, 300) }; }
    return { ok: r.ok, status: r.status, json };
  } finally { clearTimeout(t); }
}
async function supaRpc(fn, args) {
  const key = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!key) throw new Error('Falta SUPABASE_SERVICE_ROLE_KEY en Vercel.');
  const r = await fetchJson(SUPABASE_URL + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: { 'apikey': key, 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(args)
  }, 15000);
  if (!r.ok) throw new Error(clean((r.json && (r.json.message || r.json.error)) || ('Supabase ' + r.status), 300));
  return r.json;
}
const clean = (s, n) => String(s == null ? '' : s).replace(/[<>]/g, '').trim().slice(0, n);
const round = (x, step) => Math.round(Math.round(x / step) * step * 100) / 100;

// ---------- v72: avisos por Telegram al dueño (TG_BOT_TOKEN + TG_CHAT_ID; si faltan no hace nada) ----------
const TG_TZ = 'America/Argentina/Buenos_Aires';
const tgOn = () => !!(env('TG_BOT_TOKEN') && env('TG_CHAT_ID'));
const tgEsc = s => String(s == null ? '' : s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const _tgHits = [];                       // límite extra por instancia: máx. 25 mensajes por minuto
function tgTime(d) {
  try { return new Date(d || Date.now()).toLocaleString('es-AR', { timeZone: TG_TZ, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) + ' (hora Buenos Aires)'; }
  catch (_) { return new Date().toISOString(); }
}
async function tgSend(text) {
  if (!tgOn()) return { ok: false, skipped: true };
  const now = Date.now();
  while (_tgHits.length && now - _tgHits[0] > 60000) _tgHits.shift();
  if (_tgHits.length >= 25) return { ok: false, limited: true };
  _tgHits.push(now);
  try {
    const r = await fetchJson('https://api.telegram.org/bot' + env('TG_BOT_TOKEN') + '/sendMessage', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: env('TG_CHAT_ID'), text: String(text).slice(0, 3900), parse_mode: 'HTML', disable_web_page_preview: true })
    }, 8000);
    return { ok: !!r.ok };
  } catch (_) { return { ok: false }; }
}
function orderUsdt(o) {
  const ex = o && o.extra && typeof o.extra === 'object' ? o.extra : {};
  const n = Number(ex.usdtPrice != null ? ex.usdtPrice : o.usdtPrice);
  if (n > 0) return Math.round(n * 100) / 100 + ' USDT';
  const m = String((o && o.price) || '').match(/([\d.,]+)\s*USDT/i);
  return m ? m[1] + ' USDT' : (clean(o && o.price, 60) || '—');
}
// v80: modalidad de Robux bien clara (también para títulos viejos: "1000 Robux (Vía Grupo)" → "Robux via Grupo (AL POR MENOR)")
function robuxInfo(title) {
  const t = String(title || '').trim();
  let m = /^(\d+)\s*Robux\s*\(\s*(V[ií]a Grupo|Al por mayor · Grupo|V[ií]a Gamepass|Oferta especial · Gamepass|V[ií]a Plus)\s*\)\s*$/i.exec(t);
  if (m) {
    const k = m[2].toLowerCase();
    const label = /mayor/.test(k) ? 'Robux via Grupo (AL POR MAYOR)' : /oferta/.test(k) ? 'Robux via Gamepass (AL POR MAYOR · Oferta especial)'
      : /grupo/.test(k) ? 'Robux via Grupo (AL POR MENOR)' : /gamepass/.test(k) ? 'Robux via Gamepass (AL POR MENOR)' : 'Robux via Plus';
    return { qty: Number(m[1]), label };
  }
  m = /^(\d+)\s+(Robux via (?:Grupo|Gamepass|Plus)(?:\s*\([^)]*\))?)\s*$/i.exec(t);
  return m ? { qty: Number(m[1]), label: m[2] } : null;
}
const fmtInt = n => Number(n || 0).toLocaleString('es-AR');
function orderTgText(o, src) {
  const direct = src === 'direct' && o.topup_id;
  const rx = robuxInfo(o.title);
  const ex = typeof o.extra === 'string' ? clean(o.extra, 300) : '';
  const isGp = rx && /gamepass/i.test(rx.label);
  const paid = Number(o.paid_usdt) > 0 ? Number(o.paid_usdt).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' USDT' : orderUsdt(o);
  const shown = clean(o.price, 60);
  const pay = direct ? 'Compra directa (recarga #' + tgEsc(o.topup_id) + ' acreditada)'
    : (/saldo/i.test(String(o.method || '')) || rx ? 'Saldo de la cuenta' : (clean(o.method, 60) || 'Saldo de la cuenta'));
  const L = ['🛒 <b>Nueva compra completada</b>'];
  if (rx) {
    L.push('📦 Producto: <b>' + tgEsc(rx.label) + '</b>');
    L.push('🔢 Cantidad: <b>' + tgEsc(fmtInt(rx.qty)) + ' Robux</b>');
  } else {
    L.push('📦 Producto: <b>' + tgEsc(clean(o.title, 200)) + '</b>');
    if (o.category) L.push('🗂️ Categoría: ' + tgEsc(clean(o.category, 40)));
  }
  L.push('💵 Precio: <b>' + tgEsc(paid) + '</b>' + (shown && !/USDT/i.test(shown) ? ' (mostrado: ' + tgEsc(shown) + ')' : ''));
  if (o.target_user) L.push((rx ? '🎮 Usuario de Roblox: ' : '🎯 Datos: ') + '<b>' + tgEsc(clean(o.target_user, 120)) + '</b>');
  if (ex) L.push((isGp ? '🔗 Link del gamepass: ' : '📎 Extra: ') + tgEsc(ex));
  else if (isGp) L.push('🔗 Link del gamepass: (no indicado)');
  L.push('👤 Cliente: <b>' + tgEsc(clean(o.user_name || o.username || o.user, 60)) + '</b>');
  L.push('🧾 Pedido: <code>' + tgEsc(clean(o.id, 64)) + '</code>');
  L.push('💳 Pago: ' + pay);
  L.push('🕒 ' + tgEsc(tgTime(o.created_at)));
  return L.join('\n');
}
// El servidor reclama en la base (service role) SOLO pedidos reales y recientes del dueño del token; cada pedido se avisa una vez.
async function notifyOrders(token, ids, src) {
  if (!tgOn() || !token) return { ok: true, sent: 0, skipped: !tgOn() };
  const list = (Array.isArray(ids) ? ids : [ids]).map(x => clean(x, 64)).filter(Boolean).slice(0, 10);
  if (!list.length) return { ok: true, sent: 0 };
  const rows = await supaRpc('kiwi_order_notify_claim', { p_token: token, p_ids: list });
  let sent = 0;
  for (const o of (Array.isArray(rows) ? rows : [])) { if ((await tgSend(orderTgText(o, src === 'direct' ? 'direct' : 'saldo'))).ok) sent++; }
  return { ok: true, sent };
}
async function notifyTopup(t, sender) {
  if (!tgOn() || !/^(1|true|si|sí|yes)$/i.test(env('TG_NOTIFY_TOPUPS')) || !t || t.status !== 'credited') return;
  await tgSend('💰 <b>Recarga acreditada</b>\n👤 ' + tgEsc(clean(t.username, 60)) + '\n💵 ' + tgEsc(Number(t.credited_usdt || t.usdt) || 0) + ' USDT\n'
    + '🏦 ' + tgEsc((METHODS[t.method] && METHODS[t.method].label) || t.method) + '\n🧾 Recarga #' + tgEsc(t.id) + '\n🕒 ' + tgEsc(tgTime(t.credited_at))
    + (sender || t.payer_name ? '\n🪪 Nombre en la notificación: ' + tgEsc(sender || '—') + '\n✍️ Nombre declarado: ' + tgEsc(t.payer_name || '—') : ''));
}
// v73: pago que llegó con el monto justo pero el nombre no coincide (o falta): avisa para revisar a mano en PAGOS
async function notifyNameReview(r, p) {
  if (!tgOn()) return;
  await tgSend('⚠️ <b>Pago a revisar: ' + (r.status === 'name_mismatch' ? 'el nombre no coincide' : 'falta el nombre') + '</b>\n💵 ' + tgEsc(p.amount) + ' ' + tgEsc(p.currency || '')
    + '\n🏦 ' + tgEsc((METHODS[p.method] && METHODS[p.method].label) || p.method) + '\n🧾 Recarga #' + tgEsc(r.topup_id)
    + '\n🪪 Nombre en la notificación: ' + tgEsc(r.sender || '—') + '\n✍️ Nombre declarado: ' + tgEsc(r.declared || '—')
    + '\nNo se acreditó: aprobala a mano en PAGOS si corresponde.');
}

// ---------- Cotización v75: mejor BUY sin filtro de banco (misma fuente que /api/binance-p2p) ----------
async function p2pRate(fiat) {
  const cfg = P2P[fiat];
  const tries = [[cfg.payTypes, cfg.transAmount], [[], cfg.transAmount], [[], null]];
  for (const [payTypes, transAmount] of tries) {
    try {
      const body = { fiat, asset: 'USDT', tradeType: 'BUY', page: 1, rows: 10, payTypes, publisherType: null };
      if (transAmount) body.transAmount = transAmount;
      const r = await fetchJson('https://p2p.binance.com/bapi/c2c/v2/friendly/c2c/adv/search',
        { method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' }, body: JSON.stringify(body) }, 8000);
      const prices = ((r.json && r.json.data) || []).map(a => Number(a.adv && a.adv.price)).filter(n => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
      if (prices.length) return prices[0];
    } catch (_) {}
  }
  return null;
}
// v70: EUR en vivo desde Binance spot EURUSDT (USDT por 1 EUR). Respaldo: api.binance.vision y luego un endpoint FX libre.
// Caché corta (25 s) para no pegarle a Binance en cada pedido. Devuelve EUR por 1 USDT (sin margen).
const FX_TTL_MS = 25000;
const _fx = {};
async function eurPerUsdt() {
  const c = _fx.EUR;
  if (c && Date.now() - c.at < FX_TTL_MS) return c.v;
  const srcs = [
    ['https://api.binance.com/api/v3/ticker/price?symbol=EURUSDT', j => Number(j && j.price)],
    ['https://api.binance.vision/api/v3/ticker/price?symbol=EURUSDT', j => Number(j && j.price)],
    ['https://open.er-api.com/v6/latest/EUR', j => Number(j && j.rates && j.rates.USD)],   // USD por 1 EUR (≈ USDT)
  ];
  for (const [url, pick] of srcs) {
    try {
      const r = await fetchJson(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, 5000);
      const usdtPerEur = r.ok ? pick(r.json) : 0;
      if (usdtPerEur > 0.5 && usdtPerEur < 3) { const v = 1 / usdtPerEur; _fx.EUR = { v, at: Date.now(), src: url }; return v; }
    } catch (_) {}
  }
  return c ? c.v : null;   // si todo falla, último valor conocido
}
async function getRate(currency) {
  if (currency === 'USDT') return 1;
  const fixed = jsonEnv('PAY_FIXED_RATES_JSON', {});        // opcional: tasa manual { "ARS": 1650 }
  if (Number(fixed[currency]) > 0) return Number(fixed[currency]);
  if (currency === 'USD' || currency === 'EUR') {
    // USD: 1 USD ≈ 1 USDT (Takenos acredita dólares); EUR: Binance en vivo. Margen en PAY_RATE_MARGIN_JSON.
    const b = currency === 'USD' ? 1 : await eurPerUsdt();
    if (!b) return null;
    const mm = Number(jsonEnv('PAY_RATE_MARGIN_JSON', RATE_MARGIN)[currency]) || 1;
    return Math.round(b * mm * 1e6) / 1e6;
  }
  const base = await p2pRate(currency);
  if (!base) return null;
  const m = Number(jsonEnv('PAY_RATE_MARGIN_JSON', RATE_MARGIN)[currency]) || 1;
  return Math.round(base * m * 1000) / 1000;
}
function quote(method, usdt, rate) {
  const m = METHODS[method];
  const comm = Number(jsonEnv('PAY_COMMISSION_JSON', DEFAULT_COMMISSION)[m.currency]) || 0;
  const base = round(usdt * (1 + comm / 100) * rate, m.round);
  return { base, commission: comm, step: m.step };
}

// ---------- Binance (firma HMAC-SHA256, solo lectura) ----------
function binanceSign(query, secret) { return crypto.createHmac('sha256', secret).update(query).digest('hex'); }
async function binanceGet(path, params) {
  const key = env('BINANCE_API_KEY'), secret = env('BINANCE_API_SECRET');
  if (!key || !secret) return { ok: false, status: 0, json: { msg: 'Binance no configurado' } };
  const q = new URLSearchParams(Object.assign({}, params, { recvWindow: 10000, timestamp: Date.now() })).toString();
  return fetchJson(BINANCE_BASE + path + '?' + q + '&signature=' + binanceSign(q, secret), { headers: { 'X-MBX-APIKEY': key } }, 12000);
}
// Compara lo recibido con lo esperado. Exacto (±0.009) -> acredita. Distinto -> revisión del staff.
function judge(expected, received) {
  if (!(received > 0)) return 'none';
  return Math.abs(received - expected) < 0.01 ? 'ok' : 'mismatch';
}
const normTx = s => String(s || '').trim().replace(/^0x/i, '').toLowerCase();

async function checkBinanceDeposit(topup, txid) {
  const created = Date.parse(topup.created_at);
  const r = await binanceGet('/sapi/v1/capital/deposit/hisrec', { coin: 'USDT', txId: txid, startTime: created - 15 * 60000 });
  if (!r.ok || !Array.isArray(r.json)) return { found: false, error: 'binance ' + r.status };
  const d = r.json.find(x => normTx(x.txId) === normTx(txid) || normTx(String(x.txId).split(' ')[0]) === normTx(txid));
  if (!d) return { found: false };
  if (String(d.coin).toUpperCase() !== 'USDT') return { found: true, verdict: 'mismatch', note: 'No es USDT' };
  if (!(d.status === 1 || d.status === 6)) return { found: true, verdict: 'wait', note: 'Depósito pendiente en Binance (estado ' + d.status + ')' };
  if (Number(d.insertTime) < created - 5 * 60000) return { found: true, verdict: 'mismatch', note: 'Depósito anterior a la recarga' };
  const amt = Number(d.amount);
  return { found: true, verdict: judge(Number(topup.pay_amount), amt), amount: amt, source: 'binance_deposit', network: d.network };
}
async function checkTronGrid(topup, txid) {
  const addr = env('PAY_DEPOSIT_ADDRESS_TRC20');
  if (!addr) return { found: false };
  const created = Date.parse(topup.created_at);
  const url = 'https://api.trongrid.io/v1/accounts/' + encodeURIComponent(addr) + '/transactions/trc20?only_confirmed=true&only_to=true&limit=200'
    + '&contract_address=' + USDT_TRC20_CONTRACT + '&min_timestamp=' + (created - 15 * 60000);
  const headers = env('TRONGRID_API_KEY') ? { 'TRON-PRO-API-KEY': env('TRONGRID_API_KEY') } : {};
  const r = await fetchJson(url, { headers }, 12000);
  if (!r.ok || !r.json || !Array.isArray(r.json.data)) return { found: false, error: 'trongrid ' + r.status };
  const t = r.json.data.find(x => normTx(x.transaction_id) === normTx(txid));
  if (!t) return { found: false };
  if (!t.token_info || t.token_info.address !== USDT_TRC20_CONTRACT) return { found: true, verdict: 'mismatch', note: 'Token distinto de USDT' };
  if (t.to !== addr) return { found: true, verdict: 'mismatch', note: 'Destino distinto' };
  if (Number(t.block_timestamp) < created - 5 * 60000) return { found: true, verdict: 'mismatch', note: 'Transferencia anterior a la recarga' };
  const amt = Number(t.value) / Math.pow(10, Number((t.token_info && t.token_info.decimals) || 6));
  return { found: true, verdict: judge(Number(topup.pay_amount), amt), amount: amt, source: 'trongrid', network: 'TRX' };
}
// Binance Pay: historial de pagos (GET /sapi/v1/pay/transactions). Recibidos = amount > 0.
async function checkBinancePay(topup, orderId) {
  const created = Date.parse(topup.created_at);
  const r = await binanceGet('/sapi/v1/pay/transactions', { startTime: created - 5 * 60000, endTime: Date.now(), limit: 100 });
  const list = r.ok && r.json && Array.isArray(r.json.data) ? r.json.data : null;
  if (!list) return { found: false, error: 'binance pay ' + r.status + (r.json && (r.json.msg || r.json.message) ? ': ' + clean(r.json.msg || r.json.message, 120) : '') };
  const inc = list.filter(x => Number(x.amount) > 0 && String(x.currency).toUpperCase() === 'USDT' && Number(x.transactionTime) >= created - 5 * 60000);
  let t = orderId ? inc.find(x => normTx(x.transactionId) === normTx(orderId) || normTx(x.orderId) === normTx(orderId)) : null;
  if (!t) {
    const same = inc.filter(x => Math.abs(Number(x.amount) - Number(topup.pay_amount)) < 0.005);
    if (same.length === 1) t = same[0]; else if (same.length > 1) return { found: true, verdict: 'mismatch', note: 'Varios pagos con el mismo monto' };
  }
  if (!t) return { found: false };
  return { found: true, verdict: judge(Number(topup.pay_amount), Number(t.amount)), amount: Number(t.amount), source: 'binance_pay',
           ref: String(t.transactionId || ''), payer: t.payerInfo && t.payerInfo.name };
}

async function verifyTopup(topup) {
  if (!topup || !['submitted', 'pending', 'expired'].includes(topup.status)) return topup;
  const m = METHODS[topup.method];
  if (!m || m.kind === 'notif') return topup;
  const ref = topup.reference;
  let res = { found: false };
  if (m.kind === 'crypto') {
    if (!ref) return topup;
    if (env('BINANCE_API_KEY')) res = await checkBinanceDeposit(topup, ref);
    if (!res.found) { const t = await checkTronGrid(topup, ref); if (t.found) res = t; }
  } else {
    res = await checkBinancePay(topup, ref);
  }
  if (!res.found || res.verdict === 'wait') {
    let note = res.note || (res.error ? 'Binance respondió con error (' + res.error + '). Revisá permisos de la API key.' : null);
    if (note && topup.note && String(topup.note).indexOf(note) >= 0) note = null;   // no repetir la misma nota
    const out = await supaRpc('kiwi_pay_mark', { p_id: topup.id, p_status: null, p_note: note, p_received: null });
    return out;
  }
  if (res.verdict === 'ok') {
    const key = topup.method + ':' + normTx(res.ref || ref).replace(/[^a-z0-9]/g, '');
    const out = await supaRpc('kiwi_pay_credit', { p_id: topup.id, p_source: res.source, p_ref_key: key, p_notif_id: null,
      p_usdt: null, p_by: 'auto', p_received: res.amount });
    if (out && out.already === false) { try { await notifyTopup(out.topup); } catch (_) {} }
    return out.topup || out;
  }
  return supaRpc('kiwi_pay_mark', { p_id: topup.id, p_status: 'review',
    p_note: res.note || ('Monto recibido ' + res.amount + ' distinto de ' + topup.pay_amount), p_received: res.amount || null });
}

// ---------- Notificaciones de bancos (parsers tolerantes, configurables) ----------
const DEFAULT_APPS = {
  'com.mercadopago.wallet': 'ar_transfer', 'com.uala': 'ar_transfer', 'ar.com.brubank.wallet': 'ar_transfer',
  'com.banregio.hey': 'mx_hey',
  'com.dolarapp': 'mx_arq',                   // v108: ARQ (ex DolarApp). Google Play id=com.dolarapp, nombre de app: ARQ
  'com.global66.cards': 'co_bancolombia', 'com.todo1.mobile': 'co_bancolombia', 'com.bancolombia.app': 'co_bancolombia',
  'com.bcp.innovacxion.yapeapp': 'pe_yape',
  'com.takenos': 'us_takenos',               // v70: Takenos (Google Play id=com.takenos, verificado en su centro de ayuda)
  'com.transferwise.android': 'eu_wise',     // v70: Wise
  'net.veritran.becl.prod': 'cl_bancoestado', // v78: App BancoEstado (Google Play id verificado)
  'cl.bancoestado.cirrus.prod': 'cl_bancoestado', // v78: Rutpay (BancoEstado, CuentaRUT)
  'com.krealo.tenpo': 'cl_bancoestado',       // v80: Tenpo (Google Play id=com.krealo.tenpo, verificado)
  'air.Prex': 'uy_prex',                      // v81: Prex Uruguay (Google Play id=air.Prex, verificado; Prex Argentina es otra app: air.PrexArgentina)
};
// v80: alias de método en la URL de la notificación (m=cl_tenpo → mismo método de Chile)
const METHOD_ALIAS = { arq: 'mx_arq', mx_dolarapp: 'mx_arq', cl_tenpo: 'cl_bancoestado', cl: 'cl_bancoestado', cl_transfer: 'cl_bancoestado', uy: 'uy_prex', prex: 'uy_prex', uy_transfer: 'uy_prex' };
const normMethod = m => { const k = String(m || '').trim().toLowerCase(); return METHOD_ALIAS[k] || String(m || '').trim(); };
const CUR_OF = { mx_arq: 'MXN', mx_hey: 'MXN', ar_transfer: 'ARS', mx_nu: 'MXN', co_bancolombia: 'COP', pe_yape: 'PEN', us_takenos: 'USD', eu_wise: 'EUR', cl_bancoestado: 'CLP', cr_sinpe: 'CRC', uy_prex: 'UYU' };
const INCOMING = /(recibiste|recibida|carga recibida|ingreso de dinero|acreditamos|se acredit[oó]|te acreditaron|te transfirieron|ingresaste|ya est[aá] disponible|dinero disponible|ingres[oó] (?:a tu|en tu)|te (?:envi[oó]|enviaron|transfiri[oó]|pag[oó]|yape[oó])|te lleg[oó]|ingres[oó]|ingreso|abono|abonaron|recibido|recibimos|dep[oó]sito recibido|transferencia recibida|has recibido|ha recibido|te depositaron|te deposit[oó]|te (?:pagaron|abonaron|cargaron|transfirieron|hicieron una transferencia)|te (?:ha|han) (?:enviado|transferido|depositado|abonado|pagado)|(?:lleg[oó]|tienes) una transferencia|nueva transferencia de|recepci[oó]n (?:de )?(?:fondos|transferencia)|transferencia recibida|you(?:'ve| have)? received|money received|received|sent you|has arrived|arrived in your)/i;
const OUTGOING = /(enviaste|pagaste|transferiste|yapeaste|realizaste|compra|retiro|d[eé]bito|cargo|pago de servicio|te cobr|you sent|you paid|you spent|sent to|is on its way|withdraw|card payment|you converted|convertiste)/i;

// "$ 16.501", "16.501,50", "$1,234.56", "S/ 35.5", "COP 32.001" -> número
function parseAmountStr(s) {
  s = String(s).replace(/[^\d.,]/g, '').replace(/[.,]+$/, '');
  if (!s) return null;
  const lastDot = s.lastIndexOf('.'), lastCom = s.lastIndexOf(',');
  const last = Math.max(lastDot, lastCom);
  let intPart = s, dec = '';
  if (last >= 0) {
    const after = s.slice(last + 1);
    const both = lastDot >= 0 && lastCom >= 0;
    if (both || after.length !== 3) { intPart = s.slice(0, last); dec = after; }
  }
  intPart = intPart.replace(/[.,]/g, '');
  const n = Number(intPart + (dec ? '.' + dec : ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}
// v73: nombre de quien transfiere. Ejemplos REALES: Global66 "Recibiste 17.401 COP de SIGGY ALEJANDRO." ·
// Mercado Pago "De Lautaro Uriel Bajo desde su cuenta de Mercado Pago." · variantes: "JUAN PEREZ te envió", "John Smith sent you", "from John Smith".
const NAME_RX = "([A-ZÁÉÍÓÚÑÜ][A-Za-zÁÉÍÓÚÑÜáéíóúñü'.-]*(?:\\s+(?:(?:de|del|la|los|y)\\s+)?[A-ZÁÉÍÓÚÑÜ][A-Za-zÁÉÍÓÚÑÜáéíóúñü'.-]*){0,4})";
const NOT_NAME = /^(?:COP|USD|EUR|MXN|ARS|PEN|CLP|CRC|Colones|SINPE|BancoEstado|CuentaRUT|Rutpay|Tenpo|Tenpista|Teenpo|Cuenta Vista|Global66|Global|Bancolombia|Nequi|Wise|Takenos|Mercado|Yape|Nu|Tu|Su|Your|Un|Una|La|El|Este|Esta|Cuenta|Banco|Transferencia|Dinero|Prex|Fortex|Fortigold|Abitab|RedPagos|Red Pagos|BROU|Santander|Ita[uú]|Scotiabank|BBVA|HSBC|Heritage|Midinero|OCA|UYU|Pesos|Carga|Ingreso|Recibiste|Ahorros?|Corriente|Cuenta de Ahorros)\b/i;   // v108: "a tu cuenta de Ahorros" no es un nombre
function extractSender(all) {
  const tries = [
    new RegExp(NAME_RX + '\\s+(?:te\\s+(?:envi|transfiri|yape|pag|mand|deposit)|te\\s+(?:ha|han)\\s+(?:enviado|transferido|depositado|pagado)|(?:has\\s+)?sent\\s+you|paid\\s+you)'),
    new RegExp('(?:^|[\\s·—:,(-])(?:[Dd]e|DE|[Dd]esde|DESDE|[Ff]rom|FROM|[Rr]emitente:?|REMITENTE:?|[Oo]rdenante:?|ORDENANTE:?|[Nn]ombre del ordenante:?|[Ee]misor:?|EMISOR:?|[Ee]nviado por|[Ss]ent by)\\s+' + NAME_RX, 'g'),
  ];
  for (const rx of tries) {
    const list = rx.global ? [...all.matchAll(rx)] : [all.match(rx)].filter(Boolean);
    for (const m of list) {
      let n = m[1].replace(/([A-Za-zÁÉÍÓÚÑÜáéíóúñü]{2,})\.(?:\s.*)?$/, '$1').replace(/\s+(?:de|del|la|los|y)$/i, '').trim(); // cortar en fin de oración
      // v81: "desde BROU de CARLOS GOMEZ" → la entidad (banco/billetera) queda afuera y se toma la persona
      if (n && NOT_NAME.test(n)) { const sub = n.match(/^.*?\s(?:de|del|DE)\s+([A-ZÁÉÍÓÚÑÜ].*)$/); if (sub) n = sub[1].trim(); }
      if (!n || NOT_NAME.test(n) || n.length < 2) continue;
      return n.slice(0, 120);
    }
  }
  return null;
}
// v73: tokens para VALIDAR lo que escribe el cliente (nombre y apellido = 2 palabras de 2+ letras)
const NAME_STOP = new Set(['de','del','la','las','los','le','y','e','da','das','do','dos','di','van','von','el','sr','sra','mr','mrs','ms']);
function nameTokens(s) {
  return [...new Set(String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, ' ').split(' ')
    .filter(w => w.length >= 2 && !NAME_STOP.has(w)))];
}
// v82: misma regla que kiwi_pay_name_match (SQL): sin tildes/mayúsculas; palabras de 3+ letras (sin "de", "del", "la", "y"…).
// Coinciden si comparten AL MENOS UN nombre o apellido. Ej.: "Ivan Martin Estrada Esqueti" ~ "Ivan Estrada" (y ~ "Estrada").
// true = coinciden · false = no · null = a alguno le falta el nombre (revisión manual)
function matchTokens(s) { return [...new Set(nameTokens(s).filter(w => w.length >= 3))]; }
function nameMatch(a, b) {
  const ta = matchTokens(a), tb = matchTokens(b);
  if (!ta.length || !tb.length) return null;
  return ta.some(x => tb.includes(x));
}
const nameCheckOn = () => !/^(off|0|false|no)$/i.test(env('PAY_NAME_CHECK'));
const NAME_ERR = 'Escribí el nombre completo (nombre y apellido) del titular de la cuenta desde la que vas a pagar: se usa para verificar el pago automáticamente y tiene que coincidir con el nombre de quien transfiere.';
const cleanName = s => clean(s, 80).replace(/\s+/g, ' ').trim();
// v82: firmas de texto inconfundibles (solo para corregir una regla mal apuntada; el paquete manda si viene)
function textMethod(all) {
  // Mercado Pago Argentina: "…te envió dinero y ya está generando rendimientos en tu cuenta." / "De X desde su cuenta de Mercado Pago."
  // (no alcanza con "Mercado Pago" suelto: un SPEI o un pago a Prex pueden venir DESDE Mercado Pago de otro país)
  if (!/\bprex\b/i.test(all) && /(generando rendimientos|desde su cuenta de mercado\s*pago)/i.test(all)) return 'ar_transfer';
  if (/\bprex\b/i.test(all)) return 'uy_prex';
  return null;
}
function parseNotification(n, forcedMethod) {
  const app = clean(n.package || n.packageName || n.app_package || n.app || '', 120);
  const title = clean(n.title || '', 300);
  const text = clean([n.big_text || n.bigText, n.text, n.sub_text || n.subText].filter(Boolean).join(' · ') || n.message || n._raw || '', 2000);
  const apps = jsonEnv('PAY_NOTIF_APPS_JSON', DEFAULT_APPS);
  const all = (title + ' · ' + text).replace(/\s+/g, ' ');
  // v82: el método se decide así (el primero que aplique):
  //  1) el PAQUETE de la app, si es conocido (com.mercadopago.wallet = Mercado Pago ARS, air.Prex = Prex UY, …): manda sobre m=
  //  2) una firma clara del texto que contradice m= ("generando rendimientos", "Mercado Pago" → ARS; "Prex" → UY)
  //  3) m= de la URL de la regla  ·  4) nada (queda "sin asignar")
  const forced = METHODS[forcedMethod] && METHODS[forcedMethod].kind === 'notif' ? forcedMethod : null;
  const byPkg = apps[app] && METHODS[apps[app]] ? apps[app] : null;
  const byText = textMethod(all);
  // la firma de texto solo corrige HACIA Mercado Pago (la más clara); "Prex" en el texto solo se usa si no hay ni paquete ni m=
  let method = byPkg || (forced && byText === 'ar_transfer' ? 'ar_transfer' : forced) || byText || null;
  const out = { app, title, text, method, amount: null, currency: method ? CUR_OF[method] : null, sender: null, op: null, incoming: false };
  if (forced && method !== forced) out.reassigned = { from: forced, to: method, by: byPkg ? 'paquete' : 'texto' };
  out.incoming = INCOMING.test(all) && !(OUTGOING.test(all) && !INCOMING.test(all.replace(OUTGOING, '')));
  if (!out.incoming) return out;
  // v63: tomar el monto que aparece primero (prefijo "$"/"COP" o sufijo "COP"/"pesos"), no un saldo posterior
  const amA = all.match(/(?:S\/\.?|\$|€|₡|¢|COP|MXN|ARS|PEN|USD|EUR|CLP|CRC|soles?)\s*\$?\s*([\d][\d.,]*)/i), amB = all.match(/([\d][\d.,]*)\s*(?:pesos|soles|d[oó]lares|euros?|colones|COP|MXN|ARS|PEN|USD|EUR|CLP|CRC|€|₡)(?![A-Za-z])/i);
  const am = amA && amB ? (amA.index <= amB.index ? amA : amB) : (amA || amB);
  if (am) out.amount = parseAmountStr(am[1]);
  // v78: CLP y CRC se cobran en montos enteros. CLP usa "." de miles ($10.000); CRC puede venir "₡15 000,00" o "15,000.00 Colones".
  if (method === 'cl_bancoestado' || method === 'cr_sinpe') {
    const sp = all.match(/(?:₡|¢|CRC|CLP|\$)\s*(\d{1,3}(?:[ \u00a0.,]\d{3})+(?:[.,]\d{1,2})?)(?!\d)/i)
            || all.match(/(\d{1,3}(?:[ \u00a0.,]\d{3})+(?:[.,]\d{1,2})?)\s*(?:colones|CRC|CLP|pesos|₡)/i);
    const sv = sp ? parseAmountStr(sp[1].replace(/[ \u00a0]/g, '')) : null;
    if (sv && (!out.amount || (am && sp.index <= am.index))) out.amount = sv;
    if (out.amount != null && Math.abs(out.amount - Math.round(out.amount)) > 0.004) out.amount = null; // con céntimos raros → revisión manual
  }
  // v81: Uruguay (Prex). "$ 1.250", "$U 1.250", "UYU 1.250,00", "1.250 pesos". "$" en Uruguay = pesos; U$S/US$/USD = dólares (no se toma).
  // Solo pesos enteros: con centésimos distintos de 0 → sin monto (queda para revisión manual en PAGOS).
  if (method === 'uy_prex') {
    const NUM = '(\\d{1,3}(?:[.\\u00a0 ]\\d{3})+(?:,\\d{1,2})?|\\d{1,3}(?:,\\d{3})+(?:\\.\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)(?![\\d])';
    const t2 = all.replace(/U\$S|US\$|U\$D/gi, ' USD ');
    const a1 = t2.match(new RegExp('(?:\\$\\s*U|UYU|\\$)\\s*' + NUM, 'i')), a2 = t2.match(new RegExp(NUM + '\\s*(?:pesos(?:\\s+uruguayos)?|UYU)\\b', 'i'));
    const a = a1 && a2 ? (a1.index <= a2.index ? a1 : a2) : (a1 || a2);
    let v = a ? parseAmountStr(a[1].replace(/[ \u00a0]/g, '')) : null;
    if (v != null && Math.abs(v - Math.round(v)) > 0.004) v = null;
    out.amount = v;
  }
  // v78: SINPE Móvil por SMS: cualquiera puede mandarte un SMS falso al número SINPE (que es público).
  // Si la notificación viene de una app de mensajes, el remitente (título) tiene que estar en PAY_CR_SMS_SENDERS;
  // si no está (o la variable falta) se guarda para revisión manual en PAGOS, nunca se acredita sola.
  if (method === 'cr_sinpe' && isSmsApp(app) && !crSmsSenderOk(title)) { out.method = null; out.untrusted = true; }
  // v81: Prex avisa por su app (air.Prex); un SMS que diga "Recibiste…" no se acredita solo (va a revisión en PAGOS)
  if (method === 'uy_prex' && isSmsApp(app)) { out.method = null; out.untrusted = true; }
  // v108: ARQ no trae nombre; montos MXN y USD con parser propio
  if (method === 'mx_arq') { const a = parseArqAmounts(all); out.amount = a.mxn; out.usd = a.usd; out.op = null; return out; }
  out.sender = extractSender(all); // v73: nombre de quien envió (se compara con el declarado por el cliente)
  const op = all.match(/(?:operaci[oó]n|n[uú]mero de operaci[oó]n|referencia|ref\.?|c[oó]digo|comprobante|folio|clave de rastreo)\s*(?:n[°º.o]*|#|:)?\s*([A-Za-z0-9-]{4,40})/i);
  if (op) out.op = op[1];
  return out;
}
// v108: ARQ. Muestra REAL: título "Recibiste un depósito", texto "Has recibido 1 MXN (0.05 USDs)".
// Acepta "$1,234.56 MXN", "1.234,56 MXN", "MXN 1234.56", "1,234.56 pesos" y el equivalente "(65.20 USDs)" / "US$65.20" / "65,20 USD".
const ARQ_NUM = '(\\d{1,3}(?:[.,]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)(?![\\d])';
function parseArqAmounts(all) {
  const t = String(all || '').replace(/[\u00a0\u202f]/g, ' ');
  const pick = (rxs) => { let best = null; for (const rx of rxs) { const m = t.match(rx); if (m && (!best || m.index < best.index)) best = m; } return best ? parseAmountStr(best[1]) : null; };
  const usd = pick([new RegExp(ARQ_NUM + '\\s*(?:USDs?|USDC|US\\$|d[oó]lares|dollars)(?![A-Za-z])', 'i'), new RegExp('(?:USDs?|USDC|US\\$|U\\$S)\\s*\\$?\\s*' + ARQ_NUM, 'i')]);
  let mxn = pick([new RegExp(ARQ_NUM + '\\s*(?:MXN|pesos(?:\\s+mexicanos)?|MX\\$)(?![A-Za-z])', 'i'), new RegExp('(?:MXN|MX\\$)\\s*\\$?\\s*' + ARQ_NUM, 'i')]);
  if (mxn == null) {   // "$1,234.56" sin moneda: solo si no es el monto en dólares
    const rx = new RegExp('(?<![A-Za-z])\\$\\s*' + ARQ_NUM + '(?!\\s*(?:USDs?|USDC|d[oó]lares|dollars))', 'gi');
    for (const m of t.matchAll(rx)) { const v = parseAmountStr(m[1]); if (v != null && v !== usd) { mxn = v; break; } }
  }
  return { mxn, usd };
}
async function notifyArqReview(r, p) {
  if (!tgOn()) return;
  const why = r.status === 'late' ? 'pago tardío o de una recarga vencida/cancelada' : r.status === 'review' ? 'el equivalente en USD no cuadra'
    : r.status === 'ambiguous' ? 'hay más de una recarga posible con ese monto' : 'no hay recarga ARQ con ese monto';
  await tgSend('⚠️ <b>Pago ARQ a revisar: ' + tgEsc(why) + '</b>\n💵 ' + tgEsc(p.amount) + ' MXN' + (p.usd ? ' (' + tgEsc(p.usd) + ' USD)' : '')
    + (r.topup_id ? '\n🧾 Recarga #' + tgEsc(r.topup_id) : '') + '\n🕒 ' + tgEsc(tgTime()) + '\nNo se acreditó: revisalo en PAGOS.');
}
// v78: apps de SMS/mensajería de Android (Google Mensajes, Samsung, Xiaomi, etc.)
function isSmsApp(app) { return /(messag|mms|sms|telephony|\.mensajes)/i.test(String(app || '')); }
function crSmsSenderOk(title) {
  const list = env('PAY_CR_SMS_SENDERS').split(',').map(x => x.toLowerCase().replace(/[^a-z0-9]/g, '')).filter(x => x.length >= 3);
  const t = String(title || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return !!(t && list.some(x => t === x || (x.length >= 4 && t.endsWith(x))));
}
function notifHash(n, p) {
  const key = n.key || n.notificationKey || n.id || '';
  const t = n.post_time || n.postedAt || n.timestamp || n.when || '';
  const basis = (key || t) ? [p.app, key, t, p.title, p.text].join('|') : [p.app, p.title, p.text, Math.floor(Date.now() / 60000)].join('|');
  return crypto.createHash('sha256').update(basis).digest('hex');
}
function safeEq(a, b) {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
}

const RESELLER_MIN_USDT = 50; // v60: mínimo de una recarga de revendedor

// ---------- Router ----------
async function handler(req, res) {
  try {
    const q = req.query || Object.fromEntries(new URL(req.url, 'http://x').searchParams);
    const body = req.method === 'GET' ? {} : (await readBody(req)) || {};
    const action = String(q.action || body.action || (req.method === 'GET' ? 'config' : '')).toLowerCase();

    if (action === 'config') { await loadDbAccounts(); return send(res, 200, publicConfig()); }
    // v70: cotización en vivo para USD/EUR (el cliente la refresca cada ~30 s en el paso Monto). La que vale es la de "create".
    if (action === 'rate') {
      const c = String(q.c || body.c || '').toUpperCase();
      if (c !== 'USD' && c !== 'EUR') return send(res, 400, { error: 'Moneda no soportada' });
      const r = await getRate(c);
      if (!r) return send(res, 503, { error: 'Sin cotización' });
      return send(res, 200, { ok: true, currency: c, rate: r, usdt_per_unit: Math.round(1e6 / r) / 1e6, at: new Date().toISOString(), ttl_s: FX_TTL_MS / 1000 });
    }
    // v61: país del visitante (header que agrega Vercel) para autoseleccionar la moneda del catálogo
    if (action === 'geo') {
      const c = String(req.headers['x-vercel-ip-country'] || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
      return send(res, 200, { ok: true, country: c || null });
    }

    if (action === 'notif') {
      const secret = env('PAY_NOTIF_SECRET');
      const given = req.headers['x-pay-secret'] || q.s || '';
      if (!secret || secret.length < 16 || !safeEq(given, secret)) return send(res, 401, { error: 'no autorizado' });
      if (body.test === true || /^test$/i.test(String(body.title || ''))) return send(res, 200, { ok: true, test: true });
      const p = parseNotification(body, normMethod(q.m || body.method || ''));
      // v78: con m=cr_sinpe la regla puede estar sobre la app de SMS: los SMS que no hablan de SINPE no se guardan (privacidad)
      if (String(q.m || body.method || '') === 'cr_sinpe' && isSmsApp(p.app) && !/sinpe/i.test(p.title + ' ' + p.text))
        return send(res, 200, { ok: true, status: 'ignored' });
      const posted = Date.parse(body.post_time || body.postedAt || '') || Number(body.timestamp) || null;
      if (p.incoming && p.method === 'mx_arq') {   // v108: ARQ -> emparejamiento por monto único (sin nombre)
        const r = await supaRpc('kiwi_pay_arq_ingest', { p_hash: notifHash(body, p), p_app: p.app, p_title: p.title, p_body: p.text,
          p_amount: p.amount, p_usd: p.usd || null, p_posted: posted ? new Date(posted).toISOString() : null,
          p_grace_min: Number(env('PAY_ARQ_GRACE_MINUTES', '3')) || 3 });
        if (r && r.status === 'matched' && r.already !== true && r.topup) { try { await notifyTopup(r.topup); } catch (_) {} }
        if (r && ['ambiguous', 'late', 'review', 'unmatched'].includes(r.status)) { try { await notifyArqReview(r, p); } catch (_) {} }
        return send(res, 200, { ok: true, status: r.status || (r.duplicate ? 'duplicate' : 'ok'), id: r.id || null, method: 'mx_arq',
                                amount: p.amount, usd: p.usd || null });
      }
      const r = await supaRpc('kiwi_pay_notif_ingest', {
        p_hash: notifHash(body, p), p_method: p.incoming ? p.method : null, p_app: p.app, p_title: p.title, p_body: p.text,
        p_amount: p.incoming ? p.amount : null, p_currency: p.currency, p_sender: p.sender, p_op: p.op,
        p_posted: posted ? new Date(posted).toISOString() : null, p_name_check: nameCheckOn() });
      if (r && r.status === 'matched' && r.already !== true && r.topup) { try { await notifyTopup(r.topup, p.sender); } catch (_) {} }
      if (r && (r.status === 'name_mismatch' || r.status === 'name_missing')) { try { await notifyNameReview(r, p); } catch (_) {} }
      return send(res, 200, { ok: true, status: r.status || (r.duplicate ? 'duplicate' : 'ok'), id: r.id || null, sender: p.sender || null,
                              method: p.incoming ? p.method : null, reassigned: p.reassigned || null });
    }

    // v72: ayuda para encontrar TG_CHAT_ID (solo con el secreto de admin; nunca devuelve el token del bot)
    if (action === 'tgchat') {
      const secret = env('PAY_NOTIF_SECRET');
      const given = req.headers['x-pay-secret'] || req.headers['x-admin-secret'] || '';
      if (!secret || secret.length < 16 || !safeEq(given, secret)) return send(res, 401, { error: 'no autorizado' });
      if (!env('TG_BOT_TOKEN')) return send(res, 400, { error: 'Falta TG_BOT_TOKEN en Vercel.' });
      const r = await fetchJson('https://api.telegram.org/bot' + env('TG_BOT_TOKEN') + '/getUpdates?limit=50', { method: 'GET' }, 8000);
      const ups = (r.json && Array.isArray(r.json.result)) ? r.json.result : [];
      const chats = [];
      for (const u of ups.slice().reverse()) {
        const m = u.message || u.channel_post || u.my_chat_member || u.edited_message;
        const c = m && m.chat; if (!c || chats.find(x => x.id === c.id)) continue;
        chats.push({ id: c.id, type: c.type, name: clean(c.title || [c.first_name, c.last_name].filter(Boolean).join(' ') || c.username, 80) });
      }
      return send(res, 200, { ok: !!r.ok, latest_chat_id: chats[0] ? chats[0].id : null, chats,
        hint: chats.length ? 'Copiá latest_chat_id en TG_CHAT_ID (Vercel) y redeploy.' : 'Mandale cualquier mensaje a tu bot en Telegram y volvé a abrir esto.' });
    }

    if (req.method !== 'POST') return send(res, 405, { error: 'Usá POST' });
    const token = clean(body.token, 200);
    if (!token) return send(res, 401, { error: 'Iniciá sesión primero.' });

    if (action === 'create') {
      const method = String(body.method || '');
      await loadDbAccounts();
      if (method !== 'mx_arq' && (/^mx_/i.test(method) || String(body.currency || '').toUpperCase() === 'MXN')) return send(res, 400, { error: 'Los pagos en MXN no están disponibles. Elegí otro método (por ejemplo USDT o Binance Pay).' });   // v95
      if (METHODS[method] && methodDisabled(method)) return send(res, 400, { error: 'Las recargas en ' + METHODS[method].currency + ' no están disponibles. Elegí otro método (por ejemplo USDT o Binance Pay).' });
      const cfg = publicConfig();
      if (!cfg.methods.find(m => m.id === method)) return send(res, 400, { error: 'Método no disponible.' });
      const purpose = body.purpose === 'reseller' ? 'reseller' : 'normal';
      const minU = purpose === 'reseller' ? Math.max(RESELLER_MIN_USDT, cfg.min_usdt) : cfg.min_usdt;
      const cur = METHODS[method].currency;
      // v61/v62: transferencia AR (ARS) y Bancolombia (COP) pueden venir en pesos { fiat } (o { ars }):
      // el cliente paga eso (comisión incluida) y se acredita pesos / tasa / (1 + comisión), redondeado hacia abajo
      // v70: USD/EUR también en su moneda, con centavos
      const FIAT_IN = { ARS: 1, COP: 1, USD: 0.01, EUR: 0.01 };
      const fiatRaw = Number(body.fiat != null ? body.fiat : (cur === 'ARS' ? body.ars : null));
      const fiatIn = FIAT_IN[cur] && fiatRaw > 0 ? (FIAT_IN[cur] < 1 ? Math.floor(fiatRaw * 100 + 1e-6) / 100 : Math.round(fiatRaw)) : null;
      let usdt = fiatIn ? null : Math.round(Number(body.usdt) * 100) / 100;
      const rate = (fiatIn || usdt >= minU) ? await getRate(cur) : null;
      if (fiatIn && rate) {
        const comm = Number(jsonEnv('PAY_COMMISSION_JSON', DEFAULT_COMMISSION)[cur]) || 0;
        usdt = Math.floor(fiatIn / rate / (1 + comm / 100) * 100 + 1e-6) / 100;
      }
      if (!(usdt >= minU) || usdt > cfg.max_usdt) return send(res, 400, { error: (purpose === 'reseller' ? 'Recarga de revendedor: ' : '') + 'el monto debe estar entre ' + minU + ' y ' + cfg.max_usdt + ' USDT' + (fiatIn && rate ? (() => { const k = 1 + (Number(jsonEnv('PAY_COMMISSION_JSON', DEFAULT_COMMISSION)[cur]) || 0) / 100; const dec = FIAT_IN[cur] < 1 ? 100 : 1, f = x => x.toLocaleString('es-AR', dec > 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {}); return ' (≈ ' + (cur === 'EUR' ? '€' : '$') + f(Math.ceil(minU * rate * k * dec - 1e-6) / dec) + ' a ' + (cur === 'EUR' ? '€' : '$') + f(Math.floor(cfg.max_usdt * rate * k * dec) / dec) + ' ' + cur + ').'; })() : '.') });
      if (!rate) return send(res, 503, { error: 'No pudimos obtener la cotización. Probá en un minuto.' });
      // v73: en transferencias el cliente declara el titular de la cuenta desde la que paga (se compara con la notificación)
      const payerName = cleanName(body.payer_name);
      if (needsName(method) && nameTokens(payerName).length < 2) return send(res, 400, { error: NAME_ERR });
      const qv = quote(method, usdt, rate);
      if (fiatIn) qv.base = round(fiatIn, METHODS[method].round);
      // v108: ARQ -> pesos enteros + centavos al azar libres (la base le suma 0,01 al crear): monto único por pedido
      if (method === 'mx_arq') { const b = Number(await supaRpc('kiwi_pay_arq_base', { p_base: qv.base })); if (b > 0) qv.base = Math.round(b * 100) / 100; }
      const r = await supaRpc('kiwi_pay_create', { p_token: token, p_method: method, p_usdt: usdt, p_currency: cur, p_base: qv.base,
        p_rate: rate, p_commission: qv.commission, p_step: qv.step, p_minutes: methodMinutes(method, cfg.minutes), p_max_open: Number(env('PAY_MAX_OPEN', '2')) || 2, p_purpose: purpose });
      let topup = r.topup;
      if (needsName(method) && payerName && topup && topup.id) {
        const sp = await supaRpc('kiwi_pay_set_payer', { p_token: token, p_id: Number(topup.id), p_name: payerName, p_name_check: nameCheckOn() });
        if (sp && sp.topup) topup = sp.topup;
      }
      // v109: ARQ (ACCOUNT_ON_CREATE) -> la config pública trae account: [] a propósito; al crear se devuelven los datos reales (solo al cliente autenticado dueño de la recarga)
      const createAcc = ACCOUNT_ON_CREATE.includes(method) ? (accountData(method) || []) : cfg.methods.find(m => m.id === method).account;
      return send(res, 200, { ok: true, topup, account: createAcc, rate });
    }
    // v73: el cliente corrige el nombre del titular en el paso Pagar (si ya llegó la notificación, se reintenta el emparejamiento)
    if (action === 'payer') {
      const nm = cleanName(body.payer_name);
      if (nameTokens(nm).length < 2) return send(res, 400, { error: NAME_ERR });
      const cur = await supaRpc('kiwi_pay_get', { p_token: token, p_id: Number(body.id) });
      if (!cur || !METHODS[cur.method] || !needsName(cur.method)) return send(res, 400, { error: 'Recarga inválida.' });
      const r = await supaRpc('kiwi_pay_set_payer', { p_token: token, p_id: Number(body.id), p_name: nm, p_name_check: nameCheckOn() });
      return send(res, 200, { ok: true, topup: r.topup });
    }
    if (action === 'reseller') {
      const r = await supaRpc('kiwi_reseller_status', { p_token: token });
      return send(res, 200, r);
    }
    if (action === 'cancel') {
      const id = Number(body.id);
      if (!Number.isSafeInteger(id) || id <= 0) return send(res, 400, { error: 'Recarga inválida.' });
      const r = await supaRpc('kiwi_pay_cancel', { p_token: token, p_id: id });
      return send(res, 200, r);
    }
    if (action === 'confirm') {
      let proof = typeof body.proof === 'string' && /^data:image\/(png|jpe?g|webp);base64,/.test(body.proof) ? body.proof : null;
      if (proof && proof.length > 700000) proof = null;
      const refIn = clean(body.reference, 120);
      { // el método real sale de la recarga guardada, no del cliente
        const cur = await supaRpc('kiwi_pay_get', { p_token: token, p_id: Number(body.id) });
        const k = cur && METHODS[cur.method] && METHODS[cur.method].kind;
        if (cur && cur.method === 'binance_pay' && refIn.replace(/\s/g, '').length < 8) throw new Error('Pegá el ID de orden de Binance Pay (lo ves en el detalle del pago, en tu historial de Binance Pay).');
        if (cur && cur.method === 'usdt' && refIn.length < 10) throw new Error('Pegá el TxID / Hash de tu envío.');
      }
      { const cur2 = await supaRpc('kiwi_pay_get', { p_token: token, p_id: Number(body.id) });
        if (cur2 && needsName(cur2.method) && nameTokens(body.payer_name || cur2.payer_name).length < 2)
          throw new Error(NAME_ERR); }
      const r = await supaRpc('kiwi_pay_submit', { p_token: token, p_id: Number(body.id), p_reference: refIn,
        p_payer_name: cleanName(body.payer_name), p_proof: proof, p_name_check: nameCheckOn() });
      let t = r.topup;
      if (t && METHODS[t.method] && METHODS[t.method].kind !== 'notif') t = await verifyTopup(t);
      return send(res, 200, { ok: true, topup: t });
    }
    if (action === 'staffverify') {
      // Solo staff (owner/ceo): la base valida el token. Verifica ahora las recargas "verificando" y devuelve un diagnóstico.
      const list = await supaRpc('kiwi_pay_staff_list', { p_token: token, p_status: 'submitted', p_method: null, p_limit: 20 });
      const results = [];
      for (const t of (list.topups || []).slice(0, 8)) {
        if (!METHODS[t.method]) continue;
        if (t.method === 'mx_arq') continue;   // v108: ARQ solo se acredita al llegar la notificación (sin reintentos por nombre)
        if (METHODS[t.method].kind === 'notif') { // v82: transferencias "verificando": reintentar con las notificaciones guardadas
          try { const r2 = await supaRpc('kiwi_pay_try_notifs', { p_id: Number(t.id), p_name_check: nameCheckOn() });
                results.push({ id: t.id, status: r2 && r2.topup ? r2.topup.status : t.status }); if (r2 && r2.already === false && r2.topup) { try { await notifyTopup(r2.topup); } catch (_) {} } }
          catch (e) { results.push({ id: t.id, error: clean(e.message, 160) }); }
          continue;
        }
        try { const o = await verifyTopup(t); results.push({ id: t.id, status: o && o.status, note: o && o.note }); }
        catch (e) { results.push({ id: t.id, error: clean(e.message, 160) }); }
      }
      let diag = null;
      if (body.diag) {
        const r = await binanceGet('/sapi/v1/pay/transactions', { startTime: Date.now() - 24 * 3600 * 1000, endTime: Date.now(), limit: 100 });
        const arr = r.json && Array.isArray(r.json.data) ? r.json.data : null;
        diag = { http: r.status, ok: r.ok, code: r.json && r.json.code, msg: clean(r.json && (r.json.msg || r.json.message), 200),
                 total_24h: arr ? arr.length : null,
                 recibidos: arr ? arr.filter(x => Number(x.amount) > 0).map(x => ({ monto: Number(x.amount), moneda: x.currency, hace_min: Math.round((Date.now() - Number(x.transactionTime)) / 60000) })).slice(0, 10) : null,
                 claves: arr && arr[0] ? Object.keys(arr[0]) : null };
      }
      return send(res, 200, { ok: true, results, diag });
    }
    if (action === 'notify') {
      // Robux vía Gamepass pagado: despacho automático al proveedor de entrega (idempotente; nunca rompe el aviso).
      try {
        const gp = require('./_rbxcrate');
        if (gp.enabled()) {
          // Primero los pedidos recién pagados de este aviso (así no esperan detrás de otros pendientes), después el barrido general.
          const ids = (Array.isArray(body.ids) ? body.ids : [body.ids]).map(x => clean(x, 64)).filter(Boolean).slice(0, 10);
          for (const id of ids) { try { await gp.dispatchOrder(id); } catch (_) {} }
          await gp.sweep(5);
        }
      } catch (_) {}
      const r = await notifyOrders(token, body.ids, String(body.src || ''));
      return send(res, 200, { ok: true, sent: r.sent || 0 });
    }
    if (action === 'check') {
      let t = await supaRpc('kiwi_pay_get', { p_token: token, p_id: Number(body.id) });
      const last = t.last_check_at ? Date.parse(t.last_check_at) : 0;
      if (t.status === 'submitted' && METHODS[t.method].kind !== 'notif' && Date.now() - last > 15000) t = await verifyTopup(t);
      // v82: transferencias: mientras dice "Verificando…", volver a buscar la notificación (por si llegó antes, con otro método,
      // o quedó trabada por el nombre). Solo acredita si el monto es exacto y el nombre coincide (regla v82).
      if (t && t.method !== 'mx_arq' && ['pending', 'submitted', 'expired'].includes(t.status) && METHODS[t.method] && METHODS[t.method].kind === 'notif') {
        try { const r2 = await supaRpc('kiwi_pay_try_notifs', { p_id: Number(t.id), p_name_check: nameCheckOn() });
              if (r2 && r2.topup) { t = r2.topup; if (r2.already === false) { try { await notifyTopup(r2.topup); } catch (_) {} } } } catch (_) {}
      }
      // v108: al retomar una recarga ARQ pendiente se devuelven sus datos de pago (solo al dueño: kiwi_pay_get valida el token)
      if (t && ACCOUNT_ON_CREATE.includes(t.method) && t.status === 'pending') { await loadDbAccounts(); const acc = accountData(t.method); if (acc) return send(res, 200, { ok: true, topup: t, account: acc }); }
      return send(res, 200, { ok: true, topup: t });
    }
    return send(res, 400, { error: 'Acción desconocida' });
  } catch (e) {
    const cause = e && e.cause && (e.cause.code || e.cause.message) ? ' [' + clean(e.cause.code || e.cause.message, 80) + ']' : '';
    return send(res, 400, { error: (clean(e && e.message, 300) || 'Error') + cause });
  }
}

module.exports = handler;
module.exports.notifyOrders = notifyOrders;
module.exports._t = { parseArqAmounts, loadDbAccounts, accountData, needsName, methodDisabled, setDbAcc: v => { _dbAcc = v; _dbAccAt = Date.now(); }, textMethod, matchTokens, isSmsApp, crSmsSenderOk, extractSender, nameMatch, nameTokens, nameCheckOn, notifyNameReview, parseNotification, parseAmountStr, binanceSign, quote, judge, notifHash, publicConfig, checkTronGrid,
  checkBinanceDeposit, checkBinancePay, verifyTopup, safeEq, getRate, notifyOrders, notifyTopup, orderTgText, robuxInfo, tgTime, methodMinutes, clearFx: () => { delete _fx.EUR; }, setFetch: f => { _fetch = f; } };
