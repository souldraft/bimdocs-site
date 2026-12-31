/* bimdocs calculators. Results update as you type. Every result shows its working, a BIM note and a check mode. */
(function () {
  var S3 = Math.sqrt(3), PI = Math.PI;
  function f(x, dp) {
    if (x === null || x === undefined || !isFinite(x)) return '–';
    var a = Math.abs(x), d = dp !== undefined ? dp : a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 2 : 3;
    return x.toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: 0 }).replace(/^-/, '\u2212');
  }
  /* survey coordinates: no digit grouping, true minus, as a total station or Revit shows them */
  function fc(x, dp) {
    if (x === null || x === undefined || !isFinite(x)) return '–';
    return x.toFixed(dp !== undefined ? dp : 3).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '').replace(/^-/, '\u2212');
  }
  function u(x, unit, dp) { return '<b>' + f(x, dp) + '</b>' + (unit ? ' ' + unit : ''); }
  var BREAKERS = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600];
  function nextUp(x, list) { for (var i = 0; i < list.length; i++) if (list[i] >= x - 1e-9) return list[i]; return NaN; }
  function ok(c) { return c ? '<span class="tk ok">OK</span>' : '<span class="tk no">Fails</span>'; }

  /* i: inputs. Number: [key, label, unit, default, hint]. Choice: [key, label, '', default, null, [[value, text], ...]].
     run(v) returns { main: [label, value, unit, dp], stats: [[label, value, unit, dp]], status: [ok, text], steps: [html], bim: [html], vals: {key: number} }
     chk: values a checker can compare: [key, label, unit] */
  var T = {};
  /* arch calculators */
  function archTk(s) { return s === true ? '<span class="tk ok">OK</span>' : s ? '<span class="tk wn">Check</span>' : '<span class="tk no">Fails</span>'; }
  function archPt(x, y) { return x.toFixed(1) + ',' + y.toFixed(1); }
  function archSafe(s) { return /NaN|Infinity|undefined/.test(s) ? '' : s; }
  Object.assign(T, {
    stair: (function () {
      function lim(use) { return use === 'res' ? [190, 250] : [150, 300]; }
      function useTxt(use) { return use === 'res' ? 'residential' : 'other buildings'; }
      /* one flight to scale: bottom floor, n risers, top landing */
      function prof(n, R, T, Ld, top, foot) {
        n = Math.max(1, Math.min(Math.round(n), 60)); R = Math.max(R, 1); T = Math.max(T, 1); Ld = Math.max(Ld, 1);
        var run = 2 * Ld + (n - 1) * T, rise = n * R, s = Math.min(280 / run, 112 / rise), x0 = 160 - run * s / 2, yG = 160;
        function X(mm) { return x0 + mm * s; } function Y(mm) { return yG - mm * s; }
        var p = [archPt(X(Ld), Y(0))], x = Ld;
        for (var i = 1; i <= n; i++) { p.push(archPt(X(x), Y(i * R))); if (i < n) { p.push(archPt(X(x + T), Y(i * R))); x += T; } }
        p.push(archPt(X(x), Y(0)));
        var slab = Math.max(150 * s, 3);
        return archSafe('<svg viewBox="0 0 320 200" role="img" aria-label="Stair flight profile with ' + n + ' risers of ' + f(R, 1) + ' millimetres and ' + f(T, 0) + ' millimetre treads">' +
          '<polygon class="ar" points="' + p.join(' ') + '"/>' +
          '<rect class="sf sk" x="' + X(x).toFixed(1) + '" y="' + Y(rise).toFixed(1) + '" width="' + (Ld * s).toFixed(1) + '" height="' + slab.toFixed(1) + '"/>' +
          (n > 1 ? '<line class="dsh" x1="' + X(Ld).toFixed(1) + '" y1="' + Y(R).toFixed(1) + '" x2="' + X(x).toFixed(1) + '" y2="' + Y(rise).toFixed(1) + '"/>' : '') +
          '<line class="sk" x1="' + X(0).toFixed(1) + '" y1="' + yG + '" x2="' + X(run).toFixed(1) + '" y2="' + yG + '"/>' +
          '<text class="b" x="160" y="22" text-anchor="middle">' + top + '</text>' +
          '<text x="160" y="' + (yG + 16) + '" text-anchor="middle">' + foot + '</text>' +
          '<text class="lg" x="160" y="194" text-anchor="middle">orange flight, grey landing, dashed pitch</text></svg>');
      }
      return {
        lab: 'Plan the stair',
        pre: [['Flat, 3 m floors', { use: 'res', lay: 'dog', H: 3000, Rt: 160, Tr: 300, W: 1000, Ld: 1200, nmax: 15 }],
              ['Office, 3.6 m floors', { use: 'oth', lay: 'dog', H: 3600, Rt: 150, Tr: 300, W: 1500, Ld: 1500, nmax: 15 }],
              ['Mall, 350 mm treads', { use: 'oth', lay: 'dog', H: 4500, Rt: 150, Tr: 350, W: 2000, Ld: 2000, nmax: 15 }],
              ['Straight stair in a duplex', { use: 'res', lay: 'str', H: 3000, Rt: 175, Tr: 250, W: 900, Ld: 1000, nmax: 15 }]],
        i: [['use', 'Building', '', 'res', null, [['res', 'Residential'], ['oth', 'Other']]],
            ['lay', 'Layout', '', 'dog', null, [['dog', 'Dog-leg'], ['str', 'Straight']]],
            ['H', 'Floor to floor, H', 'mm', 3000], ['Rt', 'Target riser, Rt', 'mm', 160], ['Tr', 'Tread, T', 'mm', 300],
            ['W', 'Flight width', 'mm', 1000], ['Ld', 'Landing depth', 'mm', 1200], ['nmax', 'Max risers per flight', '', 15]],
        run: function (v) {
          var L = lim(v.use), Rmax = L[0], Tmin = L[1];
          var N = Math.ceil(v.H / v.Rt - 1e-9), R = v.H / N, B = 2 * R + v.Tr;
          var n1 = v.lay === 'dog' ? Math.ceil(N / 2) : N, n2 = N - n1;
          var going = (n1 - 1) * v.Tr, hallL = going + 2 * v.Ld, hallW = v.lay === 'dog' ? 2 * v.W + 100 : v.W;
          var th = Math.atan(R / v.Tr) * 180 / Math.PI;
          var cR = R <= Rmax + 1e-9, cT = v.Tr >= Tmin - 1e-9, cB = B >= 600 - 1e-9 && B <= 640 + 1e-9, cN = n1 <= v.nmax;
          var fails = [];
          if (!cR) fails.push('riser ' + f(R, 1) + ' mm is over ' + Rmax + ' mm');
          if (!cT) fails.push('tread ' + f(v.Tr, 0) + ' mm is under ' + Tmin + ' mm');
          if (!cN) fails.push(n1 + ' risers in one flight is over ' + f(v.nmax, 0));
          var st = fails.length ? false : cB ? true : 'warn';
          return {
            main: ['Risers', N, 'of ' + f(R, 1) + ' mm'],
            stats: [['Riser R', R, 'mm', 1], ['2R + T', B, 'mm', 0], ['Risers per flight', v.lay === 'dog' ? n1 + ' + ' + n2 : N, ''], ['Stair hall', f(hallL, 0) + ' × ' + f(hallW, 0), 'mm']],
            status: [st, fails.length ? 'Fails for ' + useTxt(v.use) + ': ' + fails.join('; ') + '.' :
                     cB ? 'Works: ' + N + ' risers of ' + f(R, 1) + ' mm with ' + f(v.Tr, 0) + ' mm treads, and 2R + T = ' + f(B, 0) + ' mm is comfortable.' :
                     'Works, but 2R + T = ' + f(B, 0) + ' mm is outside 600 to 640 mm, so the step may feel awkward.'],
            steps: [
              'Number of risers: N = H ÷ Rt = ' + f(v.H) + ' ÷ ' + f(v.Rt) + ' = ' + f(v.H / v.Rt, 2) + ', rounded up to ' + u(N) + '.',
              'Actual riser: R = H ÷ N = ' + f(v.H) + ' ÷ ' + N + ' = ' + u(R, 'mm', 1) + '. Limit for ' + useTxt(v.use) + ': ' + Rmax + ' mm ' + ok(cR),
              'Tread T = ' + f(v.Tr) + ' mm. Minimum for ' + useTxt(v.use) + ': ' + Tmin + ' mm ' + ok(cT),
              'Comfort (Blondel): 2R + T = 2 × ' + f(R, 1) + ' + ' + f(v.Tr) + ' = ' + u(B, 'mm', 0) + '. Aim for 600 to 640 mm ' + archTk(cB ? true : 'warn'),
              (v.lay === 'dog' ? 'Two flights: ' + n1 + ' and ' + n2 + ' risers.' : 'One flight of ' + N + ' risers.') + ' Limit per flight: ' + f(v.nmax) + ' ' + ok(cN),
              'Pitch = atan(R ÷ T) = atan(' + f(R, 1) + ' ÷ ' + f(v.Tr) + ') = ' + u(th, '°', 1) + '.',
              'Going of the longer flight = (n − 1) × T = (' + n1 + ' − 1) × ' + f(v.Tr) + ' = ' + u(going, 'mm', 0) + '. The top step is the landing.',
              'Stair hall length = going + 2 × landing = ' + f(going) + ' + 2 × ' + f(v.Ld) + ' = ' + u(hallL, 'mm', 0) + '; width = ' + (v.lay === 'dog' ? '2 × ' + f(v.W) + ' + 100 mm gap = ' : '') + u(hallW, 'mm', 0) + '. Check the minimum flight width for this occupancy in NBC 2016 Part 4.'
            ],
            bim: ['Stair type: <code>Maximum Riser Height</code> = ' + Rmax + ' mm, <code>Minimum Tread Depth</code> = ' + Tmin + ' mm, <code>Minimum Run Width</code> = ' + f(v.W) + ' mm.',
                  'Stair instance: <code>Desired Number of Risers</code> = ' + N + ', <code>Actual Tread Depth</code> = ' + f(v.Tr) + ' mm. Revit then reports <code>Actual Riser Height</code> = ' + f(R, 1) + ' mm.',
                  'Clearance zone: model a headroom void above the pitch line for clash checks, so beams and ducts cannot sit in it.'],
            vals: { N: N, R: R, B: B, hallL: hallL, th: th }
          };
        },
        svg: function (v, r) {
          var N = r.vals.N, n1 = v.lay === 'dog' ? Math.ceil(N / 2) : N;
          return prof(n1, r.vals.R, v.Tr, v.Ld, n1 + ' risers of ' + f(r.vals.R, 1) + ' mm, ' + f(v.Tr, 0) + ' mm treads', 'going ' + f((n1 - 1) * v.Tr, 0) + ' mm, pitch ' + f(r.vals.th, 1) + '°');
        },
        chk: [['N', 'Number of risers', ''], ['R', 'Riser height', 'mm'], ['hallL', 'Stair hall length', 'mm'], ['B', '2R + T', 'mm']],
        alt: {
          label: 'Check a given stair',
          pre: [['Flat stair, 175 × 250', { use: 'res', R: 175, T: 250, n: 9, nmax: 15 }],
                ['Office stair, 150 × 300', { use: 'oth', R: 150, T: 300, n: 12, nmax: 15 }],
                ['Office stair at 165 mm risers', { use: 'oth', R: 165, T: 300, n: 11, nmax: 15 }],
                ['Steep house stair, 200 × 230', { use: 'res', R: 200, T: 230, n: 16, nmax: 15 }]],
          i: [['use', 'Building', '', 'res', null, [['res', 'Residential'], ['oth', 'Other']]],
              ['R', 'Riser height, R', 'mm', 175], ['T', 'Tread, T', 'mm', 250], ['n', 'Risers in the longest flight', '', 9], ['nmax', 'Max risers per flight', '', 15]],
          run: function (v) {
            var L = lim(v.use), Rmax = L[0], Tmin = L[1], B = 2 * v.R + v.T, th = Math.atan(v.R / v.T) * 180 / Math.PI;
            var going = (v.n - 1) * v.T, rise = v.n * v.R;
            var cR = v.R <= Rmax + 1e-9, cT = v.T >= Tmin - 1e-9, cB = B >= 600 - 1e-9 && B <= 640 + 1e-9, cN = v.n <= v.nmax;
            var fails = [];
            if (!cR) fails.push('riser ' + f(v.R, 0) + ' mm is over ' + Rmax + ' mm');
            if (!cT) fails.push('tread ' + f(v.T, 0) + ' mm is under ' + Tmin + ' mm');
            if (!cN) fails.push(f(v.n, 0) + ' risers in one flight is over ' + f(v.nmax, 0));
            var st = fails.length ? false : cB ? true : 'warn';
            return {
              main: ['Pitch', th, '°', 1],
              stats: [['Riser R', f(v.R, 0) + ' of ' + Rmax + ' max', 'mm'], ['Tread T', f(v.T, 0) + ' of ' + Tmin + ' min', 'mm'], ['2R + T', B, 'mm', 0], ['Going of the flight', going, 'mm', 0]],
              status: [st, fails.length ? 'Fails for ' + useTxt(v.use) + ': ' + fails.join('; ') + '.' :
                       cB ? 'Works: ' + f(v.R, 0) + ' mm risers and ' + f(v.T, 0) + ' mm treads are within the limits, and 2R + T = ' + f(B, 0) + ' mm is comfortable.' :
                       'Within the limits, but 2R + T = ' + f(B, 0) + ' mm is outside 600 to 640 mm, so the step may feel awkward.'],
              steps: [
                'Riser R = ' + f(v.R) + ' mm. Limit for ' + useTxt(v.use) + ': ' + Rmax + ' mm ' + ok(cR),
                'Tread T = ' + f(v.T) + ' mm. Minimum for ' + useTxt(v.use) + ': ' + Tmin + ' mm ' + ok(cT),
                'Risers in the flight: ' + f(v.n) + '. Limit per flight: ' + f(v.nmax) + ' ' + ok(cN),
                'Comfort (Blondel): 2R + T = 2 × ' + f(v.R) + ' + ' + f(v.T) + ' = ' + u(B, 'mm', 0) + '. Aim for 600 to 640 mm ' + archTk(cB ? true : 'warn'),
                'Pitch = atan(R ÷ T) = atan(' + f(v.R) + ' ÷ ' + f(v.T) + ') = ' + u(th, '°', 1) + '.',
                'Rise of the flight = n × R = ' + f(v.n) + ' × ' + f(v.R) + ' = ' + u(rise, 'mm', 0) + '; going = (n − 1) × T = (' + f(v.n) + ' − 1) × ' + f(v.T) + ' = ' + u(going, 'mm', 0) + '.'
              ],
              bim: ['Read <code>Actual Riser Height</code>, <code>Actual Tread Depth</code> and <code>Actual Number of Risers</code> from the stair, or schedule them for every stair in the model.',
                    'Set the stair type limits <code>Maximum Riser Height</code> = ' + Rmax + ' mm and <code>Minimum Tread Depth</code> = ' + Tmin + ' mm, so Revit warns when an edited run breaks them.'],
              vals: { B: B, th: th, going: going, rise: rise }
            };
          },
          svg: function (v, r) { return prof(v.n, v.R, v.T, 1000, f(v.n, 0) + ' risers of ' + f(v.R, 0) + ' mm, ' + f(v.T, 0) + ' mm treads', 'going ' + f(r.vals.going, 0) + ' mm, pitch ' + f(r.vals.th, 1) + '°'); },
          chk: [['B', '2R + T', 'mm'], ['th', 'Pitch', '°'], ['going', 'Going of the flight', 'mm']]
        }
      };
    })(),
    ramp: (function () {
      /* Harmonised Guidelines and Standards for Universal Accessibility in India 2021 (MoHUA), cl 3.10 and Table 3.4:
         longest horizontal run between landings by gradient 1:n; in between, interpolate (cl 3.10.2(3)).
         Landings also at no more than 9 m of horizontal run (cl 3.10.5), at most 4 runs (cl 3.10.2(4)), clear width 1,200 mm (cl 3.10.3). */
      var T34 = [[12, 6], [14, 9], [15, 11], [20, 15], [25, 18]], GAP = 9, MAXR = 4, WMIN = 1200, LDMIN = 1500;
      function tRun(n) {
        if (n <= T34[0][0]) return T34[0][1];
        for (var j = 1; j < T34.length; j++) if (n <= T34[j][0]) { var a = T34[j - 1], b = T34[j]; return a[1] + (b[1] - a[1]) * (n - a[0]) / (b[0] - a[0]); }
        return T34[T34.length - 1][1];
      }
      function lim(n) { return Math.min(tRun(n), GAP); }
      function tabTxt(n) {
        for (var j = 0; j < T34.length; j++) if (Math.abs(n - T34[j][0]) < 1e-9) return 'Table 3.4 allows ' + T34[j][1] + ' m of horizontal run at 1 : ' + T34[j][0];
        return n < 12 ? 'Table 3.4 starts at 1 : 12' : n > 25 ? 'Table 3.4 stops at 1 : 25, which allows 18 m' : 'interpolating Table 3.4 gives ' + f(tRun(n), 1) + ' m of horizontal run at 1 : ' + f(n, 1);
      }
      /* profile to scale: bottom landing, runs with landings between, top landing (all in m) */
      function prof(H, run, nl, Ld, top, foot) {
        var h = Math.max(H / 1000, 0.01); run = Math.max(run, 0.05); nl = Math.max(0, Math.min(Math.round(nl), 40)); Ld = Math.max(Ld, 0.1);
        var k = nl + 1, seg = run / k, tot = run + nl * Ld + 2 * Ld, s = Math.min(290 / tot, 96 / h), x0 = 160 - tot * s / 2, yG = 150;
        function X(m) { return x0 + m * s; } function Y(m) { return yG - m * s; }
        var pts = [archPt(X(0), Y(0)), archPt(X(Ld), Y(0))], ar = '', x = Ld, y = 0;
        for (var j = 0; j < k; j++) {
          ar += '<polygon class="ar" points="' + [archPt(X(x), Y(0)), archPt(X(x), Y(y)), archPt(X(x + seg), Y(y + h / k)), archPt(X(x + seg), Y(0))].join(' ') + '"/>';
          x += seg; y += h / k; pts.push(archPt(X(x), Y(y)));
          if (j < k - 1) { x += Ld; pts.push(archPt(X(x), Y(y))); }
        }
        pts.push(archPt(X(tot), Y(h)), archPt(X(tot), Y(0)));
        return archSafe('<svg viewBox="0 0 320 196" role="img" aria-label="Ramp profile to scale: rise ' + f(H, 0) + ' millimetres over ' + f(run, 2) + ' metres with ' + nl + ' intermediate landing' + (nl === 1 ? '' : 's') + '">' +
          '<polygon class="sf sk" points="' + pts.join(' ') + '"/>' + ar +
          '<line class="sk" x1="' + X(0).toFixed(1) + '" y1="' + yG + '" x2="' + X(tot).toFixed(1) + '" y2="' + yG + '"/>' +
          '<text class="b" x="160" y="24" text-anchor="middle">' + top + '</text>' +
          '<text x="160" y="' + (yG + 18) + '" text-anchor="middle">' + foot + '</text>' +
          '<text class="lg" x="160" y="190" text-anchor="middle">orange slopes, grey landings, drawn to scale</text></svg>');
      }
      return {
        lab: 'Size the ramp',
        pre: [['Entrance, 450 mm plinth', { H: 450, n: '12', Ld: 1500, avail: 10 }], ['Kerb, 150 mm', { H: 150, n: '12', Ld: 1500, avail: 5 }],
              ['Podium, 1.2 m rise at 1 : 15', { H: 1200, n: '15', Ld: 1500, avail: 30 }], ['Too long for the site', { H: 900, n: '12', Ld: 1500, avail: 12 }]],
        i: [['H', 'Level difference to climb', 'mm', 600],
            ['n', 'Gradient', '', '12', null, [['12', '1 : 12'], ['14', '1 : 14'], ['15', '1 : 15'], ['20', '1 : 20'], ['25', '1 : 25']]],
            ['Ld', 'Your landing length', 'mm', 1500], ['avail', 'Length available on site', 'm', 12]],
        run: function (v) {
          var n = +v.n, L = v.H / 1000 * n, R = lim(n), k = Math.max(1, Math.ceil(L / R - 1e-9)), nl = k - 1;
          var tot = L + nl * v.Ld / 1000, over = tot + 2 * v.Ld / 1000, fits = over <= v.avail + 1e-9, cK = k <= MAXR, cLd = v.Ld >= LDMIN - 1e-9;
          var st = !cK ? false : fits ? (cLd ? true : 'warn') : false;
          return {
            main: ['Ramp length', L, 'm of run', 2],
            stats: [['Gradient', '1 : ' + n + ' (' + f(100 / n, 1) + '%)', ''], ['Longest run between landings', R, 'm', 1], ['Intermediate landings', nl, ''], ['Length with landings', tot, 'm', 2]],
            status: [st, !cK ? 'Too many runs: ' + k + ' runs at 1 : ' + n + ', and the guidelines allow at most ' + MAXR + '. Provide a lift, or split the level change.' :
                     !fits ? 'Does not fit: ' + f(over, 2) + ' m overall against ' + f(v.avail) + ' m available. Turn the ramp at a landing (a dog-leg), or provide a lift.' :
                     'Fits: ' + f(over, 2) + ' m overall, top and bottom landings included, in the ' + f(v.avail) + ' m available.' + (cLd ? '' : ' Your landings are shorter than ' + f(LDMIN) + ' mm, so lengthen them.')],
            steps: [
              'The 2021 Harmonised Guidelines allow no ramp steeper than 1 : 12; gentler is better. At the gradient you chose, <b>1 : ' + n + '</b> (' + f(100 / n, 1) + '%), ' + tabTxt(n) + '.',
              'Landings are also needed after no more than ' + GAP + ' m of horizontal run (cl 3.10.5), so the longest run between landings is the smaller of the two: ' + u(R, 'm', 1) + '.',
              'Horizontal run = rise × ' + n + ' = ' + f(v.H / 1000, 3) + ' m × ' + n + ' = ' + u(L, 'm', 2) + '. The sloping surface is √(' + f(L, 2) + '² + ' + f(v.H / 1000, 3) + '²) = ' + f(Math.sqrt(L * L + v.H * v.H / 1e6), 2) + ' m.',
              'Runs = ' + f(L, 2) + ' ÷ ' + f(R, 1) + ' = ' + f(L / R, 2) + ', rounded up → ' + u(k) + ' run' + (k === 1 ? '' : 's') + ', so ' + u(nl) + ' landing' + (nl === 1 ? '' : 's') + ' between the top and the bottom. At most ' + MAXR + ' runs are allowed ' + ok(cK),
              'Length with landings = ' + f(L, 2) + ' + ' + nl + ' × ' + f(v.Ld / 1000, 2) + ' = ' + u(tot, 'm', 2) + '.',
              'Overall with a level landing at the top and the bottom = ' + f(tot, 2) + ' + 2 × ' + f(v.Ld / 1000, 2) + ' = ' + u(over, 'm', 2) + ' against ' + f(v.avail) + ' m available ' + ok(fits),
              'Landings at least 1,200 × 1,500 mm (and 1,500 × 1,500 mm where the ramp turns); your landing length ' + f(v.Ld) + ' mm ' + ok(cLd) + '. Clear width at least ' + f(WMIN) + ' mm. Handrails on both sides at 750 to 900 mm, extending 300 mm past each end, and an edge kerb at least 75 mm high.'
            ],
            bim: ['Ramp type: <code>Ramp Max Slope (1/x)</code> = ' + n + ', <code>Maximum Incline Length</code> = ' + f(R * 1000, 0) + ' mm, so Revit will not let a run go steeper or longer.',
                  'Ramp instance: <code>Width</code> at least ' + f(WMIN) + ' mm clear between handrails. Add the railing type with its top rail at 750 to 900 mm.'],
            vals: { L: L, nl: nl, tot: tot, over: over }
          };
        },
        svg: function (v, r) { return prof(v.H, r.vals.L, r.vals.nl, v.Ld / 1000, '1 : ' + v.n + ', run ' + f(r.vals.L, 2) + ' m, ' + r.vals.nl + ' landing' + (r.vals.nl === 1 ? '' : 's') + ' between', 'rise ' + f(v.H, 0) + ' mm, overall ' + f(r.vals.over, 2) + ' m'); },
        chk: [['L', 'Ramp run', 'm'], ['nl', 'Intermediate landings', ''], ['tot', 'Length with landings', 'm'], ['over', 'Overall length', 'm']],
        alt: {
          label: 'Check a given ramp',
          pre: [['Entrance, 450 mm over 6 m', { H: 450, Lr: 6, nlp: 0, W: 1500 }], ['Plinth, 300 mm over 3.6 m', { H: 300, Lr: 3.6, nlp: 0, W: 1200 }],
                ['Too steep: 600 mm over 5 m', { H: 600, Lr: 5, nlp: 0, W: 1500 }], ['Podium ramp, too narrow', { H: 1200, Lr: 18, nlp: 1, W: 1000 }]],
          i: [['H', 'Level difference', 'mm', 450], ['Lr', 'Horizontal run of the slopes', 'm', 6], ['nlp', 'Intermediate landings provided', '', 0], ['W', 'Clear width', 'mm', 1500]],
          run: function (v) {
            var x = v.Lr / (v.H / 1000), k = v.nlp + 1, run = v.Lr / k, R = lim(x);
            var cG = x >= 12 - 1e-9, cW = v.W >= WMIN - 1e-9, cS = run <= R + 1e-9, cK = k <= MAXR;
            var need = Math.max(0, Math.ceil(v.Lr / R - 1e-9) - 1), fails = [];
            if (!cG) fails.push('1 : ' + f(x, 1) + ' is steeper than 1 : 12');
            if (cG && !cS) fails.push('a ' + f(run, 2) + ' m run is longer than ' + f(R, 1) + ' m without a landing');
            if (!cK) fails.push(k + ' runs is more than ' + MAXR);
            if (!cW) fails.push(f(v.W, 0) + ' mm is narrower than ' + f(WMIN, 0) + ' mm');
            return {
              main: ['Gradient', '1 : ' + f(x, 1), ''],
              stats: [['Slope', 100 / x, '%', 1], ['Steepest allowed', '1 : 12 (8.3%)', ''], ['Longest run between landings', run, 'm', 2], ['Clear width', f(v.W, 0) + ' of ' + f(WMIN, 0) + ' min', 'mm']],
              status: [fails.length ? false : true, fails.length ? 'Fails: ' + fails.join('; ') + '.' : 'Works: 1 : ' + f(x, 1) + ' is no steeper than 1 : 12, each run is within ' + f(R, 1) + ' m and ' + f(v.W, 0) + ' mm is wide enough.'],
              steps: [
                'Gradient = run ÷ rise = ' + f(v.Lr) + ' ÷ ' + f(v.H / 1000, 3) + ' = 1 : ' + f(x, 1) + ' (' + f(100 / x, 1) + '%). The 2021 Harmonised Guidelines allow nothing steeper than 1 : 12 ' + ok(cG),
                cG ? 'At 1 : ' + f(x, 1) + ', ' + tabTxt(x) + '; landings are also needed after no more than ' + GAP + ' m (cl 3.10.5), so the limit is ' + u(R, 'm', 1) + '.' : 'Run needed at 1 : 12 = ' + f(v.H / 1000, 3) + ' × 12 = ' + u(v.H / 1000 * 12, 'm', 2) + ' of horizontal slope.',
                cG ? 'Longest run = ' + f(v.Lr) + ' ÷ (' + f(v.nlp) + ' + 1) = ' + u(run, 'm', 2) + ' against ' + f(R, 1) + ' m. This ramp needs at least ' + need + ' intermediate landing' + (need === 1 ? '' : 's') + ' ' + ok(cS) : '',
                'Runs: ' + k + ', at most ' + MAXR + ' allowed ' + ok(cK),
                'Clear width ' + f(v.W) + ' mm against ' + f(WMIN) + ' mm ' + ok(cW)
              ],
              bim: ['Read the ramp\'s rise and run, or schedule <code>Ramp Max Slope (1/x)</code> from the ramp type; Revit warns when a run is steeper than that value.',
                    'Schedule <code>Width</code> for every ramp and filter those under ' + f(WMIN) + ' mm.'],
              vals: { x: x, run: run, pc: 100 / x }
            };
          },
          svg: function (v, r) { return prof(v.H, v.Lr, v.nlp, 1.5, '1 : ' + f(r.vals.x, 1) + ' over ' + f(v.Lr, 2) + ' m, rise ' + f(v.H, 0) + ' mm', 'longest run ' + f(r.vals.run, 2) + ' m; landings drawn 1.5 m'); },
          chk: [['x', 'Gradient as 1 : x', ''], ['pc', 'Slope', '%'], ['run', 'Longest run', 'm']]
        }
      };
    })()
  });
  /* str calculators */
  /* (calculators that come with a pass) */
  /* mep calculators */
  /* (calculators that come with a pass) */
  /* bim calculators */
  Object.assign(T, {
    scale: (function () {
      var SIZES = { A0: [1189, 841], A1: [841, 594], A2: [594, 420], A3: [420, 297], A4: [297, 210] };
      var SH = [['A0', 'A0'], ['A1', 'A1'], ['A2', 'A2'], ['A3', 'A3'], ['A4', 'A4']];
      function sheetSvg(sh, S, v, uw, uh, pw, ph, n) {
        var k = Math.min(280 / S[0], 140 / S[1]), x0 = 160 - S[0] * k / 2, y0 = 20, o = '';
        function R(x, y, w, h, c) { return '<rect class="' + c + '" x="' + (x0 + x * k).toFixed(1) + '" y="' + (y0 + y * k).toFixed(1) + '" width="' + Math.max(w * k, 1).toFixed(1) + '" height="' + Math.max(h * k, 1).toFixed(1) + '"/>'; }
        o += R(0, 0, S[0], S[1], 'sk');
        var mg = Math.min(Math.max(v.mg, 0), S[1] / 2), tb = Math.min(Math.max(v.tb, 0), S[0] - 2 * mg);
        var ok2 = uw > 0 && uh > 0 && isFinite(n);
        if (tb > 0) o += R(S[0] - mg - tb, mg, tb, S[1] - 2 * mg, 'sf sk');
        if (uw > 0 && uh > 0) o += R(mg, mg, uw, uh, 'dsh');
        if (ok2) o += R(mg, mg, Math.min(pw, uw), Math.min(ph, uh), 'ar');
        return '<svg viewBox="0 0 320 200" role="img" aria-label="' + sh + ' sheet with the drawing space, title block and drawing">' + o +
          '<text class="b" x="160" y="' + (y0 + S[1] * k + 17).toFixed(1) + '" text-anchor="middle">' + sh + (ok2 ? ' at 1:' + f(n, 0) + ', drawn ' + f(pw, 0) + ' × ' + f(ph, 0) + ' mm' : ': the drawing does not fit') + '</text>' +
          '<text class="lg" x="160" y="194" text-anchor="middle">orange drawing, grey title block</text></svg>';
      }
      return {
        lab: 'Pick a scale to fit a sheet',
        pre: [['Site plan on A1', { sh: 'A1', X: 120, Y: 80, tb: 180, mg: 10 }], ['Floor plan on A1', { sh: 'A1', X: 45, Y: 28, tb: 180, mg: 10 }],
              ['Toilet detail on A3', { sh: 'A3', X: 4.2, Y: 3, tb: 100, mg: 10 }], ['A1 title block on A4', { sh: 'A4', X: 10, Y: 8, tb: 300, mg: 10 }]],
        i: [['sh', 'Sheet', '', 'A1', null, SH],
            ['X', 'Drawing width on site', 'm', 60], ['Y', 'Drawing depth on site', 'm', 35], ['tb', 'Title block strip', 'mm', 180], ['mg', 'Margin each side', 'mm', 10]],
        run: function (v) {
          var S = SIZES[v.sh];
          var uw = S[0] - 2 * v.mg - v.tb, uh = S[1] - 2 * v.mg, fits = uw > 0 && uh > 0, need = fits ? Math.max(v.X * 1000 / uw, v.Y * 1000 / uh) : NaN;
          var std = [1, 2, 5, 10, 20, 25, 50, 75, 100, 125, 200, 250, 500, 1000, 1250, 2000, 2500, 5000, 10000], n = fits ? nextUp(need, std) : NaN;
          var inList = isFinite(n), pw = inList ? v.X * 1000 / n : NaN, ph = inList ? v.Y * 1000 / n : NaN;
          return {
            main: ['Scale', inList ? '1 : ' + f(n, 0) : 'None fits', ''],
            stats: [['Drawing space', f(uw, 0) + ' × ' + f(uh, 0), 'mm'], ['Smallest scale that fits', fits ? '1 : ' + f(need, 0) : '–', ''], ['Drawn size', inList ? f(pw, 0) + ' × ' + f(ph, 0) : '–', 'mm'], ['Space used', inList ? pw * ph / (uw * uh) * 100 : '–', '%', 0]],
            status: [inList, !fits ? 'The title block and margins (' + f(v.tb + 2 * v.mg, 0) + ' mm across) leave no drawing space on a ' + f(S[0], 0) + ' mm wide ' + v.sh + ' sheet.' :
                     !inList ? 'It needs 1:' + f(need, 0) + ', smaller than 1:10,000, so use a bigger sheet or split the drawing.' :
                     'Use 1:' + f(n, 0) + ' on ' + v.sh + ', the next standard scale past the 1:' + f(need, 1) + ' the drawing needs; a tighter fit needs a bigger sheet or a matchline.'],
            steps: [
              v.sh + ' sheet is ' + S[0] + ' × ' + S[1] + ' mm (landscape). Drawing space = (' + S[0] + ' − 2 × ' + f(v.mg) + ' − ' + f(v.tb) + ') × (' + S[1] + ' − 2 × ' + f(v.mg) + ') = ' + f(uw, 0) + ' × ' + f(uh, 0) + ' mm ' + ok(fits),
              fits ? 'Scale needed across = ' + f(v.X * 1000) + ' ÷ ' + f(uw, 0) + ' = ' + f(v.X * 1000 / uw, 1) + '; down = ' + f(v.Y * 1000) + ' ÷ ' + f(uh, 0) + ' = ' + f(v.Y * 1000 / uh, 1) + '. Take the larger: 1:' + f(need, 1) + '.' : '',
              inList ? 'Next standard scale up: <b>1:' + f(n, 0) + '</b>. Drawn size = ' + f(v.X * 1000) + ' ÷ ' + f(n, 0) + ' by ' + f(v.Y * 1000) + ' ÷ ' + f(n, 0) + ' = ' + f(pw, 0) + ' × ' + f(ph, 0) + ' mm.' : '',
              inList ? 'Space used = ' + f(pw * ph, 0) + ' ÷ ' + f(uw * uh, 0) + ' = ' + u(pw * ph / (uw * uh) * 100, '%', 0) + ' of the drawing space.' : ''
            ],
            bim: ['View: <code>View Scale</code> = 1 : ' + (inList ? f(n, 0) : '–') + ' and set the <code>Crop Region</code> to the area you need; Revit sizes text and tags to the scale for you.',
                  'Make a view template for this scale, so line weights and detail level stay the same on every sheet. Load the ' + v.sh + ' title block family on the sheet.'],
            vals: { need: need, n: n }
          };
        },
        svg: function (v, r) {
          var S = SIZES[v.sh], uw = S[0] - 2 * v.mg - v.tb, uh = S[1] - 2 * v.mg, n = r.vals.n;
          return sheetSvg(v.sh, S, v, uw, uh, v.X * 1000 / n, v.Y * 1000 / n, n);
        },
        chk: [['n', 'Scale (1 : n)', '']],
        alt: {
          label: 'Measure on a printed sheet',
          pre: [['A1 drawing printed on A3', { n: 100, shd: 'A1', shp: 'A3', L: 50 }], ['Printed at full size', { n: 50, shd: 'A1', shp: 'A1', L: 84 }],
                ['A0 site plan on A3', { n: 500, shd: 'A0', shp: 'A3', L: 120 }], ['A3 detail blown up to A1', { n: 20, shd: 'A3', shp: 'A1', L: 100 }]],
          i: [['n', 'Scale in the title block, 1 :', '', 100], ['shd', 'Drawn for sheet', '', 'A1', null, SH], ['shp', 'Printed on sheet', '', 'A3', null, SH],
              ['L', 'Length measured on the print', 'mm', 50]],
          run: function (v) {
            var Sd = SIZES[v.shd], Sp = SIZES[v.shp], fw = Sp[0] / Sd[0], fh = Sp[1] / Sd[1], fac = Math.min(fw, fh), neff = v.n / fac, real = v.L * neff, naive = v.L * v.n;
            var same = v.shd === v.shp;
            return {
              main: ['Real length', real / 1000, 'm', 3],
              stats: [['Scale on this print', '1 : ' + f(neff, 1), ''], ['Print size factor', fac * 100, '%', 1], ['Using the title block scale', naive / 1000, 'm', 3], ['Title block scale is off by', Math.abs(naive - real) / 1000, 'm', 3]],
              status: same ? [true, 'Printed on the sheet it was drawn for, so 1:' + f(v.n) + ' holds and ' + f(v.L) + ' mm measures ' + f(real / 1000, 3) + ' m.']
                           : ['warn', 'This ' + v.shp + ' print is at 1:' + f(neff, 0) + ', not the 1:' + f(v.n) + ' in the title block, so ' + f(v.L) + ' mm measures ' + f(real / 1000, 3) + ' m, not ' + f(naive / 1000, 3) + ' m.'],
              steps: [
                v.shd + ' is ' + Sd[0] + ' × ' + Sd[1] + ' mm and ' + v.shp + ' is ' + Sp[0] + ' × ' + Sp[1] + ' mm. Print factor = smaller of ' + Sp[0] + ' ÷ ' + Sd[0] + ' = ' + f(fw, 4) + ' and ' + Sp[1] + ' ÷ ' + Sd[1] + ' = ' + f(fh, 4) + ' → ' + u(fac, '', 4) + '.',
                'Scale on this print = 1 : (' + f(v.n) + ' ÷ ' + f(fac, 4) + ') = 1 : ' + u(neff, '', 1) + (same ? ' <span class="tk ok">OK</span>' : ' <span class="tk wn">Check</span> not the title block scale'),
                'Real length = ' + f(v.L) + ' mm × ' + f(neff, 2) + ' = ' + u(real, 'mm', 0) + ' = ' + u(real / 1000, 'm', 3) + '.',
                'With the title block scale you would read ' + f(v.L) + ' × ' + f(v.n) + ' = ' + f(naive / 1000, 3) + ' m.',
                'This assumes the whole sheet was scaled to the whole sheet. "Fit to page" on most printers shrinks it a little more to clear the printer margins, so measure a printed scale bar or a known dimension to check.'
              ],
              bim: ['Put a graphic scale bar on every view or in the title block, so a reader can measure any print at any size.',
                    'Revit prints at true scale with <code>Zoom</code> set to 100% in the print setup; <code>Fit to page</code> changes the scale. Add "Do not scale" to the title block for issued drawings.'],
              vals: { real: real / 1000, neff: neff }
            };
          },
          svg: function (v, r) {
            var Sd = SIZES[v.shd], Sp = SIZES[v.shp], B = [Math.max(Sd[0], Sp[0]), Math.max(Sd[1], Sp[1])], k = Math.min(280 / B[0], 135 / B[1]);
            var x0 = 160 - B[0] * k / 2, yb = 20 + B[1] * k, fac = Math.min(Sp[0] / Sd[0], Sp[1] / Sd[1]);
            var lp = Math.min(Math.max(v.L, 0) * k, Sp[0] * k - 16), ly = yb - Sp[1] * k / 2;
            return '<svg viewBox="0 0 320 200" role="img" aria-label="' + v.shd + ' drawing printed on ' + v.shp + ', measured length ' + f(v.L) + ' millimetres">' +
              '<rect class="sf sk" x="' + x0.toFixed(1) + '" y="' + (yb - Sp[1] * k).toFixed(1) + '" width="' + (Sp[0] * k).toFixed(1) + '" height="' + (Sp[1] * k).toFixed(1) + '"/>' +
              '<rect class="dsh" x="' + x0.toFixed(1) + '" y="' + (yb - Sd[1] * k).toFixed(1) + '" width="' + (Sd[0] * k).toFixed(1) + '" height="' + (Sd[1] * k).toFixed(1) + '"/>' +
              '<rect class="ar" x="' + (x0 + 8).toFixed(1) + '" y="' + (ly - 3).toFixed(1) + '" width="' + Math.max(lp, 2).toFixed(1) + '" height="6"/>' +
              '<text class="lg" x="' + (x0 + 4).toFixed(1) + '" y="' + (yb - Sp[1] * k + 12).toFixed(1) + '">' + v.shp + '</text>' +
              (v.shd === v.shp ? '' : '<text class="lg" x="' + (x0 + Sd[0] * k - 4).toFixed(1) + '" y="' + (yb - Sd[1] * k + 12).toFixed(1) + '" text-anchor="end">' + v.shd + '</text>') +
              '<text class="b" x="160" y="' + (yb + 18).toFixed(1) + '" text-anchor="middle">' + f(v.L) + ' mm on the print = ' + f(r.vals.real, 3) + ' m</text>' +
              '<text class="lg" x="160" y="194" text-anchor="middle">grey print at ' + f(fac * 100, 1) + '%, dashed sheet drawn for</text></svg>';
          },
          chk: [['real', 'Real length', 'm'], ['neff', 'Scale on this print (1 : n)', '']]
        }
      };
    })(),
    units: {
      lab: 'Convert',
      pre: [['Ceiling height 9′ 0″', { dir: 'i2m', ft: 9, inch: 0 }], ['Floor to floor 13′ 6″', { dir: 'i2m', ft: 13, inch: 6 }],
            ['Door leaf 3′ 0″', { dir: 'i2m', ft: 3, inch: 0 }], ['1,200 mm grid to ft-in', { dir: 'm2i', den: '16', mm: 1200 }]],
      i: [['dir', 'Convert', '', 'i2m', null, [['i2m', 'ft-in to mm'], ['m2i', 'mm to ft-in']]],
          ['den', 'Round to', '', '16', null, [['8', '1/8 inch'], ['16', '1/16 inch'], ['32', '1/32 inch']]],
          ['ft', 'Feet', 'ft', 10], ['inch', 'Inches', 'in', 6.5], ['mm', 'Millimetres', 'mm', 3200]],
      run: function (v) {
        var den = +v.den, toM = v.dir === 'i2m', totIn = toM ? v.ft * 12 + v.inch : v.mm / 25.4, mm = totIn * 25.4;
        var r = Math.round(totIn * den) / den, F = Math.floor(r / 12 + 1e-9), rem = r - F * 12, wi = Math.floor(rem + 1e-9), fr = Math.round((rem - wi) * den), g = function (a, b) { return b ? g(b, a % b) : a; }, k = g(fr, den);
        var txt = F + '′ ' + wi + (fr ? ' ' + fr / k + '/' + den / k : '') + '″';
        return {
          main: toM ? ['Millimetres', mm, 'mm', 1] : ['Feet and inches', txt, ''],
          stats: [['Metres', mm / 1000, 'm', 4], ['Total inches', totIn, 'in', 3], ['Rounded', txt, ''], ['Rounding error', (r - totIn) * 25.4, 'mm', 2]],
          status: [true, toM ? f(v.ft) + ' ft ' + f(v.inch) + ' in = ' + f(mm, 1) + ' mm.' : f(v.mm) + ' mm ≈ ' + txt + ', within ' + f(Math.abs((r - totIn) * 25.4), 2) + ' mm.'],
          steps: toM ? ['1 ft = 12 in, and 1 in = 25.4 mm exactly.', 'Total inches = ' + f(v.ft) + ' × 12 + ' + f(v.inch) + ' = ' + u(totIn, 'in', 3) + '.', 'mm = ' + f(totIn, 3) + ' × 25.4 = ' + u(mm, 'mm', 1) + '.']
                     : ['Inches = ' + f(v.mm) + ' ÷ 25.4 = ' + u(totIn, 'in', 4) + '.', 'Feet = whole part of ' + f(totIn, 3) + ' ÷ 12 = ' + F + '; left over ' + f(totIn - F * 12, 4) + ' in.', 'Round the inches to the nearest 1/' + den + ': ' + txt + '. Rounding error = (' + f(r, 4) + ' − ' + f(totIn, 4) + ') × 25.4 = ' + u((r - totIn) * 25.4, 'mm', 2) + '.'],
          bim: ['Revit <code>Project Units</code> → Length: millimetres, or feet and fractional inches with rounding 1/' + den + '″. Revit stores lengths in feet inside, so typed values convert exactly.',
                'Linking an imperial model? Check a known dimension after linking, and set IFC export units to match the receiving team.'],
          vals: { mm: mm, inch: totIn }
        };
      },
      svg: function (v, r) {
        var tin = Math.max(r.vals.inch, 0), mm = Math.max(r.vals.mm, 0), k = 280 / Math.max(tin, 1), x0 = 20, o = '';
        o += '<rect class="ar" x="' + x0 + '" y="52" width="' + Math.max(tin * k, 1).toFixed(1) + '" height="20"/>';
        var nf = Math.floor(tin / 12 + 1e-9), fs = Math.max(1, Math.ceil(nf / 10));
        if (12 * k >= 2) for (var i = 0; i <= nf; i++) {
          var x = x0 + 12 * i * k; o += '<line class="sk" x1="' + x.toFixed(1) + '" y1="44" x2="' + x.toFixed(1) + '" y2="72"/>';
          if (i % fs === 0 && 12 * k * fs >= 18) o += '<text class="lg" x="' + x.toFixed(1) + '" y="40" text-anchor="middle">' + i + '′</text>';
        }
        var steps = [10, 50, 100, 500, 1000, 5000, 10000, 50000, 100000], st = steps[steps.length - 1];
        for (var j = 0; j < steps.length; j++) if (mm / steps[j] <= 10) { st = steps[j]; break; }
        var pmm = k / 25.4;
        for (var m = 0; m <= mm + 1e-6 && m / st <= 12; m += st) {
          var xm = x0 + m * pmm; o += '<line class="sk" x1="' + xm.toFixed(1) + '" y1="72" x2="' + xm.toFixed(1) + '" y2="86"/>';
          if (st * pmm >= 22) o += '<text class="lg" x="' + xm.toFixed(1) + '" y="98" text-anchor="middle">' + (st >= 1000 ? f(m / 1000) + ' m' : f(m)) + '</text>';
        }
        o += '<line class="sk" x1="' + x0 + '" y1="72" x2="' + (x0 + tin * k).toFixed(1) + '" y2="72"/>';
        return '<svg viewBox="0 0 320 150" role="img" aria-label="Length of ' + f(r.vals.mm, 1) + ' millimetres on a feet scale and a metric scale">' + o +
          '<text class="b" x="160" y="20" text-anchor="middle">' + r.stats[2][1] + ' = ' + f(r.vals.mm, 1) + ' mm</text>' +
          '<text class="lg" x="160" y="140" text-anchor="middle">feet above the bar, ' + (st >= 1000 ? 'metres' : 'millimetres') + ' below</text></svg>';
      },
      chk: [['mm', 'Length', 'mm'], ['inch', 'Total inches', 'in']]
    }
  });
  /* fm calculators */
  Object.assign(T, {
    lcc: (function () {
      function af(rp, n) { var r = rp / 100; return Math.abs(r) < 1e-12 ? n : (1 - Math.pow(1 + r, -n)) / r; }
      function afStep(rp, n, AF) {
        return Math.abs(rp) < 1e-12 ? 'At r = 0 nothing is discounted, so AF = n = ' + u(AF, '', 2) + '.' :
          'Annuity factor: AF = (1 − (1 + r)<sup>−n</sup>) ÷ r = (1 − ' + f(1 + rp / 100, 4) + '<sup>−' + f(n) + '</sup>) ÷ ' + f(rp / 100, 4) + ' = (1 − ' + f(Math.pow(1 + rp / 100, -n), 4) + ') ÷ ' + f(rp / 100, 4) + ' = ' + u(AF, '', 4) + '.';
      }
      return {
        lab: 'Cost one option',
        pre: [['Chiller plant, 20 years', { cap: 150, run: 32, n: 20, r: 6 }], ['LED retrofit, 10 years', { cap: 12, run: 3, n: 10, r: 6 }],
              ['Passenger lift, 25 years', { cap: 45, run: 2.5, n: 25, r: 6 }]],
        i: [['cap', 'Capital cost', '₹ lakh', 100], ['run', 'Running cost per year', '₹ lakh/yr', 10],
            ['n', 'Study period, n', 'years', 20], ['r', 'Real discount rate, r', '%', 6]],
        run: function (v) {
          if (v.n <= 0 || v.r <= -100) return null;
          var AF = af(v.r, v.n), PV = v.run * AF, L = v.cap + PV, raw = v.run * v.n, rl = Math.max(v.r - 2, -99);
          var lo = v.cap + v.run * af(rl, v.n), hi = v.cap + v.run * af(v.r + 2, v.n), sh = Math.abs(L) > 1e-12 ? 100 * PV / L : 0;
          return {
            main: ['Life-cycle cost', L, '₹ lakh, present value', 1],
            stats: [['Annuity factor', AF, '', 2], ['PV of running cost', PV, '₹ lakh', 1], ['Running share', sh, '% of LCC', 0], ['Undiscounted total', v.cap + raw, '₹ lakh', 1]],
            status: [true, 'Life-cycle cost ' + f(L, 1) + ' lakh over ' + f(v.n) + ' years at ' + f(v.r) + '%, of which running cost is ' + f(sh, 0) + '%. Compare options on the same period and rate.'],
            steps: [
              'Rate as a decimal: r = ' + f(v.r) + ' ÷ 100 = ' + f(v.r / 100, 4) + '.',
              afStep(v.r, v.n, AF),
              'Present value of running cost = annual cost × AF = ' + f(v.run) + ' × ' + f(AF, 4) + ' = ' + u(PV, '₹ lakh', 1) + '.',
              'Life-cycle cost = capital + PV of running cost = ' + f(v.cap) + ' + ' + f(PV, 1) + ' = ' + u(L, '₹ lakh', 1) + '.',
              'Without discounting the running cost would be ' + f(v.run) + ' × ' + f(v.n) + ' = ' + f(raw, 1) + ' lakh. Discounting brings it to ' + f(PV, 1) + ' lakh, because money spent later is worth less today.',
              'Sensitivity: at r = ' + f(rl) + '% the LCC is ' + u(lo, '₹ lakh', 1) + '; at r = ' + f(v.r + 2) + '% it is ' + u(hi, '₹ lakh', 1) + '. If two options swap places across this range, the choice depends on the rate.'
            ],
            bim: ['COBie <code>Type</code> rows carry <code>ReplacementCost</code> and <code>ExpectedLife</code>, so the life-cycle model can read cost and life for each asset type from the handover data.',
                  'Keep each option as a separate design option or type, with capital cost in the type parameter <code>Cost</code> and running cost in a shared type parameter, so the comparison is traceable to the model.'],
            vals: { AF: AF, PV: PV, L: L, raw: raw }
          };
        },
        svg: function (v, r) {
          var V = r.vals, cap = Math.max(v.cap, 0), pv = Math.max(V.PV, 0), raw = Math.max(V.raw, 0), s = 300 / Math.max(cap + pv, cap + raw, 1e-9);
          function bar(y, b, cls) {
            return '<rect class="sf sk" x="10" y="' + y + '" width="' + Math.max(cap * s, 1).toFixed(1) + '" height="24"/>' +
                   '<rect class="' + cls + '" x="' + (10 + cap * s).toFixed(1) + '" y="' + y + '" width="' + Math.max(b * s, 1).toFixed(1) + '" height="24"/>';
          }
          return '<svg viewBox="0 0 320 180" role="img" aria-label="Life-cycle cost as capital plus running cost, at present value and undiscounted">' +
            '<text class="b" x="10" y="20">Present value: ' + f(V.L, 1) + ' lakh</text>' + bar(28, pv, 'ar') +
            '<text x="10" y="78">Undiscounted: ' + f(v.cap + V.raw, 1) + ' lakh</text>' + bar(86, raw, 'dsh') +
            '<text x="10" y="134">Capital ' + f(v.cap, 1) + ' + ' + f(v.run) + ' a year × ' + f(v.n) + ' years</text>' +
            '<text class="lg" x="160" y="172" text-anchor="middle">grey capital, orange or dashed running cost</text></svg>';
        },
        chk: [['AF', 'Annuity factor', ''], ['PV', 'PV of running cost', '₹ lakh'], ['L', 'Life-cycle cost', '₹ lakh']],
        alt: {
          label: 'Compare two options',
          pre: [['Standard or efficient chiller', { capA: 120, runA: 40, capB: 150, runB: 32, n: 20, r: 6 }], ['Old lamps or LED retrofit', { capA: 0, runA: 6, capB: 12, runB: 3, n: 10, r: 6 }],
                ['Close call, the rate decides', { capA: 50, runA: 6, capB: 59, runB: 5, n: 15, r: 6 }]],
          i: [['capA', 'Option A capital cost', '₹ lakh', 100], ['runA', 'Option A running cost', '₹ lakh/yr', 10],
              ['capB', 'Option B capital cost', '₹ lakh', 125], ['runB', 'Option B running cost', '₹ lakh/yr', 7],
              ['n', 'Study period, n', 'years', 20], ['r', 'Real discount rate, r', '%', 6]],
          run: function (v) {
            if (v.n <= 0 || v.r <= -100) return null;
            var AF = af(v.r, v.n), LA = v.capA + v.runA * AF, LB = v.capB + v.runB * AF, d = LB - LA;
            var win = Math.abs(d) < 1e-9 ? '' : d < 0 ? 'B' : 'A';
            var rl = Math.max(v.r - 2, -99), rh = v.r + 2;
            function dd(rp) { var a = af(rp, v.n); return (v.capB + v.runB * a) - (v.capA + v.runA * a); }
            var dl = dd(rl), dh = dd(rh), swap = !!win && (Math.sign(dl) !== Math.sign(d) || Math.sign(dh) !== Math.sign(d));
            /* discounted payback of the option with more capital, from its yearly running saving */
            var hiB = v.capB >= v.capA, P = hiB ? 'B' : 'A', dc = Math.abs(v.capB - v.capA), sv = hiB ? v.runA - v.runB : v.runB - v.runA, rr = v.r / 100, pb = NaN, pbt;
            if (dc < 1e-12) pbt = 'Both options cost the same to build, so the one with the lower running cost wins from the first year.';
            else if (sv <= 0) pbt = 'Option ' + P + ' costs ' + f(dc, 1) + ' lakh more to build and saves nothing a year, so it never pays back.';
            else if (Math.abs(rr) < 1e-12) { pb = dc / sv; pbt = 'Payback of option ' + P + ' at r = 0: extra capital ÷ yearly saving = ' + f(dc, 1) + ' ÷ ' + f(sv, 2) + ' = ' + u(pb, 'years', 1) + '.'; }
            else if (dc * rr / sv < 1) {
              pb = -Math.log(1 - dc * rr / sv) / Math.log(1 + rr);
              pbt = 'Discounted payback of option ' + P + ': extra capital ' + f(dc, 1) + ' lakh, saving ' + f(sv, 2) + ' lakh/yr. Solve saving × AF(k) = extra capital: k = −ln(1 − ' + f(dc, 1) + ' × ' + f(rr, 4) + ' ÷ ' + f(sv, 2) + ') ÷ ln(' + f(1 + rr, 4) + ') = ' + u(pb, 'years', 1) + (pb <= v.n ? ', inside the ' + f(v.n) + '-year study period.' : ', longer than the ' + f(v.n) + '-year study period.');
            } else pbt = 'Option ' + P + ' saves ' + f(sv, 2) + ' lakh/yr, but at ' + f(v.r) + '% the discounted savings never reach the extra ' + f(dc, 1) + ' lakh of capital.';
            return {
              main: ['Lower life-cycle cost', win ? 'Option ' + win : 'Equal', win ? 'by ₹ ' + f(Math.abs(d), 1) + ' lakh' : ''],
              stats: [['LCC option A', LA, '₹ lakh', 1], ['LCC option B', LB, '₹ lakh', 1], ['Difference, B − A', d, '₹ lakh', 1], ['Discounted payback', isFinite(pb) ? f(pb, 1) : 'none', isFinite(pb) ? 'years' : '']],
              status: [win && !swap ? true : 'warn', !win ? 'The two options have the same life-cycle cost at ' + f(v.r) + '%. Decide on other grounds.' :
                swap ? 'Option ' + win + ' is lower by ' + f(Math.abs(d), 1) + ' lakh at ' + f(v.r) + '%, but the order swaps between ' + f(rl) + '% and ' + f(rh) + '%. Check the rate with the finance team.' :
                'Option ' + win + ' is lower by ' + f(Math.abs(d), 1) + ' lakh over ' + f(v.n) + ' years, and stays lower from ' + f(rl) + '% to ' + f(rh) + '%.'],
              steps: [
                afStep(v.r, v.n, AF) + ' Both options use the same period and rate.',
                'LCC A = capital + running × AF = ' + f(v.capA) + ' + ' + f(v.runA) + ' × ' + f(AF, 4) + ' = ' + u(LA, '₹ lakh', 1) + '.',
                'LCC B = ' + f(v.capB) + ' + ' + f(v.runB) + ' × ' + f(AF, 4) + ' = ' + u(LB, '₹ lakh', 1) + '.',
                'Difference B − A = ' + f(LB, 1) + ' − ' + f(LA, 1) + ' = ' + u(d, '₹ lakh', 1) + (win ? '. Option ' + win + ' costs less over its life.' : '.'),
                pbt,
                'Sensitivity: B − A is ' + u(dl, '₹ lakh', 1) + ' at ' + f(rl) + '% and ' + u(dh, '₹ lakh', 1) + ' at ' + f(rh) + '% ' + (swap ? '<span class="tk wn">Check</span> The order changes, so the choice rests on the rate.' : win ? '<span class="tk ok">OK</span> Same order across the range.' : ''),
                'Running cost here is energy, maintenance and other yearly costs in today\'s money. A replacement inside the period, or a residual value at the end, needs its own present value.'
              ],
              bim: ['Model the two options as Revit design options, or as two types, with capital cost in the type parameter <code>Cost</code> and running cost in a shared type parameter, so each schedule row is one option.',
                    'At handover, carry the chosen type into COBie <code>Type</code> with its <code>ReplacementCost</code> and <code>ExpectedLife</code>.'],
              vals: { AF: AF, LA: LA, LB: LB, d: d }
            };
          },
          svg: function (v, r) {
            var n = v.n, N = 40, pA = [], pB = [], lo = Infinity, hi = -Infinity, k, t, a;
            for (k = 0; k <= N; k++) { t = n * k / N; a = af(v.r, t); pA.push([t, v.capA + v.runA * a]); pB.push([t, v.capB + v.runB * a]); }
            pA.concat(pB).forEach(function (p) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); });
            lo = Math.min(lo, 0); if (hi - lo < 1e-9) hi = lo + 1;
            function X(t) { return 46 + 260 * t / n; } function Y(c) { return 150 - 120 * (c - lo) / (hi - lo); }
            function path(P) { return P.map(function (p, j) { return (j ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' '); }
            var cross = '';
            for (k = 1; k <= N; k++) {
              var d0 = pB[k - 1][1] - pA[k - 1][1], d1 = pB[k][1] - pA[k][1];
              if (d0 !== 0 && d1 !== 0 && (d0 < 0) !== (d1 < 0)) {
                var fr = d0 / (d0 - d1), tx = pA[k - 1][0] + fr * (pA[k][0] - pA[k - 1][0]), cy = pA[k - 1][1] + fr * (pA[k][1] - pA[k - 1][1]);
                cross = '<circle class="ar" cx="' + X(tx).toFixed(1) + '" cy="' + Y(cy).toFixed(1) + '" r="5"/><text x="' + Math.min(X(tx) + 8, 240).toFixed(1) + '" y="' + Math.min(Math.max(Y(cy) + 18, 44), 144).toFixed(1) + '">year ' + f(tx, 1) + '</text>';
                break;
              }
            }
            var eA = Y(pA[N][1]), eB = Y(pB[N][1]), up = pA[N][1] >= pB[N][1];
            return '<svg viewBox="0 0 320 196" role="img" aria-label="Cumulative present value cost of option A and option B over the study period">' +
              '<text class="b" x="10" y="16">Cumulative cost at present value, ₹ lakh</text>' +
              '<line class="sk" x1="46" y1="30" x2="46" y2="150"/><line class="sk" x1="46" y1="150" x2="306" y2="150"/>' +
              '<text x="40" y="34" text-anchor="end">' + f(hi, 0) + '</text><text x="40" y="154" text-anchor="end">' + f(lo, 0) + '</text>' +
              '<text x="46" y="166">0</text><text x="306" y="166" text-anchor="end">' + f(n) + ' years</text>' +
              '<path class="sk" fill="none" d="' + path(pA) + '"/><path class="dsh" fill="none" d="' + path(pB) + '"/>' + cross +
              '<text class="b" x="314" y="' + Math.max(eA + (up ? -4 : 12), 26).toFixed(1) + '" text-anchor="end">A</text>' +
              '<text class="b" x="300" y="' + Math.max(eB + (up ? 12 : -4), 26).toFixed(1) + '" text-anchor="end">B</text>' +
              '<text class="lg" x="160" y="190" text-anchor="middle">solid A, dashed B, orange break-even</text></svg>';
          },
          chk: [['AF', 'Annuity factor', ''], ['LA', 'LCC option A', '₹ lakh'], ['LB', 'LCC option B', '₹ lakh']]
        }
      };
    })()
  });
  /* ---------------------------------------------------------------- the workbench
     One layout for every calculator. A calculator may add, all optional:
       lab: name of its main mode, alt: { label, i, run, chk, pre, svg } a second mode,
       pre: [[label, {key: value}]] presets, svg(v, r) a schematic.
     status[0] is true (OK), 'warn' (Check) or false (Fails). */
  var UNITS = { 'kW': ['TR', 1 / 3.51685], 'm/s': ['FPM', 196.850394], 'L/s': ['CFM', 2.11888], 'm²': ['ft²', 10.7639104] };
  var NUMQ = /^-?\d*\.?\d+(e-?\d+)?$/i;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function txt(h) { var d = document.createElement('div'); d.innerHTML = String(h); return d.textContent.replace(/\s+/g, ' ').trim(); }
  function verdict(s) { return s === true ? ['ok', 'OK'] : s === 'warn' ? ['wn', 'Check'] : ['no', 'Fails']; }
  function nice(x) { return isFinite(x) ? String(+x.toPrecision(6)) : ''; }
  function toast(m) { if (window.bdToast) window.bdToast(m); }
  function copyText(t, done) {
    function fallback() {
      var a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select(); var okc = false; try { okc = document.execCommand('copy'); } catch (e) {} a.remove(); toast(okc ? done : 'Could not copy here. Try another browser.');
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { toast(done); }, fallback); else fallback();
  }
  function RM() { return document.documentElement.classList.contains('mo-off') || matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function build(host) {
    var id = host.dataset.tool, C0 = T[id]; if (!C0 || host.dataset.built) return; host.dataset.built = '1';
    var MODES = [C0]; if (C0.alt) MODES.push(C0.alt);
    var title = ((document.querySelector('h1') || {}).textContent || id).trim();
    var basis = host.nextElementSibling && host.nextElementSibling.classList.contains('tl-basis') ? host.nextElementSibling : null;
    var P = new URLSearchParams(location.search);
    var mi = P.get('m') === 'b' && C0.alt ? 1 : 0;
    var vals = MODES.map(function (M, j) {
      var o = {}; M.i.forEach(function (x) {
        o[x[0]] = x[3];
        if (j === mi && P.has(x[0])) { var p = P.get(x[0]); if (x[5] ? x[5].some(function (c) { return c[0] === p; }) : NUMQ.test(p)) o[x[0]] = x[5] ? p : +p; }
      }); return o;
    });
    var fams = {}; MODES.forEach(function (M) { M.i.forEach(function (x) { if (UNITS[x[2]]) fams[x[2]] = 1; }); });
    var uon = {}; Object.keys(fams).forEach(function (k) { uon[k] = P.get('u') ? P.get('u').split(',').indexOf(UNITS[k][0]) >= 0 : false; });
    function fac(unit) { return UNITS[unit] && uon[unit] ? UNITS[unit][1] : 1; }
    function ulab(unit) { return UNITS[unit] && uon[unit] ? UNITS[unit][0] : unit; }
    function mname(j) { return j ? MODES[j].label : (C0.lab || 'Calculate'); }

    var h = '<div class="wb-top">';
    if (C0.alt) h += '<div class="segs wb-modes" role="group" aria-label="Mode">' + MODES.map(function (M, j) { return '<button type="button" class="seg' + (j === mi ? ' on' : '') + '" data-mode="' + j + '" aria-pressed="' + (j === mi) + '">' + esc(mname(j)) + '</button>'; }).join('') + '</div>';
    h += '<span class="sp"></span>';
    Object.keys(fams).forEach(function (k) { h += '<div class="segs wb-u" role="group" aria-label="Units for ' + k + '"><button type="button" class="seg sm' + (uon[k] ? '' : ' on') + '" data-u="' + k + '" data-on="0" aria-pressed="' + !uon[k] + '">' + k + '</button><button type="button" class="seg sm' + (uon[k] ? ' on' : '') + '" data-u="' + k + '" data-on="1" aria-pressed="' + uon[k] + '">' + UNITS[k][0] + '</button></div>'; });
    h += '<button type="button" class="wb-lnk" data-act="share">Share link</button><button type="button" class="wb-lnk" data-act="reset">Reset</button></div>';
    h += '<div class="wb-grid"><div class="wb-l"><div class="wb-pre"></div><div class="tl-in"></div></div>';
    h += '<div class="wb-r" aria-live="polite"><div class="tl-main"><span class="ml"></span><b class="mv"></b><i class="mu"></i></div>' +
         '<p class="wb-v"><span class="vb"></span><span class="vt"></span></p><div class="tl-stats"></div><figure class="wb-fig" hidden></figure>' +
         '<button type="button" class="btn ghost sm wb-copy" data-act="copy">Copy for Revit or an RFI</button></div>';
    h += '<div class="wb-acc"><details class="tl-d" open><summary>Show the working</summary><p class="small mut wb-si" hidden>The working is in SI units.</p><ol class="tl-steps"></ol></details>' +
         '<details class="tl-d"><summary>In BIM</summary><ul class="tl-bim"></ul></details>' +
         '<details class="tl-d wb-chkd"><summary>Check someone else\'s numbers</summary><p class="small mut">Enter the answers you were given. Each is compared with the working, within 2%.</p><div class="tl-in tl-chkin"></div><ul class="tl-cres" aria-live="polite"></ul></details></div></div>';
    h += '<button type="button" class="wb-bar" aria-label="Back to the result"><span class="bl"></span><b class="bv"></b><span class="vb"></span></button>';
    host.classList.add('wb'); host.innerHTML = h;
    if (basis) { basis.classList.add('tl-d'); host.querySelector('.wb-acc').appendChild(basis); }
    function q(s) { return host.querySelector(s); }
    function qa(s) { return host.querySelectorAll(s); }

    function paintInputs() {
      var M = MODES[mi], V = vals[mi], hh = '';
      M.i.forEach(function (x) {
        if (x[5]) {
          hh += '<div class="tl-f tl-c"><span class="lb">' + x[1] + '</span><div class="segs" role="group" aria-label="' + esc(txt(x[1])) + '">';
          x[5].forEach(function (o) { var on = o[0] === V[x[0]]; hh += '<button type="button" class="seg' + (on ? ' on' : '') + '" data-k="' + x[0] + '" data-v="' + o[0] + '" aria-pressed="' + on + '">' + o[1] + '</button>'; });
          hh += '</div></div>';
        } else {
          hh += '<label class="tl-f"><span class="lb">' + x[1] + '</span><span class="fld"><input type="number" inputmode="decimal" step="any" data-k="' + x[0] + '" data-unit="' + esc(x[2]) + '" value="' + nice(V[x[0]] * fac(x[2])) + '"><i>' + esc(ulab(x[2])) + '</i></span></label>';
        }
      });
      q('.wb-l .tl-in').innerHTML = hh;
      q('.wb-pre').innerHTML = (M.pre || []).length ? '<span class="lb">Try</span>' + M.pre.map(function (p, j) { return '<button type="button" class="seg sm" data-pre="' + j + '">' + esc(p[0]) + '</button>'; }).join('') : '';
      q('.tl-chkin').innerHTML = (M.chk || []).map(function (c) { return '<label class="tl-f"><span class="lb">Their ' + c[1].toLowerCase() + '</span><span class="fld"><input type="number" inputmode="decimal" step="any" data-c="' + c[0] + '"><i>' + c[2] + '</i></span></label>'; }).join('');
      q('.wb-chkd').hidden = !(M.chk || []).length;
      q('.tl-cres').innerHTML = '';
    }
    var last = null, urlT = 0, lastMain = '';
    function run() {
      var M = MODES[mi], v = {}, V = vals[mi];
      M.i.forEach(function (x) { v[x[0]] = V[x[0]]; });
      var bad = M.i.some(function (x) { return !x[5] && !isFinite(v[x[0]]); });
      var r; try { r = bad ? null : M.run(v); } catch (e) { r = null; }
      last = r ? { v: v, r: r } : null;
      if (!r) {
        q('.mv').textContent = '–'; q('.mu').textContent = ''; qa('.vb').forEach(function (b) { b.className = 'vb'; b.textContent = ''; });
        q('.vt').textContent = 'Fill in every field with a number.'; q('.bv').textContent = '–'; return;
      }
      var mv = typeof r.main[1] === 'number' ? f(r.main[1] * fac(r.main[2]), r.main[3]) : r.main[1], mu = ulab(r.main[2] || '');
      q('.ml').textContent = r.main[0]; q('.mv').textContent = mv; q('.mu').textContent = mu;
      var vd = verdict(r.status[0]);
      qa('.wb-v .vb,.wb-bar .vb').forEach(function (b) { b.className = 'vb ' + vd[0]; b.textContent = vd[1]; });
      q('.vt').textContent = txt(r.status[1]);
      q('.bl').textContent = r.main[0]; q('.bv').textContent = mv + (mu ? ' ' + mu : '');
      q('.tl-stats').innerHTML = r.stats.map(function (s) { return '<div><span>' + s[0] + '</span><b>' + (typeof s[1] === 'number' ? f(s[1] * fac(s[2]), s[3]) : s[1]) + '</b><i>' + esc(ulab(s[2] || '')) + '</i></div>'; }).join('');
      var fig = q('.wb-fig'), sv = '';
      try { sv = M.svg ? M.svg(v, r) : ''; } catch (e) { sv = ''; }
      fig.hidden = !sv; if (sv) fig.innerHTML = sv;
      if (lastMain && lastMain !== mv && !RM()) [q('.tl-main'), fig].forEach(function (el) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); });
      lastMain = mv;
      q('.tl-steps').innerHTML = r.steps.filter(Boolean).map(function (s) { return '<li>' + s + '</li>'; }).join('');
      q('.tl-bim').innerHTML = r.bim.map(function (s) { return '<li>' + s + '</li>'; }).join('');
      q('.wb-si').hidden = !Object.keys(uon).some(function (k) { return uon[k]; });
      var cres = '';
      (M.chk || []).forEach(function (c) {
        var inp = host.querySelector('input[data-c="' + c[0] + '"]'), x = parseFloat(inp && inp.value), y = r.vals[c[0]];
        if (!isFinite(x)) return;
        var good = Math.abs(x - y) <= Math.max(Math.abs(y) * 0.02, 1e-6);
        cres += '<li class="' + (good ? 'good' : 'bad') + '"><span class="vb ' + (good ? 'ok' : 'no') + '">' + (good ? 'Agrees' : 'Differs') + '</span> ' + c[1] + ': they have ' + f(x) + ' ' + c[2] + ', the working gives ' + f(y) + ' ' + c[2] + (good ? '.' : '. Open the working to see which step differs.') + '</li>';
      });
      q('.tl-cres').innerHTML = cres;
      clearTimeout(urlT); urlT = setTimeout(function () { try { history.replaceState(history.state, '', link()); } catch (e) {} }, 400);
    }
    function link() {
      var p = new URLSearchParams(), M = MODES[mi], V = vals[mi];
      if (mi) p.set('m', 'b');
      M.i.forEach(function (x) { var val = V[x[0]]; if (val !== x[3] && (x[5] || isFinite(val))) p.set(x[0], x[5] ? val : nice(val)); });
      var us = Object.keys(uon).filter(function (k) { return uon[k]; }).map(function (k) { return UNITS[k][0]; });
      if (us.length) p.set('u', us.join(','));
      var s = p.toString();
      return location.pathname + (s ? '?' + s : '');
    }
    function rfi() {
      var M = MODES[mi], r = last.r, L = [];
      L.push(title + (C0.alt ? ' · ' + mname(mi) : '') + ' (bimdocs.in)');
      L.push('Inputs: ' + M.i.map(function (x) {
        var val = last.v[x[0]];
        if (x[5]) { var o = x[5].filter(function (c) { return c[0] === val; })[0]; return txt(x[1]) + ' = ' + txt(o ? o[1] : val); }
        return txt(x[1]) + ' = ' + f(val * fac(x[2])) + (x[2] ? ' ' + ulab(x[2]) : '');
      }).join('; '));
      L.push(r.main[0] + ': ' + q('.mv').textContent + (q('.mu').textContent ? ' ' + q('.mu').textContent : ''));
      L.push(verdict(r.status[0])[1] + ': ' + txt(r.status[1]));
      r.stats.forEach(function (s) { L.push(txt(s[0]) + ': ' + (typeof s[1] === 'number' ? f(s[1] * fac(s[2]), s[3]) : txt(s[1])) + (s[2] ? ' ' + ulab(s[2]) : '')); });
      if (r.bim.length) { L.push(''); L.push('In BIM:'); r.bim.forEach(function (b) { L.push('- ' + txt(b)); }); }
      L.push(''); L.push('Working (SI units):'); r.steps.filter(Boolean).forEach(function (s, j) { L.push((j + 1) + '. ' + txt(s)); });
      L.push(''); L.push('For early sizing. Check against the current code and the project specification before use.');
      L.push(location.origin + link());
      return L.join('\n');
    }
    host.addEventListener('input', function (e) {
      var t = e.target;
      if (t.dataset.k) { var x = parseFloat(t.value); vals[mi][t.dataset.k] = isFinite(x) ? x / fac(t.dataset.unit) : NaN; }
      run();
    });
    host.addEventListener('focusin', function (e) { var t = e.target; if (t && t.tagName === 'INPUT' && t.type === 'number') setTimeout(function () { try { t.select(); } catch (x) {} }, 0); });
    host.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !host.contains(b)) return;
      if (b.classList.contains('wb-bar')) { q('.wb-r').scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' }); return; }
      if (b.dataset.mode) {
        mi = +b.dataset.mode;
        qa('[data-mode]').forEach(function (m) { var on = m === b; m.classList.toggle('on', on); m.setAttribute('aria-pressed', on); });
        lastMain = ''; paintInputs(); run(); return;
      }
      if (b.dataset.u) {
        uon[b.dataset.u] = b.dataset.on === '1';
        qa('[data-u="' + b.dataset.u + '"]').forEach(function (s) { var on = s === b; s.classList.toggle('on', on); s.setAttribute('aria-pressed', on); });
        qa('.wb-l input[data-k]').forEach(function (i) { var val = vals[mi][i.dataset.k]; if (i.dataset.unit === b.dataset.u) { if (isFinite(val)) i.value = nice(val * fac(i.dataset.unit)); i.nextElementSibling.textContent = ulab(i.dataset.unit); } });
        lastMain = ''; run(); return;
      }
      if (b.dataset.pre) {
        var pr = MODES[mi].pre[+b.dataset.pre][1];
        for (var k in pr) vals[mi][k] = pr[k];
        paintInputs(); run(); return;
      }
      if (b.dataset.act === 'reset') { MODES[mi].i.forEach(function (x) { vals[mi][x[0]] = x[3]; }); paintInputs(); run(); return; }
      if (b.dataset.act === 'share') { copyText(location.origin + link(), 'Link copied, with your inputs.'); return; }
      if (b.dataset.act === 'copy') { if (last) copyText(rfi(), 'Copied for Revit or an RFI.'); return; }
      if (b.dataset.k) {
        vals[mi][b.dataset.k] = b.dataset.v;
        b.parentNode.querySelectorAll('.seg').forEach(function (s) { var on = s === b; s.classList.toggle('on', on); s.setAttribute('aria-pressed', on); });
        run();
      }
    });
    if ('IntersectionObserver' in window) {
      var seen = { hero: true, host: false };
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { seen[en.target === host ? 'host' : 'hero'] = en.isIntersecting; });
        host.classList.toggle('bar-on', seen.host && !seen.hero);
      }, { threshold: 0 });
      io.observe(q('.tl-main')); io.observe(host);
    }
    paintInputs(); run();
  }
  /* Phase 2: the settings of a calculator that comes with a pass arrive as source text and are
     added here, inside this scope, so they can use the helpers above. */
  window.BD_TOOLS_ADD = function (id, src) {
    T[id] = eval('(' + src + ')');
    document.querySelectorAll('[data-tool="' + id + '"]').forEach(build);
  };
  window.BD_TOOLS = T;
  function scan() { document.querySelectorAll('[data-tool]').forEach(build); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
})();
