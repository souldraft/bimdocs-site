/* bimdocs live calculators: type the inputs, the answer updates as you type.
   Each formula card in the calculations course gets one. Inputs carry their unit; every symbol is named. */
(function () {
  var S3 = Math.sqrt(3), PI = Math.PI;
  // key: card id. i: inputs [symbol, meaning, unit, default]. o: outputs [label, unit, function(v)]
  var R = {
    'calculations:2.5': { f: 'W = m × g', i: [['m', 'mass', 'kg', 1000]], o: [['W, weight', 'N', function (v) { return v.m * 9.81; }], ['W, weight', 'kN', function (v) { return v.m * 9.81 / 1000; }]] },
    'calculations:2.6': { f: 'p = F ÷ A', i: [['F', 'force', 'kN', 100], ['A', 'area it acts on', 'm²', 2]], o: [['p, pressure', 'kPa', function (v) { return v.F / v.A; }]] },
    'calculations:2.10': { f: 'c = √(a² + b²)', i: [['a', 'side opposite the angle', 'm', 3], ['b', 'side next to the angle', 'm', 4]], o: [['c, the long side', 'm', function (v) { return Math.hypot(v.a, v.b); }], ['θ, the angle', '°', function (v) { return Math.atan2(v.a, v.b) * 180 / PI; }]] },
    'calculations:2.11': { f: '% = rise ÷ run × 100', i: [['rise', 'rise', 'm', 1], ['run', 'run (horizontal)', 'm', 12]], o: [['slope', '%', function (v) { return v.rise / v.run * 100; }], ['1 in n, n =', '', function (v) { return v.run / v.rise; }], ['angle', '°', function (v) { return Math.atan(v.rise / v.run) * 180 / PI; }]] }
  };
  window.BD_CALC = R;

  function fmt(x) {
    if (!isFinite(x)) return '–';
    var a = Math.abs(x), d = a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 2 : 3;
    return x.toLocaleString('en-IN', { maximumFractionDigits: d });
  }
  function build(host, id) {
    var C = R[id]; if (!C || host.dataset.built) return; host.dataset.built = '1';
    var h = '<div class="calc-h"><b>Try it</b><span class="calc-f">' + C.f + '</span></div><div class="calc-in">';
    C.i.forEach(function (x, k) {
      h += '<label><span class="sym">' + x[0] + '</span><span class="mean">' + x[1] + '</span><span class="fld"><input type="number" inputmode="decimal" step="any" data-k="' + x[0] + '" value="' + x[3] + '" aria-label="' + x[0] + ', ' + x[1] + (x[2] ? ' in ' + x[2] : '') + '"><i>' + x[2] + '</i></span></label>';
    });
    h += '</div><div class="calc-out" aria-live="polite">';
    C.o.forEach(function (o, k) { h += '<div><span>' + o[0] + '</span><b data-o="' + k + '">–</b><i>' + o[1] + '</i></div>'; });
    h += '</div>' + (C.note ? '<p class="calc-n">' + C.note + '</p>' : '') + '<button type="button" class="calc-r">Reset values</button>';
    host.innerHTML = h;
    function run() {
      var v = {}; host.querySelectorAll('input').forEach(function (i) { v[i.dataset.k] = parseFloat(i.value); });
      C.o.forEach(function (o, k) { var r; try { r = o[2](v); } catch (e) { r = NaN; } host.querySelector('[data-o="' + k + '"]').textContent = fmt(r); });
    }
    host.addEventListener('input', run);
    host.querySelector('.calc-r').addEventListener('click', function () { host.querySelectorAll('input').forEach(function (i, k) { i.value = C.i[k][3]; }); run(); });
    run();
  }
  function scan(root) {
    (root || document).querySelectorAll('[data-calc]').forEach(function (h) { build(h, h.dataset.calc); });
  }
  window.bdCalc = scan;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { scan(); }); else scan();
})();
