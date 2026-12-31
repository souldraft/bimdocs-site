/* bimdocs navigation, written for this site:
   contents drawer that pushes the page down, phone bar, reading pill, shrinking breadcrumb,
   next-chapter card, flip cards for Check yourself, focus mode, quick text size, and early loading of the next page.
   Every movement is transform or opacity, 0.3 s or less, and none of it moves when motion is off. */
(function(){
var d=document,H=d.documentElement,B=d.body,ROOT=H.dataset.root||'';
var BOARD=B.classList.contains('board'),placeP=null;
function $(s,e){return (e||d).querySelector(s)}
function $$(s,e){return [].slice.call((e||d).querySelectorAll(s))}
function el(t,c,h){var x=d.createElement(t);if(c)x.className=c;if(h!=null)x.innerHTML=h;return x}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
function put(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function still(){return H.classList.contains('mo-off')}
function toast(m){if(window.bdToast)window.bdToast(m)}
function editable(t){return t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))}
var ICO={
  home:'<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 9.8V20h13V9.8"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  side:'<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16"/><path d="m15.5 10-2 2 2 2"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  board:'<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
  up:'<path d="m6 15 6-6 6 6"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  start:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  learn:'<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
  map:'<path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  bim:'<path d="M12 3 3.5 7.5 12 12l8.5-4.5z"/><path d="M3.5 12 12 16.5 20.5 12M3.5 16.5 12 21l8.5-4.5"/>',
  openbim:'<path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
  lookup:'<circle cx="10.5" cy="10.5" r="6"/><path d="m20 20-5-5"/><path d="M8 10.5h5"/>',
  tools:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
  glossary:'<path d="M6 4h12v16H6z"/><path d="M9.5 15 12 8l2.5 7M10.3 13h3.4"/>',
  me:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  dot:'<circle cx="12" cy="12" r="2.5"/>'
};
function svg(n){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICO[n]+'</svg>'}
var PATH=new URL(window.__pvCard?d.baseURI:location.href).pathname.replace(/index\.html$/,'');
function here(u){var a=d.createElement('a');a.href=ROOT+u;return a.pathname.replace(/index\.html$/,'')===PATH}

/* ---------- scroll direction: the phone bar and the breadcrumb pill step aside while you read down ---------- */
var lastY=scrollY,sdT=0;
addEventListener('scroll',function(){if(sdT)return;sdT=requestAnimationFrame(function(){sdT=0;var y=scrollY,end=y+innerHeight>=d.documentElement.scrollHeight-8;
  if(y>lastY+6&&y>140&&!end)H.classList.add('sd');else if(y<lastY-6||y<140||end)H.classList.remove('sd');lastY=y})},{passive:true});

/* ---------- the sidebar: every page of the site as one tree, read from assets/nav.json (scripts/build-nav builds it, with the
   card and page counts), and the site's only search at its top. From 761 px it sits beside every page and can be hidden or
   made wider; on phones and on the map the same tree and search open in the sheet. Open groups and the scroll place are kept
   between pages (bd-sb), the width in bd-sbw and hidden or shown in bd-lib; the head script applies the last two before paint. ---------- */
var top=$('.top')||$('#top'),dbtn=$('[data-drawer]'),drw=null,veil=null,NAV=null,FLAT=[],CUR=null,ON={},navQ=[];
var U=window.bdU||function(u){return u};
var BASE=new URL(ROOT||'./',window.__pvCard?d.baseURI:location.href).pathname,REL=PATH.indexOf(BASE)===0?PATH.slice(BASE.length):null;
function num(n){return Number(n||0).toLocaleString('en-IN')}
function sbS(){try{var s=JSON.parse(get('bd-sb')||'{}');return s&&typeof s==='object'?s:{}}catch(e){return {}}}
var ST=sbS();if(!ST.o||typeof ST.o!=='object'||ST.v!==2){ST.o={};ST.v=2}/* v2: the tree's five groups (Dec 2026); open rows saved for the old tree would open the wrong rows */
function saveS(){put('bd-sb',JSON.stringify(ST))}
function loadNav(cb){if(NAV)return cb();navQ.push(cb);if(navQ.length>1)return;
  fetch(ROOT+'assets/nav.json').then(function(r){return r.json()}).then(function(j){NAV=j.tree||[]}).catch(function(){NAV=[]}).then(function(){
    (function walk(list,pre,trail){list.forEach(function(n,i){var id=pre+i;n.id=id;
      if(n.u!=null){if(!/^learn\/[^\/]+\/[^\/]+\/([^\/]+\/)?$/.test(n.u))FLAT.push({u:n.u,t:n.t,p:trail[trail.length-1]||''});if(CUR===null&&n.u===REL){CUR=id;var a=id.split('.');for(var k=1;k<a.length;k++)ON[a.slice(0,k).join('.')]=1}}
      else walk(n.c,id+'.',trail.concat(n.g||n.s))})})(NAV,'',[]);
    var q=navQ;navQ=[];q.forEach(function(f){f()})})}
function isOpen(n){return ON[n.id]?true:(n.id in ST.o)?!!ST.o[n.id]:!!n.s}
/* a row's number (scripts/build-nav): the same number the site shows for that thing; a top group with mixed pages has none */
function cntHTML(n){if(n.n==null)return '';return '<i class="sb-n">'+num(n.n)+'<span class="vh"> '+esc(n.n===1?n.w.replace(/s$/,''):n.w)+'</span></i>'}
function rowHTML(n){if(n.u!=null){var cur=n.id===CUR;return '<li><a href="'+esc(U(ROOT+n.u))+'"'+(cur?' aria-current="page"':'')+'>'+noH(n)+esc(n.t)+'</a></li>'}
  var op=isOpen(n);return '<li><details class="'+(n.s?'sb-s':'sb-g')+(ON[n.id]?' sb-on':'')+'" data-id="'+n.id+'"'+(op?' open':'')+'><summary><span>'+noH(n)+esc(n.s||n.g)+'</span>'+cntHTML(n)+'</summary>'+(op?kidsHTML(n):'')+'</details></li>'}
function noH(n){return n.k?'<b class="sb-no">'+esc(n.k)+'</b> ':''}
function kidsHTML(n){return '<ul>'+n.c.map(rowHTML).join('')+'</ul>'}
function byId(id){var n={c:NAV};id.split('.').forEach(function(i){n=n.c[+i]});return n}
/* the current page's row, in view inside the panel's own scroll box (the page itself does not move) */
function reveal(sc){var a=$('.sb-t a[aria-current]',sc);if(!a||!a.offsetParent)return;var r=a.getBoundingClientRect(),b=sc.getBoundingClientRect();
  if(r.top<b.top+60||r.bottom>b.bottom-40)sc.scrollTop+=r.top-b.top-sc.clientHeight/3}
/* find: page names from the tree first, then the site's search index (window.bdSearch in site.js), grouped and highlighted */
function words(q){return q.toLowerCase().split(/\s+/).filter(Boolean)}
function hl(t,ws){t=String(t||'');var lo=t.toLowerCase(),R=[];ws.forEach(function(w){if(!w)return;var i=0,f=[],all=[];while((i=lo.indexOf(w,i))>-1){(i===0||!/[a-z0-9]/.test(lo.charAt(i-1))?f:all).push([i,i+w.length]);i+=w.length}R=R.concat(f.length?f:all.slice(0,1))});
  if(!R.length)return esc(t);R.sort(function(a,b){return a[0]-b[0]});var m=[R[0].slice()];R.slice(1).forEach(function(r){var l=m[m.length-1];if(r[0]<=l[1])l[1]=Math.max(l[1],r[1]);else m.push(r.slice())});
  var o='',p=0;m.forEach(function(r){o+=esc(t.slice(p,r[0]))+'<mark>'+esc(t.slice(r[0],r[1]))+'</mark>';p=r[1]});return o+esc(t.slice(p))}
var GRP=[['lesson','Workflow lessons'],['card','Cards'],['series','Series'],['chapter','BIM book'],['lab','openBIM lessons'],['tool','Calculators'],['term','Glossary']];
function hitA(u,k,t,s,ws,here){return '<li><a href="'+esc(here?u:U(ROOT+u))+'"><span class="sb-k">'+esc(k)+'</span><b>'+hl(t,ws)+'</b>'+(s?'<small>'+hl(s,ws)+'</small>':'')+'</a></li>'}
function findHTML(q){var ws=words(q),seen={},out='',n=0;
  var pg=FLAT.filter(function(x){var h=(x.t+' '+x.p).toLowerCase();return ws.every(function(w){return h.indexOf(w)>-1})})
    .map(function(x){var t=x.t.toLowerCase();return [(t.indexOf(ws[0])===0?3:0)+(ws.every(function(w){return t.indexOf(w)>-1})?2:0)-x.u.split('/').length*.01,x]})
    .sort(function(a,b){return b[0]-a[0]}).map(function(a){return a[1]}).filter(function(x){if(seen[x.u])return false;seen[x.u]=1;return true});
  var R=window.bdSearch?window.bdSearch(q):{j:[],h:[]};
  if(R.j.length){n+=R.j.length;out+='<section class="sb-rg"><h3>Go to</h3><ul>'+R.j.map(function(e){if(!e.here)seen[e.u]=1;return hitA(e.u,e.here?'On this page':e.k,e.t,e.here?e.s:e.s||'',ws,e.here)}).join('')+'</ul></section>'}
  if(pg.length){n+=pg.length;out+='<section class="sb-rg"><h3>Pages<i>'+pg.length+'</i></h3><ul>'+pg.slice(0,8).map(function(x){return hitA(x.u,'',x.t,x.p,ws)}).join('')+'</ul></section>'}
  var H2=R.h.filter(function(e){return !seen[e.u]}),done={};
  GRP.forEach(function(g){var L=H2.filter(function(e){return e.y===g[0]});done[g[0]]=1;if(!L.length)return;n+=L.length;
    out+='<section class="sb-rg"><h3>'+g[1]+'<i>'+num(L.length)+'</i></h3><ul>'+L.slice(0,g[0]==='card'?10:6).map(function(e){return hitA(e.u,e.k,e.t,e.s,ws)}).join('')+'</ul></section>'});
  var X=H2.filter(function(e){return !done[e.y]});if(X.length){n+=X.length;out+='<section class="sb-rg"><h3>More<i>'+X.length+'</i></h3><ul>'+X.slice(0,6).map(function(e){return hitA(e.u,e.k,e.t,e.s,ws)}).join('')+'</ul></section>'}
  var all='<a class="sb-all" href="'+esc(U(ROOT+'search/')+'?q='+encodeURIComponent(q.trim()))+'">'+(n?'Every result, with filters, on the Search page':'Search inside the cards on the Search page')+svg('arrow')+'</a>';
  return (n?out:'<p class="sb-none">Nothing has that name. Try fewer or simpler words, or a number like 3.4 or ch 3.</p>')+all}

/* one panel: the find box, the tree and the results; the sidebar has one and the sheet has its own */
function panel(box,sheet){
  box.innerHTML='<div class="sb-f"><span class="sb-fi">'+svg('search')+'</span><input type="search" class="sb-q" placeholder="Find a page or card" aria-label="Find a page or card, or search everything" aria-keyshortcuts="/ Control+K" autocomplete="off" spellcheck="false" enterkeyhint="go"><kbd class="sb-kb" aria-hidden="true">/</kbd></div>'+
    '<div class="sb-sc"><nav class="sb-t" aria-label="All pages"><p class="sb-wait">Loading the pages…</p></nav><div class="sb-r" hidden></div>'+
    /* the sheet in Search mode shows only the find box: this note stands in for the tree until the reader types */
    (sheet?'<div class="sb-e"><p>Search every card, chapter, calculator and glossary term. Type a word, a card number like 3.4, or ch 3 for a chapter.</p><a class="sb-all" href="'+esc(U(ROOT+'search/'))+'">Open the Search page, with filters'+svg('arrow')+'</a></div>':'')+
    '</div><p class="vh" role="status" aria-live="polite"></p>';
  var q=$('.sb-q',box),t=$('.sb-t',box),r=$('.sb-r',box),sc=$('.sb-sc',box),st=$('[role=status]',box),stT=0,sel=-1,P={box:box,q:q,sc:sc};
  function say(){clearTimeout(stT);stT=setTimeout(function(){var n=$$('a:not(.sb-all)',r).length;st.textContent=r.hidden?'':n?n+(n===1?' result shown. Press the down arrow to move to it.':' results shown. Press the down arrow to move through them.'):'Nothing found.'},500)}
  function paint(){loadNav(function(){t.innerHTML='<ul class="sb-top">'+NAV.map(rowHTML).join('')+'</ul>'})}
  P.paint=paint;
  t.addEventListener('toggle',function(e){var dt=e.target;if(!dt.matches||!dt.matches('details[data-id]'))return;var n=byId(dt.dataset.id);
    if(dt.open&&!$(':scope>ul',dt))dt.insertAdjacentHTML('beforeend',kidsHTML(n))},true);
  /* only what the reader opens or closes is kept (a branch opened for the page being read is not) */
  t.addEventListener('click',function(e){var sm=e.target.closest('summary'),dt=sm&&sm.parentNode;if(!dt||!dt.dataset||!dt.dataset.id)return;ST.o[dt.dataset.id]=dt.open?0:1;saveS()});
  function show(v){var on=!!(v&&v.trim());t.hidden=on;r.hidden=!on;sel=-1;
    if(!on){r.innerHTML='';return}loadNav(function(){r.innerHTML=findHTML(v);sc.scrollTop=0;if(window.bdIdx&&!window.bdSearchReady)window.bdIdx(function(){window.bdSearchReady=1;if(q.value===v){r.innerHTML=findHTML(v);fit()}})})}
  /* in the sheet the page below follows the sheet's new height, so a short result list leaves no empty band */
  function fit(){if(sheet&&drw&&!drw.hidden)requestAnimationFrame(function(){H.style.setProperty('--dh',drw.offsetHeight+'px')})}
  q.addEventListener('input',function(){show(q.value);fit();say()});
  q.addEventListener('keydown',function(e){var as=$$('a',r);
    if((e.key==='ArrowDown'||e.key==='ArrowUp')&&!r.hidden&&as.length){e.preventDefault();as[e.key==='ArrowDown'?0:as.length-1].focus()}
    else if(e.key==='Enter'&&!r.hidden&&as.length){e.preventDefault();var a=as[Math.max(0,sel)],h=a.getAttribute('href');if(h.charAt(0)==='#'){location.hash=h;if(sheet)closeD(true)}else location.href=a.href}
    /* Esc: in the sheet's Search mode it closes the sheet (the document handler) and focus goes back to the Search tab;
       elsewhere a first Esc clears what was typed */
    else if(e.key==='Escape'){if(sheet&&drw&&drw.classList.contains('m-search')){q.value='';show('')}else if(q.value){e.stopPropagation();q.value='';show('')}else if(!sheet)q.blur()}});
  r.addEventListener('focusin',function(e){var a=e.target.closest('a');$$('a.sel',r).forEach(function(x){x.classList.remove('sel')});if(a)a.classList.add('sel')});
  r.addEventListener('focusout',function(e){if(!r.contains(e.relatedTarget))$$('a.sel',r).forEach(function(x){x.classList.remove('sel')})});
  r.addEventListener('keydown',function(e){var as=$$('a',r),i=as.indexOf(d.activeElement);if(i<0)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();var j=i+(e.key==='ArrowDown'?1:-1);if(j<0)q.focus();else as[Math.min(j,as.length-1)].focus()}
    else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();q.focus()}
    else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key!==' '){q.focus()}});
  r.addEventListener('click',function(e){var a=e.target.closest('a');if(a&&a.getAttribute('href').charAt(0)==='#'&&sheet)closeD(true)});
  P.find=function(){q.focus({preventScroll:true});q.select()};
  /* the sheet fills the phone screen down to the bottom bar, so no veil is left to tap: a close button sits beside its find box (shown up to 1023 px) */
  if(sheet){var cl=el('button','sb-cl');cl.type='button';cl.textContent='Close';$('.sb-f',box).appendChild(cl);cl.addEventListener('click',function(){closeD()})}
  return P}

var SIDE=null,sideP=null,wide=matchMedia('(min-width:761px)');
function sbSet(off){H.classList.toggle('lib-off',off);put('bd-lib',off?'off':'on');paintTg()}
function paintTg(){var off=H.classList.contains('lib-off');$$('.sb-tg').forEach(function(b){b.setAttribute('aria-expanded',off?'false':'true');b.setAttribute('aria-label',off?'Show the sidebar':'Hide the sidebar');b.title=off?'Show the sidebar':'Hide the sidebar'})}
if(top&&top.matches('header.top')&&!B.classList.contains('mappage')){
  SIDE=el('aside','sb');SIDE.id='sb';SIDE.setAttribute('aria-label','All pages and search');
  SIDE.innerHTML='<div class="sb-in"></div><div class="sb-rz" role="separator" aria-orientation="vertical" aria-label="Sidebar width" tabindex="0" title="Drag to change the width. Double-click to reset."></div>';
  top.parentNode.insertBefore(SIDE,top.nextSibling);
  sideP=panel($('.sb-in',SIDE),false);
  var tin=$('.top-in',top);
  if(tin){var tg=el('button','sb-tg');tg.type='button';tg.setAttribute('aria-controls','sb');tg.innerHTML=svg('side');tin.insertBefore(tg,tin.firstChild);
    tg.addEventListener('click',function(){var off=!H.classList.contains('lib-off');sbSet(off);if(!off){sideP.q.focus({preventScroll:true});reveal(sideP.sc)}});paintTg()}
  /* the scroll place is kept for the next page; the open page is brought into view if it would be out of sight */
  sideP.sc.addEventListener('scroll',function(){if(!sideP.sc.querySelector('.sb-r:not([hidden])')){ST.y=sideP.sc.scrollTop;ST.at=REL}},{passive:true});
  addEventListener('pagehide',saveS);
  SIDE.addEventListener('click',function(e){if(e.target.closest('a'))saveS()});
  loadNav(function(){sideP.paint();loadNav(function(){requestAnimationFrame(function(){if(typeof ST.y==='number')sideP.sc.scrollTop=ST.y;reveal(sideP.sc)})})});
  /* width: drag the edge (or use the arrow keys on it); double-click goes back to the default */
  var rz=$('.sb-rz',SIDE);
  /* on laptops the page keeps at least 720 px beside the sidebar, so a sidebar dragged wide on a big screen does not squeeze list pages on a small one */
  function maxW(){return Math.max(200,Math.min(440,innerWidth-(innerWidth>=1024?720:520)))}
  function setW(w){w=Math.round(Math.max(200,Math.min(maxW(),w)));H.style.setProperty('--sbw',w+'px');put('bd-sbw',String(w));aria()}
  function aria(){rz.setAttribute('aria-valuemin','200');rz.setAttribute('aria-valuemax',String(maxW()));rz.setAttribute('aria-valuenow',String(Math.round(SIDE.offsetWidth||200)));rz.setAttribute('aria-valuetext',Math.round(SIDE.offsetWidth||200)+' pixels wide')}
  function capW(){var s=+get('bd-sbw');if(s>=200)H.style.setProperty('--sbw',Math.min(s,maxW())+'px')}
  capW();aria();var cwT=0;addEventListener('resize',function(){clearTimeout(cwT);cwT=setTimeout(function(){capW();aria()},120)});
  rz.addEventListener('pointerdown',function(e){if(e.button)return;e.preventDefault();rz.setPointerCapture(e.pointerId);H.classList.add('sb-drag');
    function mv(ev){setW(ev.clientX)}function up(){H.classList.remove('sb-drag');rz.removeEventListener('pointermove',mv);rz.removeEventListener('pointerup',up);rz.removeEventListener('pointercancel',up)}
    rz.addEventListener('pointermove',mv);rz.addEventListener('pointerup',up);rz.addEventListener('pointercancel',up)});
  rz.addEventListener('dblclick',function(){H.style.removeProperty('--sbw');try{localStorage.removeItem('bd-sbw')}catch(e){}aria()});
  rz.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setW(SIDE.offsetWidth+(e.key==='ArrowRight'?16:-16))}});
}
/* ---------- the top bar's five groups (Learn, Maps, Roles, Tools, More), from 761 px: each is a button that opens its list.
   The lists are the top rows of the same tree the sidebar and the phone menu show (assets/nav.json), so all three match.
   Without the script each group is a plain link to its first page. Keys: Enter, Space or the down arrow open a list,
   the arrows move inside it, Esc closes it and goes back to its button; a click elsewhere or Tab past the list closes it. */
(function(){var nv=$('.top .nav');if(!nv)return;var links=$$('a[data-g]',nv);if(!links.length)return;var openW=null;
  var CHEV='<svg class="nav-v" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  function first(n){if(n.u!=null)return n;for(var i=0;i<n.c.length;i++){var f=first(n.c[i]);if(f)return f}return null}
  function within(n){return CUR!=null&&(n.id===CUR||CUR.indexOf(n.id+'.')===0)}
  function fill(w){if(w._done)return;loadNav(function(){var g=w._b.dataset.g,sec=null;NAV.forEach(function(n){if(n.s&&n.s.toLowerCase()===g)sec=n});if(!sec||w._done)return;w._done=1;
    var rows=sec.c.map(function(n){var f=first(n);if(!f)return '';var cur=n.u!=null&&n.id===CUR,on=!cur&&within(n);
      return '<li><a href="'+esc(U(ROOT+f.u))+'"'+(cur?' aria-current="page"':on?' aria-current="true"':'')+'>'+esc(n.t||n.g)+'</a></li>'}).join('');
    w._p.innerHTML='<ul'+(sec.c.length>10?' class="two"':'')+'>'+rows+'</ul>';place(w)})}
  /* a list that would run past the window's right edge moves left so it stays whole in view */
  function place(w){var pn=w._p;if(pn.hidden)return;pn.style.left='';var r=pn.getBoundingClientRect(),over=r.right-(d.documentElement.clientWidth-8);if(over>0)pn.style.left=(parseFloat(getComputedStyle(pn).left)||0)-over+'px'}
  function shut(w,back){if(!w||w._p.hidden)return;w._p.hidden=true;w._b.setAttribute('aria-expanded','false');if(openW===w)openW=null;if(back)w._b.focus()}
  function show(w,focusFirst){if(openW&&openW!==w)shut(openW);fill(w);w._p.hidden=false;place(w);w._b.setAttribute('aria-expanded','true');openW=w;
    if(focusFirst)loadNav(function(){var a=$('a',w._p);if(a)a.focus()})}
  links.forEach(function(a){var w=el('div','nav-i'),b=el('button','nav-b'),pn=el('div','nav-dd');b.type='button';
    b.innerHTML='<span>'+esc(a.textContent)+'</span>'+CHEV;b.dataset.g=a.dataset.g;pn.id='nav-dd-'+a.dataset.g;pn.hidden=true;
    b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls',pn.id);
    if(a.hasAttribute('aria-current'))b.setAttribute('aria-current','true');
    w._b=b;w._p=pn;w.appendChild(b);w.appendChild(pn);a.parentNode.replaceChild(w,a);
    b.addEventListener('click',function(){pn.hidden?show(w):shut(w)});
    b.addEventListener('keydown',function(e){if(e.key==='ArrowDown'){e.preventDefault();show(w,true)}});
    pn.addEventListener('keydown',function(e){var as=$$('a',pn),i=as.indexOf(d.activeElement);
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();shut(w,true)}
      else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(as.length)as[(i+(e.key==='ArrowDown'?1:as.length-1))%as.length].focus()}
      else if(e.key==='Home'||e.key==='End'){e.preventDefault();if(as.length)as[e.key==='Home'?0:as.length-1].focus()}});
    w.addEventListener('focusout',function(e){if(e.relatedTarget&&!w.contains(e.relatedTarget))shut(w)})});
  /* the tree loads once, so the lists are ready before the first click */
  loadNav(function(){});
  d.addEventListener('click',function(e){if(openW&&!openW.contains(e.target))shut(openW)});
  d.addEventListener('keydown',function(e){if(e.key==='Escape'&&openW&&openW.contains(d.activeElement)){shut(openW,true)}});
  wide.addEventListener&&wide.addEventListener('change',function(){if(openW)shut(openW)});
})();
/* Ctrl K, / and every search button come here (site.js): the sidebar's box on wide screens, the sheet's box on phones and the map */
window.bdSideFind=function(){if(SIDE&&wide.matches){if(d.getElementById('search-here'))return false;/* the Search page's own box, with its filters, takes Ctrl K and / there */
  if(H.classList.contains('lib-off'))sbSet(false);sideP.find();return true}
  if(isOn()&&drw.classList.contains('m-search')){drw._p.find();markExp('search');return true}
  if(isOn()){toggleD('search');return true}
  openD('search');drw._p.find();markExp('search');return true};

/* ---------- the sheet: one menu on phones (and on the map at every size), drops from under the header and pushes the page down.
   It holds the find box, the five groups (Learn, Maps, Roles, Tools, More) as the same tree the sidebar draws, and the settings row.
   Two buttons open it: Menu (the tree) and Search (the same sheet with the find box ready). Each lights its own tab. ---------- */
var BX='[data-drawer],[data-bb=menu],[data-bb=search][data-sx],[data-mmenu]',opener=null;
function makeDrawer(){
  drw=el('div','drw');drw.id='drw';drw.hidden=true;drw.tabIndex=-1;drw.setAttribute('role','dialog');drw.setAttribute('aria-label','Menu');
  var xs=$$('.top .soc-i').map(function(a){return '<a href="'+esc(a.getAttribute('href'))+'" target="_blank" rel="noopener">'+a.innerHTML+'<span>'+esc(a.getAttribute('aria-label')||'')+'</span></a>'}).join('');
  var xa=$('.top [data-adjust]')?'<button type="button" data-xadj><span class="aa">Aa</span><span class="xl">Text size and motion</span><span class="xs">Text size</span></button>':'';
  /* light or dark: the same switch as the header's moon (site.js handles every [data-themebtn]); the word says what a tap does */
  var tb=$('.top [data-themebtn]'),xt=tb?'<button type="button" class="thb" data-themebtn aria-label="'+esc(tb.getAttribute('aria-label')||'Light or dark')+'"'+(tb.hasAttribute('aria-pressed')?' aria-pressed="'+tb.getAttribute('aria-pressed')+'"':'')+'>'+tb.innerHTML+'<span class="tl-d">Dark mode</span><span class="tl-l">Light mode</span></button>':'';
  var ac=$('.top [data-acct]'),xu=ac?'<a href="'+esc(ac.getAttribute('href'))+'" data-acctrow><span>Sign in</span></a>':'';
  /* phones: text size, GitHub and LinkedIn live here, at the end of the Menu under the five groups; light or dark stays in the header (the map, which has no such header button on phones, keeps it here) */
  drw.innerHTML='<div class="drw-in"><div class="drw-sb"></div>'+((xs||xa||xt||xu)?'<div class="drw-x" role="group" aria-label="Links and settings">'+xu+xa+xs+xt+'</div>':'')+'</div>';
  veil=el('div','drw-veil');veil.setAttribute('aria-hidden','true');
  B.appendChild(veil);B.appendChild(drw);if(window.bdAcct)bdAcct.paint();$$(BX).forEach(function(b){b.setAttribute('aria-controls','drw')});
  drw.addEventListener('click',function(e){if(e.target.closest('[data-xadj]')){closeD(true);var ab=$('.top [data-adjust]');if(ab)setTimeout(function(){ab.click()},30);return}
    if(e.target.closest('a'))closeD(true)});
  drw._p=panel($('.drw-sb',drw),true);drw._p.paint();drw._p.sc=drw;
  veil.addEventListener('click',function(){closeD()});
}
function isOn(){return !!(drw&&!drw.hidden&&H.classList.contains('drw-open'))}
function markExp(m){$$(BX).forEach(function(b){var mine=m==='menu'?b.matches('[data-drawer],[data-mmenu],[data-bb=menu]'):m==='search'?b.matches('[data-bb=search]'):false;b.setAttribute('aria-expanded',mine?'true':'false')})}
function setMode(m){drw.classList.toggle('m-menu',m==='menu');drw.classList.toggle('m-search',m!=='menu');drw.setAttribute('aria-label',m==='menu'?'Menu':'Search')}
function openD(m){if(!drw)makeDrawer();var ae=d.activeElement;opener=ae&&ae.closest&&ae.closest(BX)?ae:null;setMode(m);var tb=top&&top.offsetHeight?top:$('#mhead');var hb=tb?Math.max(0,tb.getBoundingClientRect().bottom):0;
  /* room is kept at the bottom only where the phone bar is on screen: the map hides it, so there the sheet reaches the bottom */
  var bbE=$('.bbar'),bbOn=!!(bbE&&bbE.getBoundingClientRect().height>0);
  drw.style.top=hb+'px';drw.style.maxHeight='calc(100dvh - '+(hb+(bbOn?64:0))+'px'+(bbOn?' - env(safe-area-inset-bottom)':'')+')';veil.style.top=hb+'px';
  if(tb&&tb.id==='mhead'&&tb.parentNode&&drw.parentNode!==tb.parentNode){var sh=tb.parentNode;sh.appendChild(veil);sh.appendChild(drw);drw.style.zIndex='20';veil.style.zIndex='19';[drw,veil].forEach(function(x){['pointerdown','wheel','dblclick','touchstart'].forEach(function(t){x.addEventListener(t,function(e){e.stopPropagation()},{passive:true})});x.addEventListener('keydown',function(e){if(e.key!=='Escape')e.stopPropagation()})})}
  drw.hidden=false;loadNav(function(){requestAnimationFrame(function(){reveal(drw._p.sc);H.style.setProperty('--dh',drw.offsetHeight+'px')})});
  H.style.setProperty('--dh',drw.offsetHeight+'px');
  requestAnimationFrame(function(){H.classList.add('drw-open')});
  markExp(m);
  /* the menu takes the keyboard focus, so Tab goes on through its rows; search puts it in the find box (bdSideFind) */
  if(m==='menu')drw.focus({preventScroll:true})}
function closeD(nav){if(!drw||drw.hidden)return;H.classList.remove('drw-open');markExp(null);
  var done=function(){if(!H.classList.contains('drw-open'))drw.hidden=true};if(still()||nav)done();else setTimeout(done,260);
  if(!nav){var back=opener&&opener.offsetParent?opener:$('.bbar [data-bb=menu]');if(back&&back.offsetParent)back.focus({preventScroll:true})}opener=null}
/* Menu while the sheet searches: back to the tree; Search while it shows the tree: to the find box; the same button again: close */
function toggleD(m){m=m||'menu';if(!isOn())return openD(m);
  if(drw.classList.contains(m==='menu'?'m-menu':'m-search'))return closeD();
  var ae=d.activeElement;if(ae&&ae.closest&&ae.closest(BX))opener=ae;
  setMode(m);markExp(m);
  if(m==='menu'){var sq=drw._p.q;if(sq.value){sq.value='';sq.dispatchEvent(new Event('input'))}sq.blur();drw.scrollTop=0;reveal(drw._p.sc);drw.focus({preventScroll:true})}
  else drw._p.find();
  H.style.setProperty('--dh',drw.offsetHeight+'px')}
if(dbtn){dbtn.setAttribute('aria-expanded','false');dbtn.addEventListener('click',function(){toggleD('menu')})}
d.addEventListener('keydown',function(e){if(e.key==='Escape'&&drw&&!drw.hidden){closeD()}});
addEventListener('pageshow',function(){if(drw){H.classList.remove('drw-open');drw.hidden=true;markExp(null)}});

/* ---------- phone bar: Home, Learn, Map, Search, Menu. Learn and Map are plain links (to the Learn page and the AEC map);
   a tab is lit when its page or a page of its group is open (aria-current), and Search or Menu while the sheet is open for it. ---------- */
function grpCur(g){return !!$('.top .nav [data-g="'+g+'"][aria-current]')}
function tabCur(u,g){return here(u)?' aria-current="page"':grpCur(g)?' aria-current="true"':''}
var SPG=!!d.getElementById('search-here'),bb=el('nav','bbar');bb.setAttribute('aria-label','Quick links');
bb.innerHTML='<a href="'+esc(ROOT||'./')+'"'+(here('')?' aria-current="page"':'')+'>'+svg('home')+'<span>Home</span></a>'+
  '<a href="'+esc(U(ROOT+'learn/'))+'"'+tabCur('learn/','learn')+'>'+svg('learn')+'<span>Learn</span></a>'+
  '<a href="'+esc(U(ROOT+'map/'))+'"'+tabCur('map/','maps')+'>'+svg('map')+'<span>Map</span></a>'+
  /* the Search tab opens the sheet's find box, except on the Search page (its own box: the tab is that page's tab) and on a board (its own box) */
  (SPG?'<button type="button" data-bb="search" aria-current="page">':BOARD&&$('#q')?'<button type="button" data-bb="search">':'<button type="button" data-bb="search" data-sx aria-expanded="false">')+svg('search')+'<span>Search</span></button>'+
  '<button type="button" data-bb="menu" aria-expanded="false">'+svg('list')+'<span>Menu</span></button>';
B.appendChild(bb);H.classList.add('has-bbar');
bb.addEventListener('click',function(e){var b=e.target.closest('[data-bb]');if(!b)return;
  if(b.dataset.bb==='menu')return toggleD('menu');
  if(isOn()&&drw.classList.contains('m-search'))return closeD();
  var bq=$('#q');if(BOARD&&bq){closeD(true);if(window.bdListLeave)window.bdListLeave();bq.focus();return}
  /* on the Search page its own box, with the filters, is the one to use */
  if($('#search-here input')){closeD(true);var si=$('#search-here input');si.focus({preventScroll:true});si.scrollIntoView({block:'center'});return}
  if(isOn())return toggleD('search');
  window.bdSideFind()});

/* ---------- reading pages ---------- */
var art=$('article.art'),LAB=false;
/* openBIM lessons are long reading pages without the article frame: on phones they get the Sections bar and nothing else */
if(!art){var lm=$('main.lab:not(.lab-ix)');if(lm&&$$('section[id] > h2',lm).length>2){art=lm;LAB=true;H.classList.add('lab-read')}}
/* the section list runs the whole card: every numbered section, the sketchnote and the references */
var secs=art?$$('section[id],figure#sketch',art).filter(function(s){return s.id==='sketch'||($(':scope > h2',s)&&s.id!=='learn')}):[];
var curSec=-1;
function secName(s,num){if(s.id==='sketch')return num?['','Sketchnote']:'Sketchnote';var h=$(':scope > h2',s),n=$('.no',h),t=h.textContent.replace(n?n.textContent:'','').trim();return num?[n?n.textContent.trim():'',t]:t}
function pct(){if(!art)return 0;var r=art.getBoundingClientRect(),h=r.height-innerHeight*.6;return h>0?Math.min(1,Math.max(0,-r.top/h)):1}
function which(){var y=innerHeight*.32,c=-1;secs.forEach(function(s,i){if(s.getBoundingClientRect().top<y&&s.offsetParent!==null)c=i});return c}
function jump(s){var smooth=!still();s.scrollIntoView({behavior:smooth?'smooth':'auto',block:'start'});try{history.replaceState(null,'','#'+s.id)}catch(e){}}
var depthBtns=$$('[data-depth]:not(html)');
var FS=['s','m','l','xl'];
function readS(){try{return JSON.parse(get('bd-read')||'{}')||{}}catch(e){return {}}}
function size(step){var S=readS(),i=FS.indexOf(S.fs||'m');i=Math.max(0,Math.min(FS.length-1,i+step));S.fs=FS[i];put('bd-read',JSON.stringify(S));H.dataset.fs=S.fs;
  toast(['Small text','Normal text','Large text','Extra large text'][i]+'.');paintPill()}
/* touch screens have no F or Esc key, and a phone that opened every later card with the menus hidden left people stuck,
   so on touch screens focus mode lasts for this page only and the message names the on-screen button */
function touchUI(){return matchMedia('(pointer:coarse)').matches}
function focusMode(on){if(on===undefined)on=!H.classList.contains('focus');H.classList.toggle('focus',on);var tu=touchUI();put('bd-focus',on&&!tu?'1':'0');
  toast(on?(tu?'Focus mode. Menus are hidden. Tap Leave focus to bring the menus back.':'Focus mode. Menus are hidden. Press F or Esc to leave.'):'Menus are back.');paintPill();if(placeP)placeP()}
function depth(){if(!depthBtns.length)return;var v=H.dataset.depth==='plain'?'full':'plain',b=depthBtns.filter(function(x){return x.dataset.depth===v})[0];b&&b.click();paintPill()}

if(art){
  B.classList.add('has-art');
  /* a focus mode saved earlier on this device (before it stopped being saved on touch screens) is not restored there */
  if(touchUI()&&H.classList.contains('focus')){H.classList.remove('focus');put('bd-focus','0')}
  /* expanding pill: where you are and how far, opens to the section list and the reading switches */
  var label=(($('.eyebrow',art)||{}).textContent||'').split('·').pop().trim()||'This page';
  var pw=el('div','rpw'),pill=el('div','rpill');
  pill.innerHTML='<div class="rp-panel" id="rp-panel" hidden><p class="rp-h">On this page</p><ol class="rp-toc">'+secs.map(function(s,i){var n=secName(s,1);return '<li><a href="#'+s.id+'" data-i="'+i+'"><span class="no">'+esc(n[0])+'</span><span>'+esc(n[1])+'</span></a></li>'}).join('')+'</ol>'+
    '<div class="rp-tools">'+(depthBtns.length?'<div class="rp-seg" role="group" aria-label="How much detail"><button type="button" data-rp="plain">Simple terms</button><button type="button" data-rp="full">Technical</button></div>':($('.depth-lock',art)?'<div class="rp-seg depth-lock" role="group" aria-label="How much detail">'+$('.depth-lock',art).innerHTML+'</div>':''))+
    '<div class="rp-seg" role="group" aria-label="Text size"><button type="button" data-rp="a-" aria-label="Smaller text">A</button><button type="button" data-rp="a+" aria-label="Larger text" class="big">A+</button></div>'+
    '<button type="button" class="rp-f" data-rp="focus" aria-pressed="false">Focus</button></div></div>'+
    '<button type="button" class="rp-b" aria-expanded="false" aria-controls="rp-panel"><span class="rp-l">'+esc(label)+'</span><span class="rp-dot" aria-hidden="true">·</span><span class="rp-p">0%</span><span class="rp-c">'+svg('up')+'</span></button>';
  pw.appendChild(pill);B.appendChild(pw);
  var rpb=$('.rp-b',pill),rpp=$('.rp-panel',pill),rpPct=$('.rp-p',pill),sbar=null,sbB=null,sbOn=false,sbLast=-2;
  var paintPill=function(){$$('[data-rp=plain],[data-rp=full]',rpp).forEach(function(b){b.setAttribute('aria-pressed',(H.dataset.depth||'full')===b.dataset.rp?'true':'false')});
    var fb=$('[data-rp=focus]',rpp);if(fb)fb.setAttribute('aria-pressed',H.classList.contains('focus')?'true':'false');
    var S=readS(),i=FS.indexOf(S.fs||'m');$('[data-rp="a-"]',rpp).disabled=i<=0;$('[data-rp="a+"]',rpp).disabled=i>=FS.length-1;
    $$('.rp-toc a',rpp).forEach(function(a,i){a.toggleAttribute('aria-current',i===curSec);a.classList.toggle('past',i<curSec)})};
  var openP=function(o){rpp.hidden=!o;rpb.setAttribute('aria-expanded',o?'true':'false');pill.classList.toggle('open',o);if(sbB){sbB.setAttribute('aria-expanded',o?'true':'false');sbar.classList.toggle('open',o)}if(o){paintPill();var c=$('.rp-toc [aria-current]',rpp);c&&c.scrollIntoView({block:'nearest'})}};
  rpb.addEventListener('click',function(){openP(rpp.hidden)});
  rpp.addEventListener('click',function(e){var a=e.target.closest('.rp-toc a');if(a){e.preventDefault();openP(false);jump(secs[+a.dataset.i]);return}
    var b=e.target.closest('[data-rp]');if(!b)return;var k=b.dataset.rp;
    if(k==='pass'){e.preventDefault();openP(false);var pb=$('#pass');pb&&jump(pb);return}
    if(k==='a-')size(-1);else if(k==='a+')size(1);else if(k==='focus')focusMode();else if(H.dataset.depth!==k&&(k!=='full'||H.dataset.depth==='plain'))depth()});
  d.addEventListener('pointerdown',function(e){if(!rpp.hidden&&!pill.contains(e.target)&&!(sbar&&sbar.contains(e.target)))openP(false)});
  d.addEventListener('keydown',function(e){if(e.key==='Escape'&&!rpp.hidden){openP(false);(sbOn?sbB:rpb).focus()}});

  /* no clause rail: its unlabelled ticks on the page edge repeated the section list that the side panel and the reading pill already show */
  var rail=null;
  /* card pages number the sections you can see, so Plain mode reads 01, 02, 03 with no gaps where Technical sections are hidden */
  var cardP=B.classList.contains('card-page')||/\/delivery\/./.test(location.pathname);
  function renum(){if(!cardP)return;var k=0;$$('section[id]',art).forEach(function(s){var i=secs.indexOf(s);var n=$(':scope > h2 .no',s);if(!n||getComputedStyle(s).display==='none')return;k++;var t=(k<10?'0':'')+k,nm=secName(s,1)[1];n.textContent=t;
    if(i<0)return;var ra=rail&&$('a[data-i="'+i+'"]',rail);if(ra){ra.setAttribute('aria-label',t+' '+nm);var sp=$('span',ra);if(sp)sp.textContent=t+' '+nm}
    var ta=$('.rp-toc a[data-i="'+i+'"] .no',pill);if(ta)ta.textContent=t})}
  /* in-page contents lists drop the links to sections that Plain mode hides */
  function syncToc(){$$('.side a[href^="#"],.oncard a').forEach(function(a){var t=document.getElementById(a.getAttribute('href').slice(1));if(!t)return;(a.closest('li')||a).hidden=getComputedStyle(t).display==='none'})}
  renum();syncToc();try{new MutationObserver(function(){renum();syncToc();if(placeP){placeP();sbLast=-2}}).observe(H,{attributes:true,attributeFilter:['data-depth']})}catch(e){}
  /* section strip: the same rail for phones and tablets, a thin bar under the header with one segment per section that fills as you read.
     A tap opens the section list. */
  var strip=null,segs=[];
  if(secs.length>1&&top){strip=el('button','srail');strip.type='button';strip.setAttribute('aria-label','Sections on this page: open the list');strip.setAttribute('aria-controls','rp-panel');
    strip.innerHTML=secs.map(function(s){return '<span data-h="'+esc(s.id)+'"><i></i></span>'}).join('');
    top.appendChild(strip);segs=$$('i',strip);H.classList.add('has-srail');strip.addEventListener('click',function(){openP(true);var c=$('.rp-toc [aria-current]',rpp)||$('.rp-toc a',rpp);c&&c.focus({preventScroll:true})})}

  /* Sections bar (phones, long pages): a labelled bar that stays under the header. It names the section you are in, counts it
     (3 of 9), shows how far through the page you are, and opens the section list, with the reading switches under it.
     On phones it takes the place of the unlabelled strip and the floating pill; tablets and laptops keep those. */
  var PH=matchMedia('(max-width:760px)');
  if(secs.length>2&&top){sbar=el('div','sbar');
    sbar.innerHTML='<button type="button" class="sb-b" aria-expanded="false" aria-controls="rp-panel"><span class="sb-k">'+svg('list')+'<span>Sections</span></span><span class="sb-t"><span class="sb-n"></span><span class="sb-x"></span></span><span class="sb-c"></span><span class="sb-v">'+svg('up')+'</span><span class="sb-p" aria-hidden="true"><i></i></span></button>';
    top.appendChild(sbar);sbB=$('.sb-b',sbar);sbB.addEventListener('click',function(){openP(rpp.hidden);if(!rpp.hidden){var c=$('.rp-toc [aria-current]',rpp)||$('.rp-toc a',rpp);c&&c.focus({preventScroll:true})}})}
  /* long means more than two and a half screens of reading; short pages keep the floating pill */
  placeP=function(){var on=!!sbar&&PH.matches&&!H.classList.contains('focus')&&art.offsetHeight>innerHeight*2.5;
    if(on===sbOn&&rpp.parentNode===(on?sbar:pill))return;if(!rpp.hidden)openP(false);sbOn=on;H.classList.toggle('has-sbar',on);
    if(on)sbar.appendChild(rpp);else pill.insertBefore(rpp,rpb);sbLast=-2};
  placeP();if(PH.addEventListener)PH.addEventListener('change',placeP);addEventListener('load',placeP);


  /* next chapter card: peeks up from the bottom near the end of the page */
  var nxa=LAB?null:$('.pnav a[rel=next]',art),nxc=null,nxGone=false,pnavIn=false;
  if(nxa){var sm=$('small',nxa),k=sm?sm.textContent.replace(/[→←]/g,'').trim():'Next',t=nxa.textContent.replace(sm?sm.textContent:'','').trim();
    nxc=el('div','nxc');nxc.innerHTML='<a href="'+esc(nxa.getAttribute('href'))+'" rel="next"><small>Next · '+esc(k)+'</small><b>'+esc(t)+'</b><span class="nx-go">'+svg('arrow')+'</span></a><button type="button" class="nx-x" aria-label="Hide the next chapter card">'+svg('x')+'</button>';
    B.appendChild(nxc);$('.nx-x',nxc).addEventListener('click',function(){nxGone=true;nxc.classList.remove('on')});
    if('IntersectionObserver' in window)new IntersectionObserver(function(es){pnavIn=es[0].isIntersecting;tick()}).observe(nxa.parentNode)}

  var tk=0,tick=function(){tk=0;var p=pct();rpPct.textContent=Math.round(p*100)+'%';pw.classList.toggle('on',scrollY>220);
    if(strip){strip.classList.toggle('on',scrollY>220);var ry=innerHeight*.32;secs.forEach(function(s,i){var r=s.getBoundingClientRect(),f=r.height>0?Math.min(1,Math.max(0,(ry-r.top)/r.height)):0;segs[i].style.transform='scaleX('+f.toFixed(3)+')'})}
    if(sbOn){sbar.classList.toggle('on',scrollY>220);$('.sb-p i',sbar).style.transform='scaleX('+p.toFixed(3)+')';
      var k=Math.max(0,which());if(k!==sbLast){sbLast=k;var vis=secs.filter(function(s){return s.offsetParent!==null}),cs=secs[k],at=Math.max(0,vis.indexOf(cs)),nm=secName(cs,1);
        $('.sb-n',sbar).textContent=nm[0];$('.sb-x',sbar).textContent=nm[1];$('.sb-c',sbar).textContent=(at+1)+' of '+vis.length;
        sbB.setAttribute('aria-label','Sections: '+nm[1]+', '+(at+1)+' of '+vis.length+'. Open the list')}}
    var c=which();if(c!==curSec){curSec=c;rail&&$$('a',rail).forEach(function(a,i){a.classList.toggle('on',i===c)});strip&&$$('span',strip).forEach(function(a,i){a.classList.toggle('on',i===c)});if(!rpp.hidden)paintPill()}
    if(nxc){var show=!nxGone&&!pnavIn&&p>.82;nxc.classList.toggle('on',show);H.classList.toggle('nx-on',show)}};
  addEventListener('scroll',function(){if(!tk)tk=requestAnimationFrame(tick)},{passive:true});addEventListener('resize',function(){placeP();tick()});tick();paintPill();
  depthBtns.forEach(function(b){b.addEventListener('click',function(){setTimeout(function(){paintPill();tick()},0)})});

  /* the focus switch: a way back when the menus are hidden */
  var fx=el('button','fexit',svg('x')+'<span>Leave focus</span>');fx.type='button';B.appendChild(fx);fx.addEventListener('click',function(){focusMode(false)});
  if(LAB){var rf=$('[data-rp=focus]',rpp);rf.parentNode.removeChild(rf)}
  if(!LAB)d.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&H.classList.contains('focus')&&!$('.modal.on')&&(!drw||drw.hidden)&&rpp.hidden){focusMode(false);return}
    if(editable(e.target)||e.ctrlKey||e.metaKey||e.altKey||$('.modal.on'))return;
    if(e.key==='f'){e.preventDefault();focusMode()}else if(e.key==='-'){size(-1)}else if(e.key==='='||e.key==='+'){size(1)}else if(e.key==='p'&&depthBtns.length){depth()}});
}else{H.classList.remove('focus')}

/* the breadcrumb no longer turns into a floating pill: it covered the text, and the card bar at the foot plus the series list already say where you are */

/* ---------- flip cards: Check yourself questions turn over to show the answer ---------- */
function back(q,picked){var k=q.dataset.k,r=$('[data-o="'+k+'"]',q),ok=picked===r,w=$('.why',q);
  var b=el('div','qback','<p class="qv">'+(ok?'Right.':'Not quite.')+'</p><p class="qa"><span>Answer</span>'+esc(r?r.textContent:'')+'</p>'+(w?'<div class="qw">'+w.innerHTML+'</div>':'')+'<button type="button" class="qturn">See the question again</button>');
  q.appendChild(b);var f=el('button','qturn qfront','Turn the card over');f.type='button';q.appendChild(f);return b}
function turn(q,to){if(still()){q.classList.toggle('flipped',to);return}
  q.classList.add('fl-a');setTimeout(function(){q.classList.remove('fl-a');q.classList.toggle('flipped',to);q.classList.add('fl-b');setTimeout(function(){q.classList.remove('fl-b')},170)},130)}
d.addEventListener('click',function(e){
  var o=e.target.closest&&e.target.closest('.quiz [data-o]');
  if(o){var q=o.closest('.q');if(!q||$('.qback',q)||!q.classList.contains('answered'))return;back(q,o);setTimeout(function(){turn(q,true)},380);return}
  var t=e.target.closest&&e.target.closest('.qturn');if(t){var q2=t.closest('.q');turn(q2,!q2.classList.contains('flipped'));return}
  if(e.target.closest&&e.target.closest('[data-squiz-reset]'))$$('.quiz .q').forEach(function(q){q.classList.remove('flipped');$$('.qback,.qfront',q).forEach(function(x){x.remove()})})});

/* ---------- page drop where the browser has no view transitions (Firefox, older Safari): the page fades in on arrival
   (CSS, html.pd) and fades out quickly when you follow a link on this site. Skipped when motion is off. ---------- */
if(H.classList.contains('pd')){
  addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a[href]');
    if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||still())return;
    if((a.target&&a.target!=='_self')||a.hasAttribute('download'))return;
    if(a.origin!==location.origin||(a.pathname===location.pathname&&a.search===location.search)||!/^https?:$/.test(a.protocol))return;
    e.preventDefault();H.classList.add('pd-out');var go=a.href;setTimeout(function(){location.href=go},130)});
  addEventListener('pageshow',function(){H.classList.remove('pd-out')})}

/* ---------- load the next page early: speculation rules where the browser has them, a prefetch hint otherwise ---------- */
var save=navigator.connection&&(navigator.connection.saveData||/2g/.test(navigator.connection.effectiveType||''));
if(!save){var nx=$('a[rel=next]');
  if(window.HTMLScriptElement&&HTMLScriptElement.supports&&HTMLScriptElement.supports('speculationrules')){var sr=el('script');sr.type='speculationrules';
    sr.textContent=JSON.stringify({prefetch:[{source:'document',where:{selector_matches:'a[rel=next], a[rel=prev]'},eagerness:'eager'},{source:'document',where:{and:[{href_matches:'/*'},{not:{selector_matches:'[target=_blank]'}}]},eagerness:'moderate'}]});
    d.head.appendChild(sr)}
  else if(nx){var pl=el('link');pl.rel='prefetch';pl.href=nx.href;d.head.appendChild(pl)}}
})();
