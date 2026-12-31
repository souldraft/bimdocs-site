/* bimdocs reading settings: text size, line width, line spacing and light or dark, kept across every page.
   On boards it also lets the reading panel be dragged wider or narrower and the mini-map be hidden. */
(function () {
  var H = document.documentElement, KEY = 'bd-read';
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  var S = load();
  function apply() {
    H.dataset.fs = S.fs || 'm'; H.dataset.lw = S.lw || 'n'; H.dataset.lh = S.lh || 'n';
  }
  apply();

  var GROUPS = [
    ['fs', 'Text size', [['s', 'S'], ['m', 'M'], ['l', 'L'], ['xl', 'XL']]],
    ['lw', 'Line width', [['s', 'Narrow'], ['n', 'Normal'], ['w', 'Wide']]],
    ['lh', 'Line spacing', [['t', 'Tight'], ['n', 'Normal'], ['l', 'Loose']]],
    ['th', 'Theme', [['light', 'Light'], ['dark', 'Dark']]],
    ['mo', 'Motion', [['on', 'On'], ['off', 'Off']]]
  ];
  function cur(k) { if (k === 'mo') return H.classList.contains('mo-off') ? 'off' : 'on'; return k === 'th' ? (H.dataset.theme === 'dark' ? 'dark' : 'light') : (S[k] || (k === 'fs' ? 'm' : 'n')); }

  /* installing bimdocs as an app. Chrome, Edge and Android hand the page an install prompt; iPhone and iPad have none,
     so they get the Share, Add to Home Screen steps instead. Nothing shows inside the installed app itself. */
  var IP = null;
  function standalone() { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } }
  function apple() { var u = navigator.userAgent || ''; return /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1); }
  function installable() { return !standalone() && !!(IP || apple()); }
  function refresh() { foot(); if (!pop.hidden) draw(); }
  addEventListener('beforeinstallprompt', function (e) { IP = e; refresh(); });
  addEventListener('appinstalled', function () { IP = null; refresh(); if (window.bdToast) window.bdToast('bimdocs is installed. Open it from your home screen or app list.'); });
  function install() {
    if (!IP) { open(); return; }
    var p = IP; IP = null;
    function menu() { if (window.bdToast) window.bdToast('Open your browser menu and choose Install app.'); }
    try { Promise.resolve(p.prompt()).then(function () { return p.userChoice; }).then(refresh, function () { menu(); refresh(); }); } catch (e) { menu(); }
    refresh();
  }
  function foot() {
    var nav = document.querySelector('.foot .fl'); if (!nav) return;
    var a = nav.querySelector('[data-install]');
    if (!installable()) { if (a) a.parentNode.removeChild(a); return; }
    if (a) return;
    a = document.createElement('a'); a.href = '#'; a.setAttribute('role', 'button'); a.setAttribute('data-install', ''); a.textContent = 'Install the app';
    a.addEventListener('click', function (e) { e.preventDefault(); install(); });
    nav.appendChild(a);
  }

  var pop = document.createElement('div');
  pop.id = 'adj'; pop.hidden = true; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Settings');
  function draw() {
    var h = '<div class="adj-h"><b>Settings</b><button type="button" class="adj-x" aria-label="Close">&times;</button></div>';
    GROUPS.forEach(function (g) {
      h += '<div class="adj-g"><span>' + g[1] + '</span><div class="adj-o" role="radiogroup" aria-label="' + g[1] + '">';
      g[2].forEach(function (o) {
        var on = cur(g[0]) === o[0];
        h += '<button type="button" role="radio" aria-checked="' + on + '" data-k="' + g[0] + '" data-v="' + o[0] + '"' + (g[0] === 'fs' ? ' class="fs-' + o[0] + '"' : '') + '>' + o[1] + '</button>';
      });
      h += '</div></div>';
    });
    if (document.getElementById('page')) h += '<p class="adj-n">Drag the left edge of a reading panel to make it wider or narrower. Double-click the edge to reset it.</p>';
    if (installable()) {
      h += '<div class="adj-g"><span>App</span>';
      h += IP ? '<button type="button" class="adj-r adj-i" style="margin-top:0">Install bimdocs on this device</button><p class="adj-n" style="margin-top:6px">It opens full screen like an app and keeps the pages you have read for reading offline.</p>'
        : '<p class="adj-n" style="margin-top:0">To install bimdocs, tap the Share button, then Add to Home Screen. It opens full screen like an app and keeps the pages you have read for reading offline.</p>';
      h += '</div>';
    }
    h += '<button type="button" class="adj-r">Reset to default</button>';
    var soc = document.querySelectorAll('.top .nav-soc');
    if (soc.length) { h += '<div class="adj-l">'; soc.forEach(function (a) { h += '<a href="' + a.getAttribute('href') + '" target="_blank" rel="noopener">' + a.textContent + '</a>'; }); h += '</div>'; }
    pop.innerHTML = h;
  }
  pop.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('adj-x')) { close(); return; }
    if (b.classList.contains('adj-i')) { install(); return; }
    if (b.classList.contains('adj-r')) { S = {}; save(S); apply(); try { localStorage.removeItem('bd-pw'); localStorage.removeItem('bd-theme'); } catch (x) {} var dk = false; try { dk = matchMedia('(prefers-color-scheme: dark)').matches; } catch (x) {} if (window.bdSetTheme) window.bdSetTheme(dk ? 'dark' : 'light', false); else H.dataset.theme = dk ? 'dark' : 'light'; H.style.removeProperty('--pw'); draw(); return; }
    var k = b.dataset.k, v = b.dataset.v; if (!k) return;
    if (k === 'mo') { if (cur('mo') !== v) { try { localStorage.setItem('bd-motion', v); } catch (x) {} location.reload(); } return; }
    if (k === 'th') { if (window.bdSetTheme) window.bdSetTheme(v, true); else { H.dataset.theme = v; try { localStorage.setItem('bd-theme', v); } catch (x) {} } }
    else { S[k] = v; save(S); apply(); }
    draw();
    var f = pop.querySelector('[data-k="' + k + '"][data-v="' + v + '"]'); f && f.focus();
  });
  var btn;
  function open() { S = load(); draw(); pop.hidden = false; btn && btn.setAttribute('aria-expanded', 'true'); var f = pop.querySelector('[aria-checked=true]'); f && f.focus(); }
  function close() { if (pop.hidden) return; pop.hidden = true; btn && (btn.setAttribute('aria-expanded', 'false'), btn.focus()); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) { e.stopPropagation(); close(); } }, true);
  document.addEventListener('pointerdown', function (e) { if (!pop.hidden && !pop.contains(e.target) && !(btn && btn.contains(e.target))) close(); });

  function mount() {
    document.body.appendChild(pop);
    btn = document.querySelector('[data-adjust]');
    if (btn) { btn.setAttribute('aria-expanded', 'false'); btn.addEventListener('click', function () { pop.hidden ? open() : close(); }); }
    board();
    foot();
  }

  /* boards: a reading panel you can drag wider or narrower, and a mini-map you can hide */
  function board() {
    var pg = document.getElementById('page'); if (!pg) return;
    var MIN = 340, KEYW = 'bd-pw';
    function maxW() { return Math.max(MIN, innerWidth - 120); }
    function setW(w) { w = Math.round(Math.min(maxW(), Math.max(MIN, w))); H.style.setProperty('--pw', w + 'px'); return w; }
    try { var w0 = +localStorage.getItem(KEYW); if (w0) setW(w0); } catch (e) {}
    var g = document.createElement('div');
    g.id = 'pgrip'; g.setAttribute('role', 'separator'); g.setAttribute('aria-orientation', 'vertical'); g.tabIndex = 0;
    g.setAttribute('aria-label', 'Drag to resize the reading panel. Double-click to reset.'); g.title = 'Drag to resize · double-click to reset';
    pg.appendChild(g);
    var drag = false;
    g.addEventListener('pointerdown', function (e) { drag = true; g.setPointerCapture(e.pointerId); H.classList.add('pgdrag'); e.preventDefault(); });
    g.addEventListener('pointermove', function (e) { if (drag) { setW(innerWidth - e.clientX); dispatchEvent(new Event('resize')); } });
    function end() { if (!drag) return; drag = false; H.classList.remove('pgdrag'); try { localStorage.setItem(KEYW, parseInt(getComputedStyle(H).getPropertyValue('--pw'))); } catch (e) {} dispatchEvent(new Event('resize')); }
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
    g.addEventListener('dblclick', function () { H.style.removeProperty('--pw'); try { localStorage.removeItem(KEYW); } catch (e) {} dispatchEvent(new Event('resize')); });
    g.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); var w = pg.getBoundingClientRect().width;
      try { localStorage.setItem(KEYW, setW(w + (e.key === 'ArrowLeft' ? 40 : -40))); } catch (x) {}
      dispatchEvent(new Event('resize'));
    });
    var mm = document.getElementById('mm');
    if (mm) {
      var b = document.createElement('button');
      b.id = 'mmx'; b.type = 'button';
      function st(hide) { H.classList.toggle('nomm', hide); b.textContent = hide ? 'Mini-map' : '×'; b.setAttribute('aria-label', hide ? 'Show the mini-map' : 'Hide the mini-map'); b.title = b.getAttribute('aria-label'); b.setAttribute('aria-pressed', String(!hide)); }
      var hid = false; try { hid = localStorage.getItem('bd-mm') === '0'; } catch (e) {}
      st(hid);
      b.addEventListener('click', function () { hid = !hid; st(hid); try { localStorage.setItem('bd-mm', hid ? '0' : '1'); } catch (e) {} });
      document.body.appendChild(b);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
