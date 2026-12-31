/* bimdocs: ISO 19650 delivery map. Opens a step in the side panel (a bottom sheet below 1100 px) and draws the flow lines. */
(function(){
var root=document.querySelector('main.dm');if(!root)return;
var grid=root.querySelector('.dm-grid'),panel=document.getElementById('dm-panel'),pb=document.getElementById('dm-pb'),scrim=root.querySelector('.dm-scrim');
var steps=[].slice.call(grid.querySelectorAll('.dm-step')),order=steps.map(function(a){return a.getAttribute('data-step')});
var p0=pb.innerHTML,cur=null,lastBtn=null;
var wide=matchMedia('(min-width:1100px)'),lanes=matchMedia('(min-width:760px)');
function art(no){return document.getElementById('step-'+String(no).replace(/\./g,'-'))}
function box(no){return grid.querySelector('.dm-step[data-step="'+no+'"]')}
function sheetOpen(){return !wide.matches&&panel.classList.contains('open')}
function setNav(){var i=order.indexOf(cur);panel.classList.toggle('dm-empty',!cur);panel.querySelector('.dm-prev').disabled=i<=0;panel.querySelector('.dm-next').disabled=i<0||i>=order.length-1}
function open(no,opts){opts=opts||{};var a=art(no);if(!a)return;cur=no;
  var c=a.cloneNode(true);c.removeAttribute('id');c.querySelectorAll('[id]').forEach(function(x){x.removeAttribute('id')});
  pb.innerHTML='';pb.appendChild(c);panel.scrollTop=0;
  steps.forEach(function(s){s.removeAttribute('aria-current')});var b=box(no);if(b){b.setAttribute('aria-current','step');lastBtn=b}
  setNav();
  try{history.replaceState(null,'','#step-'+String(no).replace(/\./g,'-'))}catch(x){}
  if(!wide.matches){panel.classList.add('open');scrim.hidden=false;document.documentElement.classList.add('dm-lock');panel.focus({preventScroll:true})}
  else if(opts.scroll&&b){b.scrollIntoView({block:'center',behavior:document.documentElement.classList.contains('mo-off')?'auto':'smooth'})}
  else if(opts.focusPanel){panel.focus({preventScroll:true})}
}
function close(){
  if(!wide.matches){panel.classList.remove('open');scrim.hidden=true;document.documentElement.classList.remove('dm-lock');if(lastBtn)lastBtn.focus({preventScroll:true});return}
  cur=null;pb.innerHTML=p0;steps.forEach(function(s){s.removeAttribute('aria-current')});setNav();
  try{history.replaceState(null,'',location.pathname+location.search)}catch(x){}
  if(lastBtn)lastBtn.focus({preventScroll:true});
}
grid.addEventListener('click',function(ev){var a=ev.target.closest('.dm-step');if(!a)return;ev.preventDefault();open(a.getAttribute('data-step'))});
pb.addEventListener('click',function(ev){var a=ev.target.closest('a');if(!a)return;
  var s=a.getAttribute('data-step');if(s){ev.preventDefault();open(s,{scroll:true,focusPanel:true});return}
  if(/^#ref-/.test(a.getAttribute('href')||'')&&sheetOpen())close()});
panel.querySelector('.dm-x').addEventListener('click',close);
[].forEach.call(panel.querySelectorAll('[data-go]'),function(b){b.addEventListener('click',function(){var i=order.indexOf(cur),n=order[i+(+b.getAttribute('data-go'))];if(n)open(n,{scroll:true})})});
scrim.addEventListener('click',close);
document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&(sheetOpen()||(wide.matches&&cur))){close()}
  if(cur&&(ev.key==='ArrowRight'||ev.key==='ArrowLeft')&&panel.contains(document.activeElement)){var i=order.indexOf(cur),n=order[i+(ev.key==='ArrowRight'?1:-1)];if(n){ev.preventDefault();open(n,{scroll:true,focusPanel:true})}}});
/* swipe the sheet down to close */
var y0=null;panel.querySelector('.dm-ph').addEventListener('touchstart',function(e){y0=e.touches[0].clientY},{passive:true});
panel.querySelector('.dm-ph').addEventListener('touchend',function(e){if(y0!==null&&e.changedTouches[0].clientY-y0>70&&sheetOpen())close();y0=null},{passive:true});
wide.addEventListener&&wide.addEventListener('change',function(){scrim.hidden=true;document.documentElement.classList.remove('dm-lock');
  if(wide.matches){panel.classList.remove('open');if(!cur)pb.innerHTML=p0}else if(cur){panel.classList.remove('open')}});

/* highlight by party */
var hl=[].slice.call(root.querySelectorAll('.dm-hl button'));
hl.forEach(function(b){b.addEventListener('click',function(){var k=b.getAttribute('data-hl');hl.forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
  root.classList.toggle('hl-on',!!k);steps.forEach(function(s){s.classList.toggle('hl',k==='gate'?s.classList.contains('dm-gate'):s.getAttribute('data-lane')===k)})})});

/* flow lines */
var svg=grid.querySelector('.dm-wires'),NS='http://www.w3.org/2000/svg';
function P(d,cls){var p=document.createElementNS(NS,'path');p.setAttribute('d',d);if(cls)p.setAttribute('class',cls);svg.appendChild(p)}
function T(x,y,t,anchor){var e=document.createElementNS(NS,'text');e.setAttribute('x',x);e.setAttribute('y',y);if(anchor)e.setAttribute('text-anchor',anchor);e.textContent=t;svg.appendChild(e)}
function r(el,g){var a=el.getBoundingClientRect();return {l:a.left-g.left,r:a.right-g.left,t:a.top-g.top,b:a.bottom-g.top,cx:(a.left+a.right)/2-g.left,cy:(a.top+a.bottom)/2-g.top}}
function draw(){while(svg.firstChild)svg.removeChild(svg.firstChild);if(!lanes.matches)return;
  var g=grid.getBoundingClientRect();svg.setAttribute('viewBox','0 0 '+g.width+' '+g.height);
  for(var i=0;i<steps.length-1;i++){var a=r(steps[i],g),b=r(steps[i+1],g),dash=steps[i+1].classList.contains('dm-ops')?'back':'';
    var x1=a.cx,y1=a.b,x2=b.cx,y2=b.t-1;
    if(Math.abs(x1-x2)<3)P('M'+x1+' '+y1+'V'+y2,dash);
    else{var m=Math.round((y1+y2)/2);P('M'+x1+' '+y1+'V'+m+'H'+x2+'V'+y2,dash)}
    P('M'+(x2-4)+' '+(y2-6)+'L'+(x2+4)+' '+(y2-6)+'L'+x2+' '+y2+'Z','ah')}
  var to=box('5.6.2');if(!to)return;var t=r(to,g),gw=g.width;
  [['5.7.2','not authorized',gw-34],['5.7.4','not accepted',gw-16]].forEach(function(q){var f=box(q[0]);if(!f)return;var a=r(f,g),x=q[2],ty=t.cy+(q[0]==='5.7.4'?6:-6);
    P('M'+a.r+' '+a.cy+'H'+x+'V'+ty+'H'+(t.r+1),'back');
    P('M'+(t.r+7)+' '+(ty-4)+'L'+(t.r+7)+' '+(ty+4)+'L'+(t.r+1)+' '+ty+'Z','ah');
    T(a.r+8,a.cy-6,q[1])});
}
var raf=0;function later(){if(!raf)raf=requestAnimationFrame(function(){raf=0;draw()})}
if('ResizeObserver' in window)new ResizeObserver(later).observe(grid);else addEventListener('resize',later);
lanes.addEventListener&&lanes.addEventListener('change',later);
document.fonts&&document.fonts.ready.then(later);draw();

/* open from the address, such as #step-5-6-3 */
var m=/^#step-([0-9-]+|ops)$/.exec(location.hash);
if(m){var no=m[1]==='ops'?'ops':m[1].replace(/-/g,'.');if(art(no))setTimeout(function(){open(no,{scroll:true})},60)}
setNav();
})();
