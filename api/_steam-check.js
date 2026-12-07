// v101: analizador de cuentas Steam (juegos pagos + bans).
// La clave (STEAM_API_KEY) SOLO se usa acá, nunca viaja al navegador.
// No es una función de Vercel (el prefijo _ la excluye); la llama /api/game action=steam_analyze.
'use strict';

const CACHE_MS = 10 * 60 * 1000;
const IP_WIN = 10 * 60 * 1000;
const IP_MAX_IDS = 30;       // IDs nuevos por IP cada 10 min (los de caché no cuentan)
const GLOBAL_MAX = 40;       // IDs nuevos por minuto (GetOwnedGames es 1 llamada por cuenta)
const CONCURRENCY = 5;
const CALL_MS = 8000;
const MAX_IDS = 100;
const UA = 'KiwiiStore/1.0';
const MSG_LIMIT = 'Steam está limitando las consultas, probá en un minuto';
const MSG_NOKEY = 'Servicio no configurado';
const MSG_PRIVATE = 'Biblioteca privada: los detalles de juegos no son públicos';

let cache = new Map();       // steamid -> { exp, body }
let ipHits = new Map();      // ip -> [t,…]
let globalHits = [];

function isValidId(s) {
  return /^7656119\d{10}$/.test(String(s || ''));
}
function hoursFromMinutes(m) {
  const n = Number(m);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round((n / 60) * 10) / 10;
}
// Extrae SteamID64 (17 dígitos que empiezan con 7656119) de texto libre;
// también reconoce el ID dentro de una URL de perfil.
function parseIds(input) {
  const raw = String(input == null ? '' : input);
  const valid = [];
  const invalid = [];
  const seen = new Set();
  const seenInv = new Set();
  const tokens = raw.split(/[\s,;]+/).filter(Boolean);
  for (const t of tokens) {
    const inUrl = t.match(/7656119\d{10}/);
    const id = inUrl && isValidId(inUrl[0]) ? inUrl[0] : (isValidId(t) ? t : null);
    if (id) {
      if (!seen.has(id)) { seen.add(id); valid.push(id); }
      continue;
    }
    if (!seenInv.has(t)) { seenInv.add(t); invalid.push({ input: t.slice(0, 80), error: 'SteamID64 inválido' }); }
  }
  const extra = valid.length > MAX_IDS ? valid.length - MAX_IDS : 0;
  return { valid: valid.slice(0, MAX_IDS), invalid, extra };
}

function isAuthError(status, text) {
  if (status === 401 || status === 403) return true;
  const t = String(text || '');
  if (status === 400 && /key['"]?\s*is missing|verify your|access is denied|unauthorized|forbidden|parameter ['"]key['"]/i.test(t)) return true;
  return false;
}
function isThrottle(status) {
  return status === 429 || status >= 500;
}
async function fetchText(fetchFn, url, ms) {
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const t = setTimeout(() => { try { ctrl && ctrl.abort(); } catch (_) {} }, ms || CALL_MS);
  try {
    const r = await fetchFn(url, { method: 'GET', headers: { Accept: 'application/json', 'User-Agent': UA }, ...(ctrl ? { signal: ctrl.signal } : {}) });
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch (_) { json = null; }
    return { ok: r.ok, status: r.status, json, text: json ? '' : String(text).slice(0, 180) };
  } catch (e) {
    const timeout = e && e.name === 'AbortError';
    return { ok: false, status: 0, json: null, text: timeout ? 'timeout' : 'network' };
  } finally { clearTimeout(t); }
}
function steamUrl(path, key, params) {
  const q = new URLSearchParams();
  q.set('key', key);
  Object.keys(params || {}).forEach(k => q.set(k, String(params[k])));
  return 'https://api.steampowered.com/' + path + '?' + q.toString();
}
function takeSlots(ip, now, n) {
  if (n <= 0) return true;
  const k = String(ip || 'sin-ip').slice(0, 80);
  const mine = (ipHits.get(k) || []).filter(t => now - t < IP_WIN);
  globalHits = globalHits.filter(t => now - t < 60 * 1000);
  if (mine.length + n > IP_MAX_IDS || globalHits.length + n > GLOBAL_MAX) return false;
  for (let i = 0; i < n; i++) { mine.push(now); globalHits.push(now); }
  ipHits.set(k, mine);
  if (ipHits.size > 4000) ipHits.delete(ipHits.keys().next().value);
  return true;
}
async function poolMap(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx], idx);
    }
  }
  const n = Math.min(limit, items.length) || 0;
  await Promise.all(Array.from({ length: n }, worker));
  return out;
}

function visibilityOf(state) {
  const n = Number(state);
  if (n === 3) return 'public';
  if (n === 2) return 'friends';
  if (n === 1) return 'private';
  return null;
}
function packBans(row) {
  const vac = !!row.VACBanned;
  const vacCount = Number(row.NumberOfVACBans) || 0;
  const gameBans = Number(row.NumberOfGameBans) || 0;
  const community = !!row.CommunityBanned;
  const economy = String(row.EconomyBan || 'none').toLowerCase();
  const days = Number(row.DaysSinceLastBan);
  const econBad = economy === 'banned' || economy === 'probation';
  return {
    vac, vacCount, gameBans, community,
    economy: economy || 'none',
    daysSinceLastBan: Number.isFinite(days) ? days : 0,
    any: vac || vacCount > 0 || gameBans > 0 || community || econBad
  };
}
function packGames(response) {
  const res = response && typeof response === 'object' ? response : {};
  if (!Object.prototype.hasOwnProperty.call(res, 'game_count')) {
    return { library: 'private', libraryMessage: MSG_PRIVATE, gameCount: null, totalMinutes: null, totalHours: null, games: [] };
  }
  const list = Array.isArray(res.games) ? res.games : [];
  const games = list.map(g => {
    const minutes = Number(g && g.playtime_forever) || 0;
    return {
      appid: Number(g && g.appid) || 0,
      name: String((g && g.name) || ('App ' + (g && g.appid || ''))),
      minutes,
      hours: hoursFromMinutes(minutes)
    };
  }).sort((a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name, 'es'));
  const totalMinutes = games.reduce((s, g) => s + g.minutes, 0);
  return {
    library: 'public',
    libraryMessage: null,
    gameCount: Number(res.game_count) || games.length,
    totalMinutes,
    totalHours: hoursFromMinutes(totalMinutes),
    games
  };
}

function emptyGames() {
  return { library: null, libraryMessage: null, gameCount: null, totalMinutes: null, totalHours: null, games: [] };
}
function packAccount(id, summary, bans, games, extraErr) {
  const vis = visibilityOf(summary && summary.communityvisibilitystate);
  const b = bans || packBans({});
  const g = games || packGames({});
  return {
    steamid: id,
    name: (summary && summary.personaname) || null,
    avatar: (summary && (summary.avatarmedium || summary.avatar)) || null,
    profileurl: (summary && summary.profileurl) || ('https://steamcommunity.com/profiles/' + id),
    visibility: vis,
    library: g.library,
    libraryMessage: g.libraryMessage,
    gameCount: g.gameCount,
    totalMinutes: g.totalMinutes,
    totalHours: g.totalHours,
    games: g.games,
    bans: b,
    banned: !!b.any,
    error: extraErr || null
  };
}

async function analyze(opts) {
  const parsed = parseIds(opts && (opts.ids != null ? opts.ids : opts.input));
  const { valid, invalid, extra } = parsed;
  if (extra) invalid.push({ input: '+' + extra, error: 'Máximo 100 cuentas por consulta. Se analizan las primeras 100.' });
  if (!valid.length && !invalid.length) {
    return { status: 400, body: { ok: false, error: 'Pegá uno o más SteamID64.' } };
  }
  if (!valid.length) {
    return { status: 200, body: { ok: true, summary: { accounts: 0, banned: 0, private: 0, withGames: 0, invalid: invalid.length }, accounts: [], invalid } };
  }

  const key = String((opts && 'key' in opts ? opts.key : process.env.STEAM_API_KEY) || '').trim();
  if (!key) return { status: 503, body: { ok: false, error: MSG_NOKEY } };

  const fetchFn = (opts && opts.fetch) || fetch;
  const now = Number(opts && opts.now) || Date.now();
  const ip = String((opts && opts.ip) || 'sin-ip');

  const cached = [];
  const fresh = [];
  for (const id of valid) {
    const hit = cache.get(id);
    if (hit && hit.exp > now) cached.push(Object.assign({}, hit.body, { cached: true }));
    else fresh.push(id);
  }
  if (fresh.length && !takeSlots(ip, now, fresh.length)) {
    if (!cached.length) return { status: 429, body: { ok: false, error: 'Esperá un momento y volvé a consultar.' } };
    const accounts = valid.map(id => cached.find(a => a.steamid === id)).filter(Boolean);
    return { status: 200, body: summarize(accounts, invalid, 'Esperá un momento y volvé a consultar.') };
  }

  if (!fresh.length) return { status: 200, body: summarize(orderAccounts(valid, cached), invalid, null) };

  const sumUrl = steamUrl('ISteamUser/GetPlayerSummaries/v2/', key, { steamids: fresh.join(',') });
  const banUrl = steamUrl('ISteamUser/GetPlayerBans/v1/', key, { steamids: fresh.join(',') });
  const [sumR, banR] = await Promise.all([fetchText(fetchFn, sumUrl, CALL_MS), fetchText(fetchFn, banUrl, CALL_MS)]);

  if (isAuthError(sumR.status, sumR.text) || isAuthError(banR.status, banR.text)) {
    return { status: 503, body: { ok: false, error: MSG_NOKEY } };
  }
  if (isThrottle(sumR.status) || isThrottle(banR.status) || sumR.status === 0 || banR.status === 0) {
    if (!cached.length) return { status: 429, body: { ok: false, error: MSG_LIMIT } };
    return { status: 200, body: summarize(orderAccounts(valid, cached), invalid, MSG_LIMIT) };
  }
  if (!sumR.ok || !banR.ok) {
    return { status: 502, body: { ok: false, error: 'No se pudo consultar Steam. Probá de nuevo en un momento.' } };
  }

  const sumList = (((sumR.json || {}).response || {}).players) || [];
  const banList = ((banR.json || {}).players) || [];
  const sumBy = new Map();
  for (const p of sumList) if (p && p.steamid) sumBy.set(String(p.steamid), p);
  const banBy = new Map();
  for (const p of banList) if (p && (p.SteamId || p.steamid)) banBy.set(String(p.SteamId || p.steamid), p);

  const owned = await poolMap(fresh, CONCURRENCY, async (id) => {
    const url = steamUrl('IPlayerService/GetOwnedGames/v1/', key, { steamid: id, include_appinfo: 1 });
    const r = await fetchText(fetchFn, url, CALL_MS);
    return { id, r };
  });

  // Si TODAS las consultas de juegos fallan por clave inválida, no devolvemos datos parciales con aspecto de “biblioteca privada”.
  const ownedAuth = owned.length && owned.every(x => isAuthError(x.r.status, x.r.text));
  if (ownedAuth) return { status: 503, body: { ok: false, error: MSG_NOKEY } };

  const freshAcc = [];
  let throttleMsg = null;
  for (const { id, r } of owned) {
    const summary = sumBy.get(id) || null;
    const bans = banBy.has(id) ? packBans(banBy.get(id)) : packBans({});
    if (isAuthError(r.status, r.text)) {
      freshAcc.push(packAccount(id, summary, bans, emptyGames(), MSG_NOKEY));
      continue;
    }
    if (isThrottle(r.status) || r.status === 0) {
      throttleMsg = MSG_LIMIT;
      freshAcc.push(packAccount(id, summary, bans, emptyGames(), MSG_LIMIT));
      continue;
    }
    if (!r.ok || !r.json) {
      freshAcc.push(packAccount(id, summary, bans, emptyGames(), 'No se pudieron leer los juegos.'));
      continue;
    }
    // Nunca mandamos include_played_free_games: la respuesta son solo juegos pagos.
    const games = packGames((r.json || {}).response || {});
    const acc = packAccount(id, summary, bans, games, summary ? null : 'No se encontró la cuenta.');
    cache.set(id, { exp: now + CACHE_MS, body: acc });
    if (cache.size > 4000) cache.delete(cache.keys().next().value);
    freshAcc.push(Object.assign({}, acc, { cached: false }));
  }

  const accounts = orderAccounts(valid, cached.concat(freshAcc));
  return { status: 200, body: summarize(accounts, invalid, throttleMsg) };
}

function orderAccounts(ids, list) {
  const by = new Map();
  for (const a of list) if (a) by.set(a.steamid, a);
  return ids.map(id => by.get(id)).filter(Boolean);
}
function summarize(accounts, invalid, message) {
  const summary = {
    accounts: accounts.length,
    banned: accounts.filter(a => a.banned).length,
    private: accounts.filter(a => a.library === 'private').length,
    withGames: accounts.filter(a => a.library === 'public' && (a.gameCount || 0) > 0).length,
    invalid: (invalid || []).length
  };
  return { ok: true, summary, accounts, invalid: invalid || [], message: message || null };
}

function _reset() { cache = new Map(); ipHits = new Map(); globalHits = []; }

module.exports = {
  CACHE_MS, IP_MAX_IDS, MAX_IDS, CONCURRENCY, MSG_LIMIT, MSG_NOKEY, MSG_PRIVATE,
  isValidId, hoursFromMinutes, parseIds, packGames, packBans, visibilityOf,
  steamUrl, isAuthError, analyze, _reset
};
