/* bimdocs AEC map pages only (map/ and map/table/): screenshot deterrents. Styles in assets/css/mapguard.css.
   A web page cannot stop the screenshot keys, the Snipping Tool, a phone's screenshot buttons or a screen recording.
   What this does: a faint bimdocs.in watermark over the map; the map blurs out while the window is not in use
   (another app, the screenshot tool or the phone's app switcher has the focus) and comes back as soon as the window
   is used again; the Print Screen key hides the map for a moment. Right-click, long-press, drag, copy and Ctrl+P are
   already turned off on every page by site.js, and mapguard.css replaces the map with one line in print. */
(function () {
  var d = document, H = d.documentElement;
  var shell = d.getElementById('mapshell'), host = shell || d.body, pg = !shell;
  if (!host || H.classList.contains('mg-on')) return;
  H.classList.add('mg-on');

  var wm = d.createElement('div');
  wm.className = 'mgwm' + (pg ? ' pg' : '');
  wm.setAttribute('aria-hidden', 'true');
  var cv = d.createElement('div');
  cv.className = 'mgcv' + (pg ? ' pg' : '');
  cv.setAttribute('aria-hidden', 'true');
  cv.innerHTML = '<p><b>Map hidden</b>The AEC map hides while this window is not in use. Click or tap here to see it again.</p>';
  host.appendChild(wm);
  host.appendChild(cv);

  var hold = 0;
  function hide() { H.classList.add('mg-hide'); }
  function show() { if (Date.now() < hold) return; H.classList.remove('mg-hide'); }
  function maybeShow() { if (!d.hidden && d.hasFocus()) show(); }

  addEventListener('blur', hide);
  addEventListener('focus', maybeShow);
  addEventListener('pagehide', hide);
  addEventListener('pageshow', function () { setTimeout(maybeShow, 0); });
  d.addEventListener('visibilitychange', function () { if (d.hidden) hide(); else setTimeout(maybeShow, 0); });
  cv.addEventListener('pointerdown', function () { hold = 0; show(); });

  function toast(m) {
    var t = d.getElementById('toast'); if (!t) return;
    t.textContent = m; t.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 2600);
  }
  /* Print Screen: most systems take the picture before the page hears the key, so this only hides the map for a
     moment and puts a line in the clipboard in place of the picture where the browser allows it */
  function prt(e) {
    if (e.key !== 'PrintScreen' && e.keyCode !== 44) return;
    hold = Date.now() + 1500; hide();
    setTimeout(function () { hold = 0; maybeShow(); }, 1500);
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText('The AEC map is on bimdocs.in/map/').catch(function () {}); } catch (x) {}
    toast('The AEC map is for viewing on bimdocs.in.');
  }
  addEventListener('keyup', prt, true);
  addEventListener('keydown', prt, true);
})();
