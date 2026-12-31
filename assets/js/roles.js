/* bimdocs: Role map. Tabs (Overview, Workflow, Documents), step filters, the step panel (a bottom sheet below 1100 px) and the flow lines. */
(function(){
var root=document.querySelector('main.rm');if(!root||root.classList.contains('rm-hub'))return;
root.classList.add('rm-js');
var html=document.documentElement,mo=function(){return html.classList.contains('mo-off')?'auto':'smooth'};

/* ---------- tabs ---------- */
var tabs=[].slice.call(root.querySelectorAll('.rm-tabs [role=tab]')),panes={};
tabs.forEach(function(t){panes[t.getAttribute('data-tab')]=document.getElementById(t.getAttribute('aria-controls'))});
var curTab=null;
function showTab(name,opts){opts=opts||{};if(!panes[name])return;curTab=name;
  tabs.forEach(function(t){var on=t.getAttribute('data-tab')===name;t.setAttribute('aria-selected',on?'true':'false');t.tabIndex=on?0:-1});
  Object.keys(panes).forEach(function(k){panes[k].hidden=k!==name});
  if(opts.hash){try{history.replaceState(null,'','#'+name)}catch(x){}}
  if(name==='workflow')later();
  if(opts.focus){var t=root.querySelector('#tab-'+name);t&&t.focus()}}
tabs.forEach(function(t,i){t.addEventListener('click',function(){showTab(t.getAttribute('data-tab'),{hash:true})});
  t.addEventListener('keydown',function(ev){var d=ev.key==='ArrowRight'?1:ev.key==='ArrowLeft'?-1:0;if(ev.key==='Home')d=-i;if(ev.key==='End')d=tabs.length-1-i;
    if(d){ev.preventDefault();var n=tabs[(i+d+tabs.length)%tabs.length];showTab(n.getAttribute('data-tab'),{hash:true,focus:true})}})});
[].forEach.call(root.querySelectorAll('.rm-go[data-tab]'),function(b){b.addEventListener('click',function(){showTab(b.getAttribute('data-tab'),{hash:true});
  var t=root.querySelector('.rm-tabs');t&&t.scrollIntoView({block:'start',behavior:mo()})})});

/* ---------- steps and panel ---------- */
var grid=root.querySelector('.rm-grid'),map=root.querySelector('.rm-map'),panel=document.getElementById('rm-panel'),pb=document.getElementById('rm-pb'),scrim=root.querySelector('.rm-scrim');
var steps=[].slice.call(map.querySelectorAll('.rm-step')),order=steps.map(function(a){return a.getAttribute('data-step')});
var p0=pb.innerHTML,cur=null,lastBtn=null,ly=0;
/* lock the page behind the sheet: fixing the body holds it still on phones too (overflow:hidden alone does not) */
function lock(){if(html.classList.contains('rm-lock'))return;ly=window.scrollY||0;document.body.style.top=(-ly)+'px';html.classList.add('rm-lock')}
function unlock(){if(!html.classList.contains('rm-lock'))return;html.classList.remove('rm-lock');document.body.style.top='';window.scrollTo({top:ly,left:0,behavior:'instant'})}
var wide=matchMedia('(min-width:1100px)'),lanes=matchMedia('(min-width:760px)');
function art(id){return document.getElementById('step-'+id)}
function box(id){return map.querySelector('.rm-step[data-step="'+id+'"]')}
function sheetOpen(){return !wide.matches&&panel.classList.contains('open')}
function setNav(){var i=order.indexOf(cur);panel.classList.toggle('rm-empty',!cur);panel.querySelector('.rm-prev').disabled=i<=0;panel.querySelector('.rm-next').disabled=i<0||i>=order.length-1}
function open(id,opts){opts=opts||{};var a=art(id);if(!a)return;if(curTab!=='workflow')showTab('workflow');cur=id;
  var c=a.cloneNode(true);c.removeAttribute('id');c.querySelectorAll('[id]').forEach(function(x){x.removeAttribute('id')});
  pb.innerHTML='';pb.appendChild(c);panel.scrollTop=0;
  steps.forEach(function(s){s.removeAttribute('aria-current')});var b=box(id);if(b){b.setAttribute('aria-current','step');lastBtn=b}
  setNav();
  try{history.replaceState(null,'','#step-'+id)}catch(x){}
  if(!wide.matches){panel.classList.add('open');scrim.hidden=false;lock();panel.focus({preventScroll:true})}
  else if(opts.scroll&&b){b.scrollIntoView({block:'center',behavior:mo()});if(opts.focusPanel)panel.focus({preventScroll:true})}
  else if(opts.focusPanel){panel.focus({preventScroll:true})}}
function close(){
  if(!wide.matches){panel.classList.remove('open');scrim.hidden=true;unlock();if(lastBtn)lastBtn.focus({preventScroll:true});return}
  cur=null;pb.innerHTML=p0;steps.forEach(function(s){s.removeAttribute('aria-current')});setNav();
  try{history.replaceState(null,'','#workflow')}catch(x){}
  if(lastBtn)lastBtn.focus({preventScroll:true})}
map.addEventListener('click',function(ev){var a=ev.target.closest('.rm-step');if(!a)return;ev.preventDefault();open(a.getAttribute('data-step'))});
/* links inside the panel, the words list and the documents table that name a step on this page */
root.addEventListener('click',function(ev){var a=ev.target.closest('a[data-step]');if(!a||a.closest('.rm-map'))return;
  ev.preventDefault();var inPanel=panel.contains(a);open(a.getAttribute('data-step'),{scroll:true,focusPanel:inPanel});
  if(!inPanel&&wide.matches){var b=box(a.getAttribute('data-step'));b&&b.scrollIntoView({block:'center',behavior:mo()})}});
pb.addEventListener('click',function(ev){var a=ev.target.closest('a');if(a&&/^#ref-/.test(a.getAttribute('href')||'')&&sheetOpen())close()});
panel.querySelector('.rm-x').addEventListener('click',close);
[].forEach.call(panel.querySelectorAll('[data-go]'),function(b){b.addEventListener('click',function(){var i=order.indexOf(cur),n=order[i+(+b.getAttribute('data-go'))];if(n)open(n,{scroll:true})})});
scrim.addEventListener('click',close);
document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&(sheetOpen()||(wide.matches&&cur))){close()}
  if(cur&&(ev.key==='ArrowRight'||ev.key==='ArrowLeft')&&panel.contains(document.activeElement)&&!/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)){var i=order.indexOf(cur),n=order[i+(ev.key==='ArrowRight'?1:-1)];if(n){ev.preventDefault();open(n,{scroll:true,focusPanel:true})}}});
var y0=null,ph=panel.querySelector('.rm-ph');
ph.addEventListener('touchstart',function(e){y0=e.touches[0].clientY},{passive:true});
ph.addEventListener('touchend',function(e){if(y0!==null&&e.changedTouches[0].clientY-y0>70&&sheetOpen())close();y0=null},{passive:true});
wide.addEventListener&&wide.addEventListener('change',function(){scrim.hidden=true;unlock();
  if(wide.matches){panel.classList.remove('open');if(!cur)pb.innerHTML=p0}else if(cur){panel.classList.remove('open')}});

/* ---------- phone: fold the context boxes, show the current role pill ---------- */
var ctxd=[].slice.call(root.querySelectorAll('.rm-ctx details'));
function fold(){ctxd.forEach(function(d){d.open=lanes.matches})}
fold();lanes.addEventListener&&lanes.addEventListener('change',fold);
ctxd.forEach(function(d){d.querySelector('summary').addEventListener('click',function(ev){if(lanes.matches)ev.preventDefault()})});
var rrow=root.querySelector('.rm-roles'),rcur=rrow&&rrow.querySelector('[aria-current]');
if(rcur&&rrow.scrollWidth>rrow.clientWidth)rrow.scrollLeft=rcur.offsetLeft-rrow.offsetLeft-(rrow.clientWidth-rcur.offsetWidth)/2;

/* ---------- filters ---------- */
var boxes=[].slice.call(root.querySelectorAll('.rm-legend input[data-kind]'));
function filter(){var on={};boxes.forEach(function(b){on[b.getAttribute('data-kind')]=b.checked});
  steps.forEach(function(s){var ks=(s.getAttribute('data-kinds')||'').split(' '),lit=ks.some(function(k){return on[k]});
    s.classList.toggle('rm-dim',!lit);var h=map.querySelector('.rm-hos[data-for="'+s.getAttribute('data-step')+'"]');h&&h.classList.toggle('rm-dim',!lit)})}
boxes.forEach(function(b){b.addEventListener('change',filter)});filter();

/* ---------- flow lines ---------- */
var svg=grid.querySelector('.rm-wires'),NS='http://www.w3.org/2000/svg',gsteps=[].slice.call(grid.querySelectorAll('.rm-step'));
function P(d,cls){var p=document.createElementNS(NS,'path');p.setAttribute('d',d);if(cls)p.setAttribute('class',cls);svg.appendChild(p)}
function AH(x,y,dir,cls){var d=dir==='down'?'M'+(x-4)+' '+(y-6)+'L'+(x+4)+' '+(y-6)+'L'+x+' '+y+'Z':dir==='right'?'M'+(x-6)+' '+(y-4)+'L'+(x-6)+' '+(y+4)+'L'+x+' '+y+'Z':'M'+(x+6)+' '+(y-4)+'L'+(x+6)+' '+(y+4)+'L'+x+' '+y+'Z';P(d,'ah'+(cls?' '+cls:''))}
function r(el,g){var a=el.getBoundingClientRect();return {l:a.left-g.left,r:a.right-g.left,t:a.top-g.top,b:a.bottom-g.top,cx:(a.left+a.right)/2-g.left,cy:(a.top+a.bottom)/2-g.top,w:a.width}}
function draw(){while(svg.firstChild)svg.removeChild(svg.firstChild);if(!lanes.matches||curTab&&curTab!=='workflow')return;
  var g=grid.getBoundingClientRect();if(!g.width)return;svg.setAttribute('viewBox','0 0 '+g.width+' '+g.height);
  /* main flow: one solid arrow from each step to the next */
  for(var i=0;i<gsteps.length-1;i++){var a=r(gsteps[i],g),b=r(gsteps[i+1],g),x=Math.min(a.cx,b.cx);
    P('M'+x+' '+a.b+'V'+(b.t-1));AH(x,b.t-1,'down')}
  /* hand-offs: dotted line from the box to each pill */
  [].forEach.call(grid.querySelectorAll('.rm-hos'),function(h){var s=box(h.getAttribute('data-for'));if(!s)return;var a=r(s,g);
    [].forEach.call(h.querySelectorAll('.rm-pill'),function(p){var q=r(p,g),x1=a.r,x2=q.l,mx=Math.round((x1+x2)/2);
      var d='M'+x1+' '+a.cy+'H'+mx+'V'+q.cy+'H'+x2;
      if(p.classList.contains('rm-pill-from')){P('M'+x2+' '+q.cy+'H'+mx+'V'+a.cy+'H'+(x1+1),'ho');AH(x1+1,a.cy,'left','ho')}
      else{P(d,'ho');AH(x2-1,q.cy,'right','ho')}})});
  /* loops: dashed arrow back up the left gutter */
  var k=0;gsteps.forEach(function(s){var lp=s.getAttribute('data-back');if(!lp)return;var t=box(lp);if(!t)return;
    var a=r(s,g),b=r(t,g),x=a.l-12-(k%3)*9;k++;
    P('M'+a.l+' '+(a.cy+4)+'H'+x+'V'+(b.cy-4)+'H'+(b.l-1),'lp');AH(b.l-1,b.cy-4,'right','lp')})}
var raf=0;function later(){if(!raf)raf=requestAnimationFrame(function(){raf=0;draw()})}
if('ResizeObserver' in window)new ResizeObserver(later).observe(grid);else addEventListener('resize',later);
lanes.addEventListener&&lanes.addEventListener('change',later);
document.fonts&&document.fonts.ready.then(later);

/* ---------- start: the address decides the tab and the open step ---------- */
function fromHash(){var h=location.hash.slice(1),m=/^step-([a-z]{2}-\d\d)$/.exec(h);
  if(m&&art(m[1])){showTab('workflow');setTimeout(function(){open(m[1],{scroll:true})},60);return}
  if(panes[h]){showTab(h);return}
  if(!curTab)showTab('workflow')}
fromHash();setNav();draw();
addEventListener('hashchange',function(){var h=location.hash.slice(1);if(/^step-|^(overview|workflow|documents)$/.test(h))fromHash()});
})();
