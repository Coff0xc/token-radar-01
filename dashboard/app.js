// Token Radar dashboard: board, detail, live tokens and the model. No network, no fetch:
// the whole dataset arrives in ../data.js as window.RADAR, and this script renders it.
(function () {
  var D = window.RADAR;
  if (!D) { document.body.textContent = 'No radar data.'; return; }
  var wlSet = {};
  (D.watchlist || []).forEach(function (s) { wlSet[s] = true; });

  function money(n) {
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(0) + 'K';
    return '$' + n;
  }
  function pct(v) {
    if (v === null || v === undefined) return '—';
    var s = (v > 0 ? '+' : '') + v.toFixed(1) + '%';
    return s;
  }
  function cls(v) { return v === null || v === undefined ? '' : (v > 0 ? 'up' : (v < 0 ? 'down' : '')); }
  function age(v) {
    if (v === null || v === undefined) return '—';
    if (v < 30) return v + 'd';
    if (v < 365) return Math.round(v / 30) + 'mo';
    return (v / 365).toFixed(1) + 'y';
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  // ---- stats strip ----
  var top = D.rows[0];
  document.getElementById('stats').innerHTML =
    '<div class="stat"><b>' + D.board_size + '</b><span>Protocols ranked</span></div>' +
    '<div class="stat"><b>' + D.watchlist_size + '</b><span>Watchlist covered</span></div>' +
    '<div class="stat"><b>' + money(top ? top.implied_value_usd : 0) + '</b><span>Top implied value</span></div>' +
    '<div class="stat"><b>' + esc(D.as_of) + '</b><span>Snapshot date</span></div>' +
    '<div class="stat"><b>' + esc(D.model_version) + '</b><span>Model</span></div>';

  // ---- tabs ----
  var views = { board: 'view-board', live: 'view-live', model: 'view-model' };
  function show(view) {
    document.querySelectorAll('#tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.view === view); });
    Object.keys(views).forEach(function (k) { document.getElementById(views[k]).hidden = (k !== view); });
    document.getElementById('view-detail').hidden = true;
    if (view === 'live') renderLive();
    if (view === 'model') renderModel();
  }
  document.querySelectorAll('#tabs button').forEach(function (b) {
    b.addEventListener('click', function () { location.hash = ''; show(b.dataset.view); });
  });

  // ---- board: filter, sort, render ----
  var state = { q: '', cat: '', wl: false, key: 'rank', dir: 1 };
  var catSel = document.getElementById('cat');
  var cats = [];
  D.rows.forEach(function (r) { if (r.category && cats.indexOf(r.category) === -1) cats.push(r.category); });
  cats.sort().forEach(function (c) { var o = document.createElement('option'); o.value = c; o.textContent = c; catSel.appendChild(o); });

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var rows = D.rows.filter(function (r) {
      if (state.cat && r.category !== state.cat) return false;
      if (state.wl && !wlSet[r.slug]) return false;
      if (q && (r.name.toLowerCase().indexOf(q) === -1 && r.slug.indexOf(q) === -1)) return false;
      return true;
    });
    var k = state.key, d = state.dir;
    rows.sort(function (a, b) {
      var av = a[k], bv = b[k];
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      if (typeof av === 'string') return av.localeCompare(bv) * d;
      return (av - bv) * d;
    });
    return rows;
  }

  function renderBoard() {
    var rows = filtered();
    document.getElementById('count').textContent = rows.length + ' of ' + D.rows.length + ' shown';
    document.getElementById('rows').innerHTML = rows.map(function (r) {
      return '<tr data-slug="' + esc(r.slug) + '"><td class="num">' + r.rank + '</td>' +
        '<td>' + esc(r.name) + (wlSet[r.slug] ? '<span class="wl">watchlist</span>' : '') + '</td>' +
        '<td>' + esc(r.category || '—') + '</td><td>' + esc((r.chains || []).slice(0, 2).join(', ') || '—') + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num ' + cls(r.change_7d) + '">' + pct(r.change_7d) + '</td>' +
        '<td class="num">' + age(r.age_days) + '</td>' +
        '<td class="num"><b>' + money(r.implied_value_usd) + '</b></td></tr>';
    }).join('');
    document.querySelectorAll('#rows tr').forEach(function (tr) {
      tr.addEventListener('click', function () { showDetail(tr.dataset.slug); });
    });
  }

  document.getElementById('q').addEventListener('input', function (e) { state.q = e.target.value; renderBoard(); });
  catSel.addEventListener('change', function (e) { state.cat = e.target.value; renderBoard(); });
  document.getElementById('wl').addEventListener('change', function (e) { state.wl = e.target.checked; renderBoard(); });
  document.querySelectorAll('#board th').forEach(function (th) {
    th.addEventListener('click', function () {
      var k = th.dataset.k;
      if (state.key === k) state.dir = -state.dir; else { state.key = k; state.dir = 1; }
      renderBoard();
    });
  });

  // ---- detail view ----
  function showDetail(slug) {
    var r = null;
    D.rows.forEach(function (x) { if (x.slug === slug) r = x; });
    if (!r) return;
    var mult = r.comparable_multiple, base = r.tvl_usd * mult;
    document.getElementById('view-board').hidden = true;
    document.getElementById('view-live').hidden = true;
    document.getElementById('view-model').hidden = true;
    var det = document.getElementById('view-detail');
    det.hidden = false;
    document.getElementById('detail').innerHTML =
      '<h2>' + esc(r.name) + '</h2>' +
      '<p class="meta">Rank #' + r.rank + ' · ' + esc(r.category || 'Uncategorised') + ' · ' + esc((r.chains || []).join(', ') || '—') +
      ' · TVL ' + money(r.tvl_usd) + ' · 7d ' + pct(r.change_7d) + ' · tracked ' + age(r.age_days) +
      (wlSet[r.slug] ? ' · <span class="wl">on the watchlist</span>' : '') + ' · records no token</p>' +
      '<h3>How the value is worked out</h3><div class="math">' +
      '<div class="cell"><b>' + money(r.tvl_usd) + '</b><span>TVL</span></div>' +
      '<div class="cell"><b>× ' + mult.toFixed(3) + '</b><span>Comparable multiple (median MCap/TVL of live ' + esc(r.category || 'uncategorised') + ' tokens)</span></div>' +
      '<div class="cell"><b>× ' + r.growth_multiplier.toFixed(2) + '</b><span>Growth multiplier (7d ' + pct(r.change_7d) + ')</span></div>' +
      '<div class="cell"><b>× ' + r.maturity_multiplier.toFixed(2) + '</b><span>Maturity multiplier (' + age(r.age_days) + ' with no token)</span></div>' +
      '<div class="cell"><b>' + money(r.implied_value_usd) + '</b><span>Implied value</span></div></div>' +
      '<p class="lede">Base ' + money(base) + ' × growth ' + r.growth_multiplier.toFixed(2) + ' × maturity ' + r.maturity_multiplier.toFixed(2) +
      ' = ' + money(r.implied_value_usd) + '. The multiple comes from the snapshot itself, never from a list of names.</p>' +
      '<h3>Farm plan — seven steps</h3><ol class="steps">' +
      (r.farm_steps || []).map(function (s) {
        var m = s.match(/^(.*?) Cost: (.*?)\. Time: (.*?)\.?$/);
        if (!m) return '<li>' + esc(s) + '</li>';
        return '<li>' + esc(m[1]) + '<span class="cost">Cost: ' + esc(m[2]) + ' · Time: ' + esc(m[3]) + '</span></li>';
      }).join('') + '</ol>';
    det.scrollIntoView();
  }
  document.getElementById('back').addEventListener('click', function () { location.hash = ''; show('board'); renderBoard(); });

  // ---- live tokens ----
  function renderLive() {
    document.getElementById('live-rows').innerHTML = D.live.map(function (r) {
      return '<tr><td>' + esc(r.name) + '</td><td>' + esc(r.category || '—') + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td><td class="num">' + (r.mcap_usd ? money(r.mcap_usd) : '—') + '</td>' +
        '<td class="num">' + (r.mcap_tvl === null ? '—' : '× ' + r.mcap_tvl.toFixed(3)) + '</td>' +
        '<td class="num ' + cls(r.change_7d) + '">' + pct(r.change_7d) + '</td></tr>';
    }).join('');
  }

  // ---- model tab ----
  function renderModel() {
    document.getElementById('comp-rows').innerHTML = D.comparables.map(function (c) {
      return '<tr><td>' + esc(c.category) + '</td><td class="num">' + c.n + '</td><td class="num">× ' + c.median_multiple.toFixed(3) + '</td></tr>';
    }).join('') + '<tr><td>All live-token protocols (fallback)</td><td class="num">—</td><td class="num">× ' + D.overall_multiple.toFixed(3) + '</td></tr>';
  }

  // ---- hash routing for the screenshots: #detail=<slug>, #filter=<category> ----
  var h = location.hash.slice(1);
  var m = h.match(/detail=([^&]+)/);
  var f = h.match(/filter=([^&]+)/);
  if (f) { state.cat = decodeURIComponent(f[1]); catSel.value = state.cat; }
  renderBoard();
  if (m) showDetail(decodeURIComponent(m[1]));
  else show('board');
})();
