/* bimdocs workflow lessons: the six visual kinds (layers, scenarios, group, sliders, record, section)
   and the "In this lesson" scroll spy. Quizzes, theme, Mark as learned and Save stay in site.js.
   Every figure reads its own JSON (script.wl-cfg) written by scripts/build-lessons. Drawings are in
   millimetres, y up, drawn to scale. Expressions use the same grammar as scripts/_lessonexpr.py and are
   never passed to eval or Function. A figure whose config fails keeps its pre-rendered text. */
(function () {
  'use strict';

  /* ---------- expressions: the twin of scripts/_lessonexpr.py ---------- */
  var FUNCS = { min: 1, max: 1, abs: 1, round: 1, floor: 1, ceil: 1, n: 1 };
  var TOK = /\s*(?:(\d+\.\d*|\.\d+|\d+)|'([^']*)'|([A-Za-z_][A-Za-z0-9_]*)|(&&|\|\||<=|>=|==|!=|[-+*\/%<>!?:(),]))/y;
  var LEVELS = [['||'], ['&&'], ['==', '!='], ['<', '<=', '>', '>='], ['+', '-'], ['*', '/', '%']];
  var own = Object.prototype.hasOwnProperty;

  function ExprError(msg) { var e = new Error(msg); e.name = 'ExprError'; return e; }

  function tokens(src) {
    src = String(src);
    var out = [], pos = 0, m;
    while (pos < src.length) {
      if (src.slice(pos).trim() === '') break;
      TOK.lastIndex = pos;
      m = TOK.exec(src);
      if (!m) throw ExprError('cannot read "' + src + '" at "' + src.slice(pos, pos + 12) + '"');
      pos = TOK.lastIndex;
      if (m[1] !== undefined) out.push(['num', parseFloat(m[1])]);
      else if (m[2] !== undefined) out.push(['str', m[2]]);
      else if (m[3] !== undefined) out.push(['id', m[3]]);
      else out.push(['op', m[4]]);
    }
    out.push(['end', null]);
    return out;
  }

  function isOp(k, op) { return k[0] === 'op' && k[1] === op; }

  function Parser(src) { this.src = src; this.t = tokens(src); this.i = 0; }
  Parser.prototype.peek = function () { return this.t[Math.min(this.i, this.t.length - 1)]; };
  Parser.prototype.take = function (op) {
    var k = this.peek();
    if (op !== undefined && !isOp(k, op)) throw ExprError('expected "' + op + '" in "' + this.src + '"');
    this.i++;
    return k;
  };
  Parser.prototype.parse = function () {
    var e = this.ternary();
    if (this.peek()[0] !== 'end') throw ExprError('unexpected "' + this.peek()[1] + '" in "' + this.src + '"');
    return e;
  };
  Parser.prototype.ternary = function () {
    var c = this.binary(0);
    if (isOp(this.peek(), '?')) {
      this.take();
      var a = this.ternary();
      this.take(':');
      var b = this.ternary();
      return ['if', c, a, b];
    }
    return c;
  };
  Parser.prototype.binary = function (lv) {
    if (lv === LEVELS.length) return this.unary();
    var a = this.binary(lv + 1);
    while (this.peek()[0] === 'op' && LEVELS[lv].indexOf(this.peek()[1]) >= 0) {
      var op = this.take()[1];
      a = ['bin', op, a, this.binary(lv + 1)];
    }
    return a;
  };
  Parser.prototype.unary = function () {
    var k = this.peek();
    if (isOp(k, '-') || isOp(k, '!')) { this.take(); return ['un', k[1], this.unary()]; }
    return this.atom();
  };
  Parser.prototype.atom = function () {
    var k = this.take();
    if (k[0] === 'num' || k[0] === 'str') return k;
    if (isOp(k, '(')) { var e = this.ternary(); this.take(')'); return e; }
    if (k[0] === 'id') {
      if (isOp(this.peek(), '(')) {
        if (!own.call(FUNCS, k[1])) throw ExprError('unknown function "' + k[1] + '" in "' + this.src + '"');
        this.take();
        var args = [];
        if (!isOp(this.peek(), ')')) {
          args.push(this.ternary());
          while (isOp(this.peek(), ',')) { this.take(); args.push(this.ternary()); }
        }
        this.take(')');
        return ['call', k[1], args];
      }
      return ['id', k[1]];
    }
    throw ExprError('unexpected "' + k[1] + '" in "' + this.src + '"');
  };

  var cache = {};
  function parse(src) {
    if (typeof src === 'number') return ['num', src];
    if (typeof src === 'boolean') return ['num', src ? 1 : 0];
    src = String(src);
    if (!own.call(cache, src)) cache[src] = new Parser(src).parse();
    return cache[src];
  }

  function truthy(v) { return !(v === 0 || v === ''); }

  function groupIn(x) {
    var v = Math.floor(Math.abs(x) + 0.5), s = String(v);
    if (s.length > 3) {
      var head = s.slice(0, -3), tail = s.slice(-3), parts = [];
      while (head.length > 2) { parts.unshift(head.slice(-2)); head = head.slice(0, -2); }
      if (head) parts.unshift(head);
      s = parts.join(',') + ',' + tail;
    }
    return (x < 0 && v ? '-' : '') + s;
  }

  /* Python's '%.2f' rounds an exact tie (x.125, x.375, x.625, x.875) to even; toFixed rounds it up. */
  function fix2(v) {
    var a = Math.abs(v), e = a * 8;
    if (e === Math.floor(e) && e % 2 === 1 && a < 1e15) {
      var f = Math.floor(a * 100), r = (f % 2 === 0 ? f : f + 1) / 100;
      return (v < 0 ? '-' : '') + r.toFixed(2);
    }
    return v.toFixed(2);
  }

  function fmt(v) {
    if (typeof v === 'string') return v;
    if (Math.abs(v - Math.round(v)) < 1e-9) { var r = Math.round(v); return String(r === 0 ? 0 : r); }
    return fix2(v).replace(/0+$/, '').replace(/\.$/, '');
  }

  function num(v, src) {
    if (typeof v === 'string') throw ExprError('"' + src + '" uses text where a number is needed');
    return v;
  }

  function evaluate(src, env) {
    var tree = parse(src);
    function ev(t) {
      var k = t[0], x, y, v, a;
      if (k === 'num' || k === 'str') return t[1];
      if (k === 'id') {
        if (!own.call(env, t[1])) throw ExprError('unknown name "' + t[1] + '" in "' + src + '"');
        v = env[t[1]];
        if (typeof v === 'boolean') return v ? 1 : 0;
        if (typeof v !== 'number' && typeof v !== 'string') throw ExprError('"' + t[1] + '" has no value in "' + src + '"');
        return v;
      }
      if (k === 'un') {
        v = ev(t[2]);
        return t[1] === '!' ? (truthy(v) ? 0 : 1) : -num(v, src);
      }
      if (k === 'if') return truthy(ev(t[1])) ? ev(t[2]) : ev(t[3]);
      if (k === 'call') {
        a = t[2].map(ev);
        var f = t[1];
        if (!a.length && f !== 'min' && f !== 'max') throw ExprError(f + '() needs a value in "' + src + '"');
        if (f === 'n') return groupIn(num(a[0], src));
        a = a.map(function (z) { return num(z, src); });
        if (f === 'min' || f === 'max') {
          if (!a.length) throw ExprError(f + '() needs a value in "' + src + '"');
          return Math[f].apply(Math, a);
        }
        if (f === 'abs') return Math.abs(a[0]);
        if (f === 'round') return Math.floor(a[0] + 0.5);
        if (f === 'floor') return Math.floor(a[0]);
        return Math.ceil(a[0]);
      }
      var op = t[1];
      if (op === '&&') { x = ev(t[2]); return truthy(x) ? ev(t[3]) : x; }
      if (op === '||') { x = ev(t[2]); return truthy(x) ? x : ev(t[3]); }
      x = ev(t[2]); y = ev(t[3]);
      if (op === '==') return x === y ? 1 : 0;
      if (op === '!=') return x !== y ? 1 : 0;
      if (op === '+' && (typeof x === 'string' || typeof y === 'string')) return fmt(x) + fmt(y);
      x = num(x, src); y = num(y, src);
      if (op === '+') return x + y;
      if (op === '-') return x - y;
      if (op === '*') return x * y;
      if (op === '/') { if (y === 0) throw ExprError('division by zero in "' + src + '"'); return x / y; }
      if (op === '%') { if (y === 0) throw ExprError('division by zero in "' + src + '"'); return x % y; }
      if (op === '<') return x < y ? 1 : 0;
      if (op === '<=') return x <= y ? 1 : 0;
      if (op === '>') return x > y ? 1 : 0;
      return x >= y ? 1 : 0;
    }
    return ev(tree);
  }

  function render(text, env) {
    return String(text == null ? '' : text).replace(/\{([^{}]+)\}/g, function (_, e) { return fmt(evaluate(e, env)); });
  }

  /* inline HTML is allowed in lesson text; [[2]] becomes a citation link */
  function rich(text, env) {
    return render(text, env).replace(/\[\[(\d+)\]\]/g, '<sup><a href="#wl-ref-$1">[$1]</a></sup>');
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function assign(t) {
    for (var i = 1; i < arguments.length; i++) {
      var s = arguments[i];
      if (s) for (var k in s) if (own.call(s, k)) t[k] = s[k];
    }
    return t;
  }

  /* ---------- drawing ---------- */
  var FILL = {
    paper: ['var(--paper)', 'var(--fg)', 1.5],
    bg: ['var(--bg)', 'var(--fg)', 1.5],
    solid: ['var(--fg)', 'var(--fg)', 0],
    soft: ['var(--soft2)', 'var(--fg)', 1],
    concrete: ['url(#@-c)', 'var(--fg)', 0],
    hot: ['url(#@-h)', 'var(--wl-hot)', 2],
    insulation: ['url(#@-i)', 'var(--mut)', 1],
    none: ['none', 'var(--fg)', 1.5],
    hotfill: ['var(--wl-hot)', 'var(--wl-hot)', 0],
    hotbg: ['var(--wl-hotbg)', 'var(--wl-hot)', 3]
  };
  var INK = { fg: 'var(--fg)', mut: 'var(--mut)', line: 'var(--line2)', hot: 'var(--wl-hot)', bg: 'var(--bg)', paper: 'var(--paper)' };

  function f2(v) { return Math.round(v * 100) / 100; }

  function defs(id) {
    return '<defs>' +
      '<pattern id="' + id + '-h" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" style="fill:var(--wl-hotbg)"/><path d="M0 0V7" style="stroke:var(--wl-hot);stroke-width:2.4"/></pattern>' +
      '<pattern id="' + id + '-c" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" style="fill:var(--soft2)"/><path d="M2 4h1.5M9 10h1.5M6 1.5h1" style="stroke:var(--mut);stroke-width:1.2"/></pattern>' +
      '<pattern id="' + id + '-i" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5L5 0" style="stroke:var(--mut);stroke-width:.9"/></pattern>' +
      '</defs>';
  }

  function paint(style, sw, id) {
    var p = FILL[style || 'paper'];
    if (!p) throw new Error('unknown style "' + style + '"');
    var w = sw === undefined ? p[2] : sw;
    return 'style="fill:' + p[0].replace('@', id) + ';stroke:' + (w > 0 ? p[1] : 'none') + (w > 0 ? ';stroke-width:' + f2(w) : '') + '"';
  }

  function ink(c, dflt) {
    var v = INK[c || dflt];
    if (!v) throw new Error('unknown colour "' + c + '"');
    return v;
  }

  function txt(x, y, s, o) {
    return '<text x="' + f2(x) + '" y="' + f2(y) + '" text-anchor="' + (o.anchor || 'middle') + '" style="font-size:' + (o.size || 13) + 'px;font-weight:' + (o.weight || 500) + ';fill:' + o.fill + '">' + s + '</text>';
  }

  /* view: scale and visible window for this width */
  function viewFor(sc, W, env) {
    var V = function (x) { return num(evaluate(x, env), x); };
    var small = sc.small_below && W < V(sc.small_below) ? 1 : 0;
    var v = (small && sc.small_view) || sc.view || {};
    var r = { W: W, small: small };
    if (sc.fit === 'height') {
      var h = V(small && sc.small_height ? sc.small_height : (sc.height || 400)), pad = V(sc.pad || 0);
      var x0 = V(v.x0 !== undefined ? v.x0 : (v.x ? v.x[0] : 0)), y0 = V(v.y[0]), y1 = V(v.y[1]);
      r.s = (h - 2 * pad) / (y1 - y0);
      r.vx0 = x0; r.vx1 = x0 + W / r.s; r.vy0 = y0 - pad / r.s; r.vy1 = y1 + pad / r.s; r.H = h;
    } else {
      r.vx0 = V(v.x[0]); r.vx1 = V(v.x[1]); r.vy0 = V(v.y[0]); r.vy1 = V(v.y[1]);
      r.s = W / (r.vx1 - r.vx0); r.H = (r.vy1 - r.vy0) * r.s;
    }
    if (!(r.s > 0) || !isFinite(r.s)) throw new Error('scene view gives no scale');
    r.px = 1 / r.s;
    return r;
  }

  function drawItems(items, env, c) {
    var g = '';
    for (var i = 0; i < (items || []).length; i++) g += drawEl(items[i], env, c);
    return g;
  }

  function drawEl(el0, env, c) {
    var e = (c.small && el0.small) ? assign({}, el0, el0.small) : el0;
    if (e.show !== undefined && !truthy(evaluate(e.show, env))) return '';
    var N = function (k, d) {
      var v = e[k];
      if (v === undefined || v === null) return d;
      return num(evaluate(v, env), v);
    };
    var op = N('op', 1);
    if (op <= 0) return '';
    var s = c.s, X = c.X, Y = c.Y, g = '', t;
    switch (e.el) {
      case 'rect': {
        var x = N('x', 0), y = N('y', 0), w = N('w', 0), h = N('h', 0);
        if (w < 0) { x += w; w = -w; }
        if (h < 0) { y += h; h = -h; }
        var rx = N('rx', 0);
        g = '<rect x="' + f2(X(x)) + '" y="' + f2(Y(y + h)) + '" width="' + f2(w * s) + '" height="' + f2(h * s) + '"' + (rx ? ' rx="' + rx + '"' : '') + ' ' + paint(e.style, e.sw === undefined ? undefined : N('sw'), c.id) + '/>';
        break;
      }
      case 'line': {
        var d = '';
        (e.pts || []).forEach(function (p, i) {
          d += (i ? 'L' : 'M') + f2(X(num(evaluate(p[0], env), p[0]))) + ' ' + f2(Y(num(evaluate(p[1], env), p[1])));
        });
        var dash = e.dash !== undefined ? render(e.dash, env).trim() : '';
        g = '<path d="' + d + '" style="fill:none;stroke:' + ink(e.style, 'fg') + ';stroke-width:' + f2(N('sw', 1)) + (dash && dash !== '0' ? ';stroke-dasharray:' + esc(dash) : '') + '"/>';
        break;
      }
      case 'text': {
        var tx = X(N('x', 0)) + N('dx', 0), ty = Y(N('y', 0)) + N('dy', 0), size = N('size', 13), an = e.anchor || 'middle';
        if (e.box) {
          var bw = num(evaluate(e.box[0], env), e.box[0]), bh = num(evaluate(e.box[1], env), e.box[1]);
          var bx = an === 'start' ? tx - 6 : an === 'end' ? tx + 6 - bw : tx - bw / 2;
          g += '<rect x="' + f2(bx) + '" y="' + f2(ty - size * 0.35 - bh / 2) + '" width="' + f2(bw) + '" height="' + f2(bh) + '" rx="4" style="fill:var(--paper)"/>';
        }
        g += txt(tx, ty, esc(render(e.text, env)), { anchor: an, size: size, weight: N('weight', 500), fill: ink(e.color, 'fg') });
        break;
      }
      case 'dim': {
        var dx0 = X(N('x', 0)), a = Y(N('y1', 0)), b = Y(N('y2', 0)), side = N('side', 1), col = ink(e.color, 'fg');
        g = '<path d="M' + f2(dx0) + ' ' + f2(a) + 'V' + f2(b) + 'M' + f2(dx0 - 5) + ' ' + f2(a) + 'h10M' + f2(dx0 - 5) + ' ' + f2(b) + 'h10" style="fill:none;stroke:' + col + ';stroke-width:' + f2(N('sw', 1.3)) + '"/>';
        g += txt(dx0 + side * N('dx', 9), (a + b) / 2 + N('dy', 4), esc(render(e.label, env)), { anchor: side > 0 ? 'start' : 'end', size: N('size', 13), weight: N('weight', 600), fill: col });
        break;
      }
      case 'hdim': {
        var hy = Y(N('y', 0)), h1 = X(N('x1', 0)), h2 = X(N('x2', 0)), hs = N('side', 1), hc = ink(e.color, 'fg');
        g = '<path d="M' + f2(h1) + ' ' + f2(hy) + 'H' + f2(h2) + 'M' + f2(h1) + ' ' + f2(hy - 5) + 'v10M' + f2(h2) + ' ' + f2(hy - 5) + 'v10" style="fill:none;stroke:' + hc + ';stroke-width:' + f2(N('sw', 1.3)) + '"/>';
        g += txt((h1 + h2) / 2 + N('dx', 0), hs > 0 ? hy - 8 + N('dy', 0) : hy + 18 + N('dy', 0), esc(render(e.label, env)), { size: N('size', 13), weight: N('weight', 600), fill: hc });
        break;
      }
      case 'circle':
        g = '<circle cx="' + f2(X(N('x', 0))) + '" cy="' + f2(Y(N('y', 0))) + '" r="' + f2(N('r', 6)) + '" ' + paint(e.style || 'none', e.sw === undefined ? undefined : N('sw'), c.id) + '/>';
        break;
      case 'mark': {
        var mx = X(N('x', 0)), my = Y(N('y', 0)), z = N('size', 8), q = z / 2;
        g = '<path d="M' + f2(mx - q) + ' ' + f2(my - q) + 'l' + z + ' ' + z + 'M' + f2(mx + q) + ' ' + f2(my - q) + 'l' + (-z) + ' ' + z + '" style="fill:none;stroke:' + ink(e.style, 'hot') + ';stroke-width:' + f2(N('sw', 2)) + '"/>';
        break;
      }
      case 'person': {
        var k = N('h', 1700) / 1700, S = s * k, px0 = X(N('x', 0)), fy = N('y', 0);
        var P = function (zz) { return f2(Y(fy + zz * k)); }, m = function (v) { return f2(v * S); };
        g = '<g style="fill:' + ink(e.color, 'fg') + '"><circle cx="' + f2(px0) + '" cy="' + P(1590) + '" r="' + m(115) + '"/><path d="M' + f2(px0 - 200 * S) + ' ' + P(1420) +
          'q' + m(200) + ' ' + m(-70) + ' ' + m(400) + ' 0l' + m(20) + ' ' + m(600) + 'h' + m(-90) + 'l' + m(-30) + ' ' + m(820) + 'h' + m(-80) + 'l' + m(-20) + ' ' + m(-700) +
          'l' + m(-20) + ' ' + m(700) + 'h' + m(-80) + 'l' + m(-30) + ' ' + m(-820) + 'h' + m(-90) + 'z"/></g>';
        break;
      }
      case 'bookcase': {
        var bx0 = N('x', 0), by0 = N('y', 0), bw0 = N('w', 600), bh0 = N('h', 2000), seed = N('seed', 0), shelves = Math.max(1, Math.floor(bh0 / 500)), sh = bh0 / shelves;
        g = '<rect x="' + f2(X(bx0)) + '" y="' + f2(Y(by0 + bh0)) + '" width="' + f2(bw0 * s) + '" height="' + f2(bh0 * s) + '" style="fill:none;stroke:var(--mut);stroke-width:1.5"/>';
        for (var r = 0; r < shelves; r++) {
          var ly = by0 + r * sh;
          g += '<path d="M' + f2(X(bx0)) + ' ' + f2(Y(ly)) + 'h' + f2(bw0 * s) + '" style="fill:none;stroke:var(--mut);stroke-width:1"/>';
          for (var bk = 0; 35 + bk * 78 + 55 <= bw0; bk++) {
            var tall = Math.min(sh - 40, 250 + ((bk * 37 + r * 53 + seed * 29) % 130));
            g += '<rect x="' + f2(X(bx0 + 35 + bk * 78)) + '" y="' + f2(Y(ly + tall)) + '" width="' + f2(55 * s) + '" height="' + f2(tall * s) + '" style="fill:' + ((bk + r + seed) % 3 ? 'var(--line2)' : 'var(--mut)') + '"/>';
          }
        }
        break;
      }
      case 'repeat': {
        var n = Math.floor(N('n', 0)), nm = e['var'] || 'i';
        if (n > 2000) throw new Error('repeat of ' + n + ' is too many');
        for (var i = 0; i < n; i++) {
          var sub = assign({}, env); sub[nm] = i;
          g += drawItems(e.items, sub, c);
        }
        break;
      }
      case 'group':
        g = drawItems(e.items, env, c);
        break;
      default:
        throw new Error('unknown element "' + e.el + '"');
    }
    return op < 1 ? '<g opacity="' + f2(op) + '">' + g + '</g>' : g;
  }

  function drawScene(svg, sc, env, view, id) {
    var c = {
      s: view.s, small: view.small, id: id,
      X: function (x) { return (x - view.vx0) * view.s; },
      Y: function (y) { return (view.vy1 - y) * view.s; }
    };
    var g = defs(id) + drawItems(sc.elements, env, c);
    svg.setAttribute('viewBox', '0 0 ' + f2(view.W) + ' ' + f2(view.H));
    svg.innerHTML = g;
  }

  /* ---------- one figure ---------- */
  var uid = 0;
  function setupFigure(fig) {
    var cfgEl = fig.querySelector('script.wl-cfg');
    if (!cfgEl) throw new Error('no script.wl-cfg');
    var V = JSON.parse(cfgEl.textContent);
    var kind = V.kind || fig.getAttribute('data-wl-kind');
    var sc = V.scene && typeof V.scene === 'object' ? V.scene : null;
    if (V.scene && !sc) throw new Error('scene "' + V.scene + '" is not resolved inline');
    var id = fig.id || ('wl-f' + (++uid));
    var base = assign({}, sc && sc.params, V.params);
    var derived = ((sc && sc.derived) || []).concat(V.derived || []);
    var messages = V.messages || [], checks = V.checks || [];
    var svg = fig.querySelector('svg.wl-svg'), ctl = fig.querySelector('.wl-ctl'), rng = fig.querySelector('.wl-rng');
    var res = fig.querySelector('.wl-res'), chks = fig.querySelector('.wl-chks'), rec = fig.querySelector('dl.wl-rec');
    var added = [], btns = [], ranges = [], k = 0, p;

    function make(tag, cls, before, parent) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      (parent || fig).insertBefore(n, before || null);
      added.push(n);
      return n;
    }
    function after(node) { return node ? node.nextSibling : null; }

    if (sc && !svg) throw new Error('no svg.wl-svg');
    if (!res && (messages.length || kind === 'record')) {
      res = make('div', 'wl-res', after(rng || ctl || svg));
      res.setAttribute('aria-live', 'polite');
    }
    if (!chks && checks.length) chks = make('div', 'wl-chks', after(res));
    if (kind === 'record' && !rec) { rec = make('dl', 'wl-rec', after(ctl)); }
    if (kind !== 'section' && !ctl) ctl = make('div', 'wl-ctl', after(rng || fig.querySelector('.wl-nojs') || svg || fig.querySelector('.wl-cap')));
    if (ctl) {
      ctl.setAttribute('role', 'group');
      if (!ctl.getAttribute('aria-label')) ctl.setAttribute('aria-label', V.caption || 'Controls');
    }

    function button(label, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-i', i);
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = label;
      btns.push(b);
      return b;
    }

    var kids = [];
    if (kind === 'layers') {
      p = assign({}, base);
      (V.toggles || []).forEach(function (t, i) {
        if (!own.call(p, t.param)) throw new Error('toggle param "' + t.param + '" has no starting value');
        kids.push(button(t.label, i));
      });
    } else if (kind === 'scenarios' || kind === 'group') {
      var ch = V.choices || [];
      if (!ch.length) throw new Error('no choices');
      k = V.initial || 0;
      p = assign({}, base, ch[k].set);
      ch.forEach(function (c, i) { kids.push(button(c.label, i)); });
    } else if (kind === 'sliders') {
      p = assign({}, base);
      if (!rng) rng = make('div', 'wl-rng', ctl);
      (V.ranges || []).forEach(function (r) {
        if (!own.call(p, r.param)) throw new Error('range param "' + r.param + '" has no starting value');
        var lab = document.createElement('label'), sp = document.createElement('span'), out = document.createElement('output'), inp = document.createElement('input');
        sp.className = 'wl-rl'; out.className = 'wl-out';
        inp.type = 'range'; inp.min = r.min; inp.max = r.max; inp.step = r.step || 1; inp.value = p[r.param];
        lab.appendChild(sp); lab.appendChild(out); lab.appendChild(inp);
        ranges.push({ r: r, lab: lab, sp: sp, out: out, inp: inp });
        inp.addEventListener('input', function () { p[r.param] = +inp.value; update(); });
      });
      (V.presets || []).forEach(function (pr, i) { kids.push(button(pr.label, i)); });
    } else if (kind === 'record') {
      p = assign({}, base);
      var st = V.stages || [];
      if (!st.length) throw new Error('no stages');
      k = V.initial || 0;
      st.forEach(function (s, i) { kids.push(button((i + 1) + '. ' + s.label, i)); });
    } else if (kind === 'section') {
      p = assign({}, base);
    } else {
      throw new Error('unknown kind "' + kind + '"');
    }

    function envFor() {
      var env = assign({}, p), view = null;
      if (sc) {
        var W = Math.max(+(sc.min_width || 300), svg.clientWidth || 680);
        view = viewFor(sc, W, env);
        ['W', 'small', 's', 'px', 'vx0', 'vx1', 'vy0', 'vy1'].forEach(function (n) { env[n] = view[n]; });
      }
      derived.forEach(function (d) { env[d[0]] = evaluate(d[1], env); });
      return { env: env, view: view };
    }

    function same(a, b) { return Math.abs(+a - +b) < 1e-9; }

    function update() {
      var E = envFor(), env = E.env;
      if (sc) drawScene(svg, sc, env, E.view, id);
      ranges.forEach(function (x) {
        var r = x.r;
        if (+x.inp.value !== +p[r.param]) x.inp.value = p[r.param];
        x.sp.innerHTML = rich(r.label, env);
        x.out.innerHTML = rich(r.output !== undefined ? r.output : '{' + r.param + '}', env);
        x.inp.setAttribute('aria-valuetext', x.out.textContent);
      });
      btns.forEach(function (b, i) {
        var on;
        if (kind === 'layers') on = truthy(p[V.toggles[i].param]);
        else if (kind === 'sliders') {
          var set = V.presets[i].set || {};
          on = Object.keys(set).every(function (key) { return same(set[key], p[key]); });
        } else on = i === k;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (res) {
        var title = '', text = '', bad = false, hit = false;
        if (kind === 'record') {
          var s = V.stages[k];
          title = s.title; text = s.text; hit = true;
        } else {
          for (var i = 0; i < messages.length; i++) {
            var m = messages[i];
            if (m.when === undefined || m.when === '' || truthy(evaluate(m.when, env))) {
              title = m.title; text = m.text; bad = m.bad !== undefined && m.bad !== '' && truthy(evaluate(m.bad, env)); hit = true;
              break;
            }
          }
        }
        res.className = 'wl-res' + (bad ? ' wl-bad' : '');
        res.innerHTML = hit ? '<b>' + rich(title, env) + '</b>' + rich(text, env) : '';
        res.hidden = !messages.length && kind !== 'record';
      }
      if (chks && checks.length) {
        chks.innerHTML = checks.map(function (c) {
          var ok = truthy(evaluate(c.pass, env));
          return '<div class="wl-chk' + (ok ? '' : ' wl-no') + '"><b>' + (ok ? '✓ ' : '✗ ') + rich(c.title, env) + '</b>' + rich(c.text, env) + '</div>';
        }).join('');
      }
      if (rec && kind === 'record') {
        var cur = V.stages[k].fields || {}, prev = k > 0 ? (V.stages[k - 1].fields || {}) : null;
        rec.innerHTML = Object.keys(cur).map(function (f) {
          var ch = prev && prev[f] !== cur[f], c = ch ? ' class="wl-new"' : '';
          return '<dt' + c + '>' + f + '</dt><dd' + c + '>' + rich(cur[f], env) + (ch ? ' <span class="wl-chg">changed</span>' : '') + '</dd>';
        }).join('');
      }
    }

    /* first draw before anything is shown, so a broken config leaves the page as it was */
    try {
      update();
    } catch (err) {
      added.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
      throw err;
    }

    kids.forEach(function (b) { ctl.appendChild(b); });
    ranges.forEach(function (x) { rng.appendChild(x.lab); });
    if (ctl) {
      ctl.addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('button[data-i]') : null;
        if (!b || !ctl.contains(b)) return;
        var i = +b.getAttribute('data-i');
        if (kind === 'layers') { var t = V.toggles[i]; p[t.param] = truthy(p[t.param]) ? 0 : 1; }
        else if (kind === 'scenarios' || kind === 'group') { k = i; p = assign({}, base, V.choices[i].set); }
        else if (kind === 'sliders') assign(p, V.presets[i].set);
        else if (kind === 'record') k = i;
        safe();
      });
    }
    var nojs = fig.querySelector('.wl-nojs');
    if (nojs) nojs.parentNode.removeChild(nojs);
    if (svg && V.alt && !svg.getAttribute('aria-label')) svg.setAttribute('aria-label', V.alt);

    function safe() {
      try { update(); } catch (err) { console.error('bimdocs lesson: figure ' + id + ' failed to update: ' + err.message); }
    }
    if (svg) {
      var lastW = svg.clientWidth;
      var onSize = function () { var w = svg.clientWidth; if (w !== lastW) { lastW = w; safe(); } };
      if (window.ResizeObserver) new ResizeObserver(onSize).observe(svg);
      else window.addEventListener('resize', onSize);
    }
  }

  /* ---------- side list: mark the section being read ----------
     A link jump puts a section at about 156 px (site scroll-padding 76 + scroll-margin 80), so 170 px counts it as read. */
  function spy() {
    var list = document.querySelector('aside.wl-side ol.wl-toc');
    if (!list) return;
    var links = [].slice.call(list.querySelectorAll('a[href^="#"]'));
    var secs = links.map(function (a) { return document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))); });
    var queued = false;
    function go() {
      queued = false;
      var i = 0;
      secs.forEach(function (s, j) { if (s && s.getBoundingClientRect().top < 170) i = j; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) i = links.length - 1;
      links.forEach(function (a, j) {
        a.classList.toggle('wl-on', j === i);
        if (j === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }
    function q() { if (!queued) { queued = true; requestAnimationFrame(go); } }
    window.addEventListener('scroll', q, { passive: true });
    window.addEventListener('resize', q);
    go();
  }

  function init() {
    [].forEach.call(document.querySelectorAll('div.wl-fig'), function (fig) {
      try { setupFigure(fig); }
      catch (err) { console.error('bimdocs lesson: figure ' + (fig.id || '(no id)') + ' could not be drawn: ' + (err && err.message)); }
    });
    spy();
  }

  /* the expression engine, for scripts/check-lessons and tests */
  window.wlExpr = { evaluate: evaluate, render: render, fmt: fmt, truthy: truthy, groupIn: groupIn, tokens: tokens };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
