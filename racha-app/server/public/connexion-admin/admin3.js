/* Rasha admin : promotions (codes promo) et avis clients. */
(function(){
var A2=window.A2;
function e(s){return esc(s)}
function mny(m){return (m/1000).toFixed(3).replace('.',',')+' DT'}
function redraw(){var s=window.scrollY;document.getElementById('app').innerHTML=view();window.scrollTo(0,s)}
var ST={adding:false};

A2.promo=function(){if(!O)return NODATA;var l=O.promos||[];
  var shop=function(id){return id?((O.shops.find(function(x){return x.id===id})||{}).name||id):'Toutes les marques'};
  var add=ST.adding?'<form id="pmf" class="card" style="background:#faf8f3"><h3>Nouveau code promo</h3><div class="pb2">'+
   '<div class="fld"><label>Code (lettres et chiffres)</label><input name="code" maxlength="20" pattern="[A-Za-z0-9]{3,20}" required dir="ltr" style="text-transform:uppercase"></div>'+
   '<div class="fld"><label>Type de remise</label><select name="kind"><option value="pct">Pourcentage (%)</option><option value="fix">Montant fixe (DT)</option></select></div>'+
   '<div class="fld"><label>Valeur (% ou DT)</label><input name="val" type="number" min="1" step="0.001" required></div>'+
   '<div class="fld"><label>Achat minimum (DT, facultatif)</label><input name="min" type="number" min="0" step="0.001"></div>'+
   '<div class="fld"><label>Nombre d’utilisations max (0 = illimité)</label><input name="max" type="number" min="0" value="0"></div>'+
   '<div class="fld"><label>Valable jusqu’au (facultatif)</label><input name="exp" type="date"></div>'+
   '<div class="fld"><label>Marque concernée</label><select name="shop"><option value="">Toutes les marques</option>'+O.shops.map(function(s){return '<option value="'+e(s.id)+'">'+e(s.name)+'</option>'}).join('')+'</select></div>'+
   '</div><p class="sm mt">La remise est prélevée sur le montant des parfums de la marque concernée (la livraison n’est jamais remisée). Un même numéro de téléphone ne peut utiliser un code qu’une fois.</p><div class="row" style="margin-top:8px"><button class="btn lime" data-a="y-psave">Créer le code</button><button type="button" class="btn ghost" data-a="y-padd">Annuler</button></div></form>':'';
  return '<div class="card"><div class="row between" style="flex-wrap:wrap"><h2>Promotions ('+l.length+')</h2><button class="btn lime sm" data-a="y-padd">+ Nouveau code</button></div>'+add+
   (l.length?'<table><tr><th>Code</th><th>Remise</th><th>Marque</th><th>Minimum</th><th>Utilisé</th><th>Expire</th><th>État</th><th></th></tr>'+l.map(function(p){
     var rem=p.kind==='pct'?p.val+' %':mny(p.val),ex=p.exp?new Date(+p.exp).toLocaleDateString('fr-FR'):'—',dead=p.exp&&p.exp<Date.now();
     return '<tr><td><b dir="ltr">'+e(p.code)+'</b></td><td>'+e(rem)+'</td><td class="sm">'+e(shop(p.shop))+'</td><td>'+(p.min?mny(p.min):'—')+'</td><td>'+(p.used||0)+(p.max?' / '+p.max:'')+'</td><td>'+ex+(dead?' (expiré)':'')+'</td><td>'+(p.on?'<span class="tg ok">Actif</span>':'<span class="tg">Désactivé</span>')+'</td><td class="row"><button class="btn ghost sm" data-a="y-ptog" data-id="'+e(p.code)+'" data-on="'+(p.on?0:1)+'">'+(p.on?'Désactiver':'Activer')+'</button><button class="btn bad sm" data-a="y-pdel" data-id="'+e(p.code)+'">Supprimer</button></td></tr>'}).join('')+'</table>':'<p class="mt">Aucun code promo. Créez-en un pour lancer une offre (bienvenue, Ramadan, fête…).</p>')+'</div>'};

A2.rev=function(){if(!O)return NODATA;var l=O.reviews||[];
  var pn=function(id){return (O.products.find(function(x){return x.id===id})||{}).name||id};
  var avg=l.length?(l.reduce(function(a,x){return a+ +x.rating},0)/l.length).toFixed(1):'—';
  return '<div class="card"><div class="row between"><h2>Avis clients ('+l.length+')</h2><span class="sm">Note moyenne : <b>'+avg+'</b>/5</span></div><p class="sm mt">Seuls les clients dont la commande est livrée peuvent donner un avis (un par produit). Masquez ceux qui ne respectent pas vos règles.</p>'+
   (l.length?'<table><tr><th>Date</th><th>Produit</th><th>Note</th><th>Avis</th><th>État</th><th></th></tr>'+l.map(function(r){return '<tr><td class="sm">'+new Date(+r.created).toLocaleDateString('fr-FR')+'</td><td>'+e(pn(r.pid))+'<br><span class="sm mt">'+e(r.who)+'</span></td><td><span class="stars">'+'★'.repeat(+r.rating)+'☆'.repeat(5-r.rating)+'</span></td><td>'+e(r.txt||'')+'</td><td>'+(r.status==='ok'?'Publié':'Masqué')+'</td><td class="row"><button class="btn ghost sm" data-a="y-rhide" data-id="'+e(r.k)+'" data-st="'+(r.status==='ok'?'hidden':'ok')+'">'+(r.status==='ok'?'Masquer':'Publier')+'</button><button class="btn bad sm" data-a="y-rdel" data-id="'+e(r.k)+'">Supprimer</button></td></tr>'}).join('')+'</table>':'<p class="mt">Pas encore d’avis.</p>')+'</div>'};

document.addEventListener('click',async function(ev){var b=ev.target.closest&&ev.target.closest('[data-a^=y-]');if(!b)return;var a=b.dataset.a,id=b.dataset.id,r;
  if(a==='y-padd'){ST.adding=!ST.adding;redraw();return}
  if(a==='y-psave'){ev.preventDefault();var f=document.getElementById('pmf');if(!f.reportValidity())return;var v=function(n){return f.elements[n].value};
    var kind=v('kind'),val=parseFloat(v('val'))||0;var exp=v('exp')?new Date(v('exp')+'T23:59:59').getTime():0;
    r=await J('POST','/api/admin/promo',{code:v('code'),kind:kind,val:kind==='fix'?Math.round(val*1000):Math.round(val),min:Math.round((parseFloat(v('min'))||0)*1000),max:parseInt(v('max'))||0,exp:exp,shop:v('shop')});
    toast(r.ok?'Code créé':'Données invalides');if(r.ok){ST.adding=false;await refresh();redraw()}return}
  if(a==='y-ptog'){await J('PUT','/api/admin/promo',{code:id,on:b.dataset.on==='1'});await refresh();redraw();return}
  if(a==='y-pdel'){if(!confirm('Supprimer le code '+id+' ?'))return;await J('DELETE','/api/admin/promo?code='+encodeURIComponent(id));await refresh();redraw();return}
  if(a==='y-rhide'){await J('PUT','/api/admin/review',{k:id,status:b.dataset.st});await refresh();redraw();return}
  if(a==='y-rdel'){if(!confirm('Supprimer cet avis ?'))return;await J('DELETE','/api/admin/review?k='+encodeURIComponent(id));await refresh();redraw();return}
});
})();
