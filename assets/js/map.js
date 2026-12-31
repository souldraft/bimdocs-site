/* bimdocs AEC map: pan, zoom, semantic zoom, search, journeys, role and stage lenses, layers, switches, share.
   Written for this site. Transform and opacity only; every move 0.3 s or less; Motion off stops the glide. */
(function(){
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var shell=$('#mapshell');if(!shell)return;
var H=document.documentElement,vp=$('#mvp'),w=$('#mw'),D=JSON.parse($('#mapdata').textContent);
var ROOT=H.dataset.root||'../';
var boxes=$$('.mb',w),byId={};boxes.forEach(function(b){byId[b.dataset.id]=b});
var edges=$$('.me',w),labs=$$('.mlab',w),heads=$$('.msh',w);
var S={x:0,y:0,k:1},MINK=.17,MAXK=2.4;  /* below 17% the far blocks are too small to read */
function mo(){return !H.classList.contains('mo-off')}
var hd=$('#mhead'),ml=$('#mlist');function mhH(){return hd?hd.offsetHeight:0}
function size(){return {w:vp.clientWidth,h:vp.clientHeight}}
/* ---- transform */
var raf=0;
function apply(glide){
  if(glide&&mo()){w.classList.add('glide');clearTimeout(apply.t);apply.t=setTimeout(function(){w.classList.remove('glide')},300)}
  w.style.transform='translate3d('+S.x+'px,'+S.y+'px,0) scale('+S.k+')';w.style.setProperty('--ik',(1/S.k).toFixed(4));
  if(!raf)raf=requestAnimationFrame(function(){raf=0;after()});
}
var zl='';
function after(){
  var z=S.k<.34?'far':S.k<.8?'mid':S.k<1.25?'near':'close';
  if(z!==zl){zl=z;w.dataset.zl=z;shell.dataset.zl=z;if(z==='near'||z==='close')loadDetail()}
  levels();
  var mh=$('#mhint');if(live&&mh&&!mh.classList.contains('gone')&&!(fitted&&zl==='far'))hint();  /* the hint shows only over the empty margin of the whole map, never over boxes */
  $('#mpct').textContent=Math.round(S.k*100)+'%';
  cull();mini();clearTimeout(after.t);after.t=setTimeout(saveView,400);
}
function clampK(k){return Math.max(MINK,Math.min(MAXK,k))}
function zoomAt(k,cx,cy,glide){fitted=0;k=clampK(k);var wx=(cx-S.x)/S.k,wy=(cy-S.y)/S.k;S.k=k;S.x=cx-wx*k;S.y=cy-wy*k;apply(glide)}
var fitted=0;
function railW(){return size().w<=760?(zl==='near'||zl==='close'?30:96):RAILW}
/* fit: the row names give way to the rail, so the map from the first stage column fits beside it; on a small screen the map starts at the top left and scrolls */
function fit(glide){fitted=1;var v=size(),pad=v.w<760?8:24,top=mhH()+(v.w<760?10:20)+STRIPH-12,bot=v.w<760?60:70,rw=railW(),aw=v.w-rw-pad*2,cw=D.W-D.lw;
  var k=clampK(Math.min(aw/cw,(v.h-top-bot)/D.H));S.k=k;S.x=pad+rw+Math.max(0,(aw-cw*k)/2)-D.lw*k;S.y=top+Math.max(0,(v.h-top-bot-D.H*k)/2);apply(glide)}
/* zoom to fit a set of boxes (a role or a journey); never further out than the middle level, so titles stay readable.
   When they do not all fit, the first box of the set (a journey's first step, or the top of a role) stays in view. */
function fitBoxes(L,first,glide){if(!L.length)return;fitted=0;hoverHold=1;var v=size(),top=mhH()+STRIPH+12,jbh=(jb&&!jb.hidden)?jb.offsetHeight+(v.w<=760?60:64)+16:0,bot=Math.max(v.w<=760?70:80,jbh),pad=v.w<=760?12:40,rw=railW(),mr=miniW(),x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  L.forEach(function(b){x0=Math.min(x0,b._x);y0=Math.min(y0,b._y);x1=Math.max(x1,b._x+D.bw);y1=Math.max(y1,b._y+D.bh)});
  var aw=v.w-rw-mr-pad*2,bw=x1-x0+80,bh=y1-y0+80,k=Math.max(.36,Math.min(1,aw/bw,(v.h-top-bot)/bh));k=clampK(k);
  var cx=(x0+x1)/2,cy=(y0+y1)/2,vh=(v.h-top-bot)/k;
  if(bh>vh){var f=first||L[0],fy=f._y+D.bh/2;cy=Math.min(Math.max(cy,fy-vh*.5+D.bh),fy+vh*.5-D.bh*1.5);if(!first){var ys=L.map(function(b){return b._y}).sort(function(a,b){return a-b}),best=0,bi=0;  /* the band of screen height that holds the most of them */
    for(var i=0,j=0;i<ys.length;i++){while(j<ys.length&&ys[j]+D.bh<=ys[i]+vh-40)j++;if(j-i>best){best=j-i;bi=i}}cy=ys[bi]-30+vh/2}}
  if(bw>aw/k){var fx=(first||L[0])._x+D.bw/2,vw=aw/k;cx=Math.min(Math.max(cx,fx-vw/2+D.bw),fx+vw/2-D.bw)}
  S.k=k;S.x=pad+rw+aw/2-cx*k;S.y=top+(v.h-top-bot)/2-cy*k;apply(glide!==false)}
function flyTo(b,k,glide){fitted=0;var v=size();k=clampK(k||Math.max(S.k,1));var x=parseFloat(b.style.left)+D.bw/2,y=parseFloat(b.style.top)+D.bh/2,t=mhH()+STRIPH,bt=v.h-16;
  if(jb&&!jb.hidden){var jr=jb.getBoundingClientRect(),vr=vp.getBoundingClientRect();bt=Math.min(bt,jr.top-vr.top-16)}  /* the journey card never sits on the box it is talking about */
  S.k=k;S.x=(railW()+v.w)/2-x*k;S.y=(t+bt)/2-y*k;apply(glide!==false)}
function miniW(){var m=$('#mmini');return m&&m.offsetWidth&&!shell.classList.contains('nomini')?m.offsetWidth+24:0}
/* ---- culling: only what is on screen is painted */
function cull(){var v=size(),m=200,x0=(-S.x-m)/S.k,y0=(-S.y-m)/S.k,x1=(v.w-S.x+m)/S.k,y1=(v.h-S.y+m)/S.k;
  for(var i=0;i<boxes.length;i++){var b=boxes[i],x=b._x,y=b._y;b.classList.toggle('cull',x+D.bw<x0||x>x1||y+D.bh<y0||y>y1)}}
boxes.forEach(function(b){b._x=parseFloat(b.style.left);b._y=parseFloat(b.style.top);b._y0=b._y});
/* ---- one layout per view: a row is only as tall as the boxes that view shows, so Delivery keeps no empty band for FM boxes, and FM none for Delivery boxes.
   The page is written in the tallest layout; each view takes out the empty rows at the foot of a row band and moves everything below it up. */
var ROWP=D.bh+14,ROWT=34,ROWB=8,EMPTYH=150,Y0={H:D.H,z:{}},msvg=$('.msvg',w),mrun=$('.mrun',w),zns=$$('.mzn',w),lay='';
Object.keys(D.zones).forEach(function(z){Y0.z[z]=D.zones[z].slice()});
var LINES=$$('line',msvg).map(function(l){return [l,+l.getAttribute('y1'),+l.getAttribute('y2')]});
var PATHS=$$('path.me',msvg).map(function(p){return [p,p.getAttribute('d')]});
var LABS=labs.map(function(g){var r=$('rect',g);return [g,+r.getAttribute('y'),$$('rect,text,tspan',g).filter(function(e){return e.hasAttribute('y')}).map(function(e){return [e,'y',+e.getAttribute('y')]}).concat($$('circle',g).map(function(e){return [e,'cy',+e.getAttribute('cy')]}))]});
var TALL=$$('rect.mcol,rect.mbg',msvg),RUN0=mrun?[parseFloat(mrun.style.top),parseFloat(mrun.style.height)]:null;
Object.keys(D.journeys).forEach(function(j){D.journeys[j].d0=D.journeys[j].d});
function bandsFor(v){var out=[];Object.keys(Y0.z).forEach(function(z){var t=Y0.z[z][0],h=Y0.z[z][1],used=0,first=99;
    boxes.forEach(function(b){if(b.dataset.z===z&&(b.dataset.l==='fm')===(v==='fm')){var r=Math.round((b._y0-t-ROWT)/ROWP);if(r+1>used)used=r+1;if(r<first)first=r}});
    var keep=used?ROWT+used*ROWP+ROWB:EMPTYH;if(keep<h)out.push([t+keep,t+h]);
    if(used&&first>0)out.push([t+ROWT-7,t+ROWT+first*ROWP-7])});  /* empty rows at the head of a band go too */
  return out.sort(function(a,b){return a[0]-b[0]})}
function mapY(y,B){var sh=0;for(var i=0;i<B.length;i++){var s=B[i][0],e=B[i][1];if(y>=e){sh+=e-s;continue}if(y>=s)return Math.max(s-16,y-(e-s))-sh;break}return y-sh}
function mapD(d,B){return d.replace(/(-?[\d.]+) (-?[\d.]+)/g,function(m,x,y){return x+' '+Math.round(mapY(+y,B))})}
function pathLen(d){var t=document.createElementNS('http://www.w3.org/2000/svg','path');t.setAttribute('d',d);msvg.appendChild(t);var n=t.getTotalLength();msvg.removeChild(t);return n}
function layout(v){if(v===lay)return;lay=v;var B=bandsFor(v),H=Math.round(mapY(Y0.H,B));
  boxes.forEach(function(b){b._y=mapY(b._y0,B);b.style.top=b._y+'px'});
  zns.forEach(function(n){var z=Y0.z[n.dataset.z],t=mapY(z[0],B),hh=mapY(z[0]+z[1],B)-t;n.style.top=t+'px';n.style.height=hh+'px';D.zones[n.dataset.z]=[t,hh]});
  LINES.forEach(function(l){l[0].setAttribute('y1',mapY(l[1],B));l[0].setAttribute('y2',mapY(l[2],B))});
  PATHS.forEach(function(p){p[0].setAttribute('d',mapD(p[1],B))});
  LABS.forEach(function(g){var dy=mapY(g[1],B)-g[1];g[2].forEach(function(e){e[0].setAttribute(e[1],e[2]+dy)})});
  TALL.forEach(function(r){r.setAttribute('height',H)});
  if(RUN0){var rt=mapY(RUN0[0],B);mrun.style.top=rt+'px';mrun.style.height=(mapY(RUN0[0]+RUN0[1],B)-rt)+'px'}
  D.H=H;w.style.height=H+'px';msvg.setAttribute('height',H);msvg.setAttribute('viewBox','0 0 '+D.W+' '+H);
  Object.keys(D.journeys).forEach(function(j){var J=D.journeys[j],d=mapD(J.d0,B),cl=[0];J.d=d;d.split('M').filter(Boolean).forEach(function(sp){cl.push(cl[cl.length-1]+pathLen('M'+sp))});if(cl.length===J.steps.length)J.cl=cl.map(Math.round)});
  if(typeof mdirty!=='undefined')mdirty=1;if(typeof paintCells==='function'&&cellsEl)paintCells()}
layout('d');
/* ---- three zoom levels. Far: one block per stage and discipline with its topic count, stage names along the top and discipline names down the side,
   always at a readable size on screen. Middle: box titles only. Close: the full boxes and arrows. */
var STRIPH=72,RAILW=128,SLIM=30,RC=null,cellsEl=document.createElement('div'),strip=document.createElement('div'),rail=document.createElement('div'),STN=$$('.msh',w).map(function(h){return [h.dataset.s,$('span',h).textContent,$('b',h).textContent]});
cellsEl.className='mcells';cellsEl.setAttribute('aria-hidden','true');vp.appendChild(cellsEl);  /* screen space: the count view has rows of one height, not the map's own row heights */
strip.className='mstrip';strip.setAttribute('aria-hidden','true');rail.className='mrail';rail.setAttribute('aria-hidden','true');
var vpEl=$('#mvp'),corner=document.createElement('div');corner.className='mcorner';corner.setAttribute('aria-hidden','true');vpEl.parentNode.insertBefore(strip,vpEl.nextSibling);vpEl.parentNode.insertBefore(rail,strip.nextSibling);vpEl.parentNode.insertBefore(corner,rail.nextSibling);
function mkEl(tag,cls,kids){var e=document.createElement(tag);if(cls)e.className=cls;(kids||[]).forEach(function(k){e.appendChild(document.createElement(k))});return e}
var STSHORT=['Strategy','Brief','Concept','Coordi\u00adnation','Technical','Construc\u00adtion','Handover','Use'];
STN.forEach(function(t){var d=mkEl('div','mst-s',['span','b','em','i']);d.dataset.s=t[0];$('span',d).textContent=t[1];$('b',d).textContent=t[2];$('em',d).textContent=STSHORT[+t[0]]||t[2];strip.appendChild(d)});
zns.forEach(function(n){var d=mkEl('div','mrl'+(n.classList.contains('sub')?' sub':''),['b','i']);d.dataset.z=n.dataset.z;$('b',d).textContent=$('b',n).textContent;rail.appendChild(d)});
function cellCount(){var C={},Z={},T={},dim=w.classList.contains('dim');
  function add(o,k,on){var c=o[k]||(o[k]={n:0,on:0});c.n++;if(on)c.on++}
  boxes.forEach(function(b){if(!inView(b))return;var on=b.classList.contains('on');add(C,b.dataset.z+'|'+b.dataset.s,on);add(Z,b.dataset.z,on);add(T,b.dataset.s,on)});
  return {C:C,Z:Z,T:T,dim:dim}}
function topics(o,dim){return dim?o.on+' of '+o.n+' topics':o.n+(o.n===1?' topic':' topics')}
function noneTxt(){return 'No '+(view==='fm'?'FM':'Delivery')+' topics yet'}
function paintCells(){var R=RC=cellCount(),dim=R.dim;while(cellsEl.firstChild)cellsEl.removeChild(cellsEl.firstChild);
  cellsEl.appendChild(mkEl('div','mcbg'));
  STN.forEach(function(t){var c=mkEl('div','mccol'+(+t[0]%2?' alt':''));c.dataset.s=t[0];cellsEl.appendChild(c)});
  Object.keys(D.zones).forEach(function(z){var r=mkEl('div','mcrow'+(R.Z[z]?'':' empty'));r.dataset.z=z;var sb=$('.mrl[data-z="'+z+'"]',rail);if(sb&&sb.classList.contains('sub'))r.classList.add('sub');if(!R.Z[z])r.textContent=noneTxt();cellsEl.appendChild(r)});
  Object.keys(D.zones).forEach(function(z){STN.forEach(function(t){var c=R.C[z+'|'+t[0]];if(!c)return;
    var d=mkEl('div','mcell'+(dim&&!c.on?' zero':''),['b','span']);d.dataset.z=z;d.dataset.s=t[0];
    $('b',d).textContent=dim?c.on:c.n;$('span',d).textContent=dim?'of '+c.n:(c.n===1?'topic':'topics');cellsEl.appendChild(d)})});
  $$('.mst-s',strip).forEach(function(d){var t=R.T[d.dataset.s];$('i',d).textContent=!t?'0 topics':dim?t.on+' of '+t.n:topics(t)});
  $$('.mrl',rail).forEach(function(d){var t=R.Z[d.dataset.z];$('i',d).textContent=t?topics(t,dim):noneTxt()});
  if(zl)levels()}
/* count view rows: every row with topics gets the same height; a row with none in this view folds to a slim line. Together they fill the map's own height, so zooming in lands where it should. */
function farRows(){var R=RC||cellCount(),k=S.k,zs=Object.keys(D.zones).sort(function(a,b){return D.zones[a][0]-D.zones[b][0]}),ne=zs.filter(function(z){return !R.Z[z]}).length,n=zs.length-ne,
  y=S.y+D.hh*k,rh=n?Math.max(40,((D.H-D.hh)*k-ne*SLIM)/n):0,out={};zs.forEach(function(z){var h=R.Z[z]?rh:SLIM;out[z]=[y,h];y+=h});return out}
function placeCells(Y){var k=S.k,x0=S.x+D.lw*k,cw=D.cw*k,nc=STN.length,y0=S.y+D.hh*k,y1=y0,ins=Math.max(3,Math.min(8,cw*.06));
  Object.keys(Y).forEach(function(z){y1=Math.max(y1,Y[z][0]+Y[z][1])});
  function at(e,l,t,wd,ht){e.style.left=l+'px';e.style.top=t+'px';e.style.width=Math.max(0,wd)+'px';e.style.height=Math.max(0,ht)+'px'}
  $$('.mcbg',cellsEl).forEach(function(e){var l=Math.max(0,x0-railW()-2);at(e,l,y0-8,S.x+D.W*k+4-l,y1-y0+12)});
  $$('.mccol',cellsEl).forEach(function(e){at(e,x0+(+e.dataset.s)*cw,y0,cw,y1-y0)});
  var rr=Math.max(0,x0-railW())+railW();$$('.mcrow',cellsEl).forEach(function(e){var r=Y[e.dataset.z];at(e,x0,r[0],cw*nc,r[1]);if(e.classList.contains('empty'))e.style.paddingLeft=Math.max(12,rr-x0+12)+'px'});  /* the line's words stay beside the side names */
  $$('.mcell',cellsEl).forEach(function(e){var r=Y[e.dataset.z];at(e,x0+(+e.dataset.s)*cw+ins,r[0]+ins,cw-ins*2,r[1]-ins*2);e.classList.toggle('tiny',r[1]-ins*2<44)})}
cellsEl.addEventListener('click',function(e){var c=e.target.closest('.mcell');if(!c||zl!=='far')return;act();var v=size(),k=clampK(Math.min(.62,(v.w-40)/(D.cw*2.2))),
  x=D.lw+(+c.dataset.s+.5)*D.cw,y=D.zones[c.dataset.z][0]+Math.min(D.zones[c.dataset.z][1],v.h/k)/2;fitted=0;S.k=k;S.x=v.w/2-x*k;S.y=(v.h+mhH())/2-y*k;apply(1)});
/* stage names along the top and discipline names down the side, at every zoom level. Close in, the strip joins once the map's own stage heads scroll under the top bar,
   and each name slides along its row or column so it stays on screen. */
function levels(){var far=zl==='far',k=S.k,rw=railW(),rl=Math.max(0,S.x+D.lw*k-rw),sl=rl+rw,hh=(D.hh||128)*k,son=far||zl==='mid'||S.y+16*k<mhH(),
  top=Math.max(mhH(),S.y+hh-STRIPH),stick=mhH()+(son?STRIPH:0)+6,Y=far?farRows():null;
  strip.classList.toggle('on',son);rail.classList.add('on');corner.classList.toggle('on',son);if(son){corner.style.top=mhH()+'px';corner.style.left=rl+'px';corner.style.width=rw+'px';corner.style.height=Math.max(0,top+STRIPH-mhH())+'px'}  /* the empty corner where the strip and the side names meet */
rail.classList.toggle('slim',rw<60);
  if(son){strip.style.top=top+'px';strip.style.left=sl+'px';strip.style.width=Math.max(0,S.x+D.W*k-sl)+'px';strip.classList.toggle('short',D.cw*k<150);
    $$('.mst-s',strip).forEach(function(d){var l=S.x+(D.lw+(+d.dataset.s)*D.cw)*k-sl,cw=D.cw*k;d.style.left=l+'px';d.style.width=cw+'px';var av=Math.min(cw,l+cw);d.style.setProperty('--sx',Math.max(0,-l)+'px');d.style.setProperty('--vw',av+'px');d.classList.toggle('sh',av<96);d.classList.toggle('gone',av<56)})}  /* a stage name keeps to the part of its column on screen, wrapping to two lines; never cut */
  rail.style.left=rl+'px';rail.style.width=rw+'px';rail.style.clipPath='inset('+(son?top+STRIPH:mhH())+'px 0 0 0)';  /* names that scroll up go under the stage strip, not over its corner */
  $$('.mrl',rail).forEach(function(d){var z=D.zones[d.dataset.z],t=Y?Y[d.dataset.z][0]:S.y+z[0]*k,h=Y?Y[d.dataset.z][1]:z[1]*k;d.style.top=t+'px';d.style.height=h+'px';
    var vis=t+h-(son?top+STRIPH:mhH());d.classList.toggle('short',h<46||vis<46);d.classList.toggle('tiny',h<36||vis<36);d.classList.toggle('gone',vis<24);d.style.setProperty('--sy',Math.max(0,Math.min(h-(rw<60?120:52),stick-t))+'px')});
  if(far)placeCells(Y)}
/* ---- pointer: drag, pinch, wheel */
var P={},moved=0,start=null,pinch=null;
vp.addEventListener('pointerdown',function(e){act();if(e.button&&e.pointerType==='mouse')return;if(Z.run)Z.tk=S.k;P[e.pointerId]={x:e.clientX,y:e.clientY};
  var ids=Object.keys(P);if(ids.length===1){start={x:e.clientX,y:e.clientY,sx:S.x,sy:S.y};moved=0}
  else if(ids.length===2){var a=P[ids[0]],b=P[ids[1]];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),k:S.k}}
  hint(1)});
vp.addEventListener('pointermove',function(e){if(!P[e.pointerId])return;P[e.pointerId]={x:e.clientX,y:e.clientY};var ids=Object.keys(P);
  if(ids.length===2&&pinch){var a=P[ids[0]],b=P[ids[1]],r=vp.getBoundingClientRect();zoomAt(pinch.k*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);moved=99;return}
  if(start){var dx=e.clientX-start.x,dy=e.clientY-start.y;if(!moved&&Math.hypot(dx,dy)<6)return;fitted=0;if(!moved){w.classList.remove('glide');vp.classList.add('drag');try{vp.setPointerCapture(e.pointerId)}catch(_){}}moved=1;S.x=start.sx+dx;S.y=start.sy+dy;apply()}});
function up(e){delete P[e.pointerId];if(Object.keys(P).length<2)pinch=null;if(!Object.keys(P).length){start=null;vp.classList.remove('drag')}else{var id=Object.keys(P)[0];start={x:P[id].x,y:P[id].y,sx:S.x,sy:S.y}}}
vp.addEventListener('pointerup',up);vp.addEventListener('pointercancel',up);
vp.addEventListener('click',function(e){if(moved){e.preventDefault();e.stopPropagation();moved=0}},true);
/* ---- smooth zoom: every zoom eases toward its target, and the point under the pointer stays put */
var Z={tk:0,cx:0,cy:0,run:0};
function zoomSmooth(k,cx,cy){fitted=0;k=clampK(k);if(!mo()){zoomAt(k,cx,cy);return}
  Z.tk=k;Z.cx=cx;Z.cy=cy;if(Z.run)return;Z.run=1;
  (function tick(){var a=Math.log(S.k),b=Math.log(Z.tk),d=b-a;
    if(Math.abs(d)<.003){zoomAt(Z.tk,Z.cx,Z.cy);Z.run=0;return}
    zoomAt(Math.exp(a+d*.28),Z.cx,Z.cy);requestAnimationFrame(tick)})()}
function zbase(){return Z.run?Z.tk:S.k}
/* scrolling always moves the map (Shift + scroll moves it sideways); only a pinch, or Ctrl or Cmd + scroll, zooms, toward the pointer */
vp.addEventListener('wheel',function(e){e.preventDefault();act();var r=vp.getBoundingClientRect(),u=e.deltaMode===1?16:e.deltaMode===2?400:1,dy=e.deltaY*u,dx=e.deltaX*u;
  if(!e.ctrlKey&&!e.metaKey){if(e.shiftKey&&!dx){dx=dy;dy=0}if(Z.run)Z.tk=S.k;fitted=0;S.x-=dx;S.y-=dy;apply();hint(1);return}
  var cx=e.clientX-r.left,cy=e.clientY-r.top,f;
  if(e.deltaMode===0&&Math.abs(dy)<40){f=Math.exp(Math.max(-.1,Math.min(.1,-dy*.01)));if(Z.run)Z.tk=S.k;fitted=0;zoomAt(S.k*f,cx,cy)}  /* trackpad pinch: follows the fingers */
  else{f=dy<0?1.1:1/1.1;zoomSmooth(zbase()*f,cx,cy)}  /* one Ctrl + wheel notch: 10% */
  hint(1)},{passive:false});
/* a click or double-click on empty space does nothing but start a drag: no zoom jump */
vp.addEventListener('dblclick',function(e){e.preventDefault()});
/* ---- keyboard */
shell.addEventListener('keydown',function(e){if(e.target.closest('input,textarea')&&e.key!=='Escape')return;var v=size(),st=80;if(e.key!=='Tab')act();
  if(e.key==='+'||e.key==='='){zoomSmooth(zbase()*1.2,v.w/2,(v.h+mhH())/2)}else if(e.key==='-'||e.key==='_'){zoomSmooth(zbase()/1.2,v.w/2,(v.h+mhH())/2)}
  else if(e.key==='f'||e.key==='F'){fit(1)}else if(e.key==='0'){zoomSmooth(1,v.w/2,(v.h+mhH())/2)}
  else if(e.key==='ArrowLeft'){S.x+=st;apply(1)}else if(e.key==='ArrowRight'){S.x-=st;apply(1)}else if(e.key==='ArrowUp'){S.y+=st;apply(1)}else if(e.key==='ArrowDown'){S.y-=st;apply(1)}
  else if(e.key==='Escape'){if(stOpen()){stClose();e.preventDefault();return}if(ml&&ml.open)return;closePrev();$$('.mpop[open]').forEach(function(d){d.open=false;var sm=$('summary',d);if(d.contains(document.activeElement)||document.activeElement===document.body)sm&&sm.focus({preventScroll:true})})}else return;e.preventDefault()});
/* ---- zoom bar */
$$('[data-zoom]').forEach(function(b){b.addEventListener('click',function(){act();var v=size(),z=b.dataset.zoom;if(z==='fit')fit(1);else if(z==='100')zoomSmooth(1,v.w/2,(v.h+mhH())/2);else zoomSmooth(zbase()*(z>0?1.2:1/1.2),v.w/2,(v.h+mhH())/2)})});
var fsb=$('.mzoom [data-mfs]');  /* not [data-fs]: the page root carries data-fs for text size, which made every click go full screen */fsb&&fsb.addEventListener('click',function(){if(document.fullscreenElement)document.exitFullscreen();else if(shell.requestFullscreen)shell.requestFullscreen()});
document.addEventListener('fullscreenchange',function(){setTimeout(function(){apply()},60)});
var lastW=size().w;addEventListener('resize',function(){clearTimeout(fit.t);fit.t=setTimeout(function(){var v=size(),wc=Math.abs(v.w-lastW)>40;lastW=v.w;if(fitted&&wc&&!start&&!Z.run)fit();else apply()},150)});
/* ---- hint */
function hint(used){var h=$('#mhint');if(used)try{localStorage.setItem('bd-maphint','1')}catch(e){}if(h&&!h.classList.contains('gone')){h.classList.add('gone')}}
(function(){var h=$('#mhint'),seen=0;try{seen=localStorage.getItem('bd-maphint')==='1'}catch(e){}if(h&&seen){h.classList.add('gone');h.hidden=true}})();  /* shown on the first visit only; gone for good once the reader has moved or zoomed the map */
setTimeout(hint,6000);
/* ---- detail, loaded the first time it is needed */
var DET=null,detP=null;
function loadDetail(){if(detP)return detP;detP=fetch(ROOT+'map/detail.json?h='+(w.dataset.det||'')).then(function(r){return r.json()}).then(function(d){DET=d;paintDetail();return d}).catch(function(){});return detP}
function depth(){try{return localStorage.getItem('bd-depth')||'full'}catch(e){return 'full'}}
function paintDetail(){if(!DET)return;var full=depth()!=='plain';boxes.forEach(function(b){var d=DET[b.dataset.id];if(!d)return;var m=$('.md',b),sd=stdTxt(b.dataset.id,d);
  m.innerHTML='';var t=document.createTextNode(full&&!w.classList.contains('std')?d[1]:d[0]);
  if(w.classList.contains('std')&&sd){var em=document.createElement('em');em.textContent=sd;m.appendChild(em);m.appendChild(document.createTextNode(' '))}m.appendChild(t)})}
/* ---- country view: each box shows the document that governs that step in one country (data/countries/<code>.json) */
var CTY='',CT={},CTN={in:'India',uk:'the UK'};
function ctyRow(id){var c=CTY&&CT[CTY];return c&&c.boxes[id]||null}
function stdTxt(id,d){if(CTY){var e=ctyRow(id);return e?e[0]:''}return d&&d[2]||''}
function loadCty(c){if(CT[c])return Promise.resolve(CT[c]);return fetch(ROOT+'data/countries/'+c+'.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){CT[c]=j;return j})}
/* ---- preview: hover with a mouse, tap on touch */
var prev=$('#mprev'),cur=null,hoverT=0,lastPT='key',hoverHold=0;
document.addEventListener('pointermove',function(e){if(hoverHold&&(e.movementX||e.movementY))hoverHold=0},true);
var ZN={};$$('.mzn').forEach(function(z){ZN[z.dataset.z]=z.textContent});
var RN={arch:'Architect',str:'Structural engineer',mep:'MEP engineer',bim:'BIM coordinator',pm:'Project manager',site:'Site team',client:'Client',fm:'Facilities manager'};
/* public build: a box whose detail comes with a pass shows this in its preview */
function lockEl(id){var s=document.createElement('div');s.className='pass-lock mlock';s.setAttribute('data-item','map:box:'+id);s.setAttribute('data-kind','map');s.innerHTML='<svg class="pass-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/></svg><div class="pass-b"><p class="pass-k">With a pass</p><p class="pass-t">Passes coming soon</p><p class="pass-w">When passes open, a pass adds the detail of this box and the rules that govern it in India and the UK.</p><p class="pass-a"><a class="btn sm pass-go" href="'+ROOT+'pricing/">Read about the passes</a></p></div>';return s}
function showPrev(b){loadDetail().then(function(){if(!DET)return;cur=b;lastBox=b.dataset.id;act();var d=DET[b.dataset.id],full=depth()!=='plain';
  prev.innerHTML='';var k=document.createElement('div');k.className='k';k.textContent=ZN[b.dataset.z]+' · Stage '+b.dataset.s+' · '+$('.mk',b).textContent.slice(1);
  var h=document.createElement('h2');h.textContent=$('b',b).textContent;prev.appendChild(k);prev.appendChild(h);var lk=!d;if(lk){d=['','',''];prev.appendChild(lockEl(b.dataset.id))}else{var p=document.createElement('p');p.textContent=d[0];prev.appendChild(p)}
  if(full&&!lk){var p2=document.createElement('p');p2.className='mut';p2.textContent=d[1];prev.appendChild(p2)}
  if(CTY&&CT[CTY]&&!lk){var ce=ctyRow(b.dataset.id),cs=document.createElement('div');cs.className='sd sdc';cs.textContent=(ce?'In '+CTN[CTY]+': '+ce[0]:'In '+CTN[CTY]+': no national document of its own for this step');
    var ca=document.createElement('a');ca.href=ROOT+CT[CTY].page+(ce?(ce[1].charAt(0)==='#'?ce[1]:'#t-'+ce[1]):'#subjects');ca.textContent=ce?'How this works in '+CTN[CTY]:'The rules in '+CTN[CTY];cs.appendChild(document.createElement('br'));cs.appendChild(ca);prev.appendChild(cs)}
  else if(d[2]){var sd=document.createElement('div');sd.className='sd';sd.textContent='Standards: '+d[2];prev.appendChild(sd)}
  var cl=(D.calc||{})[b.dataset.id];if(cl&&cl.length){var cd=document.createElement('div');cd.className='mpc';cd.appendChild(document.createTextNode('Calculator: '));cl.forEach(function(c,i){if(i)cd.appendChild(document.createTextNode(' · '));var ca=document.createElement('a');ca.href=ROOT+'tools/'+c[0]+'/';ca.textContent=c[1];cd.appendChild(ca)});prev.appendChild(cd)}
  var ro=document.createElement('div');ro.className='ro';ro.textContent='Who works on it: '+b.dataset.r.split(' ').map(function(x){return RN[x]}).filter(Boolean).join(', ');prev.appendChild(ro);
  var row=document.createElement('div');row.className='row';var a=document.createElement('a');a.className='btn sm';a.href=b.href;a.textContent='Open';row.appendChild(a);
  var ids=(b.dataset.ids||'').split(' ').filter(Boolean),L=learned(),n=ids.filter(function(i){return L[i]}).length;var s=document.createElement('span');s.className='small mut';s.textContent=n+' of '+ids.length+' learned';row.appendChild(s);prev.appendChild(row);
  var x=document.createElement('button');x.type='button';x.className='ibtn x';x.setAttribute('aria-label','Close the preview');x.textContent='×';x.onclick=closePrev;prev.appendChild(x);
  var r=b.getBoundingClientRect(),sr=shell.getBoundingClientRect(),pw=Math.min(360,sr.width-24),left=r.right-sr.left+12;if(left+pw>sr.width-12)left=Math.max(12,r.left-sr.left-pw-12);
  prev.hidden=false;var ph=prev.offsetHeight||260,top=Math.max(mhH()+8,Math.min(r.top-sr.top,sr.height-ph-12));prev.style.left=left+'px';prev.style.top=top+'px';requestAnimationFrame(function(){prev.classList.add('on')});
  boxes.forEach(function(o){o.classList.toggle('sel',o===b)})})}
function closePrev(){cur=null;prev.classList.remove('on');var keep=lens.j&&D.journeys[lens.j]&&byId[D.journeys[lens.j].steps[js][0]];boxes.forEach(function(o){if(o!==keep)o.classList.remove('sel')});setTimeout(function(){if(!cur)prev.hidden=true},200)}
vp.addEventListener('pointerdown',function(e){lastPT=e.pointerType},true);
document.addEventListener('keydown',function(e){if(e.key==='Tab')lastPT='key'},true);
shell.addEventListener('scroll',function(){if(shell.scrollLeft||shell.scrollTop){shell.scrollLeft=0;shell.scrollTop=0}});
boxes.forEach(function(b){
  b.addEventListener('pointerenter',function(e){if(e.pointerType!=='mouse'||hoverHold)return;clearTimeout(hoverT);hoverT=setTimeout(function(){if(!moved)showPrev(b)},380)});
  b.addEventListener('pointerleave',function(e){if(e.pointerType!=='mouse')return;clearTimeout(hoverT);hoverT=setTimeout(function(){if(!prev.matches(':hover'))closePrev()},250)});
  b.addEventListener('focus',function(){if(lastPT==='mouse')return;if(zl==='far'){flyTo(b,.62);return}var r=b.getBoundingClientRect(),sr=shell.getBoundingClientRect();if(r.left<sr.left||r.right>sr.right||r.top<sr.top+mhH()||r.bottom>sr.bottom)flyTo(b,S.k)})});
prev.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'){clearTimeout(hoverT);hoverT=setTimeout(closePrev,250)}});
prev.addEventListener('pointerenter',function(){clearTimeout(hoverT)});
vp.addEventListener('click',function(e){if(!e.target.closest('.mb')&&cur)closePrev()});
/* ---- progress ticks */
function learned(){try{return JSON.parse(localStorage.getItem('bd-learned')||'{}')}catch(e){return {}}}
function ticks(){var L=learned();boxes.forEach(function(b){var ids=(b.dataset.ids||'').split(' ').filter(Boolean),n=ids.filter(function(i){return L[i]}).length;
  b.classList.toggle('done',ids.length>0&&n===ids.length);b.classList.toggle('part',n>0&&n<ids.length);b.style.setProperty('--p',ids.length?Math.round(n/ids.length*100):0)})}
/* ---- two views of one map: Delivery (how it is designed and built) and FM (how it is run) */
var view='d',VT={d:'How the building is designed and built.',fm:'How it is run and kept safe, from the brief to years of use.'};
function isFm(b){return b.dataset.l==='fm'}
function inView(b){return isFm(b)===(view==='fm')}
function setView(v,quiet){v=v==='fm'?'fm':'d';$$('[data-mview]').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.mview===v)});if(v===view)return;view=v;
  var vs=size(),cy=(vs.h+mhH())/2,wy=(cy-S.y)/S.k,zk='',zf=0;Object.keys(D.zones).forEach(function(z){var a=D.zones[z];if(wy>=a[0]&&wy<a[0]+a[1]){zk=z;zf=wy-a[0]}});
  w.classList.toggle('fm',v==='fm');shell.classList.toggle('fmv',v==='fm');closePrev();layout(v);
  if(zk&&!fitted){S.y=cy-(D.zones[zk][0]+Math.min(zf,D.zones[zk][1]-20))*S.k;apply()}  /* the same row stays in the middle of the screen */
  cull();mini(1);if(fitted&&!lens.j)fit(1);
  if(v==='d'&&lens.r.indexOf('fm')>-1){lens.r.splice(lens.r.indexOf('fm'),1);var c=$('[data-role="fm"]');c&&c.setAttribute('aria-pressed','false')}
  if(lens.j&&(D.journeys[lens.j].l==='fm')!==(v==='fm'))journey('');else paintLens();
  var tc=$('[data-layer="trail"]');if(tc&&tc.checked)trail(true);
  if(!quiet){act();toast((v==='fm'?'FM: ':'Delivery: ')+VT[v])}}
$$('[data-mview]').forEach(function(x){x.addEventListener('click',function(){setView(x.dataset.mview)})});
/* ---- lenses: journey, role, stage */
/* the Journeys and Role buttons name what is chosen: "Journey: Supply duct", "Role: MEP engineer" */
function jShort(id){var t=((D.journeys[id]||{}).t||'').split(',')[0].replace(/^(A|An|The) /,'');return t.charAt(0).toUpperCase()+t.slice(1)}
function sumLab(){var j=$('.mpop[data-k="j"] .msl'),r=$('.mpop[data-k="r"] .msl');if(j)j.textContent=lens.j?'Journey: '+jShort(lens.j):'Journeys';
  if(r){var n=lens.r.length,c=n?$('[data-role="'+lens.r[0]+'"]'):null;r.textContent=!n?'Role':'Role: '+(c?c.textContent.trim():lens.r[0])+(n>1?' + '+(n-1)+' more':'')}}
var lens={j:'',r:[],s:[]};
function paintLens(){var on={},any=false,jn=lens.j&&D.journeys[lens.j];
  boxes.forEach(function(b){var ok=true;if(lens.r.length){ok=lens.r.some(function(r){return (' '+b.dataset.r+' ').indexOf(' '+r+' ')>-1})}if(ok&&lens.s.length){ok=lens.s.indexOf(b.dataset.s)>-1}on[b.dataset.id]=ok});
  if(jn){var J={};jn.steps.forEach(function(s){J[s[0]]=1});boxes.forEach(function(b){on[b.dataset.id]=!!J[b.dataset.id]})}
  any=!!(jn||lens.r.length||lens.s.length);w.classList.toggle('dim',any);
  boxes.forEach(function(b){b.classList.toggle('on',!!on[b.dataset.id])});
  var JE={};if(jn){for(var i=1;i<jn.steps.length;i++){JE[jn.steps[i-1][0]+'>'+jn.steps[i][0]]=1}}
  edges.concat(labs).forEach(function(e){var a=e.dataset.a,b=e.dataset.b;e.classList.toggle('on',jn?!!JE[a+'>'+b]:!!(on[a]&&on[b]))});
  heads.forEach(function(h){h.classList.toggle('on',!lens.s.length||lens.s.indexOf(h.dataset.s)>-1)});
  $$('.mpop').forEach(function(d){var s=d.dataset.k;d.classList.toggle('act',(s==='j'&&!!lens.j)||(s==='r'&&lens.r.length>0)||(s==='f'&&filtersOn().length>0))});sumLab();
  showFilters();
  saveView()}
$$('[data-role]').forEach(function(c){c.addEventListener('click',function(e){act();hoverHold=1;var r=c.dataset.role,i=lens.r.indexOf(r);if(i>-1)lens.r.splice(i,1);else lens.r.push(r);c.setAttribute('aria-pressed',i<0);if(lens.j)journey('');paintLens();if(r==='fm'&&i<0)setView('fm',1);
  if(lens.r.length)fitBoxes(boxes.filter(function(b){return inView(b)&&b.classList.contains('on')}));else fit(1);
  var d=c.closest('details');if(d&&d.open){d.open=false;var sm=$('summary',d);if(!e.detail&&sm)sm.focus({preventScroll:true})}})});
$$('[data-stage]').forEach(function(c){c.addEventListener('click',function(){act();var s=c.dataset.stage,i=lens.s.indexOf(s);if(i>-1)lens.s.splice(i,1);else lens.s.push(s);c.setAttribute('aria-pressed',i<0);if(lens.j)journey('');slideLab();paintLens();clearOfPanel()})});
/* stage slider: grow the project from stage 0 up to the one picked */
var ss=$('#mss'),ss0=$('#mss0'),ssl=$('#mssl'),srt=$('#mrt');
function slideLab(){if(!ss)return;var a=lens.s.map(Number).sort(function(x,y){return x-y}),lo=a.length?a[0]:0,hi=a.length?a[a.length-1]:7,run=a.every(function(x,i){return x===lo+i});
  if(ss0)ss0.value=lo;ss.value=hi;ssl.textContent=!a.length?'All stages':a.length===1?'Stage '+lo:run?'Stages '+lo+' to '+hi:'Stages '+a.join(', ');
  if(srt){var g=[];for(var i=0;i<8;i++){var c=!a.length||a.indexOf(i)>-1?'var(--fg)':'var(--line2)',p0=i*12.5+.6,p1=(i+1)*12.5-.6;g.push('transparent '+(p0-.6)+'%','transparent '+p0+'%',c+' '+p0+'%',c+' '+p1+'%','transparent '+p1+'%')}srt.style.background='linear-gradient(90deg,'+g.join(',')+')'}}
function slideSet(from){var lo=ss0?+ss0.value:0,hi=+ss.value;if(lo>hi){if(from===ss0){hi=lo;ss.value=hi}else{lo=hi;ss0.value=lo}}
  lens.s=[];if(!(lo===0&&hi===7))for(var i=lo;i<=hi;i++)lens.s.push(String(i));$$('[data-stage]').forEach(function(c){c.setAttribute('aria-pressed',lens.s.indexOf(c.dataset.stage)>-1)});if(lens.j)journey('');slideLab();paintLens()}
[ss0,ss].forEach(function(x){if(!x)return;x.addEventListener('input',function(){act();slideSet(x)});x.addEventListener('change',function(){clearOfPanel()})});
/* after a stage is picked, the map moves sideways so the Filters panel does not sit on that stage */
function clearOfPanel(){var p=$('.mfilt[open] .pop');if(!p||!p.offsetWidth||!lens.s.length)return;var r=p.getBoundingClientRect(),vr=vp.getBoundingClientRect(),v=size();
  var a=lens.s.map(Number),lo=Math.min.apply(0,a),hi=Math.max.apply(0,a),k=S.k,x0=vr.left+S.x+(D.lw+lo*D.cw)*k,x1=vr.left+S.x+(D.lw+(hi+1)*D.cw)*k;
  var L=vr.left+railW()+16,R=vr.right-16,lw=r.left-16-L,rw=R-(r.right+16),span=x1-x0,dx;
  if(r.width>v.w*.7){if(x0>=L-2&&x1<=R+2)return;fitted=0;S.x+=L+Math.max(0,(R-L-span)/2)-x0;apply(1);return}  /* a phone sheet covers the bottom: bring the stage into view above it */
  if((x1<=r.left-8&&x0>=L-2)||(x0>=r.right+8&&x1<=R+2))return;
  dx=(lw>=rw||lw>=span)?L+Math.max(0,(lw-span)/2)-x0:r.right+16+Math.max(0,(rw-span)/2)-x0;fitted=0;S.x+=dx;apply(1)}
/* ---- journeys: the path draws itself, the view glides from box to box */
var jp=$('#mjp'),jb=$('#mjbar'),js=0;
function journey(id){lens.j=id;closePrev();if(id)act();$$('[data-journey]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.journey===id&&!!id)});
  if(!id){w.classList.remove('journey');jb.hidden=true;jp.setAttribute('d','');paintLens();return}
  lens.r=[];lens.s=[];$$('[data-role],[data-stage]').forEach(function(c){c.setAttribute('aria-pressed','false')});slideLab();
  setView(D.journeys[id].l==='fm'?'fm':'d',1);lens.j=id;
  jp.setAttribute('d',D.journeys[id].d);var L=jp.getTotalLength();jp.style.strokeDasharray=L;jp.style.strokeDashoffset=L;w.classList.add('journey');jb.hidden=false;paintLens();
  var JB=D.journeys[id].steps.map(function(x){return byId[x[0]]}).filter(Boolean);fitBoxes(JB,JB[0]);step(0,1);
  $$('.mpop[open]').forEach(function(x){x.open=false})}
function step(i,nofly){var st=D.journeys[lens.j].steps;js=Math.max(0,Math.min(st.length-1,i));var b=byId[st[js][0]];
  $('#mjn').textContent=D.journeys[lens.j].t+' · step '+(js+1)+' of '+st.length;$('#mjt').textContent=$('b',b).textContent;$('#mjc').textContent=st[js][1];var jl=$('#mjl');if(jl){jl.hidden=!st[js][2];if(st[js][2]){jl.href=ROOT+st[js][2];jl.textContent=st[js][3]||'Open the lesson'}}  /* a step can link to a lesson that walks through it */
  var L=jp.getTotalLength(),cl=D.journeys[lens.j].cl,part=L*cl[js]/(cl[cl.length-1]||1);
  jp.style.strokeDashoffset=Math.max(0,L-part);boxes.forEach(function(o){o.classList.toggle('sel',o===b)});
  var tg=$('.mjstep',w)||w.appendChild(mkEl('div','mjstep'));tg.setAttribute('aria-hidden','true');tg.textContent=js+1;tg.style.left=b._x+'px';tg.style.top=(b._y+D.bh/2)+'px';if(!nofly)flyTo(b,Math.max(.8,Math.min(S.k,1.1)));setTimeout(saveView,350)}
$$('[data-journey]').forEach(function(b){b.addEventListener('click',function(e){hoverHold=1;journey(b.dataset.journey);if(b.dataset.journey&&!e.detail){var n=$('#mjbar [data-jstep="1"]');n&&n.focus({preventScroll:true})}})});
$$('[data-jstep]').forEach(function(b){b.addEventListener('click',function(){step(js+(+b.dataset.jstep))})});
var jc=$('[data-jclose]');jc&&jc.addEventListener('click',function(){journey('')});
var cn=$('#mctyn'),stdBefore=null;
function setCty(c,quiet){c=c==='in'||c==='uk'?c:'';$$('[data-cty]').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.cty===c)});
  if(!c){CTY='';delete w.dataset.cty;boxes.forEach(function(b){b.classList.remove('cty')});
    var sc=$('[data-layer="std"]');if(sc&&stdBefore!==null){sc.checked=stdBefore;layer('std',stdBefore)}stdBefore=null;if(cn)cn.textContent='';paintDetail();if(cur)showPrev(cur);paintLens();return}
  loadCty(c).then(function(j){CTY=c;w.dataset.cty=c;var n=0;
    boxes.forEach(function(b){var on=!!j.boxes[b.dataset.id];b.classList.toggle('cty',on);if(on)n++;var k=$('.mcty',b);if(!k){k=document.createElement('span');k.className='mcty';k.setAttribute('aria-hidden','true');b.appendChild(k)}k.textContent=c.toUpperCase()});
    var sc=$('[data-layer="std"]');if(sc){if(stdBefore===null)stdBefore=sc.checked;sc.checked=true;layer('std',true)}
    if(cn)cn.textContent=j.locked?j.name+': the document that governs each step comes with a pass.':j.name+': '+n+' boxes name a document of their own. '+j.about;
    loadDetail().then(paintDetail);if(cur)showPrev(cur);paintLens();
    if(!quiet)toast(j.locked?j.name+' rules come with a pass':j.name+' view: each box shows the rule for that step')},
  function(){toast('The country view could not load. Check your connection and try again.')})}
$$('[data-cty]').forEach(function(x){x.addEventListener('click',function(){act();setCty(x.dataset.cty)})});
/* ---- the Filters menu: Stage, Country, Layers and View in one place, with what is on and one Clear */
var LDEF={std:false,ticks:true,trail:false,calc:true,keys:true,flow:true},LNAME={std:'Standards on every box',ticks:'Progress ticks off',trail:'Reading trail',calc:'Calculator pins off',keys:'Key links off',flow:'Other arrows off'};
function filtersOn(){var out=[];if(lens.s.length&&typeof ssl!=='undefined'&&ssl)out.push(ssl.textContent);if(CTY)out.push(CTN[CTY]==='the UK'?'UK rules':'India rules');
  $$('[data-layer]').forEach(function(c){var n=c.dataset.layer;if(n==='std'&&CTY)return;if(n in LDEF&&c.checked!==LDEF[n])out.push(LNAME[n])});return out}
function showFilters(){var on=filtersOn(),fn=$('#mfn'),fo=$('#mfon');if(fn){fn.hidden=!on.length;fn.textContent=on.length}
  if(fo)fo.textContent=on.length?'On: '+on.join(' \u00b7 '):'No filters on.';$$('[data-fclear]').forEach(function(b){b.hidden=!on.length});
  var fd=$('.mfilt');fd&&fd.classList.toggle('act',on.length>0)}
function clearFilters(){act();lens.s=[];$$('[data-stage]').forEach(function(c){c.setAttribute('aria-pressed','false')});slideLab();
  $$('[data-layer]').forEach(function(c){var n=c.dataset.layer;if(n in LDEF&&c.checked!==LDEF[n]){c.checked=LDEF[n];layer(n,c.checked)}});
  if(CTY)setCty('');paintLens();toast('Filters cleared')}
$$('[data-fclear]').forEach(function(b){b.addEventListener('click',function(e){e.stopPropagation();clearFilters();var sm=$('.mfilt summary');sm&&sm.focus({preventScroll:true})})});
/* ---- layers */
function layer(n,v){if(n==='std'){w.classList.toggle('std',v);if(v)loadDetail().then(paintDetail);else paintDetail()}else if(n==='ticks'){w.classList.toggle('ticks',v);if(v)ticks()}else if(n==='keys')w.classList.toggle('nokeys',!v);else if(n==='calc')w.classList.toggle('nocalc',!v);else if(n==='trail')trail(v);else if(n==='flow')w.classList.toggle('noflow',!v)}
$$('[data-layer]').forEach(function(c){c.addEventListener('change',function(){act();layer(c.dataset.layer,c.checked);saveView();showFilters()});layer(c.dataset.layer,c.checked)});
/* ---- my reading trail: the boxes behind the pages you opened, oldest to newest */
var tp=$('#mtrail'),tdg=$('#mtrd'),NS='http://www.w3.org/2000/svg';
function rel(h){return String(h||'').replace(/^(\.\.\/)+/,'').replace(/[?#].*$/,'')}
function trailBoxes(){var R=[];try{R=JSON.parse(localStorage.getItem('bd-recent')||'[]')}catch(e){}
  var hs=boxes.filter(inView).map(function(b){return [b,rel(b.getAttribute('href'))]}).sort(function(a,b){return b[1].length-a[1].length}),out=[];
  R.slice().reverse().forEach(function(x){var u=rel(x.u);for(var i=0;i<hs.length;i++){if(hs[i][1]&&u.indexOf(hs[i][1])===0){if(out[out.length-1]!==hs[i][0])out.push(hs[i][0]);break}}});
  return out.slice(-12)}
function trail(on){if(!tp)return;tdg.innerHTML='';$$('.mtnum',w).forEach(function(n){n.remove()});boxes.forEach(function(b){b.classList.remove('seen')});w.classList.toggle('trail',!!on);
  if(!on){tp.setAttribute('d','');return}var T=trailBoxes();
  if(!T.length){tp.setAttribute('d','');toast('Open a few cards and your trail shows up here');return}
  var d='';T.forEach(function(b,i){var x=b._x+D.bw/2,y=b._y+D.bh/2;d+=(i?'L':'M')+x+' '+y;b.classList.add('seen');
    var n=document.createElement('span');n.className='mtnum';n.setAttribute('aria-hidden','true');n.style.left=(b._x+4)+'px';n.style.top=(b._y+4)+'px';n.textContent=i+1;w.appendChild(n)});
  tp.setAttribute('d',d)}
var tcb=$('[data-layer="trail"]');if(tcb&&tcb.checked)trail(true);
/* ---- switches */
function setDepth(v){try{localStorage.setItem('bd-depth',v)}catch(e){}$$('[data-mdepth]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.mdepth===v)});paintDetail();if(cur)showPrev(cur)}
$$('[data-mdepth]').forEach(function(b){b.addEventListener('click',function(){setDepth(b.dataset.mdepth)})});setDepth(depth());
var sw={big:function(v){w.classList.toggle('big',v);try{localStorage.setItem('bd-mapbig',v?'1':'')}catch(e){}},
  focus:function(v){H.classList.toggle('mapfocus',v);try{localStorage.setItem('bd-mapfocus',v?'1':'')}catch(e){}setTimeout(function(){apply()},50)},
  dark:function(v){var t=v?'dark':'light';H.dataset.theme=t;try{localStorage.setItem('bd-theme',t)}catch(e){}mini(1)},
  motion:function(v){H.classList.toggle('mo-off',!v);try{localStorage.setItem('bd-motion',v?'on':'off')}catch(e){}}};
$$('[data-sw]').forEach(function(c){var n=c.dataset.sw,g;try{g=n==='big'?localStorage.getItem('bd-mapbig')==='1':n==='focus'?localStorage.getItem('bd-mapfocus')==='1':n==='dark'?H.dataset.theme==='dark':!H.classList.contains('mo-off')}catch(e){}
  c.checked=!!g;if(n==='big'||n==='focus')sw[n](!!g);c.addEventListener('change',function(){sw[n](c.checked)})});
/* the header's light/dark button: redraw the mini-map and keep the menu switch in step */
window.bdThemeChanged=function(t){mini(1);$$('[data-sw=dark]').forEach(function(c){c.checked=t==='dark'})};
/* only one menu open at a time */
$$('.mpop').forEach(function(d){d.addEventListener('toggle',function(){if(d.open){$$('.mpop').forEach(function(o){if(o!==d)o.open=false});closePrev()}})});
document.addEventListener('pointerdown',function(e){if(!e.target.closest('.mpop'))$$('.mpop[open]').forEach(function(d){d.open=false})});
/* ---- search that flies to a box */
var q=$('#mq'),res=$('#mres'),hits=[],sel=0;
function norm(s){return s.toLowerCase().replace(/[^a-z0-9 ]+/g,' ')}
var IDX=boxes.map(function(b){return {b:b,t:norm($('b',b).textContent+' '+$('.mk',b).textContent+' '+ZN[b.dataset.z])}});
q.setAttribute('role','combobox');q.setAttribute('aria-controls','mres');q.setAttribute('aria-expanded','false');q.setAttribute('aria-autocomplete','list');
new MutationObserver(function(){q.setAttribute('aria-expanded',String(!res.hidden));var s=$('.sel',res);if(s&&!res.hidden){s.id=s.id||'mres-sel';q.setAttribute('aria-activedescendant',s.id)}else q.removeAttribute('aria-activedescendant')}).observe(res,{attributes:true,subtree:true,childList:true,attributeFilter:['hidden','class']});
function search(){var v=norm(q.value).trim();res.innerHTML='';hits=[];sel=0;if(!v){res.hidden=true;return}
  var words=v.split(/\s+/);hits=IDX.filter(function(o){return words.every(function(x){return o.t.indexOf(x)>-1})}).slice(0,8);
  if(DET&&hits.length<8){IDX.forEach(function(o){if(hits.length<8&&hits.indexOf(o)<0){var d=DET[o.b.dataset.id];if(d&&words.every(function(x){return norm(d.join(' ')).indexOf(x)>-1}))hits.push(o)}})}
  if(!hits.length){var p=document.createElement('button');p.type='button';p.disabled=true;p.textContent='Nothing on the map matches that yet';res.appendChild(p)}
  hits.forEach(function(o,i){var bt=document.createElement('button');bt.type='button';bt.setAttribute('role','option');bt.textContent=$('b',o.b).textContent;var sm=document.createElement('small');sm.textContent=(isFm(o.b)?'FM view':'Delivery view')+' · '+ZN[o.b.dataset.z]+' · Stage '+o.b.dataset.s;bt.appendChild(sm);if(!i)bt.classList.add('sel');bt.addEventListener('click',function(){go(o.b)});res.appendChild(bt)});res.hidden=false}
function go(b){res.hidden=true;q.blur();if(!inView(b)){if(lens.j)journey('');setView(isFm(b)?'fm':'d')}flyTo(b,Math.max(S.k,1));b.classList.remove('hit');void b.offsetWidth;b.classList.add('hit');setTimeout(function(){showPrev(b)},320)}
q.addEventListener('focus',loadDetail);
q.addEventListener('input',search);
q.addEventListener('keydown',function(e){var bs=$$('button',res);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=(sel+(e.key==='ArrowDown'?1:bs.length-1))%Math.max(1,bs.length);bs.forEach(function(b,i){b.classList.toggle('sel',i===sel)})}else if(e.key==='Enter'&&hits[sel]){e.preventDefault();go(hits[sel].b)}else if(e.key==='Escape'){res.hidden=true}});
/* ---- mini map */
var mc=$('#mminic'),mv=$('#mminiv'),mbox=$('#mmini'),mk=0,mdirty=1;
function mini(force){if(!mc||!mbox.offsetWidth)return;var cw=mbox.clientWidth,ch=mbox.clientHeight;mk=Math.min(cw/D.W,ch/D.H);var ox=(cw-D.W*mk)/2,oy=(ch-D.H*mk)/2;
  if(mdirty||force){mdirty=0;var dpr=Math.min(2,devicePixelRatio||1);mc.width=cw*dpr;mc.height=ch*dpr;var c=mc.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);var cs=getComputedStyle(H);
    c.fillStyle=cs.getPropertyValue('--bg');c.fillRect(0,0,cw,ch);c.strokeStyle=cs.getPropertyValue('--line2');c.lineWidth=1;
    Object.keys(D.zones).forEach(function(z){var y=oy+D.zones[z][0]*mk;c.beginPath();c.moveTo(ox,y);c.lineTo(ox+D.W*mk,y);c.stroke()});
    c.fillStyle=cs.getPropertyValue('--fg');boxes.forEach(function(b){if(!inView(b))return;c.globalAlpha=w.classList.contains('dim')&&!b.classList.contains('on')?.2:1;c.fillRect(ox+b._x*mk,oy+b._y*mk,D.bw*mk,D.bh*mk)});c.globalAlpha=1}
  var v=size();mv.style.left=ox+(-S.x/S.k)*mk+'px';mv.style.top=oy+(-S.y/S.k)*mk+'px';mv.style.width=v.w/S.k*mk+'px';mv.style.height=v.h/S.k*mk+'px';mini.o=[ox,oy]}
if(mbox){var md=0;function mpos(e){var r=mbox.getBoundingClientRect(),v=size();var wx=(e.clientX-r.left-mini.o[0])/mk,wy=(e.clientY-r.top-mini.o[1])/mk;S.x=v.w/2-wx*S.k;S.y=v.h/2-wy*S.k;apply()}
  mbox.addEventListener('pointerdown',function(e){md=1;try{mbox.setPointerCapture(e.pointerId)}catch(_){}mpos(e)});mbox.addEventListener('pointermove',function(e){if(md)mpos(e)});mbox.addEventListener('pointerup',function(){md=0})}
var mmb=$('[data-mmini]');function miniSet(on,save){if(!mbox)return;shell.classList.toggle('nomini',!on);if(mmb){mmb.setAttribute('aria-pressed',on?'true':'false');mmb.setAttribute('aria-label',on?'Hide the map overview':'Show the map overview');mmb.title=mmb.getAttribute('aria-label')}
  if(save)try{localStorage.setItem('bd-mmini',on?'1':'0')}catch(e){}if(on){mdirty=1;mini()}}
(function(){var on=true;try{on=localStorage.getItem('bd-mmini')!=='0'}catch(e){}miniSet(on)})();
mmb&&mmb.addEventListener('click',function(){act();miniSet(shell.classList.contains('nomini'),1)});
var _pl=paintLens;paintLens=function(){_pl();mdirty=1;mini();paintCells();levels()};
/* ---- share a view, and restore it */
function viewStr(){var v=size(),cx=(v.w/2-S.x)/S.k,cy=(v.h/2-S.y)/S.k,p=['v='+Math.round(cx)+','+Math.round(cy)+','+S.k.toFixed(2)];if(view==='fm')p.push('l=fm');
  if(lens.j)p.push('j='+lens.j);if(lens.r.length)p.push('r='+lens.r.join('.'));if(lens.s.length)p.push('s='+lens.s.join('.'));if(lens.j)p.push('st='+js);if(CTY)p.push('c='+CTY);return p.join('&')}
function saveView(){if(!live)return;var h=viewStr();try{history.replaceState(null,'','#'+h)}catch(e){}saveLast(h)}
/* where the reader stopped, for "Continue where you stopped" on the next visit; written only once they have used the map, not while the first screen is up */
var live=0,lastBox='',acted=0;
function act(){acted=1}
function saveLast(h){if(!live||!acted)return;try{localStorage.setItem('bd-map-last',JSON.stringify({h:h||viewStr(),b:lastBox,at:Date.now()}))}catch(e){}}
var sh=$('[data-share]');sh&&sh.addEventListener('click',function(){var u=location.href.split('#')[0]+'#'+viewStr();(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){toast('Link to this view copied')},function(){prompt('Copy this link',u)})});
function toast(t){hint();var el=$('#mnote');if(!el){el=document.createElement('p');el.id='mnote';el.className='mnote';el.setAttribute('role','status');hd.appendChild(el)}
  el.textContent=t;el.style.maxWidth='';var p=$('.mpop[open] .pop');if(p&&p.offsetWidth&&p.getBoundingClientRect().top<innerHeight/2){var pl=p.getBoundingClientRect().left-hd.getBoundingClientRect().left-36;if(pl>160)el.style.maxWidth=pl+'px'}  /* the words end before an open panel */
  el.classList.add('on');apply();clearTimeout(toast.t);toast.t=setTimeout(function(){el.classList.remove('on');apply()},4000)}  /* a row just below the toolbar: the stage names move down with it, so it covers no box, name or panel */
function restore(){var h=location.hash.slice(1),o={};h.split('&').forEach(function(p){var i=p.indexOf('=');if(i>0)o[p.slice(0,i)]=decodeURIComponent(p.slice(i+1))});
  if(o.l==='fm'||(o.r&&o.r.split('.').indexOf('fm')>-1))setView('fm');
  if(o.c==='in'||o.c==='uk')setCty(o.c,1);
  if(o.r){lens.r=o.r.split('.');lens.r.forEach(function(r){var c=$('[data-role="'+r+'"]');c&&c.setAttribute('aria-pressed','true')})}
  if(o.s){lens.s=o.s.split('.');lens.s.forEach(function(s){var c=$('[data-stage="'+s+'"]');c&&c.setAttribute('aria-pressed','true')});slideLab()}
  paintLens();
  if(o.j&&D.journeys[o.j]){journey(o.j);if(o.st)step(+o.st);return true}
  if(o.f){var b=byId[o.f]||$('.mb[data-ids~="'+o.f.replace(/"/g,'')+'"]',w);if(b){if(!inView(b))setView(isFm(b)?'fm':'d',1);flyTo(b,1,false);setTimeout(function(){showPrev(b)},300);return true}}
  if(o.v){var a=o.v.split(',').map(Number);if(a.length===3&&a.every(isFinite)){var v=size();S.k=clampK(a[2]);S.x=v.w/2-a[0]*S.k;S.y=v.h/2-a[1]*S.k;apply();return true}}
  if(o.r||o.s||o.c||o.l){home();if(o.r)fitBoxes(boxes.filter(function(b){return inView(b)&&b.classList.contains('on')}),null,false);return true}
  return false}
var lb=$('[data-list]');lb&&ml&&lb.addEventListener('click',function(){$$('.mpop[open]').forEach(function(d){d.open=false});ml.showModal?ml.showModal():ml.setAttribute('open','')});
ml&&ml.addEventListener('click',function(e){if(e.target===ml||e.target.closest('[data-close]'))ml.close()});
/* ---- top bar: close goes back where you came from, or home */
var xcl=$('[data-mclose]');xcl&&xcl.addEventListener('click',function(){var ref='';try{ref=document.referrer?new URL(document.referrer):''}catch(e){}
  if(ref&&ref.host===location.host&&ref.pathname!==location.pathname&&history.length>1)history.back();else location.href=ROOT});
var xad=$('[data-madjust]');xad&&xad.addEventListener('pointerdown',function(e){e.stopPropagation()});xad&&xad.addEventListener('click',function(e){e.stopPropagation();var b=$('.top [data-adjust]');b&&b.click();var p=$('#adj');if(p){if(p.parentNode!==shell){shell.appendChild(p);['pointerdown','wheel','dblclick','touchstart','keydown'].forEach(function(t){p.addEventListener(t,function(e){e.stopPropagation()},{passive:true})})}p.style.top=(mhH()+6)+'px';p.style.right='12px';p.style.zIndex='20'}});
var xmn=$('[data-mmenu]');xmn&&xmn.addEventListener('click',function(e){e.stopPropagation();var b=$('.top [data-drawer]');b&&b.click()});
/* ---- first screen: three ways in (a journey, a role, the whole map), three featured journeys, and continue where you stopped */
var st=$('#mstart'),stLast=null;
function stOpen(){return st&&!st.hidden}
function stTab(t){$$('[data-mstart-tab]',st).forEach(function(b){b.setAttribute('aria-pressed',b.dataset.mstartTab===t)});$$('[data-mstart-pane]',st).forEach(function(p){p.hidden=p.dataset.mstartPane!==t})}
function cover(){var c=stOpen()||(typeof listOn==='function'&&listOn());[$('#mvp'),$('.mzoom'),$('.mmini'),$('.mtbl'),$('#mprev')].forEach(function(x){if(x){x.inert=c;if(c)x.setAttribute('aria-hidden','true');else x.removeAttribute('aria-hidden')}})}
function stClose(to){if(!stOpen())return;st.classList.remove('on');live=1;hoverHold=1;st.hidden=true;cover();
  var f=to==='journey'?$('#mjbar [data-jstep="1"]'):to===null?null:shell;if(f)try{f.focus({preventScroll:true})}catch(e){}saveView()}
function stShow(){if(!st)return;st.style.top=mhH()+'px';setTimeout(cover,0);
  $$('[data-mst-n]',st).forEach(function(i){var J=D.journeys[i.dataset.mstN];i.textContent=J?J.steps.length+' steps':''});
  try{stLast=JSON.parse(localStorage.getItem('bd-map-last')||'null')}catch(e){stLast=null}
  var c=$('[data-mstart-cont]',st),lab=stLabel(stLast);c.hidden=!lab;if(lab)$('#mst-cont-l').textContent=lab;
  st.hidden=false;requestAnimationFrame(function(){st.classList.add('on')});var h=$('#mhint');h&&h.classList.add('gone');
  try{$('#mst-h').focus({preventScroll:true})}catch(e){}}  /* keyboard and screen-reader users land on the first screen, not behind it */
document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;if(stOpen()){e.preventDefault();stClose();return}
  if(ml&&ml.open)return;var o=$('.mpop[open]');if(o){e.preventDefault();o.open=false;var sm=$('summary',o);sm&&sm.focus({preventScroll:true})}});
function stParse(h){var o={};String(h||'').split('&').forEach(function(p){var i=p.indexOf('=');if(i>0)o[p.slice(0,i)]=decodeURIComponent(p.slice(i+1))});return o}
function stLabel(L){if(!L||!L.h)return '';var o=stParse(L.h);
  if(o.j&&D.journeys[o.j]){var J=D.journeys[o.j];return J.t+' · step '+(Math.min(+o.st||0,J.steps.length-1)+1)+' of '+J.steps.length}
  if(L.b&&byId[L.b])return 'The last box you looked at: '+$('b',byId[L.b]).textContent;
  if(o.r)return 'The boxes for '+o.r.split('.').map(function(r){return RN[r]}).filter(Boolean).join(', ');
  var v=(o.v||'').split(',');if(v.length===3&&+v[2]>=.45)return 'Your last place on the map'+(o.l==='fm'?', FM view':'');return ''}
if(st){
  $$('[data-mstart-tab]',st).forEach(function(b){b.addEventListener('click',function(){stTab(b.dataset.mstartTab)})});
  $$('[data-mstart-all]',st).forEach(function(b){b.addEventListener('click',function(){stClose();if(b.classList.contains('mst-x')&&listOn())return;if(listOn())setList(false);home(1)})});
  $$('[data-mstart-j]',st).forEach(function(b){b.addEventListener('click',function(){journey(b.dataset.mstartJ);stClose('journey')})});
  $$('[data-mstart-r]',st).forEach(function(b){b.addEventListener('click',function(){var r=b.dataset.mstartR,c=$('.mhead [data-role="'+r+'"]');stClose();if(c&&c.getAttribute('aria-pressed')!=='true')c.click();
    var n=boxes.filter(function(x){return inView(x)&&x.classList.contains('on')}).length;toast(RN[r]+': '+n+' boxes stay bright. Change it under Role.')})});
  var sj=$('[data-mstart-alljs]',st);sj&&sj.addEventListener('click',function(){stClose(null);var d=$$('.mpop').filter(function(x){return x.dataset.k==='j'})[0];if(d){d.open=true;var f=$('.mopt',d);f&&f.focus()}});
  var sc=$('[data-mstart-cont]',st);sc&&sc.addEventListener('click',function(){var L=stLast,o=stParse(L&&L.h);if(!L){stClose();return}act();if(typeof setList==='function')setList(false);lastBox=L.b||'';try{history.replaceState(null,'','#'+L.h)}catch(e){}restore();stClose(o.j?'journey':undefined);
    var b=!o.j&&L.b&&byId[L.b];if(b){if(!inView(b))setView(isFm(b)?'fm':'d',1);flyTo(b,Math.max(S.k,1));setTimeout(function(){showPrev(b)},340)}});
  st.addEventListener('click',function(e){if(e.target===st){stClose();if(!listOn())home(1)}});
  ['pointerdown','wheel','dblclick','touchstart'].forEach(function(t){st.addEventListener(t,function(e){e.stopPropagation()},{passive:true})});
  addEventListener('resize',function(){if(stOpen())st.style.top=mhH()+'px'})}
/* anything the reader does in the toolbar counts as using the map, so the first screen steps aside */
$$('.mhead summary,.mhead [data-mview],#mq').forEach(function(x){x.addEventListener(x.id==='mq'?'input':'click',function(){if(stOpen())stClose(null)})});
addEventListener('pagehide',function(){saveLast()});
/* ---- start */
addEventListener('storage',function(e){if(e.key==='bd-learned')ticks()});
function home(glide){var v0=size();if(v0.w<=760||v0.h<500){S.k=clampK(.5);S.x=6;S.y=mhH()+8;fitted=0;apply(glide)}else fit(glide)}
/* ---- phones open the map as a list grouped by stage, with the map one tap away */
var lv=document.createElement('section'),lvBtn=document.createElement('button');lv.className='mlv';lv.id='mlv';lv.setAttribute('aria-label','The map as a list, stage by stage');lv.hidden=true;
lvBtn.type='button';lvBtn.className='mlvb';lvBtn.hidden=true;lvBtn.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg><span>List</span>';
var hdEl=$('#mhead');hdEl.parentNode.insertBefore(lv,hdEl.nextSibling);shell.appendChild(lvBtn);
function phone(){return size().w<=760}
function listOn(){return !lv.hidden}
function buildList(){while(lv.firstChild)lv.removeChild(lv.firstChild);var dim=w.classList.contains('dim'),n=0;
  var top=mkEl('div','mlv-h',['div']),tt=$('div',top),h=document.createElement('h2'),p=document.createElement('p'),mb=document.createElement('button');
  h.textContent='Every topic, stage by stage';p.className='small mut';mb.type='button';mb.className='btn sm';mb.textContent='Show the map';mb.addEventListener('click',function(){act();setList(false)});
  tt.appendChild(h);tt.appendChild(p);top.appendChild(mb);lv.appendChild(top);
  STN.forEach(function(t){var inS=boxes.filter(function(b){return inView(b)&&b.dataset.s===t[0]});if(!inS.length)return;n+=inS.length;
    var sec=document.createElement('section'),sh=document.createElement('h3'),si=document.createElement('span');sec.className='mlv-s';si.textContent=t[1]+' · '+inS.length+(inS.length===1?' topic':' topics');sh.appendChild(si);sh.appendChild(document.createTextNode(t[2]));sec.appendChild(sh);
    zns.forEach(function(zn){var L=inS.filter(function(b){return b.dataset.z===zn.dataset.z});if(!L.length)return;var zh=document.createElement('h4');zh.textContent=$('b',zn).textContent;sec.appendChild(zh);var ul=document.createElement('ul');
      L.forEach(function(b){var li=document.createElement('li'),a=document.createElement('a'),k=document.createElement('span'),d=DET&&DET[b.dataset.id];a.href=b.getAttribute('href');
        var tb=document.createElement('b');tb.textContent=$('b',b).textContent;a.appendChild(tb);k.className='mut small';k.textContent=$('.mk',b).textContent.replace(/^\S\s*/,'').trim();a.appendChild(k);
        if(d){var ds=document.createElement('span');ds.className='mlv-d';ds.textContent=d[0];a.appendChild(ds)}
        if(dim&&!b.classList.contains('on'))li.className='faint';li.appendChild(a);ul.appendChild(li)});sec.appendChild(ul)});
    lv.appendChild(sec)});
  var lit=dim?boxes.filter(function(b){return inView(b)&&b.classList.contains('on')}).length:0,why=lens.j?'the journey':lens.r.length?lens.r.map(function(r){return RN[r]}).join(', '):'your filters';
  p.textContent=n+' topics in the '+(view==='fm'?'FM':'Delivery')+' view'+(dim?', '+lit+' of them for '+why+' (the rest are faded)':'')+'. Switch views above, or open the map to see how they connect.';
  var f=document.createElement('p');f.className='mlv-f';var ta=document.createElement('a');ta.href=ROOT+'map/table/';ta.textContent='Every box and arrow, as a table';f.appendChild(ta);lv.appendChild(f)}
var listWant=false,listY=0;
function setList(on,keep){if(!keep)listWant=!!on;if(listOn())listY=lv.scrollTop;on=!!on&&phone();lv.hidden=!on;shell.classList.toggle('listv',on);lvBtn.hidden=on||!phone();
  if(on){lv.style.top=mhH()+'px';buildList();lv.scrollTop=listY;loadDetail().then(function(){if(listOn()){var y=lv.scrollTop;buildList();lv.scrollTop=y}})}else{apply()}cover()}
lvBtn.addEventListener('click',function(){act();setList(true)});
addEventListener('resize',function(){if(listOn()&&!phone())setList(false,1);else if(!listOn()&&phone()&&listWant)setList(true,1);lvBtn.hidden=listOn()||!phone();if(listOn())lv.style.top=mhH()+'px'});
var _sv=setView;setView=function(v,q){_sv(v,q);if(listOn())buildList()};
var _pl2=paintLens;paintLens=function(){_pl2();if(listOn())buildList()};
var _jn=journey;journey=function(id){if(id&&listOn())setList(false);_jn(id)};
var _go=go;go=function(b){if(listOn())setList(false);_go(b)};
$$('[data-role]').forEach(function(c){c.addEventListener('click',function(){if(listOn())setList(false)},true)});
lvBtn.hidden=!phone();
ticks();if(!restore()){home();if(phone())setList(true);if(st)stShow();else live=1}else live=1;
(function(){var h=$('#mhint');if(!h)return;if(matchMedia('(pointer:coarse)').matches)h.textContent='Drag to move \u00b7 pinch to zoom \u00b7 tap a box to open it'})();
document.addEventListener('visibilitychange',function(){if(!document.hidden)ticks()});
})();
