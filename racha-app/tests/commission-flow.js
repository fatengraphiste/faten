/* 2 mois gratuits, puis commission de 1,750 DT ; pause si impayé ; réactivation par l'admin. Usage : voir tests/commission-flow.sh */
const { execFileSync } = require('child_process');
const B = process.env.BASE, DB = process.env.DB;
const py = code => execFileSync('python3', ['-c', 'import sqlite3,json,sys\ndb=sqlite3.connect(sys.argv[1])\n' + code, DB]).toString().trim();
class C { constructor() { this.ck = {} }
  async f(m, u, b) { const r = await fetch(B + u, { method: m, headers: { 'Content-Type': 'application/json', Cookie: Object.entries(this.ck).map(([k, v]) => k + '=' + v).join('; ') }, body: b ? JSON.stringify(b) : undefined });
    for (const s of r.headers.getSetCookie()) { const [kv] = s.split(';'); const [k, v] = kv.split('='); this.ck[k] = v }
    let j = {}; try { j = await r.json() } catch (e) {} return { s: r.status, j } } }
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'OK   ' : 'ECHEC') + ' ' + m) };
(async () => {
  const adm = new C(), va = new C(), dr = new C(), vis = new C();
  await adm.f('POST', '/api/admin/login', { em: 'boss@rasha-store.com', pw: 'Secret12345a' });
  await va.f('POST', '/api/signup', { role: 'vendeur', email: 'a@x.tn', phone: '22111111', pw: 'abcd1234', entity: { name: 'Maison A', gov: 0, manager: 'A', self: false }, requests: [] });
  await dr.f('POST', '/api/signup', { role: 'livreur', email: 'l@x.tn', phone: '22222222', pw: 'abcd1234', entity: { name: 'Sami', gov: 0, cin: '12345678' }, requests: [] });
  for (const a of (await adm.f('GET', '/api/admin/overview')).j.accounts) await adm.f('POST', '/api/admin/account', { id: a.id, action: 'approve' });
  let DA = (await va.f('GET', '/api/state')).j.D; const sa = DA.acct.vendeur.shop;
  DA.products = [{ id: 'pA1', shop: sa, name: 'Parfum A', brand: 'X', cat: 'femme', fam: 'floral', price: 10000, stock: 20, ml: 50, conc: 'EDP', top: 'a', heart: 'b', base: 'c', desc: 'd', pub: true, imgs: [] }];
  DA = (await va.f('PUT', '/api/state', { D: DA })).j.D;
  let LD = (await dr.f('GET', '/api/state')).j.D; const did = LD.acct.livreur.driver;
  LD.drivers = LD.drivers.map(d => d.id === did ? { ...d, pickup: 1750, delivery: 5000, ready: true, available: true, commit: true, zones: [0] } : d); await dr.f('PUT', '/api/state', { D: LD });
  DA = (await va.f('GET', '/api/state')).j.D; DA.partners = [{ id: 'q1', shop: sa, driver: did, status: 'pending', from: 'shop' }]; await va.f('PUT', '/api/state', { D: DA });
  LD = (await dr.f('GET', '/api/state')).j.D; LD.partners.forEach(p => p.status = 'accepted'); await dr.f('PUT', '/api/state', { D: LD });
  const buyer = { name: 'Amel', phone: '55123456', gov: 0, address: '12 rue' };
  const sub = async (c, id, fn) => { const D = (await c.f('GET', '/api/state')).j.D; const x = D.subs.find(z => z.id === id); fn(x); return (await c.f('PUT', '/api/state', { D })).s };
  const deliver = async () => { const r = await vis.f('POST', '/api/orders', { buyer, groups: [{ shop: sa, driver: did, lines: [{ pid: 'pA1', qty: 1 }] }] }); if (r.s !== 200) return r; const id = r.j.shops[0].id;
    for (const n of ['accepted', 'ready']) await sub(va, id, x => x.status = n); await sub(dr, id, x => x.status = 'delivered'); return { s: 200, id } };

  const sh = (await adm.f('GET', '/api/admin/overview')).j;
  const fu = sh.shops.find(s => s.id === sa).freeUntil, days = (fu - Date.now()) / 864e5;
  ok(days > 59 && days <= 60, 'période gratuite de 60 jours ouverte à l\'approbation');
  let d = await deliver(); ok(d.s === 200, 'commande pendant la période gratuite');
  ok(py("print(db.execute(\"select amount||','||paid from commissions where sub_id='" + d.id + "'\").fetchone()[0])") === '0,1', 'commission = 0 pendant les 2 mois gratuits');
  ok((await va.f('GET', '/api/state')).j.D.subs.find(x => x.id === d.id).comm === 0, 'l\'app voit commission 0 sur le colis');
  // fin de la période gratuite
  py("g=json.loads(db.execute(\"select v from kv where k='G'\").fetchone()[0])\nfor s in g['shops']: s['freeUntil']=1\ndb.execute(\"update kv set v=? where k='G'\",(json.dumps(g),))\ndb.commit()");
  d = await deliver(); ok(d.s === 200, 'commande après la période gratuite (aucune dette encore)');
  ok(py("print(db.execute(\"select amount||','||paid from commissions where sub_id='" + d.id + "'\").fetchone()[0])") === '1750,0', 'commission = 1750 directement après les 2 mois');
  // impayé depuis plus de 7 jours -> pause
  py("db.execute('update commissions set at=at-9*86400000 where amount>0')\ndb.commit()");
  let r = await vis.f('POST', '/api/orders', { buyer, groups: [{ shop: sa, driver: did, lines: [{ pid: 'pA1', qty: 1 }] }] });
  ok(r.s === 400, 'boutique mise en pause automatiquement : commande refusée');
  const ov = (await adm.f('GET', '/api/admin/overview')).j; ok(ov.commissions.find(c => c.shop === sa).paused === 'billing' && ov.commissions.find(c => c.shop === sa).due === 1750, 'admin : en pause, 1750 à encaisser');
  ok((await va.f('GET', '/api/state')).j.D.shops.find(s => s.id === sa).paused === 'billing', 'le vendeur voit la pause');
  // paiement -> reprise
  ok((await adm.f('POST', '/api/admin/commission', { shop: sa })).s === 200, 'admin : commission reçue');
  r = await vis.f('POST', '/api/orders', { buyer, groups: [{ shop: sa, driver: did, lines: [{ pid: 'pA1', qty: 1 }] }] }); ok(r.s === 200, 'boutique réactivée : commande acceptée');
  process.exit(bad ? 1 : 0);
})();
