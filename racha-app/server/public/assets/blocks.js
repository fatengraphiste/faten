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
    else if(b.type==='colonnes'){
      var txt=el('div',{'class':'b-col-t'},[el('h2',{'class':'b-h',text:tx(b.title,lang)}),el('div',{'class':'b-t'},tx(b.text,lang).split(/\n{2,}/).map(function(p){return el('p',{text:p})})),
        tx(b.cta,lang)&&b.href?el('a',{'class':'b-btn',href:safeUrl(b.href),text:tx(b.cta,lang)}):null]);
      var im=b.src?el('img',{'class':'b-img',src:safeUrl(b.src),alt:'',loading:'lazy'}):null;
      n=el('section',{'class':'b-cols'+(b.side==='right'?' rev':''),style:'background:'+COL[b.bg||'ivoire']+';color:'+fg(b.bg)},[im,txt])}
    else if(b.type==='banniere'){
      n=el('section',{'class':'b-ban',style:b.src?'background-image:linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)),url("'+safeUrl(b.src).replace(/["\\()]/g,'')+'")':'background:#151515'},[
        el('h2',{text:tx(b.title,lang)}),tx(b.sub,lang)?el('p',{text:tx(b.sub,lang)}):null,tx(b.cta,lang)&&b.href?el('a',{'class':'b-btn',style:'background:#D9E021;color:#151515',href:safeUrl(b.href),text:tx(b.cta,lang)}):null])}
    else if(b.type==='citation'){
      n=el('blockquote',{'class':'b-quote',style:'background:'+COL[b.bg||'lilas']+';color:'+fg(b.bg)},[el('p',{text:'« '+tx(b.text,lang)+' »'}),tx(b.author,lang)?el('cite',{text:'— '+tx(b.author,lang)}):null])}
    else if(b.type==='faq'){
      n=el('section',{'class':'b-faq'},(b.items||[]).map(function(i){return el('details',{},[el('summary',{text:tx(i.title,lang)}),el('p',{text:tx(i.text,lang)})])}))}
    else if(b.type==='chiffres'){
      n=el('section',{'class':'b-nums'},(b.items||[]).map(function(i){return el('div',{style:'background:'+COL[i.bg||'creme']+';color:'+fg(i.bg)},[el('b',{text:tx(i.title,lang)}),el('span',{text:tx(i.text,lang)})])}))}
    else if(b.type==='galerie'){
      n=el('section',{'class':'b-gal'},(b.items||[]).filter(function(i){return i.src}).map(function(i){return el('img',{src:safeUrl(i.src),alt:tx(i.alt,lang),loading:'lazy'})}))}
    else if(b.type==='liste'){
      n=el('section',{'class':'b-list'},[tx(b.title,lang)?el('h2',{'class':'b-h',text:tx(b.title,lang)}):null,el('ul',{},(b.items||[]).map(function(i){return el('li',{text:tx(i.text,lang)})}))])}
    else if(b.type==='contact'){
      var ph=(b.phone||'').replace(/[^\d+]/g,''),wa=(b.whatsapp||'').replace(/\D/g,''),em=/^[\w.+-]+@[\w.-]+\.\w{2,}$/.test(b.email||'')?b.email:'';
      n=el('section',{'class':'b-contact'},[tx(b.title,lang)?el('h2',{'class':'b-h',text:tx(b.title,lang)}):null,el('p',{'class':'b-c'},[
        ph?el('a',{'class':'b-btn',href:'tel:'+ph,text:'📞 '+ph}):null,wa?el('a',{'class':'b-btn',style:'background:#B2DCC4;color:#151515',href:'https://wa.me/'+wa,text:'WhatsApp'}):null,em?el('a',{'class':'b-btn',style:'background:#CFB4D5;color:#151515',href:'mailto:'+em,text:em}):null])])}
    else if(b.type==='separateur'){n=el('hr',{'class':'b-hr'})}
    else if(b.type==='espace'){n=el('div',{style:'height:'+(+b.h||40)+'px','aria-hidden':'true'})}
    if(n)root.appendChild(n)})}
window.RashaBlocks={render:render,COL:COL};
})();
