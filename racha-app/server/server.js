/* Racha رشّة — serveur unique : site + application + admin + API, base SQLite.
   Aucune dépendance : Node 22.13+ (node:sqlite intégré).  Lancer :  node server.js  */
'use strict';
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = +process.env.PORT || 3000;
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
const PUB = process.env.PUBLIC_DIR || path.join(__dirname, 'public');
fs.mkdirSync(DATA, { recursive: true });
const db = new DatabaseSync(path.join(DATA, 'racha.db'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS accounts(id INTEGER PRIMARY KEY AUTOINCREMENT, role TEXT NOT NULL CHECK(role IN('vendeur','livreur')),
  email TEXT NOT NULL UNIQUE, phone TEXT NOT NULL UNIQUE, name TEXT, salt TEXT NOT NULL, hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', ref TEXT, plan TEXT DEFAULT 'gratuit', period TEXT DEFAULT 'month', extra TEXT NOT NULL DEFAULT '{}', created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS clients(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE, email TEXT UNIQUE, salt TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS admins(id INTEGER PRIMARY KEY, email TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(th TEXT PRIMARY KEY, kind TEXT NOT NULL, uid INTEGER NOT NULL, exp INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS contenu_site(cle TEXT NOT NULL, langue TEXT NOT NULL, valeur TEXT NOT NULL DEFAULT '', PRIMARY KEY(cle, langue));
CREATE TABLE IF NOT EXISTS journal(id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, who TEXT, action TEXT, detail TEXT);`);

/* ---------- état partagé (boutiques, produits, livreurs, colis…) ---------- */
const emptyG = () => ({ seq: 100, shops: [], products: [], drivers: [], partners: [], subs: [], notes: [], subpay: [] });
let G = (() => { const r = db.prepare('SELECT v FROM kv WHERE k=?').get('G'); return r ? Object.assign(emptyG(), JSON.parse(r.v)) : emptyG(); })();
const saveG = () => db.prepare('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run('G', JSON.stringify(G));
const log = (who, action, detail) => db.prepare('INSERT INTO journal(at,who,action,detail) VALUES(?,?,?,?)').run(Date.now(), who, action, String(detail || '').slice(0, 300));
const nid = p => p + (++G.seq);
const PLANS = { gratuit: { prod: 10, orders: 10, regions: null }, essence: { prod: 15, orders: 50, regions: [0, 1, 2, 3, 4] }, sillage: { prod: 40, orders: 200, regions: null }, signature: { prod: 100, orders: 600, regions: null } };
const TRIAL_DAYS = 60;

/* ---------- utilitaires ---------- */
const scrypt = (pw, salt) => new Promise((res, rej) => crypto.scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => e ? rej(e) : res(k.toString('hex'))));
const rnd = n => crypto.randomBytes(n).toString('hex');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const tse = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const okPw = (p, min = 8) => typeof p === 'string' && p.length >= min && p.length <= 200 && /[a-zA-Z]/.test(p) && /\d/.test(p);
const okEmail = e => typeof e === 'string' && e.length < 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const okPhone = p => typeof p === 'string' && /^\d{8}$/.test(p);
const str = (v, n = 120) => String(v == null ? '' : v).slice(0, n);
const num = (v, d = 0) => Number.isFinite(+v) ? +v : d;
const monthOf = t => new Date(t).toISOString().slice(0, 7);
const limits = new Map();
function rate(key, max = 8, win = 15 * 60e3) { const n = Date.now(), a = (limits.get(key) || []).filter(t => n - t < win); if (a.length >= max) { limits.set(key, a); return false; } a.push(n); limits.set(key, a); return true; }
function newSession(kind, uid, res, https) {
  const tok = rnd(32); db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(sha(tok), kind, uid, Date.now() + 14 * 864e5);
  const name = kind === 'adm' ? 'racha_adm' : kind === 'cli' ? 'racha_cli' : 'racha_s';
  const cs = res.getHeader('Set-Cookie') || [];
  res.setHeader('Set-Cookie', [].concat(cs, `${name}=${tok}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${14 * 86400}${https ? '; Secure' : ''}`));
}
function who(req, kind) {
  const name = kind === 'adm' ? 'racha_adm' : kind === 'cli' ? 'racha_cli' : 'racha_s';
  const m = (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(name + '='));
  if (!m) return null;
  const tok = m.slice(name.length + 1);
  const s = db.prepare('SELECT * FROM sessions WHERE th=? AND kind=? AND exp>?').get(sha(tok), kind, Date.now());
  return s ? { s, tok } : null;
}
function endSession(req, res, kind) {
  const w = who(req, kind); if (w) db.prepare('DELETE FROM sessions WHERE th=?').run(w.s.th);
  const name = kind === 'adm' ? 'racha_adm' : kind === 'cli' ? 'racha_cli' : 'racha_s';
  res.setHeader('Set-Cookie', [].concat(res.getHeader('Set-Cookie') || [], `${name}=; Path=/; HttpOnly; Max-Age=0`));
}
const okImg = u => typeof u === 'string' && /^data:image\/(png|jpe?g|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(u) && u.length < 900000;

/* ---------- vues ---------- */
const pubDriver = d => ({ id: d.id, name: d.name, zones: d.zones, pickup: d.pickup, delivery: d.delivery, available: d.available, days: d.days, active: d.active, ready: d.ready, own: d.own });
const pubShop = s => ({ id: s.id, name: s.name, gov: s.gov, plan: s.plan, active: s.active, about: s.about || '', logo: s.logo });
function ownerIds(a) {
  if (a.role === 'vendeur') { const ds = G.drivers.filter(d => d.own === a.ref).map(d => d.id); return { shop: a.ref, drivers: ds }; }
  return { shop: null, drivers: [a.ref] };
}
function viewFor(a) {
  const x = JSON.parse(a.extra || '{}'), o = ownerIds(a), mine = (s) => (o.shop && s.shop === o.shop) || o.drivers.includes(s.driver);
  const shopsV = G.shops.filter(s => s.active || s.id === o.shop).map(s => s.id === o.shop ? s : pubShop(s));
  const drvV = G.drivers.filter(d => d.active || o.drivers.includes(d.id)).map(d => o.drivers.includes(d.id) ? d : pubDriver(d));
  const acct = { vendeur: { status: 'none', plan: 'gratuit', period: 'month', shop: null }, livreur: { status: 'none', driver: null } };
  acct[a.role] = a.role === 'vendeur'
    ? { status: a.status, plan: a.plan, period: a.period, shop: a.ref, email: a.email, phone: a.phone }
    : { status: a.status, driver: a.ref, email: a.email, phone: a.phone };
  return {
    v: 3, role: a.role, auth: true, intro: true, ob: true, lang: x.lang || 'fr', theme: x.theme || 'light', acct,
    shops: shopsV, drivers: drvV,
    products: G.products.filter(p => p.shop === o.shop),
    partners: G.partners.filter(p => p.shop === o.shop || o.drivers.includes(p.driver)),
    subs: G.subs.filter(mine), invoices: x.invoices || [], chat: x.chat || [],
    notes: G.notes.filter(n => n.to === 'shop:' + o.shop || o.drivers.some(d => n.to === 'driver:' + d)),
    subpay: G.subpay.filter(p => p.shop === o.shop), cart: [], fav: x.fav || [], buyer: { name: '', phone: '', gov: 0, address: '' },
    seq: a.id * 1000000 + (x.seq || 0)
  };
}
function mergeFrom(a, D) {
  if (!D || typeof D !== 'object') return;
  const o = ownerIds(a), x = JSON.parse(a.extra || '{}');
  if (D.lang === 'fr' || D.lang === 'tn') x.lang = D.lang;
  if (D.theme === 'dark' || D.theme === 'light') x.theme = D.theme;
  if (Array.isArray(D.chat)) x.chat = D.chat.slice(-200);
  if (Array.isArray(D.invoices)) x.invoices = D.invoices.slice(-300);
  { const base = a.id * 1000000, v = Math.round(num(D.seq)) - base; if (v > (x.seq || 0) && v < 900000) x.seq = v; }
  if (Array.isArray(D.fav)) x.fav = D.fav.slice(0, 200);
  db.prepare('UPDATE accounts SET extra=? WHERE id=?').run(JSON.stringify(x), a.id);
  const cl = (arr, n = 2000) => Array.isArray(arr) ? arr.slice(0, n).filter(e => e && typeof e === 'object' && typeof e.id === 'string' && e.id.length < 40) : [];
  const idOwn = (collection, id, test) => { const e = collection.find(z => z.id === id); return !e || test(e); };
  if (a.role === 'vendeur' && o.shop && a.status === 'approved') {
    const sh = G.shops.find(s => s.id === o.shop), ds = D.shops && D.shops.find(s => s.id === o.shop);
    if (sh && ds) { for (const k of ['name', 'about', 'phone', 'email', 'manager', 'logo', 'self', 'period']) if (k in ds) sh[k] = k === 'logo' ? (okImg(ds[k]) ? ds[k] : sh[k]) : (typeof ds[k] === 'boolean' ? ds[k] : str(ds[k], 300)); if ('gov' in ds) sh.gov = num(ds.gov); }
    /* produits : seulement ceux de la boutique, dans la limite du quota de la formule */
    const quota = (PLANS[sh && sh.plan] || PLANS.gratuit).prod, incoming = cl(D.products).filter(p => p.shop === o.shop).slice(0, quota);
    const keep = new Set(incoming.map(p => p.id));
    G.products = G.products.filter(p => p.shop !== o.shop || keep.has(p.id));
    for (const p of incoming) {
      const cur = G.products.find(z => z.id === p.id);
      if (cur && cur.shop !== o.shop) continue; /* id déjà pris par une autre boutique */
      const n = { id: p.id, shop: o.shop, name: str(p.name, 80), brand: str(p.brand, 60), cat: ['femme', 'homme', 'unisexe', 'coffret'].includes(p.cat) ? p.cat : 'unisexe', fam: str(p.fam, 30), price: Math.max(0, Math.round(num(p.price))), ml: num(p.ml, 50), conc: str(p.conc, 30), top: str(p.top, 80), heart: str(p.heart, 80), base: str(p.base, 80), desc: str(p.desc, 600), pub: !!p.pub, isNew: !!p.isNew, old: p.old ? Math.round(num(p.old)) : 0, tone: str(p.tone, 12), shape: num(p.shape) % 8, prep: Math.max(1, Math.min(240, num(p.prep, 24))), commit: !!p.commit, imgs: (Array.isArray(p.imgs) ? p.imgs : []).filter(okImg).slice(0, 4), rv: cur ? cur.rv : 0 };
      n.stock = cur && (num(p.rv) !== cur.rv) ? cur.stock : Math.max(0, Math.round(num(p.stock)));
      if (cur) Object.assign(cur, n); else G.products.push(n);
    }
    /* livreur propre à la boutique */
    for (const d of cl(D.drivers).filter(d => d.own === o.shop)) {
      const cur = G.drivers.find(z => z.id === d.id);
      if (!cur && G.drivers.some(z => z.id === d.id)) continue;
      const n = { id: d.id, own: o.shop, name: str(d.name, 80), zones: (Array.isArray(d.zones) ? d.zones : []).map(Number).filter(z => z >= 0 && z < 24), pickup: Math.max(0, Math.round(num(d.pickup))), delivery: Math.max(0, Math.round(num(d.delivery))), available: !!d.available, days: num(d.days, 1), phone: str(d.phone, 12), email: str(d.email, 120), active: true, ready: !!d.ready, commit: !!d.commit, cinOk: true };
      if (cur) Object.assign(cur, n); else G.drivers.push(n);
    }
  }
  if (a.role === 'livreur' && a.status === 'approved') {
    const cur = G.drivers.find(z => z.id === a.ref), d = D.drivers && D.drivers.find(z => z.id === a.ref);
    if (cur && d) { for (const k of ['name', 'phone', 'email']) if (k in d) cur[k] = str(d[k], 120); if (Array.isArray(d.zones)) cur.zones = d.zones.map(Number).filter(z => z >= 0 && z < 24); for (const k of ['pickup', 'delivery']) if (k in d) cur[k] = Math.max(0, Math.round(num(d[k]))); for (const k of ['available', 'ready', 'commit']) if (k in d) cur[k] = !!d[k]; if ('days' in d) cur.days = num(d.days, 2); }
  }
  const od = new Set(o.drivers.concat(G.drivers.filter(d => o.shop && d.own === o.shop).map(d => d.id)));
  /* partenariats concernant ce compte */
  for (const p of cl(D.partners)) {
    const involves = (o.shop && p.shop === o.shop) || od.has(p.driver); if (!involves) continue;
    const sh = G.shops.find(s => s.id === p.shop), dr = G.drivers.find(s => s.id === p.driver); if (!sh || !dr) continue;
    const cur = G.partners.find(z => z.id === p.id);
    const n = { id: p.id, shop: p.shop, driver: p.driver, status: ['pending', 'accepted', 'refused', 'ended'].includes(p.status) ? p.status : 'pending', from: p.from === 'driver' ? 'driver' : 'shop' };
    if (cur) { if (cur.shop === n.shop && cur.driver === n.driver) Object.assign(cur, n); } else G.partners.push(n);
  }
  /* colis : statuts et suivi, jamais le contenu */
  const PROT = new Set(['id', 'order', 'at', 'shop', 'driver', 'items', 'buyer', 'fee']);
  for (const s of cl(D.subs)) {
    const cur = G.subs.find(z => z.id === s.id); if (!cur) continue;
    if (!((o.shop && cur.shop === o.shop) || od.has(cur.driver))) continue;
    for (const k of Object.keys(s)) if (!PROT.has(k) && ['mission', 'settle', 'invoiced', 'reason', 'ready', 'pickedAt', 'deliveredAt', 'note', 'proof', 'refusals', 'at2', 'ts'].includes(k)) cur[k] = s[k];
    if (typeof s.status === 'string') cur.status = ['new', 'accepted', 'preparing', 'refused', 'ready', 'delivered', 'failed', 'cancelled'].includes(s.status) ? s.status : cur.status;
  }
  /* notifications : seulement « lu » */
  for (const n of cl(D.notes)) { const cur = G.notes.find(z => z.id === n.id); if (cur && (cur.to === 'shop:' + o.shop || od.has(String(cur.to).replace('driver:', '')))) cur.read = !!n.read; }
  /* déclarations de paiement d'abonnement : ajout seulement, confirmation par l'admin */
  if (o.shop) for (const p of cl(D.subpay, 50)) if (p.shop === o.shop && !G.subpay.some(z => z.id === p.id)) G.subpay.unshift({ id: p.id, shop: o.shop, pack: PLANS[p.pack] ? p.pack : 'essence', period: p.period === 'quarter' ? 'quarter' : 'month', amount: Math.round(num(p.amount)), ref: str(p.ref, 60), mode: 'virement', status: 'declared', at: Date.now() });
  saveG();
}
const note = (to, key, ref) => G.notes.unshift({ id: nid('n'), to, key, ref, at: Date.now(), read: false });

/* ---------- catalogue public ---------- */
function monthCount(sid) { const m = monthOf(Date.now()); return G.subs.filter(s => s.shop === sid && !['cancelled', 'refused'].includes(s.status) && monthOf(s.at) === m).length; }
function shopDrivers(sid) {
  return G.partners.filter(p => p.shop === sid && p.status === 'accepted').map(p => G.drivers.find(d => d.id === p.driver)).filter(d => d && d.active && d.ready && d.available).map(d => ({ id: d.id, name: d.name, zones: d.zones, fee: d.pickup + d.delivery }));
}
function catalog() {
  const shops = G.shops.filter(s => s.active).map(s => { const pl = PLANS[s.plan] || PLANS.gratuit; return { id: s.id, name: s.name, gov: s.gov, about: s.about || '', logo: s.logo || '', full: monthCount(s.id) >= pl.orders, regions: pl.regions, drivers: shopDrivers(s.id) }; });
  const ok = new Set(shops.map(s => s.id));
  const products = G.products.filter(p => p.pub && ok.has(p.shop)).map(p => ({ id: p.id, shop: p.shop, name: p.name, brand: p.brand, cat: p.cat, fam: p.fam, price: p.price, old: p.old, stock: p.stock, rv: p.rv, ml: p.ml, conc: p.conc, top: p.top, heart: p.heart, base: p.base, desc: p.desc, isNew: p.isNew, tone: p.tone, imgs: p.imgs }));
  return { shops, products };
}
function createOrder(b, groups, cid) {
  const phone = str(b.phone, 12).replace(/\s/g, '');
  if (!str(b.name, 80).trim() || !okPhone(phone) || !str(b.address, 200).trim() || !(num(b.gov, -1) >= 0 && num(b.gov) < 24)) return { err: 'bad' };
  if (!Array.isArray(groups) || !groups.length || groups.length > 10) return { err: 'bad' };
  const gov = Math.round(num(b.gov)), oid = nid('CMD-'), made = [], plan = [];
  for (const g of groups) {
    const sh = G.shops.find(s => s.id === g.shop && s.active); if (!sh) return { err: 'stock' };
    const pl = PLANS[sh.plan] || PLANS.gratuit;
    if (pl.regions && !pl.regions.includes(gov)) return { err: 'nodeliv' };
    if (monthCount(sh.id) + 1 > pl.orders) return { err: 'nodeliv' };
    const d = shopDrivers(sh.id).find(x => x.id === g.driver && x.zones.includes(gov)); if (!d) return { err: 'nodeliv' };
    const lines = [];
    for (const c of (Array.isArray(g.lines) ? g.lines : [])) {
      const p = G.products.find(x => x.id === c.pid && x.shop === sh.id && x.pub), q = Math.round(num(c.qty));
      if (!p || q < 1 || q > 50 || q > p.stock) return { err: 'stock' };
      lines.push({ p, q });
    }
    if (!lines.length) return { err: 'bad' };
    plan.push({ sh, d, lines });
  }
  for (const { sh, d, lines } of plan) {
    const items = lines.map(({ p, q }) => { p.stock -= q; p.rv = (p.rv || 0) + 1; return { pid: p.id, name: p.name, qty: q, price: p.price }; });
    const s = { id: nid('COL-'), order: oid, at: Date.now(), shop: sh.id, items, driver: d.id, fee: d.fee, status: 'new', mission: null, settle: null, invoiced: null, buyer: { name: str(b.name, 80).trim(), phone, gov, address: str(b.address, 200).trim(), cid: cid || null } };
    G.subs.push(s); made.push(s); note('shop:' + sh.id, 'n_order', s.id);
  }
  saveG(); return { oid, made };
}

/* ---------- HTTP ---------- */
const MIME = { '.apk': 'application/vnd.android.package-archive', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.xml': 'application/xml', '.css': 'text/css', '.ico': 'image/x-icon' };
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'DENY', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self)',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style; font-src https://fonts.gstatic.com; img-src 'self' data: blob: https://*.googleusercontent.com; connect-src 'self' https://accounts.google.com/gsi/; frame-src https://accounts.google.com/gsi/; frame-ancestors 'none'" };
const send = (res, code, obj) => { const b = JSON.stringify(obj); res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...SEC }); res.end(b); };
const body = req => new Promise((res, rej) => { let n = 0; const c = []; req.on('data', d => { n += d.length; if (n > 8e6) { rej(new Error('big')); req.destroy(); } else c.push(d); }); req.on('end', () => { try { res(c.length ? JSON.parse(Buffer.concat(c).toString()) : {}); } catch (e) { rej(e); } }); req.on('error', rej); });

async function api(req, res, url) {
  const https = (req.headers['x-forwarded-proto'] || '').includes('https');
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const m = req.method, p = url.pathname;
  if (m !== 'GET') {
    const o = req.headers.origin; if (o) { try { if (new URL(o).host !== req.headers.host) return send(res, 403, { error: 'origin' }); } catch (e) { return send(res, 403, { error: 'origin' }); } }
    if (!/application\/json/.test(req.headers['content-type'] || '') && p !== '/api/logout') return send(res, 415, { error: 'json' });
  }
  /* --- public --- */
  if (m === 'GET' && p === '/api/catalog') return send(res, 200, catalog());
  if (m === 'GET' && p === '/api/cms') { const c = { fr: {}, ar: {}, banner: { on: false, fr: '', ar: '' } }; for (const r of db.prepare('SELECT * FROM contenu_site').all()) { if (r.cle.startsWith('banner_')) { const k = r.cle.slice(7); c.banner[k === 'on' ? 'on' : k] = k === 'on' ? r.valeur === '1' : r.valeur; } else c[r.langue][r.cle] = r.valeur; } return send(res, 200, c); }
  if (m === 'POST' && p === '/api/orders') {
    if (!rate('ord' + ip, 30, 3600e3)) return send(res, 429, { error: 'rate' });
    const b = await body(req), cl = who(req, 'cli'), r = createOrder(b.buyer || {}, b.groups, cl ? cl.s.uid : null);
    return r.err ? send(res, 400, { error: r.err }) : send(res, 200, { oid: r.oid, shops: r.made.map(s => ({ id: s.id, shop: s.shop, status: s.status })) });
  }
  if (m === 'POST' && p === '/api/track') {
    if (!rate('trk' + ip, 40, 15 * 60e3)) return send(res, 429, { error: 'rate' });
    const b = await body(req), n = str(b.n, 40), ph = str(b.p, 12).replace(/\s/g, '');
    return send(res, 200, { orders: G.subs.filter(s => (s.order === n || s.id === n) && s.buyer.phone === ph).map(trackView) });
  }
  /* --- clients --- */
  if (m === 'POST' && p === '/api/client/signup') {
    if (!rate('cs' + ip, 10, 3600e3)) return send(res, 429, { error: 'rate' });
    const b = await body(req), ph = str(b.phone, 12).replace(/\s/g, ''), em = str(b.email, 120).toLowerCase().trim();
    if (!str(b.name).trim() || !okPhone(ph) || (em && !okEmail(em))) return send(res, 400, { error: 'bad' });
    if (!okPw(b.pw)) return send(res, 400, { error: 'pwbad' });
    if (db.prepare('SELECT 1 FROM accounts WHERE phone=? OR email=?').get(ph, em || '-')) return send(res, 409, { error: 'takenpro' });
    if (db.prepare('SELECT 1 FROM clients WHERE phone=? OR (email IS NOT NULL AND email=?)').get(ph, em || '-')) return send(res, 409, { error: 'taken' });
    const salt = rnd(16), h = await scrypt(b.pw, salt);
    const r = db.prepare('INSERT INTO clients(name,phone,email,salt,hash,created) VALUES(?,?,?,?,?,?)').run(str(b.name, 80).trim(), ph, em || null, salt, h, Date.now());
    newSession('cli', Number(r.lastInsertRowid), res, https); return send(res, 200, { ok: 1 });
  }
  if (m === 'POST' && p === '/api/client/login') {
    const b = await body(req), id = str(b.id, 120).toLowerCase().replace(/\s/g, '');
    if (!rate('cl' + ip + id, 8)) return send(res, 429, { error: 'rate' });
    const c = db.prepare('SELECT * FROM clients WHERE phone=? OR email=?').get(id, id);
    if (!c || !tse(await scrypt(str(b.pw, 200), c.salt), c.hash)) return send(res, 401, { error: 'loginbad' });
    newSession('cli', c.id, res, https); return send(res, 200, { ok: 1 });
  }
  if (p === '/api/client/me') {
    const w = who(req, 'cli'); if (!w) return send(res, 200, { me: null });
    const c = db.prepare('SELECT id,name,phone,email FROM clients WHERE id=?').get(w.s.uid); if (!c) return send(res, 200, { me: null });
    return send(res, 200, { me: c, orders: G.subs.filter(s => s.buyer.cid === c.id || s.buyer.phone === c.phone).sort((a, b) => b.at - a.at).map(trackView) });
  }
  if (m === 'POST' && p === '/api/client/logout') { endSession(req, res, 'cli'); return send(res, 200, { ok: 1 }); }
  /* --- vendeurs / livreurs --- */
  if (m === 'POST' && p === '/api/signup') {
    if (!rate('su' + ip, 10, 3600e3)) return send(res, 429, { error: 'rate' });
    const b = await body(req), role = b.role, ph = str(b.phone, 12).replace(/\s/g, ''), em = str(b.email, 120).toLowerCase().trim(), e = b.entity || {};
    if (!['vendeur', 'livreur'].includes(role) || !str(e.name).trim() || !okPhone(ph) || !okEmail(em)) return send(res, 400, { error: 'acctbad' });
    if (!okPw(b.pw)) return send(res, 400, { error: 'pwbad' });
    if (db.prepare('SELECT 1 FROM accounts WHERE phone=? OR email=?').get(ph, em) || db.prepare('SELECT 1 FROM clients WHERE phone=? OR email=?').get(ph, em)) return send(res, 409, { error: 'taken' });
    const salt = rnd(16), h = await scrypt(b.pw, salt), name = str(e.name, 80).trim(), gov = Math.max(0, Math.min(23, Math.round(num(e.gov))));
    let ref;
    if (role === 'vendeur') { ref = nid('s'); G.shops.push({ id: ref, name, gov, plan: 'gratuit', period: 'month', trial: Date.now(), active: false, about: '', phone: ph, email: em, manager: str(e.manager, 80) }); }
    else { ref = nid('d'); const cin = str(e.cin, 8).replace(/\D/g, ''); G.drivers.push({ id: ref, name, zones: [gov], pickup: 0, delivery: 0, available: true, days: 2, phone: ph, email: em, active: false, ready: false, commit: false, cin: '••••••' + cin.slice(-2), cinOk: true }); }
    const r = db.prepare('INSERT INTO accounts(role,email,phone,name,salt,hash,status,ref,plan,period,created) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(role, em, ph, name, salt, h, 'pending', ref, 'gratuit', 'month', Date.now());
    for (const rq of (Array.isArray(b.requests) ? b.requests.slice(0, 20) : [])) { const other = str(rq, 30); if (role === 'vendeur') { const d = G.drivers.find(z => z.id === other && z.active); if (d) { G.partners.push({ id: nid('a'), shop: ref, driver: d.id, status: 'pending', from: 'shop' }); note('driver:' + d.id, 'n_partner', name); } } else { const s = G.shops.find(z => z.id === other && z.active); if (s) { G.partners.push({ id: nid('a'), shop: s.id, driver: ref, status: 'pending', from: 'driver' }); note('shop:' + s.id, 'n_partner', name); } } }
    if (role === 'vendeur' && e.self) { const od = nid('d'); G.drivers.push({ id: od, name, zones: [gov], pickup: 0, delivery: 0, available: true, days: 1, phone: ph, email: '', active: true, ready: true, commit: true, own: ref, cinOk: true }); G.partners.push({ id: nid('a'), shop: ref, driver: od, status: 'accepted', from: 'shop' }); G.shops.find(z => z.id === ref).self = true; }
    saveG(); log('system', 'signup', role + ' ' + ref);
    newSession('pro', Number(r.lastInsertRowid), res, https); return send(res, 200, { ok: 1 });
  }
  if (m === 'POST' && p === '/api/login') {
    const b = await body(req), id = str(b.id, 120).toLowerCase().replace(/\s/g, '');
    if (!rate('lg' + ip + id, 8)) return send(res, 429, { error: 'rate' });
    const a = db.prepare('SELECT * FROM accounts WHERE email=? OR phone=?').get(id, id);
    if (!a || !tse(await scrypt(str(b.pw, 200), a.salt), a.hash)) return send(res, 401, { error: 'loginbad' });
    newSession('pro', a.id, res, https); return send(res, 200, { ok: 1 });
  }
  if (m === 'POST' && p === '/api/logout') { endSession(req, res, 'pro'); return send(res, 200, { ok: 1 }); }
  if (p === '/api/state') {
    const w = who(req, 'pro'); if (!w) return send(res, 401, { error: 'auth' });
    const a = db.prepare('SELECT * FROM accounts WHERE id=?').get(w.s.uid); if (!a) return send(res, 401, { error: 'auth' });
    if (m === 'PUT') { mergeFrom(a, (await body(req)).D); }
    return send(res, 200, { D: viewFor(db.prepare('SELECT * FROM accounts WHERE id=?').get(a.id)) });
  }
  /* --- administration --- */
  if (p.startsWith('/api/admin/')) return admin(req, res, p, m, https, ip);
  return send(res, 404, { error: 'notfound' });
}
const trackView = s => ({ id: s.id, order: s.order, at: s.at, status: s.status, mission: s.mission || null, ts: (s.ts && typeof s.ts === 'object') ? s.ts : {}, shop: (G.shops.find(z => z.id === s.shop) || {}).name || '', total: s.items.reduce((a, x) => a + x.price * x.qty, 0) + s.fee });

async function admin(req, res, p, m, https, ip) {
  const A = db.prepare('SELECT * FROM admins WHERE id=1').get();
  if (p === '/api/admin/status') return send(res, 200, { setup: !A, auth: !!who(req, 'adm') });
  if (m === 'POST' && p === '/api/admin/login') {
    const b = await body(req), em = str(b.em, 120).toLowerCase().trim();
    if (!A) {
      if (!okEmail(em) || !okPw(b.pw, 12)) return send(res, 400, { error: 'weak' });
      const salt = rnd(16); db.prepare('INSERT INTO admins VALUES(1,?,?,?)').run(em, salt, await scrypt(b.pw, salt)); log(em, 'admin_setup', ip);
      newSession('adm', 1, res, https); return send(res, 200, { ok: 1 });
    }
    if (!rate('ad' + ip, 6)) return send(res, 429, { error: 'rate' });
    if (em !== A.email || !tse(await scrypt(str(b.pw, 200), A.salt), A.hash)) { log('?', 'admin_fail', ip); return send(res, 401, { error: 'loginbad' }); }
    newSession('adm', 1, res, https); log(em, 'admin_login', ip); return send(res, 200, { ok: 1 });
  }
  if (!who(req, 'adm')) return send(res, 401, { error: 'auth' });
  if (m === 'POST' && p === '/api/admin/logout') { endSession(req, res, 'adm'); return send(res, 200, { ok: 1 }); }
  if (m === 'GET' && p === '/api/admin/overview') {
    const accs = db.prepare('SELECT id,role,email,phone,name,status,ref,plan,created FROM accounts ORDER BY id DESC').all();
    return send(res, 200, { accounts: accs, shops: G.shops, drivers: G.drivers.map(d => ({ ...d })), products: G.products.map(x => ({ id: x.id, shop: x.shop, name: x.name, pub: x.pub, stock: x.stock })), subs: G.subs, subpay: G.subpay, clients: db.prepare('SELECT COUNT(*) n FROM clients').get().n, journal: db.prepare('SELECT * FROM journal ORDER BY id DESC LIMIT 50').all() });
  }
  if (m === 'POST' && p === '/api/admin/account') {
    const b = await body(req), a = db.prepare('SELECT * FROM accounts WHERE id=?').get(num(b.id)); if (!a) return send(res, 404, { error: 'notfound' });
    const ent = a.role === 'vendeur' ? G.shops.find(s => s.id === a.ref) : G.drivers.find(d => d.id === a.ref);
    if (b.action === 'approve') { db.prepare("UPDATE accounts SET status='approved' WHERE id=?").run(a.id); if (ent) ent.active = true; note((a.role === 'vendeur' ? 'shop:' : 'driver:') + a.ref, 'n_acct', a.name); }
    else if (b.action === 'refuse') { db.prepare("UPDATE accounts SET status='refused' WHERE id=?").run(a.id); if (ent) ent.active = false; }
    else if (b.action === 'suspend') { db.prepare("UPDATE accounts SET status='suspended' WHERE id=?").run(a.id); if (ent) ent.active = false; }
    else if (b.action === 'reactivate') { db.prepare("UPDATE accounts SET status='approved' WHERE id=?").run(a.id); if (ent) ent.active = true; }
    else return send(res, 400, { error: 'bad' });
    saveG(); log('admin', b.action, a.role + ' ' + a.ref); return send(res, 200, { ok: 1 });
  }
  if (m === 'POST' && p === '/api/admin/subpay') {
    const b = await body(req), sp = G.subpay.find(x => x.id === b.id); if (!sp) return send(res, 404, { error: 'notfound' });
    if (b.action === 'confirm') { sp.status = 'confirmed'; const sh = G.shops.find(s => s.id === sp.shop); if (sh) { sh.plan = sp.pack; sh.period = sp.period; db.prepare('UPDATE accounts SET plan=?,period=? WHERE ref=?').run(sp.pack, sp.period, sh.id); } }
    else if (b.action === 'reject') sp.status = 'rejected'; else return send(res, 400, { error: 'bad' });
    saveG(); log('admin', 'subpay_' + b.action, sp.id); return send(res, 200, { ok: 1 });
  }
  if (m === 'PUT' && p === '/api/admin/cms') {
    const b = await body(req), up = db.prepare('INSERT INTO contenu_site(cle,langue,valeur) VALUES(?,?,?) ON CONFLICT(cle,langue) DO UPDATE SET valeur=excluded.valeur');
    for (const l of ['fr', 'ar']) for (const [k, v] of Object.entries(b[l] || {})) if (/^[a-z_0-9]{1,20}$/.test(k)) up.run(k, l, str(v, 400));
    const bn = b.banner || {}; up.run('banner_on', 'fr', bn.on ? '1' : '0'); up.run('banner_fr', 'fr', str(bn.fr, 140)); up.run('banner_ar', 'fr', str(bn.ar, 140));
    log('admin', 'cms', ''); return send(res, 200, { ok: 1 });
  }
  return send(res, 404, { error: 'notfound' });
}

function serveStatic(req, res, url) {
  let p = decodeURIComponent(url.pathname); if (p === '/app/connexion') p = '/app/index.html'; if (p.includes('\0')) { res.writeHead(400); return res.end(); }
  let f = path.normalize(path.join(PUB, p)); if (!f.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch (e) { res.writeHead(404, SEC); return res.end('Introuvable'); }
  if (!fs.existsSync(f)) { res.writeHead(404, SEC); return res.end('Introuvable'); }
  const ext = path.extname(f), h = { 'Content-Type': MIME[ext] || 'application/octet-stream', ...SEC, 'Cache-Control': ext === '.html' || f.endsWith('sw.js') ? 'no-cache' : 'public, max-age=3600' };
  if (p.startsWith('/connexion-admin')) h['X-Robots-Tag'] = 'noindex, nofollow';
  res.writeHead(200, h); fs.createReadStream(f).pipe(res);
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    serveStatic(req, res, url);
  } catch (e) { console.error(e); if (!res.headersSent) send(res, 500, { error: 'server' }); else res.end(); }
}).listen(PORT, () => console.log('Racha : http://localhost:' + PORT));
setInterval(() => db.prepare('DELETE FROM sessions WHERE exp<?').run(Date.now()), 3600e3).unref();
