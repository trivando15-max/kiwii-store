// v100: verificar si un usuario está en los grupos de Robux vía Grupo, y hace cuántos días.
// La clave (ROBLOX_OPEN_CLOUD_KEY) SOLO se usa acá, nunca viaja al navegador.
// No es una función de Vercel (el prefijo _ la excluye); la llama /api/game action=rbx_groups.
'use strict';

const NEED = 15;
const CACHE_MS = 10 * 60 * 1000;
const IP_MAX = 8;          // consultas nuevas por IP cada 10 min (las cacheadas no cuentan)
const IP_WIN = 10 * 60 * 1000;
const GLOBAL_MAX = 12;     // nuevas por minuto (cada una pega hasta 16 veces a Open Cloud; el cupo de la clave es 300/min)
const USERS_MS = 6000;
const MEMBER_MS = 5000;
const ROLES_MS = 6000;
const UA = 'KiwiiStore/1.0';

// Mismas listas que en index.html (los IDs ya están en los links públicos de la tienda).
const GROUPS_MENOR = [
  { id: '35619576', name: "ANIME UGC'S CREATOR", url: 'https://www.roblox.com/communities/35619576/ANIME-UGC-S-CREATOR#!/about' },
  { id: '34564860', name: 'Comunidad Celestial RBLX', url: 'https://www.roblox.com/communities/34564860/Comunidad-Celestial-RBLX#!/about' },
  { id: '13080841', name: 'Gorra Shop', url: 'https://www.roblox.com/communities/13080841/Gorra-Shop#!/about' },
  { id: '15119364', name: 'ＢＬＡＣＫ ＣＡＴ＄ ＵＧC', url: 'https://www.roblox.com/communities/15119364/C#!/about' },
  { id: '33422152', name: 'nxtrnd', url: 'https://www.roblox.com/communities/33422152/nxtrnd#!/about' },
  { id: '33332820', name: 'Random Island', url: 'https://www.roblox.com/communities/33332820/Random-Island#!/about' },
  { id: '35816914', name: 'One Ugc man', url: 'https://www.roblox.com/communities/35816914/One-Ugc-man#!/about' },
  { id: '35826008', name: 'Really..?!', url: 'https://www.roblox.com/communities/35826008/Really#!/about' },
  { id: '578297005', name: 'Anime ugccs', url: 'https://www.roblox.com/communities/578297005/Anime-ugccs#!/about' },
  { id: '33707960', name: '#SeIfMade Ent', url: 'https://www.roblox.com/communities/33707960/SeIfMade-Ent#!/about' },
  { id: '35399081', name: 'drowsing', url: 'https://www.roblox.com/communities/35399081/drowsing#!/about' },
  { id: '809551446', name: 'AnimeFACTORY1', url: 'https://www.roblox.com/communities/809551446/AnimeFACTORY1#!/about' },
  { id: '567256399', name: 'UGC Bundle Shop', url: 'https://www.roblox.com/communities/567256399/UGC-Bundle-Shop#!/about' },
  { id: '608833450', name: 'tactical cool', url: 'https://www.roblox.com/communities/608833450/tactical-cool#!/about' },
  { id: '902301418', name: 'Spring days', url: 'https://www.roblox.com/communities/902301418/Spring-days' }
];
const GROUPS_MAYOR = [
  { id: '35165307', name: 'MagicalUGC', url: 'https://www.roblox.com/communities/35165307/MagicalUGC#!/about' },
  { id: '511330430', name: 'Nova-Group-Est-2026', url: 'https://www.roblox.com/es/communities/511330430/Nova-Group-Est-2026' },
  { id: '579559023', name: 'DracoRealm Studios', url: 'https://www.roblox.com/communities/579559023/DracoRealm-Studios' },
  { id: '50074222', name: 'The Duo Hub', url: 'https://www.roblox.com/communities/50074222/The-Duo-Hub' },
  { id: '309045313', name: 'Utopiia Corp', url: 'https://www.roblox.com/communities/309045313/Utopiia-Corp' },
  { id: '603858375', name: 'OutfitsGamesRN', url: 'https://www.roblox.com/communities/603858375/OutfitsGamesRN' }
];
const GROUPS_ESPECIAL = [
  { id: '10744461', name: 'ClothingTriv', url: 'https://www.roblox.com/communities/10744461/ClothingTriv' }
];

let cache = new Map();           // key -> { exp, body }
let ipHits = new Map();          // ip hash -> [t,…]
let globalHits = [];

function parseUsername(s) {
  const u = String(s == null ? '' : s).trim();
  if (u.length < 3 || u.length > 20) return null;
  if (!/^[A-Za-z0-9_]+$/.test(u)) return null;
  if (u.startsWith('_') || u.endsWith('_')) return null;
  return u;
}
function normKind(kind) { const k = String(kind || 'menor'); return k === 'mayor' || k === 'especial' ? k : 'menor'; }
function listOf(kind) { kind = normKind(kind); return kind === 'mayor' ? GROUPS_MAYOR : kind === 'especial' ? GROUPS_ESPECIAL : GROUPS_MENOR; }
function daysBetween(iso, now) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  const d = Math.floor((now - t) / 86400000);
  return d < 0 ? 0 : d;
}
// Docs oficiales (create.roblox.com/docs/cloud): GET /cloud/v2/groups/{group_id}/memberships
// filtro CEL: user == 'users/{userId}'  ·  createTime = fecha de ingreso.
function membershipUrl(groupId, userId) {
  const filter = "user == 'users/" + userId + "'";
  return 'https://apis.roblox.com/cloud/v2/groups/' + encodeURIComponent(String(groupId)) +
    '/memberships?filter=' + encodeURIComponent(filter) + '&maxPageSize=1';
}
function isAuthError(status, json) {
  if (status === 401) return true;
  const msg = String((json && json.errors && json.errors[0] && json.errors[0].message) || (json && json.message) || '');
  if (status === 403 && /invalid (authentication|api key)|unauthoriz|api key/i.test(msg)) return true;
  return false;
}
async function fetchJson(fetchFn, url, opts, ms) {
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const t = setTimeout(() => { try { ctrl && ctrl.abort(); } catch (_) {} }, ms || 6000);
  try {
    const r = await fetchFn(url, Object.assign({ headers: { Accept: 'application/json', 'User-Agent': UA } }, opts || {}, ctrl ? { signal: ctrl.signal } : {}));
    const text = await r.text();
    let json; try { json = JSON.parse(text); } catch (_) { json = { raw: String(text).slice(0, 240) }; }
    return { ok: r.ok, status: r.status, json };
  } catch (e) {
    return { ok: false, status: 0, json: { message: e && e.name === 'AbortError' ? 'timeout' : 'network' } };
  } finally { clearTimeout(t); }
}
function takeSlot(ip, now) {
  const k = String(ip || 'sin-ip').slice(0, 80);
  const mine = (ipHits.get(k) || []).filter(t => now - t < IP_WIN);
  globalHits = globalHits.filter(t => now - t < 60 * 1000);
  if (mine.length >= IP_MAX || globalHits.length >= GLOBAL_MAX) return false;
  mine.push(now); ipHits.set(k, mine); globalHits.push(now);
  if (ipHits.size > 4000) ipHits.delete(ipHits.keys().next().value);
  return true;
}

async function resolveUser(fetchFn, username) {
  const r = await fetchJson(fetchFn, 'https://users.roblox.com/v1/usernames/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': UA },
    body: JSON.stringify({ usernames: [username], excludeBannedUsers: false })
  }, USERS_MS);
  if (!r.ok) return { error: r.status >= 500 || r.status === 0 ? 'No se pudo consultar Roblox. Probá de nuevo en un momento.' : 'No se pudo resolver el usuario.' };
  const row = Array.isArray(r.json && r.json.data) ? r.json.data[0] : null;
  if (!row || !row.id) return { missing: true };
  return { id: String(row.id), name: String(row.name || username) };
}

async function membershipsViaCloud(fetchFn, key, userId, groups, now) {
  const headers = { Accept: 'application/json', 'User-Agent': UA, 'x-api-key': key };
  const rows = await Promise.all(groups.map(async g => {
    const r = await fetchJson(fetchFn, membershipUrl(g.id, userId), { method: 'GET', headers }, MEMBER_MS);
    return { g, r };
  }));
  const authFail = rows.every(x => isAuthError(x.r.status, x.r.json) || x.r.status === 401 || (x.r.status === 403 && isAuthError(x.r.status, x.r.json)));
  const allAuth = rows.length && rows.every(x => isAuthError(x.r.status, x.r.json));
  if (allAuth) return { auth: false, rows: null };
  const out = {};
  let dates = 0, asked = 0, authish = 0, failed = 0;
  for (const { g, r } of rows) {
    if (isAuthError(r.status, r.json)) { authish++; failed++; continue; }
    if (r.status === 200 && r.json) {
      asked++;
      const list = Array.isArray(r.json.groupMemberships) ? r.json.groupMemberships : [];
      if (!list.length) { out[g.id] = { member: false, days: null, joinedAt: null }; continue; }
      const m = list[0] || {};
      const days = daysBetween(m.createTime, now);
      if (days != null) dates++;
      out[g.id] = { member: true, days, joinedAt: days != null ? m.createTime : null };
      continue;
    }
    failed++;
  }
  return { auth: true, rows: out, dates, asked, failed, authish };
}

async function membershipsViaRoles(fetchFn, userId, groups) {
  const r = await fetchJson(fetchFn, 'https://groups.roblox.com/v1/users/' + encodeURIComponent(userId) + '/groups/roles', { method: 'GET' }, ROLES_MS);
  if (!r.ok || !r.json) return { ok: false, rows: {} };
  const have = new Set();
  for (const it of (Array.isArray(r.json.data) ? r.json.data : [])) {
    const id = it && it.group && it.group.id;
    if (id != null) have.add(String(id));
  }
  const rows = {};
  for (const g of groups) rows[g.id] = { member: have.has(String(g.id)), days: null, joinedAt: null };
  return { ok: true, rows };
}

function pack(groups, byId, datesOk, username, userId, cached, extraMsg) {
  const list = groups.map(g => {
    const x = byId[g.id] || { member: false, days: null };
    const member = !!x.member;
    const days = member && x.days != null ? x.days : null;
    return {
      id: g.id, name: g.name, url: g.url,
      member, days, eligible: member && days != null && days >= NEED
    };
  });
  const member = list.filter(x => x.member).length;
  const eligible = list.filter(x => x.eligible).length;
  // v106: regla nueva -> estar en TODOS los grupos, y 15+ días en AL MENOS UNO.
  const allMember = list.length > 0 && member === list.length;
  const qualified = eligible;
  let best = null;
  for (const x of list) if (x.member && x.days != null && (best == null || x.days > best.days)) best = x;
  const unknownDates = list.some(x => x.member && x.days == null);
  let status;
  if (!allMember) status = 'missing';
  else if (qualified > 0) status = 'eligible';
  else if (unknownDates || best == null) status = 'unknown';
  else status = 'waiting';
  const daysLeft = status === 'waiting' ? Math.max(1, NEED - best.days) : null;
  const missingDates = list.some(x => x.member && x.days == null);
  let message = null;
  if (!datesOk || missingDates) message = 'no se pudo leer la fecha';
  if (extraMsg) message = extraMsg;
  return {
    ok: true, username, userId, need: NEED, dates: !!(datesOk && !missingDates), message, cached: !!cached,
    summary: { member, eligible, total: list.length, rule: 'all_member_one_15', allMember, qualified, status,
      bestDays: best ? best.days : null, bestGroup: best ? best.name : null, daysLeft,
      missingGroups: list.filter(x => !x.member).map(x => x.name) },
    groups: list
  };
}

async function verify(opts) {
  const username0 = parseUsername(opts && opts.username);
  if (!username0) return { status: 400, body: { ok: false, error: 'Usuario inválido. Usá tu nombre de Roblox (3 a 20 letras, números o _).' } };
  const kind = normKind(opts && opts.kind);
  const groups = listOf(kind);
  const fetchFn = (opts && opts.fetch) || fetch;
  const now = Number(opts && opts.now) || Date.now();
  const key = String((opts && 'key' in opts ? opts.key : process.env.ROBLOX_OPEN_CLOUD_KEY) || '').trim();
  const ck = kind + ':' + username0.toLowerCase();
  const hit = cache.get(ck);
  if (hit && hit.exp > now) return { status: 200, body: Object.assign({}, hit.body, { cached: true }) };
  const ip = String((opts && opts.ip) || 'sin-ip');
  if (!takeSlot(ip, now)) return { status: 429, body: { ok: false, error: 'Esperá un momento y volvé a verificar.' } };

  const user = await resolveUser(fetchFn, username0);
  if (user.missing) return { status: 404, body: { ok: false, error: 'No existe un usuario de Roblox con ese nombre.' } };
  if (user.error) return { status: 503, body: { ok: false, error: user.error } };

  let byId = {}, datesOk = false, extraMsg = null;
  if (key) {
    const cloud = await membershipsViaCloud(fetchFn, key, user.id, groups, now);
    if (cloud.auth && cloud.rows) {
      byId = cloud.rows;
      datesOk = cloud.asked === groups.length && cloud.failed === 0;
      const missing = groups.filter(g => !byId[g.id]);
      if (missing.length) {
        const fb = await membershipsViaRoles(fetchFn, user.id, missing);
        if (fb.ok) for (const g of missing) byId[g.id] = fb.rows[g.id] || { member: false, days: null };
        if (!datesOk) extraMsg = 'no se pudo leer la fecha';
      }
    } else {
      const fb = await membershipsViaRoles(fetchFn, user.id, groups);
      if (!fb.ok) return { status: 503, body: { ok: false, error: 'No se pudo consultar los grupos. Probá de nuevo en un momento.' } };
      byId = fb.rows; extraMsg = 'no se pudo leer la fecha';
    }
  } else {
    const fb = await membershipsViaRoles(fetchFn, user.id, groups);
    if (!fb.ok) return { status: 503, body: { ok: false, error: 'No se pudo consultar los grupos. Probá de nuevo en un momento.' } };
    byId = fb.rows; extraMsg = 'no se pudo leer la fecha';
  }

  const body = pack(groups, byId, datesOk, user.name, user.id, false, extraMsg);
  cache.set(ck, { exp: now + CACHE_MS, body });
  if (cache.size > 2000) cache.delete(cache.keys().next().value);
  return { status: 200, body };
}

function _reset() { cache = new Map(); ipHits = new Map(); globalHits = []; }

module.exports = {
  NEED, GROUPS_MENOR, GROUPS_MAYOR, parseUsername, daysBetween, membershipUrl,
  isAuthError, listOf, verify, _reset, CACHE_MS, IP_MAX
};
