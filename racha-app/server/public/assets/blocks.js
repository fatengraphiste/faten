/* Rasha : rendu des blocs de page (partagé par /p/ et l'aperçu de l'admin).
   Aucun HTML venant des données n'est injecté : tout passe par textContent / setAttribute. */
(function(){
var COL={lime:'#D9E021',lilas:'#CFB4D5',creme:'#F5EDA2',menthe:'#B2DCC4',corail:'#F49090',ivoire:'#FFF6EC',noir:'#151515',blanc:'#FFFFFF'};
function el(tag,attrs,kids){var e=document.createElement(tag);for(var k in (attrs||{})){if(k==='text')e.textContent=attrs[k];else if(k==='style')e.style.cssText=attrs[k];else e.setAttribute(k,attrs[k])}(kids||[]).forEach(function(c){if(c)e.appendChild(c)});return e}
function tx(v,lang){if(!v)return'';return (lang==='ar'&&v.ar)?v.ar:(v.fr||v.ar||'')}
function safeUrl(u){return /^(https?:\/\/|\/|#|\.\.?\/)/.test(u||'')?u:'#'}
function fg(bg){return bg==='noir'?'#fff':'#151515'}
function money(m){return (m/1000).toFixed(3).replace('.',',')+' DT'}
function render(blocks,lang,products,root){
  root.textContent='';root.setAttribute('dir',lang==='ar'?'rtl':'ltr');
  (blocks||[]).forEach(function(b){
    var n=null;
    if(b.type==='hero'){
      n=el('section',{'class':'b-hero',style:'background:'+COL[b.bg||'creme']+';color:'+fg(b.bg)},[
        el('h1',{text:tx(b.title,lang)}),b.sub&&tx(b.sub,lang)?el('p',{text:tx(b.sub,lang)}):null,
        tx(b.cta,lang)&&b.href?el('a',{'class':'b-btn',href:safeUrl(b.href),text:tx(b.cta,lang)}):null])}
    else if(b.type==='titre'){n=el('h'+(1+(+b.size||1)),{'class':'b-h',text:tx(b.text,lang)})}
    else if(b.type==='texte'){n=el('div',{'class':'b-t'},tx(b.text,lang).split(/\n{2,}/).map(function(p){return el('p',{text:p})}))}
    else if(b.type==='image'){if(b.src)n=el('img',{'class':'b-img',src:safeUrl(b.src),alt:tx(b.alt,lang),loading:'lazy'})}
    else if(b.type==='bouton'){n=el('p',{'class':'b-c'},[el('a',{'class':'b-btn',style:'background:'+COL[b.bg||'lime']+';color:'+fg(b.bg),href:safeUrl(b.href),text:tx(b.label,lang)||'OK'})])}
    else if(b.type==='cartes'){n=el('section',{'class':'b-cards'},(b.items||[]).map(function(i){return el('article',{style:'background:'+COL[i.bg||'menthe']+';color:'+fg(i.bg)},[el('h3',{text:tx(i.title,lang)}),el('p',{text:tx(i.text,lang)})])}))}
    else if(b.type==='produits'){
      var list=(products||[]).slice(0,+b.count||4);
      n=el('section',{'class':'b-prod'},[tx(b.title,lang)?el('h2',{'class':'b-h',text:tx(b.title,lang)}):null,
        el('div',{'class':'b-grid'},list.length?list.map(function(p){return el('a',{href:'/boutique/#/produit/'+encodeURIComponent(p.id),'class':'b-p'},[
          p.img?el('img',{src:p.img,alt:p.name,loading:'lazy'}):el('div',{'class':'b-ph'}),el('b',{text:p.name}),el('span',{text:p.shop+' · '+money(p.price)})])}):[el('p',{'class':'b-muted',text:lang==='ar'?'قريبا':'Bientôt disponible'})])])}
    else if(b.type==='mascotte'){
      n=el('div',{'class':'b-mas'},[el('img',{src:'/assets/mascotte-'+(b.color||'citron')+'-'+(b.pose||'ouverts')+'.svg',alt:'',width:'110',height:'110'}),
        tx(b.text,lang)?el('p',{'class':'b-bub',style:'background:'+COL[({citron:'lime'})[b.color]||b.color||'lime'],text:tx(b.text,lang)}):null])}
    else if(b.type==='espace'){n=el('div',{style:'height:'+(+b.h||40)+'px','aria-hidden':'true'})}
    if(n)root.appendChild(n)})}
window.RashaBlocks={render:render,COL:COL};
})();
