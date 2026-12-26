/* Rasha admin : tableau de bord, produits, clients, médias, apparence, réglages (esprit WordPress / WooCommerce). */
(function(){
var A2=window.A2={};
function clone(o){return JSON.parse(JSON.stringify(o))}
function e(s){return esc(s)}
function T(m){toast(m)}
function getP(o,p){return p.split('.').reduce(function(a,k){return a==null?a:a[k]},o)}
function setP(o,p,v){var k=p.split('.'),l=k.pop(),t=k.reduce(function(a,x){return a[x]},o);t[l]=v}
function mny(m){return (m/1000).toFixed(3).replace('.',',')+' DT'}
function redraw(){var s=window.scrollY;document.getElementById('app').innerHTML=view();window.scrollTo(0,s)}
var IC={
 dash:'M3 12l9-9 9 9M5 10v10h5v-6h4v6h5V10',ord:'M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0',prod:'M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8zM7.5 7.5h.01',
 col:'M1 3h15v13H1zM16 8h4l3 3v5h-7zM5.5 21a2 2 0 100-4 2 2 0 000 4zM18.5 21a2 2 0 100-4 2 2 0 000 4z',pay:'M2 5h20v14H2zM2 10h20',acc:'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM17 11l2 2 4-4',
 shops:'M3 9l1-5h16l1 5M3 9v11h18V9M3 9c0 2 4 2 4 0 0 2 5 2 5 0 0 2 5 2 5 0 0 2 4 2 4 0',drv:'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',cli:'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8',
 pages:'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M8 13h8M8 17h8',media:'M3 3h18v18H3zM8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM21 15l-5-5L5 21',cms:'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z',
 look:'M12 2a10 10 0 100 20 2 2 0 002-2c0-1.1-.9-1.5-.9-2.5A2 2 0 0115 15h2a5 5 0 005-5c0-4.4-4.5-8-10-8zM6.5 12a1 1 0 100-2 1 1 0 000 2zM9.5 8a1 1 0 100-2 1 1 0 000 2zM14.5 8a1 1 0 100-2 1 1 0 000 2z',
 set:'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z',
 me:'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z',out:'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9',menu:'M3 6h18M3 12h18M3 18h18',site:'M12 2a10 10 0 100 20 10 10 0 000-20zM2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20'};
A2.ico=function(k){return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(IC[k]||'')+'"/></svg>'};
var COLN=[['lime','Citron (boutons, accents)'],['mint','Menthe'],['lilac','Lilas'],['cream','Crème'],['coral','Corail'],['ink','Noir (texte)'],['bg','Fond de page']];
var DEF={lime:'#d9e021',mint:'#b2dcc4',lilac:'#cfb4d5',cream:'#f5eda2',coral:'#f49090',ink:'#151515',bg:'#f5f4f0'};

/* ---------- sélecteur d'images (médiathèque) ---------- */
var MP={cb:null,files:null};
async function openMedia(cb){MP.cb=cb;var m=await J('GET','/api/admin/media');MP.files=(m.j&&m.j.files)||[];
  var d=document.createElement('div');d.id='mpm';d.className='mback';
  d.innerHTML='<div class="mbox"><div class="row between"><h3>Médiathèque</h3><button class="btn ghost sm" data-a="x-mpclose">Fermer</button></div>'+(MP.files.length?'<div class="pbmed">'+MP.files.map(function(f){return '<button type="button" data-a="x-mppick" data-url="'+e(f.url)+'"><img src="'+e(f.url)+'" alt=""></button>'}).join('')+'</div>':'<p class="mt">Aucune image. Téléversez-en depuis la rubrique Médias.</p>')+'</div>';
  document.body.appendChild(d)}
function closeMedia(){var d=document.getElementById('mpm');if(d)d.remove()}
async function upload(file){var fd=new FormData();fd.append('f',file);var r=await fetch('/api/admin/upload',{method:'POST',body:fd,credentials:'same-origin'});var j={};try{j=await r.json()}catch(x){}
  if(r.ok&&j.url)return j.url;T('Image refusée (JPG, PNG, WebP ou GIF, 3 Mo max)');return null}
function imgField(label,path,hint){return '<div class="fld"><label>'+e(label)+'</label><div class="row"><input dir="ltr" data-x="'+path+'" maxlength="300" placeholder="/uploads/… ou https://…" style="flex:1;min-width:160px">'+
  '<label class="btn ghost sm" style="cursor:pointer">Téléverser<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" data-xup="'+path+'" hidden></label><button type="button" class="btn ghost sm" data-a="x-media" data-id="'+path+'">Médiathèque</button></div>'+(hint?'<span class="sm mt">'+hint+'</span>':'')+'</div>'}

/* ---------- tableau de bord ---------- */
A2.dash=function(){if(!O)return NODATA;
  var subs=O.subs,dl=subs.filter(function(x){return x.status==='delivered'}),open=subs.filter(function(x){return ['new','accepted','preparing','ready'].indexOf(x.status)>-1});
  var tot=function(c){return c.items.reduce(function(a,x){return a+x.price*x.qty},0)},sales=dl.reduce(function(a,c){return a+tot(c)},0);
  var K=function(ic,n,v,go,tone){return '<button class="kc" data-a="tab" data-id="'+go+'" style="--kc:'+tone+'">'+A2.ico(ic)+'<span class="mt sm">'+n+'</span><b>'+v+'</b></button>'};
  var days=[],now=new Date();now.setHours(0,0,0,0);for(var i=13;i>=0;i--){var d0=now.getTime()-i*864e5;days.push({t:d0,n:subs.filter(function(c){return c.at>=d0&&c.at<d0+864e5}).length})}
  var mx=Math.max(1,Math.max.apply(null,days.map(function(d){return d.n})));
  var chart='<svg viewBox="0 0 420 120" class="chart" role="img" aria-label="Colis des 14 derniers jours">'+days.map(function(d,i){var h=Math.round(d.n/mx*80);return '<rect x="'+(i*30+4)+'" y="'+(96-h)+'" width="22" height="'+Math.max(h,2)+'" rx="6" fill="'+(d.n?'#D9E021':'#E6E3DD')+'"/><text x="'+(i*30+15)+'" y="112" font-size="9" text-anchor="middle" fill="#5A5A5A">'+new Date(d.t).getDate()+'</text>'+(d.n?'<text x="'+(i*30+15)+'" y="'+(92-h)+'" font-size="10" text-anchor="middle" font-weight="700">'+d.n+'</text>':'')}).join('')+'</svg>';
  var low=O.products.filter(function(p){return p.stock<=5}).slice(0,6),sp=O.subpay.filter(function(x){return x.status==='declared'}).length,pa=pend().length;
  var todo=[];if(pa)todo.push('<button class="td" data-a="tab" data-id="acc"><b>'+pa+'</b> compte'+(pa>1?'s':'')+' à valider</button>');if(sp)todo.push('<button class="td" data-a="tab" data-id="pay"><b>'+sp+'</b> paiement'+(sp>1?'s':'')+' d’abonnement à confirmer</button>');
  var nw=subs.filter(function(c){return c.status==='new'}).length;if(nw)todo.push('<button class="td" data-a="tab" data-id="ord"><b>'+nw+'</b> nouvelle'+(nw>1?'s':'')+' commande'+(nw>1?'s':'')+'</button>');
  var sh=function(id){return (O.shops.find(function(x){return x.id===id})||{}).name||id};
  var top={};dl.concat(open).forEach(function(c){c.items.forEach(function(i){top[i.name]=(top[i.name]||0)+i.qty})});var tp=Object.keys(top).sort(function(a,b){return top[b]-top[a]}).slice(0,5);
  return '<div class="kg">'+K('ord','Ventes livrées',mny(sales),'ord','#D9E021')+K('col','Colis en cours',open.length,'ord','#F5EDA2')+K('prod','Produits publiés',O.products.filter(function(p){return p.pub}).length,'prod','#B2DCC4')+K('cli','Clients inscrits',O.clients,'cli','#CFB4D5')+K('shops','Vendeurs actifs',O.shops.filter(function(x){return x.active}).length,'shops','#F49090')+K('drv','Livreurs actifs',O.drivers.filter(function(x){return x.active&&!x.own}).length,'drv','#B2DCC4')+K('pay','Frais Rasha dus',mny(dl.length*1750),'col','#F5EDA2')+K('acc','Comptes à valider',pa,'acc','#CFB4D5')+'</div>'+
  '<div class="two"><div class="card"><h3>Colis des 14 derniers jours</h3>'+chart+'</div><div class="card"><h3>À traiter</h3>'+(todo.length?'<div class="stack">'+todo.join('')+'</div>':'<div class="mt">Tout est à jour.</div>')+'<h3 style="margin-top:14px">Stock bas</h3>'+(low.length?low.map(function(p){return '<div class="row between sm"><span>'+e(p.name)+'</span><span class="pill '+(p.stock?'':'no')+'">'+p.stock+'</span></div>'}).join(''):'<div class="mt sm">Aucun produit en rupture proche.</div>')+'</div></div>'+
  '<div class="two"><div class="card"><div class="row between"><h3>Dernières commandes</h3><button class="btn ghost sm" data-a="tab" data-id="ord">Tout voir</button></div>'+(subs.length?'<table>'+subs.slice(-6).reverse().map(function(c){return '<tr><td>'+e(c.id)+'</td><td>'+e((c.buyer||{}).name||'')+'</td><td>'+e(sh(c.shop))+'</td><td>'+mny(tot(c)+c.fee)+'</td><td><span class="pill '+(c.status==='delivered'?'ok':'')+'">'+e(c.status)+'</span></td></tr>'}).join('')+'</table>':'<p class="mt">Aucune commande.</p>')+'</div>'+
  '<div class="card" style="grid-column:1/-1"><h3>Paiements en ligne '+(O.payOnline?'<span class="sm">(actif)</span>':'<span class="sm">(désactivé : paiement à la livraison seulement)</span>')+'</h3>'+((O.payments||[]).length?'<table class="tbl"><tr><th>Date</th><th>Réf.</th><th>Prestataire</th><th>Montant</th><th>État</th><th>Commande</th></tr>'+O.payments.slice(0,15).map(function(p){var st={paid:'Payé',pending:'En attente',failed:'Échoué',review:'À vérifier',processing:'En cours',refunded:'Traité'}[p.status]||p.status;return '<tr><td>'+new Date(+p.created).toLocaleString('fr-FR')+'</td><td>'+e(p.ref)+'</td><td>'+e(p.provider)+'</td><td>'+(p.amount/1000).toFixed(3).replace('.',',')+' DT</td><td>'+e(st)+(p.note?' · '+e(p.note):'')+'</td><td>'+e(p.oid||'')+'</td></tr>'}).join('')+'</table>':'<p class="mt sm">Aucun paiement en ligne pour le moment.</p>')+(function(){var r=(O.payments||[]).filter(function(p){return p.status==='review'}).length;return r?'<p class="mt"><b>'+r+' paiement(s) à vérifier</b> : contactez le client ou remboursez depuis le tableau de bord du prestataire.</p>':''})()+'</div>'+
  '<div class="card"><h3>Parfums les plus commandés</h3>'+(tp.length?tp.map(function(n,i){return '<div class="row between sm"><span>'+(i+1)+'. '+e(n)+'</span><b>'+top[n]+'</b></div>'}).join(''):'<p class="mt sm">Pas encore de ventes.</p>')+'<h3 style="margin-top:14px">Journal</h3>'+O.journal.slice(0,5).map(function(j){return '<div class="sm mt">'+new Date(j.at).toLocaleString('fr-FR')+' · '+e(j.action)+' '+e(j.detail)+'</div>'}).join('')+'</div></div>'};

/* ---------- clients ---------- */
var CL={list:null,q:''};
A2.cli=function(){if(!CL.list){J('GET','/api/admin/clients').then(function(r){CL.list=r.ok?r.j.clients:[];if(U.tab==='cli')redraw()});return '<div class="card"><p class="mt">Chargement…</p></div>'}
  var q=CL.q.toLowerCase(),l=CL.list.filter(function(c){return !q||[c.name,c.phone,c.email].join(' ').toLowerCase().indexOf(q)>-1});
  return '<div class="card"><div class="row between"><h2>Clients ('+CL.list.length+')</h2></div><div class="row" style="margin:10px 0"><input id="clq" placeholder="Rechercher (nom, téléphone, e-mail)" value="'+e(CL.q)+'" style="max-width:340px"></div>'+
   (l.length?'<table><tr><th>Client</th><th>Contact</th><th>Inscrit</th><th>Commandes</th><th>Dépensé</th><th></th></tr>'+l.map(function(c){return '<tr><td><b>'+e(c.name)+'</b></td><td dir="ltr">'+e(c.phone)+'<br><span class="sm mt">'+e(c.email||'')+'</span></td><td class="sm">'+new Date(+c.created).toLocaleDateString('fr-FR')+'</td><td>'+c.orders+'</td><td>'+mny(c.spent)+'</td><td><button class="btn bad sm" data-a="x-clidel" data-id="'+c.id+'">Supprimer</button></td></tr>'}).join('')+'</table>':'<p class="mt">Aucun client'+(q?' pour cette recherche':' inscrit pour le moment')+'.</p>')+'</div>'};

/* ---------- produits (type WooCommerce) ---------- */
var PR={q:'',shop:'',cur:null,adding:false};
A2.prod=function(){if(!O)return NODATA;var sh=function(id){return (O.shops.find(function(x){return x.id===id})||{}).name||id};
  if(PR.cur)return prodEdit(sh);
  var q=PR.q.toLowerCase(),l=O.products.filter(function(p){return (!PR.shop||p.shop===PR.shop)&&(!q||p.name.toLowerCase().indexOf(q)>-1)});
  var add=PR.adding?'<form id="pnew" class="card" style="background:#faf8f3"><h3>Nouveau produit</h3><div class="pb2"><div class="fld"><label>Marque</label><select name="shop">'+O.shops.map(function(s){return '<option value="'+e(s.id)+'">'+e(s.name)+'</option>'}).join('')+'</select></div><div class="fld"><label>Nom du parfum</label><input name="name" required maxlength="120"></div><div class="fld"><label>Prix (DT)</label><input name="price" type="number" step="0.001" min="0" value="0"></div><div class="fld"><label>Stock</label><input name="stock" type="number" min="0" value="0"></div></div><div class="row"><button class="btn lime">Créer et modifier</button><button type="button" class="btn ghost" data-a="x-padd">Annuler</button></div></form>':'';
  return '<div class="card"><div class="row between" style="flex-wrap:wrap"><h2>Produits ('+O.products.length+')</h2><button class="btn lime sm" data-a="x-padd">+ Ajouter un produit</button></div>'+add+
   '<div class="row" style="margin:10px 0;flex-wrap:wrap"><input id="prq" placeholder="Rechercher un produit" value="'+e(PR.q)+'" style="max-width:300px"><select id="prs" style="max-width:240px"><option value="">Toutes les marques</option>'+O.shops.map(function(s){return '<option value="'+e(s.id)+'"'+(PR.shop===s.id?' selected':'')+'>'+e(s.name)+'</option>'}).join('')+'</select></div>'+
   (l.length?'<table class="ptab"><tr><th></th><th>Produit</th><th>Marque</th><th>Prix</th><th>Stock</th><th>État</th><th></th></tr>'+l.map(function(p){return '<tr><td>'+(p.img?'<img class="th" src="'+e(p.img)+'" alt="">':'<div class="th ph"></div>')+'</td><td><b>'+e(p.name)+'</b></td><td>'+e(sh(p.shop))+'</td><td>'+mny(p.price||0)+'</td><td><span class="pill '+(p.stock>5?'ok':p.stock?'':'no')+'">'+p.stock+'</span></td><td><label class="row sm"><input type="checkbox" style="width:20px;min-height:20px" data-pq="'+e(p.id)+'" '+(p.pub?'checked':'')+'> Publié</label></td><td class="row"><button class="btn lime sm" data-a="x-pedit" data-id="'+e(p.id)+'">Modifier</button><button class="btn bad sm" data-a="x-pdel" data-id="'+e(p.id)+'">Supprimer</button></td></tr>'}).join('')+'</table>':'<p class="mt">Aucun produit.</p>')+'</div>'};
function prodEdit(sh){var p=PR.cur;
  return '<div class="card"><div class="row between"><button class="btn ghost sm" data-a="x-pback">← Produits</button><div class="row"><label class="row sm"><input type="checkbox" style="width:20px;min-height:20px" data-x="pub"'+(p.pub?' checked':'')+'> Publié</label><button class="btn lime" data-a="x-psave">Enregistrer</button></div></div></div>'+
  '<div class="pbgrid"><div class="card"><h3>Informations</h3><div class="fld"><label>Nom</label><input data-x="name" maxlength="120"></div><div class="pb2"><div class="fld"><label>Marque</label><input value="'+e(sh(p.shop))+'" disabled></div><div class="fld"><label>Catégorie</label><select data-x="cat">'+['femme','homme','mixte','enfant'].map(function(c){return '<option'+(p.cat===c?' selected':'')+'>'+c+'</option>'}).join('')+'</select></div><div class="fld"><label>Prix (DT)</label><input type="number" step="0.001" min="0" data-x="priceDT"></div><div class="fld"><label>Stock</label><input type="number" min="0" data-x="stock"></div><div class="fld"><label>Contenance (ml)</label><input type="number" min="1" data-x="ml"></div></div><div class="fld"><label>Description</label><textarea data-x="desc" maxlength="1200" style="min-height:140px"></textarea></div></div>'+
  '<div class="card"><h3>Photos (4 maximum)</h3><div class="pbmed">'+(p.imgs||[]).map(function(u,i){return '<div class="pimg"><img src="'+e(u)+'" alt=""><button type="button" class="btn bad sm" data-a="x-pimgdel" data-id="'+i+'">✕</button></div>'}).join('')+'</div>'+((p.imgs||[]).length<4?'<div class="row" style="margin-top:10px"><label class="btn ghost sm" style="cursor:pointer">Téléverser<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" data-xup="newimg" hidden></label><button type="button" class="btn ghost sm" data-a="x-media" data-id="newimg">Médiathèque</button></div>':'')+'<p class="sm mt" style="margin-top:8px">La première photo est la photo principale.</p></div></div>'}
function fillInputs(root,obj){root.querySelectorAll('[data-x]').forEach(function(i){var v=getP(obj,i.dataset.x);if(i.type==='checkbox')i.checked=!!v;else if(v!=null)i.value=v})}

/* ---------- médias ---------- */
var MD={files:null};
A2.media=function(){if(!MD.files){J('GET','/api/admin/media').then(function(r){MD.files=r.ok?r.j.files:[];if(U.tab==='media')redraw()});return '<div class="card"><p class="mt">Chargement…</p></div>'}
  return '<div class="card"><div class="row between"><h2>Médias ('+MD.files.length+')</h2><label class="btn lime sm" style="cursor:pointer">+ Ajouter des images<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple data-xup="media" hidden></label></div><p class="mt sm">JPG, PNG, WebP ou GIF, 3 Mo maximum. Copiez l’adresse pour l’utiliser dans les pages, produits, logo…</p>'+
  (MD.files.length?'<div class="mgrid">'+MD.files.map(function(f){return '<div class="mi"><img src="'+e(f.url)+'" alt=""><div class="sm mt" style="word-break:break-all">'+e(f.url)+'</div><div class="row"><button class="btn ghost sm" data-a="x-mcopy" data-id="'+e(f.url)+'">Copier</button><button class="btn bad sm" data-a="x-mdel" data-id="'+e(f.url.split('/').pop())+'">Supprimer</button></div></div>'}).join('')+'</div>':'<p class="mt">Aucune image.</p>')+'</div>'};

/* ---------- apparence & réglages (options du site) ---------- */
var LK={d:null,tab:'id',loading:false};
function loadSite(){if(LK.d||LK.loading)return;LK.loading=true;J('GET','/api/admin/site').then(function(r){LK.d=r.j;LK.loading=false;if(U.tab==='look'||U.tab==='set')redraw()})}
function tin(path,label,v,tag){var mk=function(l,dir){return tag==='T'?'<textarea '+dir+' data-lk="'+path+'.'+l+'" maxlength="400"></textarea>':'<input '+dir+' data-lk="'+path+'.'+l+'" maxlength="140">'};return '<div class="fld"><label>'+e(label)+'</label><div class="pb2"><div><span class="sm mt">Français</span>'+mk('fr','')+'</div><div><span class="sm mt">عربي / derja</span>'+mk('ar','dir="rtl"')+'</div></div></div>'}
function sin(path,label,ph,dir){return '<div class="fld"><label>'+e(label)+'</label><input data-lk="'+path+'" '+(dir?'dir="ltr" ':'')+'maxlength="300"'+(ph?' placeholder="'+e(ph)+'"':'')+'></div>'}
function listEd(path,title,max,fields){var arr=getP(LK.d,path)||[];
  return '<h4 style="margin:12px 0 4px">'+e(title)+'</h4>'+arr.map(function(it,i){return '<div class="card" style="background:#faf8f3"><div class="row between"><b>#'+(i+1)+'</b><button type="button" class="btn bad sm" data-a="x-ldel" data-path="'+path+'" data-id="'+i+'">Retirer</button></div>'+fields.map(function(f){return f[0]==='t'?tin(path+'.'+i+'.'+f[1],f[2]):f[0]==='T'?tin(path+'.'+i+'.'+f[1],f[2],'',  'T'):sin(path+'.'+i+'.'+f[1],f[2],f[3],1)}).join('')+'</div>'}).join('')+(arr.length<max?'<button type="button" class="btn ghost sm" data-a="x-ladd" data-path="'+path+'">+ Ajouter</button>':'')}
var NEWITEM={menu:{label:{fr:'',ar:''},href:''},'footer.links':{label:{fr:'',ar:''},href:''},widgets:{title:{fr:'',ar:''},text:{fr:'',ar:''}}};
A2.look=function(){loadSite();if(!LK.d)return '<div class="card"><p class="mt">Chargement…</p></div>';
  var tabs=[['id','Identité'],['col','Couleurs'],['menu','Menu'],['foot','Pied de page et widgets']];
  var h='<div class="tabs" style="margin-top:0">'+tabs.map(function(t){return '<button class="chip" data-a="x-ltab" data-id="'+t[0]+'" aria-pressed="'+(LK.tab===t[0])+'">'+t[1]+'</button>'}).join('')+'</div><div class="card">';
  if(LK.tab==='id')h+='<h2>Identité du site</h2><p class="mt sm">Le logo remplace celui de l’en-tête sur tout le site. Laissez vide pour garder le logo Rasha.</p>'+imgField('Logo (fond clair)','logo','Format conseillé : SVG ou PNG transparent, environ 4:1.')+imgField('Logo clair (pied de page, fond noir)','logoLight','')+imgField('Icône du site (favicon)','favicon','Carré, 64 × 64 px ou plus.')+'<div class="row" style="margin-top:10px">'+(LK.d.logo?'<img src="'+e(LK.d.logo)+'" alt="" style="height:50px;background:#fff;padding:6px;border-radius:12px;border:1px solid var(--line)">':'')+(LK.d.favicon?'<img src="'+e(LK.d.favicon)+'" alt="" style="height:40px;width:40px;border-radius:10px;border:1px solid var(--line)">':'')+'</div>';
  if(LK.tab==='col')h+='<h2>Couleurs</h2><p class="mt sm">Ces couleurs s’appliquent aux boutons, cartes et fonds de tout le site.</p><div class="cgrid">'+COLN.map(function(c){return '<label class="cw"><input type="color" data-lk="colors.'+c[0]+'"><span><b>'+c[1]+'</b><br><span class="sm mt" id="cv-'+c[0]+'">'+e(LK.d.colors[c[0]])+'</span></span></label>'}).join('')+'</div><div class="row" style="margin-top:12px"><button type="button" class="btn ghost sm" data-a="x-lreset">Rétablir les couleurs Rasha</button></div><div class="row" style="margin-top:14px">'+COLN.slice(0,5).map(function(c){return '<span class="swatch" id="sw-'+c[0]+'" style="background:'+LK.d.colors[c[0]]+'"></span>'}).join('')+'<span class="pill-prev" id="sw-btn" style="background:'+LK.d.colors.lime+';color:'+LK.d.colors.ink+'">Bouton</span></div>';
  if(LK.tab==='menu')h+='<h2>Menu</h2><p class="mt sm">Ces liens s’ajoutent au menu du site, avant « Rejoindre Rasha ». Maximum 8.</p>'+listEd('menu','Liens du menu',8,[['t','label','Texte'],['u','href','Adresse (ex. /p/?s=a-propos)','/p/?s=a-propos']]);
  if(LK.tab==='foot')h+='<h2>Pied de page et widgets</h2>'+tin('footer.text','Texte de présentation','', 'T')+sin('footer.copyright','Copyright','© Rasha-store 2027')+listEd('footer.links','Liens du pied de page',8,[['t','label','Texte'],['u','href','Adresse','/p/?s=conditions']])+'<h4 style="margin:12px 0 4px">Réseaux sociaux</h4><div class="pb2">'+sin('footer.social.instagram','Instagram (adresse)','https://instagram.com/…',1)+sin('footer.social.facebook','Facebook (adresse)','https://facebook.com/…',1)+sin('footer.social.tiktok','TikTok (adresse)','https://tiktok.com/@…',1)+sin('footer.social.whatsapp','WhatsApp (numéro, chiffres)','21612345678',1)+'</div>'+listEd('widgets','Widgets (blocs de texte du pied de page)',4,[['t','title','Titre'],['T','text','Texte']]);
  return h+'<div class="row" style="margin-top:14px"><button class="btn lime" data-a="x-lsave">Enregistrer</button><a class="btn ghost" href="/" target="_blank">Voir le site</a></div></div>'};
A2.set=function(){loadSite();if(!LK.d)return '<div class="card"><p class="mt">Chargement…</p></div>';
  return '<div class="card"><h2>Réglages généraux</h2>'+sin('name','Nom du site','Rasha')+tin('tagline','Slogan','')+'<div class="pb2">'+sin('contact.phone','Téléphone de contact','',1)+sin('contact.email','E-mail de contact','',1)+'</div>'+sin('contact.address','Adresse','')+'<p class="sm mt">Le contact s’affiche dans le pied de page.</p><div class="row" style="margin-top:10px"><button class="btn lime" data-a="x-lsave">Enregistrer</button></div></div>'+
  '<div class="card"><h2>Profil administrateur</h2><form id="pwf" autocomplete="off"><div class="pb2"><div class="fld"><label>Nouvel e-mail (facultatif)</label><input name="em" type="email" dir="ltr" autocomplete="off"></div><div class="fld"><label>Nouveau mot de passe (facultatif)</label><input name="pw" type="password" dir="ltr" autocomplete="new-password"><span class="sm mt">12 caractères minimum, lettres et chiffres.</span></div></div><div class="fld"><label>Mot de passe actuel (obligatoire)</label><input name="cur" type="password" dir="ltr" autocomplete="current-password" required></div><button class="btn">Mettre à jour mon profil</button></form></div>'+
  '<div class="card"><h2>À savoir</h2><ul class="sm mt" style="margin:0;padding-inline-start:20px"><li>Frais de livraison Rasha : 1,750 DT par colis livré.</li><li>Paiement à la livraison, encaissé par le livreur.</li><li>Un colis par boutique ; les montants sont en millimes.</li><li>Sauvegarde : exportez la base depuis phpMyAdmin (OVH) ou sauvegardez le dossier racha-data.</li></ul></div>'};

/* ---------- événements ---------- */
document.addEventListener('input',function(ev){var t=ev.target;
  if(t.id==='clq'){CL.q=t.value;var p=t.selectionStart;redraw();var n=document.getElementById('clq');n.focus();n.setSelectionRange(p,p);return}
  if(t.id==='prq'){PR.q=t.value;var p2=t.selectionStart;redraw();var n2=document.getElementById('prq');n2.focus();n2.setSelectionRange(p2,p2);return}
  if(t.dataset&&t.dataset.lk&&LK.d){var v=t.type==='color'?t.value:t.value;setP(LK.d,t.dataset.lk,v);
    if(t.type==='color'){var k=t.dataset.lk.split('.')[1],a=document.getElementById('cv-'+k);if(a)a.textContent=v;var s=document.getElementById('sw-'+k);if(s)s.style.background=v;var b=document.getElementById('sw-btn');if(b){b.style.background=LK.d.colors.lime;b.style.color=LK.d.colors.ink}}return}
  if(t.dataset&&t.dataset.x!==undefined&&PR.cur&&U.tab==='prod'){var x=t.dataset.x;PR.cur[x]=t.type==='number'?(t.value===''?'':+t.value):t.value;return}
  if(t.dataset&&t.dataset.x!==undefined&&LK.d&&(U.tab==='look')){setP(LK.d,t.dataset.x,t.value)}});
document.addEventListener('change',async function(ev){var t=ev.target;
  if(t.id==='prs'){PR.shop=t.value;redraw();return}
  if(t.dataset&&t.dataset.pq){var r=await J('PUT','/api/admin/product',{id:t.dataset.pq,pub:t.checked});T(r.ok?'Enregistré':'Erreur');await refresh();return}
  if(t.dataset&&t.dataset.x==='pub'&&PR.cur){PR.cur.pub=t.checked;return}
  if(t.dataset&&t.dataset.x!==undefined&&PR.cur&&U.tab==='prod'&&t.tagName==='SELECT'){PR.cur[t.dataset.x]=t.value;return}
  if(t.dataset&&t.dataset.xup){var path=t.dataset.xup;
    if(path==='media'){for(var i=0;i<t.files.length;i++)await upload(t.files[i]);MD.files=null;redraw();T('Images envoyées');return}
    var f=t.files[0];if(!f)return;var url=await upload(f);if(!url)return;
    if(path==='newimg'){PR.cur.imgs=(PR.cur.imgs||[]).concat([url]).slice(0,4);redraw()}else{setP(LK.d,path,url);MD.files=null;redraw()}}});
document.addEventListener('submit',async function(ev){var f=ev.target;
  if(f.id==='pnew'){ev.preventDefault();ev.stopImmediatePropagation();var r=await J('POST','/api/admin/product',{shop:f.shop.value,name:f.name.value,price:Math.round(parseFloat(f.price.value||0)*1000),stock:parseInt(f.stock.value||0,10)});if(!r.ok){T('Erreur');return}
    await refresh();PR.adding=false;var p=O.products.find(function(x){return x.id===r.j.id});PR.cur=clone(p);PR.cur.priceDT=(p.price/1000);redraw();return}
  if(f.id==='pwf'){ev.preventDefault();ev.stopImmediatePropagation();var r2=await J('POST','/api/admin/profile',{current:f.cur.value,em:f.em.value,pw:f.pw.value});T(r2.ok?'Profil mis à jour':(r2.status===401?'Mot de passe actuel incorrect':(r2.j&&r2.j.error==='weak'?'Nouveau mot de passe trop faible':'Erreur')));if(r2.ok)f.reset()}},true);
document.addEventListener('click',async function(ev){var b=ev.target.closest&&ev.target.closest('[data-a^=x-]');if(!b)return;var a=b.dataset.a,id=b.dataset.id;
  if(a==='x-mpclose')closeMedia();
  else if(a==='x-mppick'){var u=b.dataset.url,cb=MP.cb;closeMedia();if(cb)cb(u)}
  else if(a==='x-media'){var path=id;openMedia(function(u){if(path==='newimg'){PR.cur.imgs=(PR.cur.imgs||[]).concat([u]).slice(0,4)}else setP(LK.d,path,u);redraw()})}
  else if(a==='x-clidel'){if(!confirm('Supprimer ce compte client ?'))return;var r=await J('DELETE','/api/admin/client?id='+id);T(r.ok?'Supprimé':'Erreur');CL.list=null;redraw()}
  else if(a==='x-padd'){PR.adding=!PR.adding;redraw()}
  else if(a==='x-pedit'){var p=O.products.find(function(x){return x.id===id});PR.cur=clone(p);PR.cur.priceDT=(p.price||0)/1000;redraw()}
  else if(a==='x-pback'){PR.cur=null;redraw()}
  else if(a==='x-pdel'){if(!confirm('Supprimer ce produit définitivement ?'))return;var r3=await J('DELETE','/api/admin/product?id='+encodeURIComponent(id));T(r3.ok?'Supprimé':'Erreur');await refresh();redraw()}
  else if(a==='x-pimgdel'){PR.cur.imgs.splice(+id,1);redraw()}
  else if(a==='x-psave'){var c=PR.cur;var r4=await J('PUT','/api/admin/product',{id:c.id,name:c.name,desc:c.desc,cat:c.cat,ml:+c.ml||50,price:Math.round((parseFloat(c.priceDT)||0)*1000),stock:parseInt(c.stock||0,10),pub:!!c.pub,imgs:c.imgs||[]});T(r4.ok?'Produit enregistré':'Erreur');if(r4.ok)await refresh()}
  else if(a==='x-mcopy'){try{await navigator.clipboard.writeText(location.origin+id);T('Adresse copiée')}catch(x){T(id)}}
  else if(a==='x-mdel'){if(!confirm('Supprimer cette image ?'))return;await J('DELETE','/api/admin/media?f='+encodeURIComponent(id));MD.files=null;redraw()}
  else if(a==='x-ltab'){LK.tab=id;redraw()}
  else if(a==='x-lreset'){LK.d.colors=clone(DEF);redraw()}
  else if(a==='x-ladd'){var arr=getP(LK.d,b.dataset.path);arr.push(clone(NEWITEM[b.dataset.path]));redraw()}
  else if(a==='x-ldel'){getP(LK.d,b.dataset.path).splice(+id,1);redraw()}
  else if(a==='x-lsave'){var r5=await J('PUT','/api/admin/site',LK.d);if(r5.ok){try{sessionStorage.removeItem('rasha-site-opts')}catch(x){}var g2=await J('GET','/api/admin/site');LK.d=g2.j;T('Enregistré : visible sur le site')}else T('Erreur')}
  else if(a==='x-menu'){document.body.classList.toggle('side-open')}
},true);
/* remplit les champs après chaque rendu */
function fill(){var app=document.getElementById('app');if(!app)return;
  if(U.tab==='prod'&&PR.cur){var p=PR.cur;app.querySelectorAll('[data-x]').forEach(function(i){var v=getP(p,i.dataset.x);if(i.type==='checkbox')i.checked=!!v;else if(v!=null&&i.tagName!=='SELECT')i.value=v})}
  if((U.tab==='look'||U.tab==='set')&&LK.d){app.querySelectorAll('[data-lk]').forEach(function(i){var v=getP(LK.d,i.dataset.lk);if(v!=null)i.value=v});app.querySelectorAll('[data-x]').forEach(function(i){var v=getP(LK.d,i.dataset.x);if(v!=null)i.value=v})}}
A2.fill=fill;
A2.reset=function(){PR.cur=null;PR.adding=false;CL.list=null;MD.files=null;LK.d=null;LK.loading=false;LK.tab='id'};
})();
