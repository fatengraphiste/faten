/* Test de bout en bout : commandes multi-boutiques, registre SQL, machine d'états, commissions, retour en stock, propriété.
   Usage : BASE=http://localhost:3100 node tests/orders-flow.js   (voir tests/orders-flow.sh pour le lancement complet) */
const B = process.env.BASE || 'http://localhost:3100';
class C { constructor() { this.ck = {} }
  async f(m, u, b) { const r = await fetch(B + u, { method: m, headers: { 'Content-Type': 'application/json', Cookie: Object.entries(this.ck).map(([k, v]) => k + '=' + v).join('; ') }, body: b ? JSON.stringify(b) : undefined });
    for (const s of r.headers.getSetCookie()) { const [kv] = s.split(';'); const [k, v] = kv.split('='); this.ck[k] = v }
    let j = {}; try { j = await r.json() } catch (e) {} return { s: r.status, j } } }
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'OK   ' : 'ECHEC') + ' ' + m) };
(async () => {
  const adm = new C(), va = new C(), vb = new C(), dr = new C(), vis = new C();
  await adm.f('POST', '/api/admin/login', { em: 'boss@rasha-store.com', pw: 'Secret12345a' });
  const sign = (c, role, em, ph, ent) => c.f('POST', '/api/signup', { role, email: em, phone: ph, pw: 'abcd1234', entity: ent, requests: [] });
  await sign(va, 'vendeur', 'a@x.tn', '22111111', { name: 'Maison A', gov: 0, manager: 'A', self: false });
  await sign(vb, 'vendeur', 'b@x.tn', '22111112', { name: 'Maison B', gov: 0, manager: 'B', self: false });
  await sign(dr, 'livreur', 'l@x.tn', '22222222', { name: 'Sami', gov: 0, cin: '12345678' });
  for (const a of (await adm.f('GET', '/api/admin/overview')).j.accounts) await adm.f('POST', '/api/admin/account', { id: a.id, action: 'approve' });
  const mk = (D, id, name, price, stock) => D.products = [{ id, shop: D.acct.vendeur.shop, name, brand: 'X', cat: 'femme', fam: 'floral', price, stock, ml: 50, conc: 'EDP', top: 'a', heart: 'b', base: 'c', desc: 'd', pub: true, imgs: [] }];
  let DA = (await va.f('GET', '/api/state')).j.D, DB = (await vb.f('GET', '/api/state')).j.D;
  const sa = DA.acct.vendeur.shop, sb = DB.acct.vendeur.shop;
  mk(DA, 'pA' + DA.seq, 'Parfum A', 10000, 5); mk(DB, 'pB' + DB.seq, 'Parfum B', 20000, 4);
  DA = (await va.f('PUT', '/api/state', { D: DA })).j.D; DB = (await vb.f('PUT', '/api/state', { D: DB })).j.D;
  const pA = DA.products[0].id, pB = DB.products[0].id;
  let LD = (await dr.f('GET', '/api/state')).j.D; const did = LD.acct.livreur.driver;
  LD.drivers = LD.drivers.map(d => d.id === did ? { ...d, pickup: 1750, delivery: 5000, ready: true, available: true, commit: true, zones: [0] } : d);
  await dr.f('PUT', '/api/state', { D: LD });
  for (const [c, sid] of [[va, sa], [vb, sb]]) { const D = (await c.f('GET', '/api/state')).j.D; D.partners = [{ id: 'q' + sid, shop: sid, driver: did, status: 'pending', from: 'shop' }]; await c.f('PUT', '/api/state', { D }) }
  LD = (await dr.f('GET', '/api/state')).j.D; LD.partners.forEach(p => p.status = 'accepted'); await dr.f('PUT', '/api/state', { D: LD });
  const buyer = { name: 'Amel', phone: '55123456', gov: 0, address: '12 rue' };
  const stock = async () => ({ a: (await va.f('GET', '/api/state')).j.D.products[0].stock, b: (await vb.f('GET', '/api/state')).j.D.products[0].stock });

  // 1. atomicité : un groupe invalide annule tout
  let r = await vis.f('POST', '/api/orders', { buyer, groups: [{ shop: sa, driver: did, lines: [{ pid: pA, qty: 1 }] }, { shop: sb, driver: did, lines: [{ pid: pB, qty: 9 }] }] });
  ok(r.s === 400, 'commande multi-boutiques invalide refusée');
  let s = await stock(); ok(s.a === 5 && s.b === 4, 'stock inchangé après refus (atomicité)');
  // 2. commande valide, prix imposé par le serveur
  r = await vis.f('POST', '/api/orders', { buyer, groups: [{ shop: sa, driver: did, lines: [{ pid: pA, qty: 2, price: 1 }] }, { shop: sb, driver: did, lines: [{ pid: pB, qty: 1, price: 1 }] }], total: 1, fee: 0 });
  ok(r.s === 200 && r.j.shops.length === 2, 'commande multi-vendeurs : 2 colis'); const oid = r.j.oid;
  s = await stock(); ok(s.a === 3 && s.b === 3, 'stock décrémenté (3 / 3)');
  const tr = async () => (await vis.f('POST', '/api/track', { n: oid, p: '55123456' })).j.orders;
  let o = await tr(); const colA = o.find(x => x.shop === 'Maison A'), colB = o.find(x => x.shop === 'Maison B');
  ok(colA.total === 2 * 10000 + 6750 && colB.total === 20000 + 6750, 'totaux recalculés côté serveur (prix client ignoré)');
  const sub = async (c, id, fn) => { const D = (await c.f('GET', '/api/state')).j.D; const x = D.subs.find(z => z.id === id); if (!x) return 404; fn(x); return (await c.f('PUT', '/api/state', { D })).s };
  const st = async id => (await vis.f('POST', '/api/track', { n: id, p: '55123456' })).j.orders[0].status;
  // 3. propriété : B ne peut pas toucher le colis de A ; un statut hors machine d'états est ignoré
  await vb.f('GET', '/api/state'); { const D = (await vb.f('GET', '/api/state')).j.D; D.subs.push({ id: colA.id, status: 'cancelled' }); await vb.f('PUT', '/api/state', { D }) }
  ok(await st(colA.id) === 'new', 'boutique B ne peut pas modifier le colis de la boutique A');
  await sub(va, colA.id, x => x.status = 'delivered'); ok(await st(colA.id) === 'new', 'new → delivered refusé (transition invalide)');
  // 4. commission uniquement à « delivered »
  await sub(va, colA.id, x => x.status = 'accepted'); await sub(va, colA.id, x => x.status = 'ready'); await sub(va, colA.id, x => x.mission = 'new');
  await sub(dr, colA.id, x => x.status = 'accepted'); ok(await st(colA.id) === 'ready', 'le livreur ne peut pas changer le statut en « accepted »');
  await sub(dr, colA.id, x => x.status = 'delivered'); ok(await st(colA.id) === 'delivered', 'livraison par le livreur');
  // 5. annulation avant livraison : stock réintégré, pas de commission
  await sub(vb, colB.id, x => x.status = 'accepted'); await sub(vb, colB.id, x => x.status = 'cancelled');
  s = await stock(); ok(await st(colB.id) === 'cancelled' && s.b === 4, 'annulation : stock de B réintégré (4)');
  await sub(vb, colB.id, x => x.status = 'accepted'); ok(await st(colB.id) === 'cancelled', 'colis annulé : pas de réouverture');
  // 6. retour d'un colis livré : réintégration du stock, commission annulée
  await sub(va, colA.id, x => { x.status = 'returned'; x.restock = true }); s = await stock();
  ok(await st(colA.id) === 'returned' && s.a === 5, 'retour après livraison : stock de A réintégré (5)');
  await sub(va, colA.id, x => { x.status = 'returned' }); s = await stock(); ok(s.a === 5, 'retour idempotent (pas de double réintégration)');
  // 7. échec de livraison puis retour sans remise en stock
  r = await vis.f('POST', '/api/orders', { buyer, groups: [{ shop: sa, driver: did, lines: [{ pid: pA, qty: 1 }] }] }); const c2 = r.j.shops[0].id;
  for (const n of ['accepted', 'ready']) await sub(va, c2, x => x.status = n);
  await sub(dr, c2, x => x.status = 'failed'); s = await stock(); ok(await st(c2) === 'failed' && s.a === 4, 'échec de livraison : le stock n\'est pas encore réintégré');
  await sub(va, c2, x => { x.status = 'returned'; x.restock = false }); s = await stock(); ok(await st(c2) === 'returned' && s.a === 4, 'retour sans remise en stock respecté');
  console.log('OIDS', colA.id, colB.id, c2);
  process.exit(bad ? 1 : 0);
})();
