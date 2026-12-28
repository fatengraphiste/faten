/* Rasha : réglages du site (logo, couleurs, icône, menu, pied de page, widgets) définis dans l'administration. */
(function(){
var KEY='rasha-site-opts',O=null;
function lang(){var l=null;try{l=localStorage.getItem('racha-shop-lang')||localStorage.getItem('rasha-lang')}catch(e){}return l==='tn'?'ar':'fr'}
function tx(o){return o?(o[lang()]||o.fr||''):''}
function el(tag,attrs,kids){var n=document.createElement(tag);for(var k in attrs||{}){if(k==='text')n.textContent=attrs[k];else n.setAttribute(k,attrs[k])}(kids||[]).forEach(function(c){if(c)n.appendChild(c)});return n}
function safe(u){return /^(https?:\/\/|\/|#|\.\.?\/)/.test(u||'')?u:'#'}
function applyTheme(){
  var c=O.colors||{},r=document.documentElement.style;
  var map={lime:['--lime'],mint:['--mint','--menthe'],lilac:['--lilac','--lilas'],cream:['--cream','--creme'],coral:['--coral','--corail'],ink:['--ink'],bg:['--bg']};
  for(var k in map)if(c[k])map[k].forEach(function(v){r.setProperty(v,c[k])});
  if(O.favicon){var l=document.querySelector('link[rel~=icon]');if(!l){l=document.createElement('link');l.rel='icon';document.head.appendChild(l)}l.href=O.favicon}
  if(O.name&&O.name!=='Rasha'){var t=document.title;if(/Rasha/.test(t))document.title=t.replace(/Rasha/g,O.name)}
}
function applyLogo(){
  if(!O.logo)return;
  document.querySelectorAll('header .logo, header.top>a:first-child').forEach(function(a){
    if(a.dataset.siteLogo)return;a.dataset.siteLogo='1';
    var big=window.innerWidth>=960,old=a._o||(a._o=a.innerHTML),im=el('img',{src:O.logo,alt:O.name||'Rasha',style:'height:'+(big?55:36)+'px;width:auto;display:block'});im.onerror=function(){a.innerHTML=old};a.textContent='';a.appendChild(im)});
  document.querySelectorAll('footer img.fl').forEach(function(i){var s=O.logoLight||O.logo;if(s)i.src=s})
}
function applyMenu(){
  if(!(O.menu&&O.menu.length))return;
  [['#mnav','a','l'],['.top .links','a','l']].forEach(function(p){
    var nav=document.querySelector(p[0]);if(!nav||nav.querySelector('[data-site-item]'))return;
    var join=nav.querySelector('.join');
    O.menu.forEach(function(m){var a=el('a',{href:safe(m.href),'class':'l','data-site-item':'1',text:tx(m.label)});if(join)nav.insertBefore(a,join);else nav.appendChild(a)})})
}
function foot(){
  var f=O.footer||{},w=O.widgets||[],c=O.contact||{};
  var any=tx(f.text)||(f.links||[]).length||w.length||c.phone||c.email||c.address||Object.keys(f.social||{}).some(function(k){return f.social[k]});
  var old=document.getElementById('site-foot');if(old)old.remove();
  if(!any&&!f.copyright)return;
  var box=el('div',{id:'site-foot','class':'site-foot'});
  var cols=el('div',{'class':'sf-cols'});
  if(tx(f.text))cols.appendChild(el('div',{'class':'sf-c'},[el('p',{text:tx(f.text)})]));
  w.forEach(function(x){cols.appendChild(el('div',{'class':'sf-c'},[tx(x.title)?el('b',{text:tx(x.title)}):null,tx(x.text)?el('p',{text:tx(x.text)}):null]))});
  if((f.links||[]).length)cols.appendChild(el('div',{'class':'sf-c'},f.links.map(function(l){return el('a',{href:safe(l.href),text:tx(l.label)})})));
  var ct=[];if(c.phone)ct.push(el('a',{href:'tel:'+c.phone.replace(/[^\d+]/g,''),text:c.phone}));if(c.email)ct.push(el('a',{href:'mailto:'+c.email,text:c.email}));if(c.address)ct.push(el('span',{text:c.address}));
  var s=f.social||{},so=[];[['instagram','Instagram'],['facebook','Facebook'],['tiktok','TikTok']].forEach(function(k){if(s[k[0]])so.push(el('a',{href:safe(s[k[0]]),target:'_blank',rel:'noopener',text:k[1]}))});if(s.whatsapp)so.push(el('a',{href:'https://wa.me/'+s.whatsapp,target:'_blank',rel:'noopener',text:'WhatsApp'}));
  if(ct.length||so.length)cols.appendChild(el('div',{'class':'sf-c'},ct.concat(so)));
  if(cols.children.length)box.appendChild(cols);
  if(f.copyright)box.appendChild(el('p',{'class':'sf-copy',text:f.copyright}));
  var host=document.querySelector('footer');if(host)host.appendChild(box)
}
function wabtn(){var old=document.getElementById('wa-fab');if(old)old.remove();var n=String(((O.footer||{}).social||{}).whatsapp||'').replace(/\D/g,'');if(n.length<8)return;
  var a=el('a',{id:'wa-fab','class':'wa-fab',href:'https://wa.me/'+n+'?text='+encodeURIComponent((O.name||'Rasha')+' : bonjour, j\u2019ai une question.'),target:'_blank',rel:'noopener','aria-label':'WhatsApp'});
  a.innerHTML='<svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><path fill="#fff" d="M16 3C8.8 3 3 8.8 3 16c0 2.3.6 4.5 1.7 6.4L3 29l6.8-1.8A13 13 0 0016 29c7.2 0 13-5.8 13-13S23.2 3 16 3zm0 23.7c-2 0-3.9-.6-5.5-1.6l-.4-.2-4 1.1 1.1-3.9-.3-.4A10.700 10.700 0 1126.700 16 10.700 10.700 0 0116 26.700zm5.900-8c-.3-.2-1.900-.9-2.200-1s-.5-.2-.7.200-.8 1-1 1.200-.4.2-.7.1a8.700 8.700 0 01-4.300-3.800c-.3-.6.3-.5.900-1.700.1-.2 0-.4 0-.5l-1-2.300c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.6.100-.9.400s-1.200 1.200-1.200 2.800 1.200 3.300 1.400 3.500 2.300 3.500 5.600 4.900c2 .9 2.800.9 3.800.8.600-.1 1.900-.8 2.200-1.500s.3-1.400.2-1.500-.3-.2-.6-.4z"/></svg>';
  document.body.appendChild(a)}
function css(){if(document.getElementById('sitecss'))return;var s=document.createElement('style');s.id='sitecss';s.textContent=
 '.wa-fab{position:fixed;right:14px;bottom:92px;width:52px;height:52px;border-radius:50%;background:#25D366;display:grid;place-items:center;box-shadow:0 4px 14px rgba(0,0,0,.25);z-index:40}@media(min-width:900px){.wa-fab{bottom:22px;right:22px}}'+
 '.site-foot{width:100%;max-width:1440px;margin:18px auto 0;padding:0 var(--pad,16px);box-sizing:border-box;color:inherit;text-align:start}.sf-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;padding:18px 0;border-top:1px solid rgba(255,255,255,.2)}.sf-c{display:flex;flex-direction:column;gap:6px;font-size:15px}.sf-c p{margin:0;opacity:.9}.sf-c a{color:inherit;opacity:.9;text-decoration:underline;text-underline-offset:3px}.sf-copy{margin:8px 0 0;font-size:13px;opacity:.7;text-align:center}';
 document.head.appendChild(s)}
function all(){if(!O)return;css();applyTheme();applyLogo();applyMenu();foot();wabtn()}
try{O=JSON.parse(sessionStorage.getItem(KEY)||'null')}catch(e){}
function boot(){all();
  new MutationObserver(function(){if(O&&!document.querySelector('[data-site-item]')&&O.menu&&O.menu.length)applyMenu()}).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('[data-lang]'))setTimeout(function(){if(O){var m=document.querySelectorAll('[data-site-item]');m.forEach(function(n){n.remove()});applyMenu();foot()}},60)})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
fetch('/api/site',{credentials:'same-origin'}).then(function(r){return r.ok?r.json():null}).then(function(j){if(!j)return;O=j;try{sessionStorage.setItem(KEY,JSON.stringify(j))}catch(e){}document.querySelectorAll('[data-site-item]').forEach(function(n){n.remove()});document.querySelectorAll('[data-site-logo]').forEach(function(n){n.removeAttribute('data-site-logo')});all()}).catch(function(){});
window.RashaSite={get:function(){return O}};
})();
