// v101/v102: analizador de cuentas Steam (juegos pagos + bans).
// v102: también resuelve el nombre personalizado (steamcommunity.com/id/NOMBRE).
// La clave (STEAM_API_KEY) SOLO se usa acá, nunca viaja al navegador.
// No es una función de Vercel (el prefijo _ la excluye); la llama /api/game action=steam_analyze.
'use strict';

const CACHE_MS = 10 * 60 * 1000;
const IP_WIN = 10 * 60 * 1000;
const IP_MAX_IDS = 30;       // consultas nuevas por IP cada 10 min (IDs o nombres; las de caché no cuentan)
const GLOBAL_MAX = 40;       // consultas nuevas por minuto
const CONCURRENCY = 5;
const CALL_MS = 8000;
const MAX_IDS = 100;
const UA = 'KiwiiStore/1.0';
const MSG_LIMIT = 'Steam está limitando las consultas, probá en un minuto';
const MSG_NOKEY = 'Servicio no configurado';
const MSG_PRIVATE = 'Biblioteca privada: los detalles de juegos no son públicos';
const MSG_VANITY_MISS = 'No existe un perfil con ese nombre personalizado';
const MSG_EMPTY = 'Pegá uno o más SteamID64 o nombres personalizados.';
const MSG_BAD = 'SteamID64 o nombre personalizado inválido';

let cache = new Map();         // steamid -> { exp, body }
let vanityCache = new Map();   // vanity lowercase -> { exp, result }
let ipHits = new Map();
let globalHits = [];

function isValidId(s) {
  return /^7656119\d{10}$/.test(String(s || ''));
}
// Nombre de steamcommunity.com/id/NOMBRE (no el usuario de inicio de sesión).
function isValidVanity(s) {
  const u = String(s || '');
  return /^[A-Za-z0-9_-]{2,32}$/.test(u) && !isValidId(u);
}
function hoursFromMinutes(m) {
  const n = Number(m);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round((n / 60) * 10) / 10;
}
function decodePart(s) {
  try { return decodeURIComponent(String(s || '')); } catch (_) { return String(s || ''); }
}
function parseToken(t) {
  const raw = String(t == null ? '' : t).trim();
  if (!raw) return null;
  const url = raw.match(/^(?:https?:\/\/)?(?:www\.)?steamcommunity\.com\/(id|profiles)\/([^\/?#]+)/i);
  if (url) {
    const part = decodePart(url[2]);
    if (/^profiles$/i.test(url[1])) {
      if (isValidId(part)) return { kind: 'id', value: part, input: raw.slice(0, 180) };
      return { kind: 'invalid', input: raw.slice(0, 80), error: 'SteamID64 inválido' };
    }
    if (isValidVanity(part)) return { kind: 'vanity', value: part, input: raw.slice(0, 180) };
    return { kind: 'invalid', input: raw.slice(0, 80), error: 'Nombre personalizado inválido' };
  }
  if (isValidId(raw)) return { kind: 'id', value: raw, input: raw };
  if (isValidVanity(raw)) return { kind: 'vanity', value: raw, input: raw };
  return { kind: 'invalid', input: raw.slice(0, 80), error: MSG_BAD };
}
// IDs, URLs /profiles/<id> o /id/<nombre>, o el nombre personalizado suelto.
function parseTokens(input) {
  const raw = String(input == null ? '' : input);
  const tokens = [];
  const invalid = [];
  const seen = new Set();
  const seenInv = new Set();
  for (const t of raw.split(/[\s,;]+/).filter(Boolean)) {
    const p = parseToken(t);
    if (!p) continue;
    if (p.kind === 'invalid') {
      if (!seenInv.has(p.input)) { seenInv.add(p.input); invalid.push(p); }
      continue;
    }
    const key = p.kind + ':' + (p.kind === 'vanity' ? p.value.toLowerCase() : p.value) + ':' + p.input.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tokens.push(p);
  }
  const extra = tokens.length > MAX_IDS ? tokens.length - MAX_IDS : 0;
  return { tokens: tokens.slice(0, MAX_IDS), invalid, extra };
}
// Compat: solo SteamID64 ya resueltos en el texto (sin vanity).
function parseIds(input) {
  const p = parseTokens(input);
  return {
    valid: p.tokens.filter(t => t.kind === 'id').map(t => t.value).filter((id, i, a) => a.indexOf(id) === i),
    invalid: p.invalid,
    extra: p.extra,
    tokens: p.tokens
  };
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
function withQueries(acc, queries) {
  const q = Array.isArray(queries) ? queries.filter(Boolean) : [];
  const uniq = [];
  const seen = new Set();
  for (const x of q) {
    const k = String(x).toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    uniq.push(x);
  }
  return Object.assign({}, acc, { query: uniq[0] || null, queries: uniq });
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

function vanityHit(name, now) {
  const hit = vanityCache.get(String(name).toLowerCase());
  if (hit && hit.exp > now) return hit.result;
  return null;
}
async function resolveVanity(fetchFn, key, name, now) {
  const cached = vanityHit(name, now);
  if (cached) return Object.assign({ cached: true }, cached);
  const url = steamUrl('ISteamUser/ResolveVanityURL/v1/', key, { vanityurl: name, url_type: 1 });
  const r = await fetchText(fetchFn, url, CALL_MS);
  if (isAuthError(r.status, r.text)) return { auth: true };
  if (isThrottle(r.status) || r.status === 0) return { throttle: true };
  const res = (r.json && r.json.response) || {};
  const success = Number(res.success);
  if (success === 1 && isValidId(String(res.steamid || ''))) {
    const result = { steamid: String(res.steamid) };
    vanityCache.set(name.toLowerCase(), { exp: now + CACHE_MS, result });
    if (vanityCache.size > 4000) vanityCache.delete(vanityCache.keys().next().value);
    return result;
  }
  if (success === 42) {
    const result = { missing: true };
    vanityCache.set(name.toLowerCase(), { exp: now + CACHE_MS, result });
    if (vanityCache.size > 4000) vanityCache.delete(vanityCache.keys().next().value);
    return result;
  }
  return { error: true };
}

function accountCached(id, now) {
  const hit = cache.get(id);
  return hit && hit.exp > now ? hit.body : null;
}

async function analyze(opts) {
  const parsed = parseTokens(opts && (opts.ids != null ? opts.ids : opts.input));
  const { tokens, extra } = parsed;
  const invalid = parsed.invalid.slice();
  if (extra) invalid.push({ input: '+' + extra, error: 'Máximo 100 cuentas por consulta. Se analizan las primeras 100.' });
  if (!tokens.length && !invalid.length) {
    return { status: 400, body: { ok: false, error: MSG_EMPTY } };
  }
  if (!tokens.length) {
    return { status: 200, body: { ok: true, summary: { accounts: 0, banned: 0, private: 0, withGames: 0, invalid: invalid.length }, accounts: [], invalid } };
  }

  const key = String((opts && 'key' in opts ? opts.key : process.env.STEAM_API_KEY) || '').trim();
  if (!key) return { status: 503, body: { ok: false, error: MSG_NOKEY } };

  const fetchFn = (opts && opts.fetch) || fetch;
  const now = Number(opts && opts.now) || Date.now();
  const ip = String((opts && opts.ip) || 'sin-ip');

  // 1 input = 1 cupo si hace falta resolver el nombre o leer la cuenta (no se cobra dos veces).
  let needSlots = 0;
  const vanityNeeded = [];
  const vanitySeen = new Set();
  for (const t of tokens) {
    if (t.kind === 'id') {
      if (!accountCached(t.value, now)) needSlots++;
      continue;
    }
    const hit = vanityHit(t.value, now);
    if (!hit) {
      needSlots++;
      if (!vanitySeen.has(t.value.toLowerCase())) {
        vanitySeen.add(t.value.toLowerCase());
        vanityNeeded.push(t.value);
      }
      continue;
    }
    if (hit.missing || hit.steamid && !accountCached(hit.steamid, now)) needSlots++;
  }
  const cachedPreview = [];
  if (needSlots && !takeSlots(ip, now, needSlots)) {
    for (const t of tokens) {
      const id = t.kind === 'id' ? t.value : (vanityHit(t.value, now) && vanityHit(t.value, now).steamid);
      const body = id && accountCached(id, now);
      if (body) cachedPreview.push(withQueries(Object.assign({}, body, { cached: true }), [t.input]));
    }
    const uniq = [];
    const seen = new Set();
    for (const a of cachedPreview) {
      if (seen.has(a.steamid)) continue;
      seen.add(a.steamid);
      uniq.push(a);
    }
    if (!uniq.length) return { status: 429, body: { ok: false, error: 'Esperá un momento y volvé a consultar.' } };
    return { status: 200, body: summarize(uniq, invalid, 'Esperá un momento y volvé a consultar.') };
  }

  let throttleMsg = null;
  const resolved = await poolMap(vanityNeeded, CONCURRENCY, async (name) => {
    const r = await resolveVanity(fetchFn, key, name, now);
    return { name, r };
  });
  const vanityBy = new Map();
  if (resolved.length && resolved.every(x => x.r && x.r.auth)) {
    return { status: 503, body: { ok: false, error: MSG_NOKEY } };
  }
  for (const { name, r } of resolved) {
    vanityBy.set(name.toLowerCase(), r);
    if (r.auth) return { status: 503, body: { ok: false, error: MSG_NOKEY } };
    if (r.throttle) throttleMsg = MSG_LIMIT;
  }

  const queryMap = new Map(); // steamid -> [inputs]
  const idOrder = [];
  for (const t of tokens) {
    let id = null;
    if (t.kind === 'id') id = t.value;
    else {
      const r = vanityHit(t.value, now) || vanityBy.get(t.value.toLowerCase()) || {};
      if (r.missing) {
        invalid.push({ input: t.input, error: MSG_VANITY_MISS });
        continue;
      }
      if (r.throttle) {
        invalid.push({ input: t.input, error: MSG_LIMIT });
        continue;
      }
      if (r.auth) {
        invalid.push({ input: t.input, error: MSG_NOKEY });
        continue;
      }
      if (!r.steamid) {
        invalid.push({ input: t.input, error: 'No se pudo resolver el nombre personalizado.' });
        continue;
      }
      id = r.steamid;
    }
    if (!queryMap.has(id)) {
      queryMap.set(id, []);
      idOrder.push(id);
    }
    queryMap.get(id).push(t.input);
  }

  const cached = [];
  const fresh = [];
  for (const id of idOrder) {
    const hit = accountCached(id, now);
    if (hit) cached.push(withQueries(Object.assign({}, hit, { cached: true }), queryMap.get(id)));
    else fresh.push(id);
  }

  if (!fresh.length) {
    if (!idOrder.length && !invalid.length) return { status: 400, body: { ok: false, error: MSG_EMPTY } };
    return { status: 200, body: summarize(cached, invalid, throttleMsg) };
  }

  const sumUrl = steamUrl('ISteamUser/GetPlayerSummaries/v2/', key, { steamids: fresh.join(',') });
  const banUrl = steamUrl('ISteamUser/GetPlayerBans/v1/', key, { steamids: fresh.join(',') });
  const [sumR, banR] = await Promise.all([fetchText(fetchFn, sumUrl, CALL_MS), fetchText(fetchFn, banUrl, CALL_MS)]);

  if (isAuthError(sumR.status, sumR.text) || isAuthError(banR.status, banR.text)) {
    return { status: 503, body: { ok: false, error: MSG_NOKEY } };
  }
  if (isThrottle(sumR.status) || isThrottle(banR.status) || sumR.status === 0 || banR.status === 0) {
    if (!cached.length) return { status: 429, body: { ok: false, error: MSG_LIMIT } };
    return { status: 200, body: summarize(cached, invalid, MSG_LIMIT) };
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

  const ownedAuth = owned.length && owned.every(x => isAuthError(x.r.status, x.r.text));
  if (ownedAuth) return { status: 503, body: { ok: false, error: MSG_NOKEY } };

  const freshAcc = [];
  for (const { id, r } of owned) {
    const summary = sumBy.get(id) || null;
    const bans = banBy.has(id) ? packBans(banBy.get(id)) : packBans({});
    const qs = queryMap.get(id) || [];
    if (isAuthError(r.status, r.text)) {
      freshAcc.push(withQueries(packAccount(id, summary, bans, emptyGames(), MSG_NOKEY), qs));
      continue;
    }
    if (isThrottle(r.status) || r.status === 0) {
      throttleMsg = MSG_LIMIT;
      freshAcc.push(withQueries(packAccount(id, summary, bans, emptyGames(), MSG_LIMIT), qs));
      continue;
    }
    if (!r.ok || !r.json) {
      freshAcc.push(withQueries(packAccount(id, summary, bans, emptyGames(), 'No se pudieron leer los juegos.'), qs));
      continue;
    }
    const games = packGames((r.json || {}).response || {});
    const acc = packAccount(id, summary, bans, games, summary ? null : 'No se encontró la cuenta.');
    cache.set(id, { exp: now + CACHE_MS, body: acc });
    if (cache.size > 4000) cache.delete(cache.keys().next().value);
    freshAcc.push(withQueries(Object.assign({}, acc, { cached: false }), qs));
  }

  const accounts = orderAccounts(idOrder, cached.concat(freshAcc));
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

function _reset() { cache = new Map(); vanityCache = new Map(); ipHits = new Map(); globalHits = []; }

module.exports = {
  CACHE_MS, IP_MAX_IDS, MAX_IDS, CONCURRENCY, MSG_LIMIT, MSG_NOKEY, MSG_PRIVATE, MSG_VANITY_MISS, MSG_EMPTY,
  isValidId, isValidVanity, hoursFromMinutes, parseIds, parseTokens, parseToken, packGames, packBans, visibilityOf,
  steamUrl, isAuthError, resolveVanity, analyze, _reset
};
