/* Rasha admin : éditeur de pages par blocs + gestion du catalogue (esprit WordPress / WooCommerce). */
(function(){
var COLS=[['lime','Citron'],['lilas','Lilas'],['creme','Crème'],['menthe','Menthe'],['corail','Corail'],['ivoire','Ivoire'],['noir','Noir'],['blanc','Blanc']];
var MCOL=['citron','lilas','creme','corail','menthe'],POSES=['ouverts','fermes','rire','excite','triste'];
var TYPES={
 hero:{n:'Bandeau d’accueil',f:[['title','t','Titre'],['sub','T','Sous-titre'],['cta','t','Texte du bouton'],['href','u','Lien du bouton'],['bg','c','Couleur de fond']],d:{title:{fr:'Votre titre',ar:''},sub:{fr:'',ar:''},cta:{fr:'',ar:''},href:'',bg:'creme'}},
 titre:{n:'Titre',f:[['text','t','Texte'],['size','n','Taille (1 grand, 3 petit)']],d:{text:{fr:'Titre',ar:''},size:2}},
 texte:{n:'Paragraphe',f:[['text','T','Texte (ligne vide = nouveau paragraphe)']],d:{text:{fr:'Votre texte…',ar:''}}},
 image:{n:'Image',f:[['src','img','Image'],['alt','t','Description (accessibilité)']],d:{src:'',alt:{fr:'',ar:''}}},
 bouton:{n:'Bouton',f:[['label','t','Texte'],['href','u','Lien'],['bg','c','Couleur']],d:{label:{fr:'En savoir plus',ar:''},href:'/',bg:'lime'}},
 cartes:{n:'Cartes colorées',f:[['items','list','Cartes',[['title','t','Titre'],['text','T','Texte'],['bg','c','Couleur']],{title:{fr:'Carte',ar:''},text:{fr:'',ar:''},bg:'menthe'},6]],d:{items:[{title:{fr:'Carte',ar:''},text:{fr:'',ar:''},bg:'menthe'},{title:{fr:'Carte',ar:''},text:{fr:'',ar:''},bg:'lilas'},{title:{fr:'Carte',ar:''},text:{fr:'',ar:''},bg:'creme'}]}},
 colonnes:{n:'Image + texte',f:[['src','img','Image'],['title','t','Titre'],['text','T','Texte'],['cta','t','Texte du bouton'],['href','u','Lien du bouton'],['side','e','Image à gauche ou à droite'],['bg','c','Couleur de fond']],d:{src:'',title:{fr:'Titre',ar:''},text:{fr:'Votre texte…',ar:''},cta:{fr:'',ar:''},href:'',side:'left',bg:'ivoire'}},
 banniere:{n:'Bannière photo',f:[['src','img','Image de fond'],['title','t','Titre'],['sub','t','Sous-titre'],['cta','t','Texte du bouton'],['href','u','Lien du bouton']],d:{src:'',title:{fr:'Titre',ar:''},sub:{fr:'',ar:''},cta:{fr:'',ar:''},href:''}},
 citation:{n:'Citation / avis client',f:[['text','T','Citation'],['author','t','Auteur'],['bg','c','Couleur']],d:{text:{fr:'Un super parfum, livré vite !',ar:''},author:{fr:'Une cliente',ar:''},bg:'lilas'}},
 faq:{n:'Questions fréquentes',f:[['items','list','Questions',[['title','t','Question'],['text','T','Réponse']],{title:{fr:'Question ?',ar:''},text:{fr:'Réponse.',ar:''}},12]],d:{items:[{title:{fr:'Comment payer ?',ar:''},text:{fr:'En espèces au livreur, à la réception.',ar:''}}]}},
 chiffres:{n:'Chiffres clés',f:[['items','list','Chiffres',[['title','t','Chiffre (ex. 24)'],['text','t','Légende'],['bg','c','Couleur']],{title:{fr:'24',ar:''},text:{fr:'gouvernorats',ar:''},bg:'creme'},4]],d:{items:[{title:{fr:'24',ar:''},text:{fr:'gouvernorats livrés',ar:''},bg:'menthe'},{title:{fr:'100%',ar:''},text:{fr:'paiement à la livraison',ar:''},bg:'lilas'}]}},
 galerie:{n:'Galerie d’images',f:[['items','list','Images',[['src','img','Image'],['alt','t','Description']],{src:'',alt:{fr:'',ar:''}},12]],d:{items:[{src:'',alt:{fr:'',ar:''}}]}},
 liste:{n:'Liste à puces',f:[['title','t','Titre'],['items','list','Éléments',[['text','t','Texte']],{text:{fr:'Élément',ar:''}},12]],d:{title:{fr:'Pourquoi Rasha ?',ar:''},items:[{text:{fr:'Marques tunisiennes vérifiées',ar:''}},{text:{fr:'Paiement à la livraison',ar:''}}]}},
 contact:{n:'Contact (appel, WhatsApp, e-mail)',f:[['title','t','Titre'],['phone','x','Téléphone (ex. +21612345678)'],['whatsapp','x','WhatsApp (chiffres, ex. 21612345678)'],['email','x','E-mail']],d:{title:{fr:'Contactez-nous',ar:''},phone:'',whatsapp:'',email:''}},
 separateur:{n:'Séparateur',f:[],d:{}},
 produits:{n:'Parfums de la boutique',f:[['title','t','Titre'],['count','n','Nombre de produits (1 à 12)']],d:{title:{fr:'Nos parfums',ar:''},count:4}},
 mascotte:{n:'Mascotte et bulle',f:[['color','m','Mascotte'],['pose','p','Expression'],['text','t','Message']],d:{color:'citron',pose:'rire',text:{fr:'Coucou !',ar:''}}},
 espace:{n:'Espace vide',f:[['h','n','Hauteur (px)']],d:{h:40}}
};
var PS={list:null,cur:null,sel:-1,media:null,busy:false,prods:null};
window.PB={};
var $a=function(){return document.getElementById('app')};
function clone(o){return JSON.parse(JSON.stringify(o))}
function e(s){return typeof esc==='function'?esc(s):String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function redraw(){$a().innerHTML=view();preview()}
function T(m){if(typeof toast==='function')toast(m)}
function getP(o,p){return p.split('.').reduce(function(a,k){return a==null?a:a[k]},o)}
function setP(o,p,v){var k=p.split('.'),l=k.pop(),t=k.reduce(function(a,x){return a[x]},o);t[l]=v}
function preview(){var r=document.getElementById('pbprev');if(!r||!PS.cur)return;
  var lang=r.dataset.lang||'fr';window.RashaBlocks.render(PS.cur.blocks,lang,PS.prods||[],r)}
function sel(name,opts,val,path){return '<select data-pb="'+path+'">'+opts.map(function(o){var v=o[0]||o,l=o[1]||o;return '<option value="'+e(v)+'"'+(v===val?' selected':'')+'>'+e(l)+'</option>'}).join('')+'</select>'}
function field(kind,label,path,val){
  var h='<div class="fld"><label>'+e(label)+'</label>';
  if(kind==='t'||kind==='T'){
    var mk=function(l,dir){return kind==='T'?'<textarea '+dir+' data-pb="'+path+'.'+l+'" maxlength="1500">'+e((val||{})[l]||'')+'</textarea>':'<input '+dir+' data-pb="'+path+'.'+l+'" maxlength="300" value="'+e((val||{})[l]||'')+'">'};
    h+='<div class="pb2"><div><span class="sm mt">Français</span>'+mk('fr','')+'</div><div><span class="sm mt">عربي / derja</span>'+mk('ar','dir="rtl"')+'</div></div>'}
  else if(kind==='u')h+='<input dir="ltr" data-pb="'+path+'" maxlength="300" placeholder="/boutique/#/parfums ou https://…" value="'+e(val||'')+'">';
  else if(kind==='img')h+='<div class="row"><input dir="ltr" data-pb="'+path+'" maxlength="300" placeholder="/uploads/… ou https://…" value="'+e(val||'')+'" style="flex:1"><label class="btn ghost sm" style="cursor:pointer">Téléverser<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" data-up="'+path+'" hidden></label><button type="button" class="btn ghost sm" data-a="pb-media" data-id="'+path+'">Médiathèque</button></div>';
  else if(kind==='x')h+='<input dir="ltr" data-pb="'+path+'" maxlength="80" value="'+e(val||'')+'">';
  else if(kind==='e')h+=sel('e',[['left','À gauche'],['right','À droite']],val,path);
  else if(kind==='c')h+=sel('c',COLS,val,path);
  else if(kind==='m')h+=sel('m',MCOL,val,path);
  else if(kind==='p')h+=sel('p',POSES,val,path);
  else if(kind==='n')h+='<input type="number" data-pb="'+path+'" data-num="1" value="'+e(val)+'">';
  return h+'</div>'}
function blockForm(b,i){var T0=TYPES[b.type];
  return T0.f.map(function(f){
    if(f[1]==='list'){return '<h4 style="margin:10px 0 4px">'+f[2]+'</h4>'+(b.items||[]).map(function(it,j){
      return '<div class="card" style="background:#faf8f3"><div class="row between"><b>#'+(j+1)+'</b><button type="button" class="btn bad sm" data-a="pb-delitem" data-id="'+j+'">Retirer</button></div>'+
        f[3].map(function(sf){return field(sf[1],sf[2],'blocks.'+i+'.items.'+j+'.'+sf[0],it[sf[0]])}).join('')+'</div>'}).join('')+
      ((b.items||[]).length<f[5]?'<button type="button" class="btn ghost sm" data-a="pb-additem">+ Ajouter</button>':'')}
    return field(f[1],f[2],'blocks.'+i+'.'+f[0],b[f[0]])}).join('')}
function listView(){
  if(!PS.list){load();return '<div class="card"><p class="mt">Chargement…</p></div>'}
  return '<div class="card"><div class="row between"><h2>Pages</h2></div><p class="mt sm">Créez des pages comme avec un constructeur : ajoutez des blocs, réorganisez-les, publiez. Elles s’affichent sur <b dir="ltr">/p/?s=nom-de-la-page</b>.</p>'+
   '<form id="pbnew" class="row" style="margin:10px 0"><input name="slug" placeholder="adresse (ex. a-propos)" dir="ltr" style="max-width:240px" pattern="[a-z0-9\\-]+" required><input name="title" placeholder="Titre de la page" style="max-width:280px" required><button class="btn lime">Créer la page</button></form>'+
   (PS.list.length?'<table><tr><th>Page</th><th>État</th><th>Modifiée</th><th></th></tr>'+PS.list.map(function(p){return '<tr><td><b>'+e(p.title)+'</b><br><span class="sm mt" dir="ltr">/p/?s='+e(p.slug)+'</span></td><td><span class="pill '+(+p.published?'ok':'')+'">'+(+p.published?'Publiée':'Brouillon')+'</span></td><td class="sm">'+new Date(+p.updated).toLocaleString('fr-FR')+'</td><td class="row"><button class="btn lime sm" data-a="pb-edit" data-id="'+e(p.slug)+'">Modifier</button>'+(+p.published?'<a class="btn ghost sm" target="_blank" href="/p/?s='+e(p.slug)+'">Voir</a>':'')+'<button class="btn bad sm" data-a="pb-del" data-id="'+e(p.slug)+'">Supprimer</button></td></tr>'}).join('')+'</table>':'<p class="mt">Aucune page pour le moment.</p>')+'</div>'}
function editView(){var c=PS.cur,b=c.blocks[PS.sel];
  var lst=c.blocks.map(function(x,i){return '<div class="pbi'+(i===PS.sel?' on':'')+'" draggable="true" data-drag="'+i+'"><button type="button" class="pbn" data-a="pb-sel" data-id="'+i+'">'+(i+1)+'. '+e(TYPES[x.type].n)+'</button><span class="row" style="gap:4px"><button type="button" class="btn ghost sm" data-a="pb-up" data-id="'+i+'" aria-label="Monter">↑</button><button type="button" class="btn ghost sm" data-a="pb-down" data-id="'+i+'" aria-label="Descendre">↓</button><button type="button" class="btn ghost sm" data-a="pb-dup" data-id="'+i+'" aria-label="Dupliquer">⧉</button><button type="button" class="btn bad sm" data-a="pb-rm" data-id="'+i+'" aria-label="Supprimer">✕</button></span></div>'}).join('');
  var add=Object.keys(TYPES).map(function(k){return '<button type="button" class="chip" data-a="pb-add" data-id="'+k+'">+ '+TYPES[k].n+'</button>'}).join('');
  return '<div class="card"><div class="row between"><div class="row"><button type="button" class="btn ghost sm" data-a="pb-back">← Pages</button><b dir="ltr">/p/?s='+e(c.slug)+'</b></div><div class="row"><label class="row sm"><input type="checkbox" id="pbpub" style="width:20px;min-height:20px" '+(c.published?'checked':'')+'> Publiée</label><button type="button" class="btn lime" data-a="pb-save">Enregistrer</button></div></div>'+
   '<div class="fld" style="margin-top:10px"><label>Titre de la page</label><input data-pb="title" maxlength="150" value="'+e(c.title)+'"></div></div>'+
   '<div class="pbgrid"><div><div class="card"><h3>Blocs</h3>'+(lst||'<p class="mt sm">Page vide : ajoutez un premier bloc.</p>')+'<div class="row" style="margin-top:10px">'+add+'</div></div>'+
   (b?'<div class="card"><h3>'+e(TYPES[b.type].n)+' — réglages</h3>'+blockForm(b,PS.sel)+'</div>':'')+'<div id="pbmedia"></div></div>'+
   '<div><div class="card pbsticky"><div class="row between"><h3>Aperçu</h3><span class="row"><button type="button" class="chip" data-a="pb-lang" data-id="fr" aria-pressed="true">FR</button><button type="button" class="chip" data-a="pb-lang" data-id="ar" aria-pressed="false">عربي</button></span></div><div id="pbprev" data-lang="fr" class="pbprev"></div></div></div></div>'}
function style(){if(document.getElementById('pbcss'))return;var s=document.createElement('style');s.id='pbcss';s.textContent=
 '.pb2{display:grid;grid-template-columns:1fr 1fr;gap:8px}@media(max-width:700px){.pb2{grid-template-columns:1fr}}.pbgrid{display:grid;grid-template-columns:minmax(320px,1fr) minmax(320px,1fr);gap:14px;align-items:start}@media(max-width:900px){.pbgrid{grid-template-columns:1fr}}'+
 '.pbi{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 8px;border-radius:14px;border:1.5px solid var(--line);margin-bottom:6px;background:#fff}.pbi.on{border-color:#151515;background:#F5EDA2}.pbn{border:0;background:none;text-align:left;flex:1;font-weight:600;padding:8px 4px;min-height:40px}'+
 '.pbsticky{position:sticky;top:70px}.pbprev{border:1px solid var(--line);border-radius:18px;padding:12px;max-height:75vh;overflow:auto;background:linear-gradient(180deg,#fff6ec,#fff 300px);font-family:"Source Sans 3",system-ui,sans-serif}'+
 '.pbprev .b-hero{border-radius:22px;padding:24px;text-align:center;margin:8px 0}.pbprev .b-hero h1{font-size:24px;margin:0 0 8px}.pbprev .b-btn{display:inline-block;margin-top:8px;padding:10px 20px;border-radius:999px;background:#151515;color:#fff;text-decoration:none;font-weight:700;font-size:12px;text-transform:uppercase}.pbprev .b-c{text-align:center}'+
 '.pbprev .b-img{width:100%;border-radius:18px}.pbprev .b-cards{display:grid;gap:10px;margin:10px 0}.pbprev .b-cards article{border-radius:18px;padding:14px}.pbprev .b-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.pbprev .b-p{display:flex;flex-direction:column;color:inherit;text-decoration:none;font-size:13px}.pbprev .b-p img,.pbprev .b-ph{width:100%;aspect-ratio:1;object-fit:cover;border-radius:16px;background:#F5EDA2}'+
 '.pbprev .b-mas{display:flex;align-items:center;gap:10px}.pbprev .b-bub{margin:0;padding:8px 12px;border-radius:16px;font-weight:700}.pbprev .b-cols{display:grid;grid-template-columns:1fr 1fr;gap:12px;border-radius:18px;padding:12px;margin:8px 0;align-items:center}.pbprev .b-cols.rev .b-img{order:2}.pbprev .b-ban{border-radius:18px;padding:30px 16px;color:#fff;text-align:center;background-size:cover;background-position:center;margin:8px 0}.pbprev .b-quote{border-radius:18px;padding:16px;margin:8px 0;font-weight:700}.pbprev .b-quote cite{display:block;font-weight:400;margin-top:6px}.pbprev .b-faq details{border:1px solid var(--line);border-radius:12px;padding:8px 12px;margin:6px 0;background:#fff}.pbprev .b-nums{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}.pbprev .b-nums div{border-radius:16px;padding:12px;text-align:center}.pbprev .b-nums b{display:block;font-size:24px}.pbprev .b-gal{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.pbprev .b-gal img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px}.pbprev .b-hr{border:0;border-top:2px solid #151515;opacity:.15;margin:14px 0}.pbmed{display:grid;grid-template-columns:repeat(auto-fill,minmax(90px,1fr));gap:8px}.pbmed button{border:2px solid var(--line);border-radius:12px;padding:0;background:#fff;overflow:hidden}.pbmed img{width:100%;aspect-ratio:1;object-fit:cover;display:block}.pcat input{min-height:38px;padding:4px 10px}';
 document.head.appendChild(s)}
async function load(){var r=await J('GET','/api/admin/pages');PS.list=r.ok?r.j.pages:[];if(U.tab==='pages'&&!PS.cur)redraw()}
window.PB.pages=function(){style();return PS.cur?editView():listView()};
window.PB.afterView=function(){if(U.tab==='pages'&&PS.cur){preview()}};
/* ---- catalogue ---- */
window.PB.prod=function(){style();if(!O)return '<div class="card"><p class="mt">Aucune donnée.</p></div>';
  var shop=function(id){return (O.shops.find(function(x){return x.id===id})||{}).name||id};
  return '<div class="card pcat"><h2>Catalogue</h2><p class="mt sm">Tous les parfums de toutes les marques. Modifiez le nom, le prix (en DT), le stock, ou masquez un produit : l’enregistrement est automatique.</p>'+
   (O.products.length?'<table><tr><th>Produit</th><th>Marque</th><th>Prix (DT)</th><th>Stock</th><th>Publié</th><th></th></tr>'+O.products.map(function(p){return '<tr><td><input data-pr="'+e(p.id)+'" data-k="name" value="'+e(p.name)+'" maxlength="120"></td><td>'+e(shop(p.shop))+'</td><td><input type="number" step="0.001" min="0" style="width:110px" data-pr="'+e(p.id)+'" data-k="price" value="'+(p.price/1000)+'"></td><td><input type="number" min="0" style="width:80px" data-pr="'+e(p.id)+'" data-k="stock" value="'+(p.stock||0)+'"></td><td><input type="checkbox" style="width:22px;min-height:22px" data-pr="'+e(p.id)+'" data-k="pub" '+(p.pub?'checked':'')+'></td><td><button class="btn bad sm" data-a="pr-del" data-id="'+e(p.id)+'">Supprimer</button></td></tr>'}).join('')+'</table>':'<p class="mt">Aucun produit : les marques les ajoutent depuis leur espace.</p>')+'</div>'};

/* ---- commandes ---- */
var ST=[['new','Nouvelle'],['accepted','Acceptée'],['preparing','En préparation'],['ready','Prête'],['delivered','Livrée'],['failed','Échec'],['cancelled','Annulée'],['refused','Refusée']];
var stl=function(k){return (ST.find(function(x){return x[0]===k})||[0,k])[1]};
var OF={q:'',st:'',open:null};
var mny=function(m){return (m/1000).toFixed(3).replace('.',',')+' DT'};
var tot=function(c){return c.items.reduce(function(a,x){return a+x.price*x.qty},0)};
function ordersFiltered(){var O=window.O||(typeof O!=='undefined'?O:null);return O}
window.PB.orders=function(){style();var o=(typeof O!=='undefined')?O:null;if(!o||!o.subs.length)return '<div class="card"><p class="mt">Aucune commande pour le moment.</p></div>';
  var q=OF.q.toLowerCase(),sh=function(id){return (o.shops.find(function(x){return x.id===id})||{}).name||id},dr=function(id){return (o.drivers.find(function(x){return x.id===id})||{}).name||id||'—'};
  var list=o.subs.slice().reverse().filter(function(c){return (!OF.st||c.status===OF.st)&&(!q||[c.id,c.order,(c.buyer||{}).name,(c.buyer||{}).phone,sh(c.shop)].join(' ').toLowerCase().indexOf(q)>-1)});
  var all=o.subs,ok=all.filter(function(c){return c.status==='delivered'}),sales=ok.reduce(function(a,c){return a+tot(c)},0),fees=ok.reduce(function(a,c){return a+c.fee},0),openN=all.filter(function(c){return ['new','accepted','preparing','ready'].indexOf(c.status)>-1}).length;
  var kp=function(l,v){return '<div class="card" style="flex:1;min-width:150px;text-align:center"><div class="sm mt">'+l+'</div><b style="font-size:22px">'+v+'</b></div>'};
  return '<div class="row" style="gap:10px;flex-wrap:wrap">'+kp('Colis',all.length)+kp('En cours',openN)+kp('Livrés',ok.length)+kp('Ventes livrées',mny(sales))+kp('Frais livraison',mny(fees))+'</div>'+
  '<div class="card"><div class="row between" style="flex-wrap:wrap;gap:8px"><h2>Commandes</h2><button class="btn ghost sm" data-a="od-csv">Exporter CSV</button></div>'+
  '<div class="row" style="margin:10px 0;flex-wrap:wrap"><input id="odq" placeholder="Rechercher (n° colis, client, téléphone, marque)" value="'+e(OF.q)+'" style="max-width:340px"><select id="ods"><option value="">Tous les statuts</option>'+ST.map(function(x){return '<option value="'+x[0]+'"'+(OF.st===x[0]?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select></div>'+
  (list.length?'<table><tr><th>Colis</th><th>Date</th><th>Client</th><th>Marque</th><th>Statut</th><th>Total</th></tr>'+list.map(function(c){var b=c.buyer||{},op=OF.open===c.id;
    return '<tr><td><button class="btn ghost sm" data-a="od-open" data-id="'+e(c.id)+'">'+e(c.id)+'</button></td><td class="sm">'+new Date(c.at).toLocaleString('fr-FR')+'</td><td>'+e(b.name||'')+'<br><span class="sm mt" dir="ltr">'+e(b.phone||'')+'</span></td><td>'+e(sh(c.shop))+'</td><td><span class="pill '+(c.status==='delivered'?'ok':'')+'">'+e(stl(c.status))+'</span></td><td>'+mny(tot(c)+c.fee)+'</td></tr>'+
    (op?'<tr><td colspan="6" style="background:#faf8f3"><div class="pb2"><div><b>Livraison</b><br>'+e(b.name||'')+' · <span dir="ltr">'+e(b.phone||'')+'</span><br>'+e(b.address||'')+'<br><span class="sm mt">Livreur : '+e(dr(c.driver))+' · Commande '+e(c.order)+'</span></div><div><b>Articles</b><br>'+c.items.map(function(i){return e(i.qty+' × '+i.name)+' — '+mny(i.price*i.qty)}).join('<br>')+'<br><span class="sm mt">Livraison '+mny(c.fee)+' · à encaisser à la livraison : <b>'+mny(tot(c)+c.fee)+'</b></span></div></div>'+
      (['delivered','cancelled','refused','failed'].indexOf(c.status)>-1?'<p class="sm mt" style="margin-top:8px">Colis clôturé : plus de modification possible.</p>':'<div class="row" style="margin-top:10px;flex-wrap:wrap"><span class="sm">Changer le statut :</span>'+[['accepted','Acceptée'],['preparing','En préparation'],['ready','Prête'],['delivered','Livrée'],['failed','Échec'],['cancelled','Annuler (stock remis)']].filter(function(x){return x[0]!==c.status}).map(function(x){return '<button class="btn '+(x[0]==='cancelled'||x[0]==='failed'?'bad':'ghost')+' sm" data-a="od-set" data-id="'+e(c.id)+'" data-st="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div>')+'</td></tr>':'')}).join('')+'</table>':'<p class="mt">Aucun résultat.</p>')+'</div>'};
document.addEventListener('input',function(ev){if(ev.target.id==='odq'){OF.q=ev.target.value;var p=ev.target.selectionStart;redraw();var n=document.getElementById('odq');if(n){n.focus();n.setSelectionRange(p,p)}}});
document.addEventListener('change',function(ev){if(ev.target.id==='ods'){OF.st=ev.target.value;redraw()}});
document.addEventListener('click',async function(ev){var b=ev.target.closest&&ev.target.closest('[data-a^=od-]');if(!b)return;var a=b.dataset.a,id=b.dataset.id;
  if(a==='od-open'){OF.open=OF.open===id?null:id;redraw()}
  else if(a==='od-set'){var st=b.dataset.st;if(!confirm('Passer le colis '+id+' à « '+stl(st)+' » ? La marque et le livreur seront prévenus.'))return;var r=await J('PUT','/api/admin/order',{id:id,status:st});T(r.ok?'Statut mis à jour':(r.status===409?'Colis déjà clôturé':'Erreur'));await refresh();redraw()}
  else if(a==='od-csv'){var o=O,q=function(v){return '"'+String(v==null?'':v).replace(/"/g,'""')+'"'};var sh=function(i){return (o.shops.find(function(x){return x.id===i})||{}).name||i};
    var rows=[['Colis','Commande','Date','Marque','Client','Téléphone','Gouvernorat','Adresse','Articles','Total articles (DT)','Livraison (DT)','Statut']].concat(o.subs.map(function(c){var b=c.buyer||{};return [c.id,c.order,new Date(c.at).toISOString(),sh(c.shop),b.name,b.phone,b.gov,b.address,c.items.map(function(i){return i.qty+'x '+i.name}).join(' | '),tot(c)/1000,c.fee/1000,stl(c.status)]}));
    var blob=new Blob(['\ufeff'+rows.map(function(r){return r.map(q).join(';')}).join('\n')],{type:'text/csv'});var a2=document.createElement('a');a2.href=URL.createObjectURL(blob);a2.download='commandes-rasha.csv';a2.click()}
},true);
/* ---- événements ---- */
document.addEventListener('input',function(ev){var t=ev.target;if(!t.dataset||!t.dataset.pb||!PS.cur)return;
  var v=t.dataset.num?(+t.value||0):t.value;
  if(t.dataset.pb==='title')PS.cur.title=v;else setP(PS.cur,t.dataset.pb,v);preview()});
document.addEventListener('change',async function(ev){var t=ev.target;
  if(t.id==='pbpub'){PS.cur.published=t.checked?1:0;return}
  if(t.dataset&&t.dataset.pb&&t.tagName==='SELECT'&&PS.cur){setP(PS.cur,t.dataset.pb,t.value);preview();return}
  if(t.dataset&&t.dataset.up){var f=t.files[0];if(!f)return;var fd=new FormData();fd.append('f',f);
    var r=await fetch('/api/admin/upload',{method:'POST',body:fd,credentials:'same-origin'});var j={};try{j=await r.json()}catch(x){}
    if(r.ok&&j.url){setP(PS.cur,t.dataset.up,j.url);PS.media=null;redraw();T('Image envoyée')}else T('Image refusée (JPG, PNG, WebP ou GIF, 3 Mo max)');return}
  if(t.dataset&&t.dataset.pr){var o={id:t.dataset.pr},k=t.dataset.k;o[k]=k==='pub'?t.checked:k==='price'?Math.round(parseFloat(t.value||0)*1000):k==='stock'?parseInt(t.value||0,10):t.value;
    var r2=await J('PUT','/api/admin/product',o);T(r2.ok?'Enregistré':'Erreur');if(r2.ok)await refresh()}});
document.addEventListener('submit',async function(ev){var f=ev.target;if(f.id!=='pbnew')return;ev.preventDefault();ev.stopImmediatePropagation();
  var slug=f.slug.value.trim().toLowerCase(),title=f.title.value.trim();if(!/^[a-z0-9][a-z0-9-]{0,59}$/.test(slug)){T('Adresse : lettres minuscules, chiffres et tirets');return}
  var r=await J('PUT','/api/admin/page',{slug:slug,title:title,blocks:[],published:0});if(!r.ok){T('Erreur');return}
  PS.cur={slug:slug,title:title,published:0,blocks:[]};PS.sel=-1;redraw()},true);
document.addEventListener('click',async function(ev){var b=ev.target.closest&&ev.target.closest('[data-a]');if(!b)return;var a=b.dataset.a,id=b.dataset.id,c=PS.cur;
  if(a==='tab'){if(id==='pages'){PS.cur=null;PS.list=null}return}
  if(a==='pr-del'){if(!confirm('Supprimer ce produit définitivement ?'))return;var r=await J('DELETE','/api/admin/product?id='+encodeURIComponent(id));T(r.ok?'Supprimé':'Erreur');await refresh();redraw();return}
  if(a.indexOf('pb-')!==0)return;
  if(a==='pb-edit'){var r1=await J('GET','/api/admin/page?s='+encodeURIComponent(id));if(r1.ok){PS.cur=r1.j;PS.sel=r1.j.blocks.length?0:-1;await loadProds();redraw()}return}
  if(a==='pb-del'){if(!confirm('Supprimer cette page ?'))return;await J('DELETE','/api/admin/page?s='+encodeURIComponent(id));PS.list=null;redraw();return}
  if(a==='pb-back'){PS.cur=null;PS.list=null;redraw();return}
  if(a==='pb-save'){var r2=await J('PUT','/api/admin/page',{slug:c.slug,title:c.title,blocks:c.blocks,published:c.published?1:0});T(r2.ok?(c.published?'Page publiée':'Brouillon enregistré'):'Erreur');if(r2.ok){var r3=await J('GET','/api/admin/page?s='+encodeURIComponent(c.slug));if(r3.ok)PS.cur=r3.j}return}
  if(!c)return;
  if(a==='pb-sel'){PS.sel=+id;redraw()}
  else if(a==='pb-add'){c.blocks.push(Object.assign({type:id},clone(TYPES[id].d)));PS.sel=c.blocks.length-1;redraw()}
  else if(a==='pb-rm'){c.blocks.splice(+id,1);PS.sel=Math.min(PS.sel,c.blocks.length-1);redraw()}
  else if(a==='pb-dup'){c.blocks.splice(+id+1,0,clone(c.blocks[+id]));PS.sel=+id+1;redraw()}
  else if(a==='pb-up'&&+id>0){c.blocks.splice(+id-1,0,c.blocks.splice(+id,1)[0]);PS.sel=+id-1;redraw()}
  else if(a==='pb-down'&&+id<c.blocks.length-1){c.blocks.splice(+id+1,0,c.blocks.splice(+id,1)[0]);PS.sel=+id+1;redraw()}
  else if(a==='pb-additem'){var lf=TYPES[c.blocks[PS.sel].type].f.filter(function(x){return x[1]==='list'})[0];c.blocks[PS.sel].items.push(clone(lf[4]));redraw()}
  else if(a==='pb-delitem'){c.blocks[PS.sel].items.splice(+id,1);redraw()}
  else if(a==='pb-lang'){var pv=document.getElementById('pbprev');pv.dataset.lang=id;document.querySelectorAll('[data-a=pb-lang]').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.id===id)});preview()}
  else if(a==='pb-media'){var m=await J('GET','/api/admin/media');var box=document.getElementById('pbmedia');box.innerHTML='<div class="card"><h3>Médiathèque</h3>'+((m.j&&m.j.files||[]).length?'<div class="pbmed">'+m.j.files.map(function(f){return '<button type="button" data-a="pb-pick" data-id="'+e(id)+'" data-url="'+e(f.url)+'"><img src="'+e(f.url)+'" alt=""></button>'}).join('')+'</div>':'<p class="mt sm">Aucune image téléversée.</p>')+'</div>'}
  else if(a==='pb-pick'){setP(c,id,b.dataset.url);redraw()}
},true);
async function loadProds(){var r=await fetch('/api/cms',{credentials:'same-origin'});/* produits d'aperçu : via le catalogue public */var k=await fetch('/api/catalog',{credentials:'same-origin'});if(k.ok){var j=await k.json();PS.prods=(j.products||[]).filter(function(p){return p.pub!==false}).map(function(p){var s=(j.shops||[]).find(function(x){return x.id===p.shop})||{};return{id:p.id,name:p.name,price:p.price,img:(p.imgs&&/^(data:image\/|\/|https?:\/\/)/.test(p.imgs[0]||''))?p.imgs[0]:null,shop:s.name||''}})}}
document.addEventListener('dragstart',function(ev){var d=ev.target.closest&&ev.target.closest('[data-drag]');if(d)ev.dataTransfer.setData('text/plain',d.dataset.drag)});
document.addEventListener('dragover',function(ev){if(ev.target.closest&&ev.target.closest('[data-drag]'))ev.preventDefault()});
document.addEventListener('drop',function(ev){var d=ev.target.closest&&ev.target.closest('[data-drag]');if(!d||!PS.cur)return;ev.preventDefault();var from=+ev.dataTransfer.getData('text/plain'),to=+d.dataset.drag;if(isNaN(from)||from===to)return;PS.cur.blocks.splice(to,0,PS.cur.blocks.splice(from,1)[0]);PS.sel=to;redraw()});
/* après chaque rendu de l'admin : aperçu */
new MutationObserver(function(){if(U.tab==='pages'&&PS.cur)preview()}).observe(document.getElementById('app'),{childList:true});
})();
