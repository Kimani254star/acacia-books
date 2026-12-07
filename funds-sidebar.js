/* funds-sidebar.js
 * Funds → Bank accounts:
 *   1. The Bank List becomes a left sidebar.
 *   2. Clicking "View" on a bank opens an Overview for that bank at the top of the
 *      right-hand panel, with 📄 Transactions · 🔁 Transfers · ✅ Reconciliation · 🗺️ Mapping below it.
 * Pure add-on: wraps viewBank / renderBankTable / closeFundsBankDetails / fundsShowSection,
 * does not change any stored data.
 */
(function () {
  'use strict';
  if (window.__fundsSidebarInit) return;
  window.__fundsSidebarInit = true;

  /* ---------------------------------------------------------------- CSS */
  var CSS = [
    /* two-column layout: sidebar | details */
    '#fundsTab #bankListSection.funds-sidebar-layout{display:flex!important;flex-direction:row!important;align-items:flex-start;gap:16px}',
    '#fundsTab #bankListSection.funds-sidebar-layout .funds-banklist-box{flex:0 0 300px!important;width:300px!important;max-width:300px!important;margin-bottom:0!important;position:sticky!important;top:8px;max-height:calc(100vh - 90px);display:flex;flex-direction:column;overflow:hidden;padding:12px!important}',
    '#fundsTab #bankListSection.funds-sidebar-layout .funds-banklist-box>h3{margin-bottom:8px!important}',
    '#fundsTab #bankListSection.funds-sidebar-layout .funds-listtools{flex-wrap:wrap;margin:0 0 8px}',
    '#fundsTab #bankListSection.funds-sidebar-layout .funds-listtools input{flex:1 1 100%;order:3;min-width:0}',
    '#fundsTab #bankListSection.funds-sidebar-layout .funds-listtools button{flex:1 1 auto}',
    '#fundsTab #bankListSection.funds-sidebar-layout .funds-banklist-cards{flex:1 1 auto;overflow-y:auto;max-width:none!important;padding-right:2px}',
    '#fundsTab #bankListSection.funds-sidebar-layout #bankDetailsSection{flex:1 1 0;min-width:0;margin-top:0!important}',

    /* compact sidebar cards */
    '#fundsTab .funds-sidebar-layout .funds-bank-card{padding:10px 12px;cursor:pointer;border-left:4px solid transparent}',
    '#fundsTab .funds-sidebar-layout .funds-bank-card.is-selected{background:#eff6ff;border-color:#93c5fd;border-left-color:var(--fx-navy,#1e3a8a);box-shadow:0 1px 6px #1e3a8a22}',
    '#fundsTab .funds-sidebar-layout .funds-bank-card-name{font-size:.85rem}',
    '#fundsTab .funds-sidebar-layout .funds-bank-card-balance{font-size:.92rem}',
    '#fundsTab .funds-sidebar-layout .funds-bank-card-actions button,#fundsTab .funds-sidebar-layout .funds-bank-card-actions a{padding:4px 8px;font-size:.7rem}',

    /* empty state on the right */
    '#fundsTab #fundsBankPlaceholder{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:260px;border:2px dashed var(--fx-border,#e2e8f0);border-radius:12px;color:#64748b;background:#fff;text-align:center;padding:24px}',
    '#fundsTab #fundsBankPlaceholder .fbp-ico{font-size:2rem}',
    '#fundsTab #fundsBankPlaceholder b{color:#334155}',
    '#fundsTab #bankDetailsSection:not(.hidden)~#fundsBankPlaceholder{display:none}',

    /* overview: 4 KPI cards + 30-day chart */
    '#fundsTab #fundsBankOverview{margin-bottom:12px}',
    '#fundsTab .fbo-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 12px;margin:0 0 10px}',
    '#fundsTab .fbo-title{font-size:1rem;font-weight:800;color:#0f172a;margin:0}',
    '#fundsTab .fbo-badge{font-size:.65rem;font-weight:700;background:#fef3c7;color:#92400e;border-radius:999px;padding:2px 8px;text-transform:uppercase;letter-spacing:.03em;margin-left:6px}',
    '#fundsTab .fbo-sub{margin:0;font-size:.78rem;color:#64748b}',
    '#fundsTab .fbo-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:12px}',
    '#fundsTab .fbo-card{padding:12px 14px;border-radius:8px;border-left:4px solid;box-shadow:0 1px 3px #0f172a14}',
    '#fundsTab .fbo-card span{display:block;font-size:.8rem;color:#4b5563}',
    '#fundsTab .fbo-card b{display:block;font-size:.95rem;margin-top:3px;color:#111827;word-break:break-word}',
    '#fundsTab .fbo-card.bal{background:#e8efec;border-color:#1e3a8a}',
    '#fundsTab .fbo-card.in{background:#f0fdf4;border-color:#16a34a}',
    '#fundsTab .fbo-card.out{background:#fef2f2;border-color:#dc2626}',
    '#fundsTab .fbo-card.net{background:#fefce8;border-color:#ca8a04}',
    '#fundsTab .fbo-chart{background:#fff;border-radius:8px;padding:12px;box-shadow:0 1px 3px #0f172a14}',
    '#fundsTab .fbo-chart h4{font-size:.85rem;font-weight:600;margin:0 0 8px;color:#111827}',
    '#fundsTab .fbo-chart .fbo-canvas{position:relative;height:320px}',

    /* tabs under the overview */
    '#fundsTab .funds-jumpnav{top:8px}',
    '#fundsTab .funds-jumpnav a.is-active{background:var(--fx-navy,#1e3a8a);color:#fff}',

    /* stack on small screens */
    '@media(max-width:900px){#fundsTab #bankListSection.funds-sidebar-layout{flex-direction:column!important}',
    '#fundsTab #bankListSection.funds-sidebar-layout .funds-banklist-box{flex:1 1 auto!important;width:100%!important;max-width:none!important;position:static!important;max-height:340px}',
    '#fundsTab #bankListSection.funds-sidebar-layout #bankDetailsSection,#fundsTab #fundsBankPlaceholder{width:100%}}'
  ].join('\n');

  function injectCSS() {
    if (document.getElementById('fundsSidebarCSS')) return;
    var st = document.createElement('style');
    st.id = 'fundsSidebarCSS';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ------------------------------------------------------------ helpers */
  function $(id) { return document.getElementById(id); }
  function ls(key) {
    try { var v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function dp() { try { return window.__getDecimalPlaces ? window.__getDecimalPlaces() : 2; } catch (e) { return 2; } }
  function fmt(n) {
    n = Number(n);
    if (!isFinite(n)) n = 0;
    return n.toLocaleString(undefined, { minimumFractionDigits: dp(), maximumFractionDigits: dp() });
  }
  function num(v) { return parseFloat(String(v == null ? 0 : v).replace(/[^0-9.\-]+/g, '')) || 0; }

  /* money in / out: prefer the explicit direction, then the app's type lists, then keywords */
  function sign(tx) {
    var dir = String(tx.direction || '').toLowerCase();
    if (dir === 'deposit') return 1;
    if (dir === 'withdraw') return -1;
    var t = String(tx.type || '').trim();
    try { if (typeof moneyInTypes !== 'undefined' && moneyInTypes.indexOf(t) !== -1) return 1; } catch (e) {}
    try { if (typeof moneyOutTypes !== 'undefined' && moneyOutTypes.indexOf(t) !== -1) return -1; } catch (e) {}
    t = t.toLowerCase();
    if (/customer payment|income|loan received|capital|refund|sales|deposit|advance/.test(t)) return 1;
    if (/expense|vendor payment|salary|tax|rent|bank charges|asset purchase|withdraw|payment/.test(t)) return -1;
    return 0;
  }

  function selectedIndex() {
    var v = null;
    try { v = localStorage.getItem('selectedBankIndex'); } catch (e) {}
    return v === null || v === '' ? -1 : parseInt(v, 10);
  }
  function detailsOpen() {
    var d = $('bankDetailsSection');
    return !!d && !d.classList.contains('hidden');
  }

  /* ------------------------------------------------------------- layout */
  function layout() {
    var list = $('bankListSection'), det = $('bankDetailsSection');
    if (!list || !det) return;
    if (det.parentNode !== list) list.appendChild(det);
    list.classList.add('funds-accounts-layout', 'funds-sidebar-layout');

    if (!$('fundsBankPlaceholder')) {
      var ph = document.createElement('div');
      ph.id = 'fundsBankPlaceholder';
      ph.innerHTML = '<div class="fbp-ico">🏦</div><b>Select a bank account</b><span>Click <b>View</b> on a bank in the list to see its overview, transactions, transfers, reconciliation and mapping.</span>';
      list.appendChild(ph);
    }
    if (!$('fundsBankOverview')) {
      var ov = document.createElement('div');
      ov.id = 'fundsBankOverview';
      det.insertBefore(ov, det.firstChild);
    }
    /* make the whole card clickable (buttons/links keep their own behaviour) */
    var cards = $('bankTable');
    if (cards && !cards.__fsBound) {
      cards.__fsBound = true;
      cards.addEventListener('click', function (ev) {
        if (ev.target.closest('button,a,input,select')) return;
        var card = ev.target.closest('.funds-bank-card');
        if (!card) return;
        var btn = card.querySelector('.funds-bank-card-actions button');
        if (btn && /view/i.test(btn.textContent)) btn.click();
      });
    }
  }

  function markSelected() {
    var cards = document.querySelectorAll('#bankTable .funds-bank-card');
    var idx = detailsOpen() ? selectedIndex() : -1;
    Array.prototype.forEach.call(cards, function (card) {
      var btn = card.querySelector('.funds-bank-card-actions button');
      var m = btn && /viewBank\((\d+)\)/.exec(btn.getAttribute('onclick') || '');
      var on = !!m && parseInt(m[1], 10) === idx;
      card.classList.toggle('is-selected', on);
    });
  }

  /* ----------------------------------------------------------- overview */
  var fboChart = null;

  function isoDay(d) {
    var y = d.getFullYear(), m = ('0' + (d.getMonth() + 1)).slice(-2), dd = ('0' + d.getDate()).slice(-2);
    return y + '-' + m + '-' + dd;
  }

  /* per-bank daily money in / out for the last N days (transactions + transfers, bank's own currency) */
  function dailySeries(bank, txs, trs, days) {
    var inn = {}, out = {};
    txs.forEach(function (t) {
      var d = String(t.date || '').slice(0, 10); if (!d) return;
      var s = sign(t), a = num(window.acxTxBankAmount ? window.acxTxBankAmount(t) : t.amount);
      if (s > 0) inn[d] = (inn[d] || 0) + a; else if (s < 0) out[d] = (out[d] || 0) + a;
    });
    trs.forEach(function (t) {
      var d = String(t.date || '').slice(0, 10); if (!d) return;
      if (String(t.status || '').toLowerCase() === 'cancelled') return;
      if (t.toBank === bank.name) inn[d] = (inn[d] || 0) + num(t.convertedAmount != null ? t.convertedAmount : t.amount);
      if (t.fromBank === bank.name) out[d] = (out[d] || 0) + num(t.amount);
    });
    var res = [], today = new Date();
    for (var i = days - 1; i >= 0; i--) {
      var dt = new Date(today); dt.setDate(today.getDate() - i);
      var k = isoDay(dt);
      res.push({ key: k, label: dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), inflow: inn[k] || 0, outflow: out[k] || 0 });
    }
    return res;
  }

  function drawChart(cur, series) {
    var cv = $('fboCanvas');
    if (fboChart) { try { fboChart.destroy(); } catch (e) {} fboChart = null; }
    if (!cv || typeof Chart === 'undefined') return;
    fboChart = new Chart(cv, {
      type: 'bar',
      data: {
        labels: series.map(function (p) { return p.label; }),
        datasets: [
          { label: 'Money In', data: series.map(function (p) { return p.inflow; }), backgroundColor: '#5FAE86', borderRadius: 3, maxBarThickness: 28 },
          { label: 'Money Out', data: series.map(function (p) { return p.outflow; }), backgroundColor: '#DD8569', borderRadius: 3, maxBarThickness: 28 }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: true, position: 'top', align: 'start', labels: { boxWidth: 10, font: { size: 11 } } },
          tooltip: { callbacks: { label: function (c) { return c.dataset.label + ': ' + cur + ' ' + fmt(c.parsed.y || 0); } } }
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 10 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } },
          y: { beginAtZero: true, grid: { color: '#eef2f7' }, ticks: { font: { size: 10 } } }
        }
      }
    });
  }

  function renderOverview() {
    var box = $('fundsBankOverview');
    if (!box) return;
    var banks = ls('banks'), idx = selectedIndex(), bank = banks[idx];
    if (!bank) {
      if (fboChart) { try { fboChart.destroy(); } catch (e) {} fboChart = null; }
      box.innerHTML = ''; return;
    }

    var cur = bank.currency || 'KES';
    var txs = ls('transactions').filter(function (t) { return t && t.bank === bank.name; });
    var trs = ls('transfers').filter(function (t) { return t && (t.fromBank === bank.name || t.toBank === bank.name); });

    var inAmt = 0, outAmt = 0;
    txs.forEach(function (t) {
      var s = sign(t), a = num(window.acxTxBankAmount ? window.acxTxBankAmount(t) : t.amount);
      if (s > 0) inAmt += a; else if (s < 0) outAmt += a;
    });

    var sub = [bank.chartAccount, bank.accountNumber && bank.accountNumber !== 'SYSTEM' ? 'A/C ' + bank.accountNumber : '']
      .filter(Boolean).map(esc).join(' · ');

    box.innerHTML =
      '<div class="fbo-head"><h3 class="fbo-title">' + esc(bank.name) + (bank.system ? '<span class="fbo-badge">System</span>' : '') + '</h3>' +
        (sub ? '<p class="fbo-sub">' + sub + '</p>' : '') + '</div>' +
      '<div class="fbo-cards" data-no-i18n="1">' +
        '<div class="fbo-card bal"><span>Total Balance</span><b>' + esc(cur) + ' ' + fmt(num(bank.balance)) + '</b></div>' +
        '<div class="fbo-card in"><span>Total Inflow</span><b>' + esc(cur) + ' ' + fmt(inAmt) + '</b></div>' +
        '<div class="fbo-card out"><span>Total Outflow</span><b>' + esc(cur) + ' ' + fmt(outAmt) + '</b></div>' +
        '<div class="fbo-card net"><span>Net Position</span><b>' + esc(cur) + ' ' + fmt(inAmt - outAmt) + '</b></div>' +
      '</div>' +
      '<div class="fbo-chart"><h4>Bank Balance Overview (Last 30 Days, ' + esc(cur) + ')</h4><div class="fbo-canvas"><canvas id="fboCanvas"></canvas></div></div>';

    drawChart(cur, dailySeries(bank, txs, trs, 30));
  }

  function setActiveTab(anchorId) {
    var links = document.querySelectorAll('#bankDetailsSection .funds-jumpnav a');
    Array.prototype.forEach.call(links, function (a) {
      var h = a.getAttribute('href') || '';
      a.classList.toggle('is-active', !!anchorId && h === '#' + anchorId);
    });
  }

  /* -------------------------------------------------------- wrap globals */
  function wrapGlobals() {
    var origView = window.viewBank;
    if (typeof origView === 'function' && !origView.__fs) {
      window.viewBank = function () {
        var r = origView.apply(this, arguments);
        try { layout(); renderOverview(); markSelected(); setActiveTab(null); } catch (e) { console.error('[funds-sidebar]', e); }
        if (detailsOpen()) {
          /* keep the sidebar in view; bring the overview to the top of the page on small screens only */
          if (window.innerWidth <= 900) { var d = $('bankDetailsSection'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        }
        return r;
      };
      window.viewBank.__fs = true;
    }

    var origRender = window.renderBankTable;
    if (typeof origRender === 'function' && !origRender.__fs) {
      window.renderBankTable = function () {
        var r = origRender.apply(this, arguments);
        try { layout(); markSelected(); if (detailsOpen()) renderOverview(); } catch (e) {}
        return r;
      };
      window.renderBankTable.__fs = true;
    }

    var origClose = window.closeFundsBankDetails;
    if (typeof origClose === 'function' && !origClose.__fs) {
      window.closeFundsBankDetails = function () {
        var r = origClose.apply(this, arguments);
        try { markSelected(); setActiveTab(null); } catch (e) {}
        return r;
      };
      window.closeFundsBankDetails.__fs = true;
    }

    var origShow = window.fundsShowSection;
    if (typeof origShow === 'function' && !origShow.__fs) {
      window.fundsShowSection = function (id) {
        /* the original scrolls the whole panel into view, which would hide the overview — scroll to the tabs instead */
        var r = origShow.apply(this, arguments);
        try {
          var map = { 'funds-anchor-manualtx': 'funds-anchor-addtx', 'funds-anchor-transferlog': 'funds-anchor-transfer' };
          setActiveTab(map[id] || id);
          var nav = document.querySelector('#bankDetailsSection .funds-jumpnav');
          if (nav && window.innerWidth > 900) nav.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } catch (e) {}
        return r;
      };
      window.fundsShowSection.__fs = true;
    }
    /* fundsJumpTo calls window.fundsShowSection at call time, so it picks up the wrapper automatically */

    var origManual = window.renderManualTransactions;
    if (typeof origManual === 'function' && !origManual.__fs) {
      window.renderManualTransactions = function () {
        var r = origManual.apply(this, arguments);
        try { if (detailsOpen()) renderOverview(); } catch (e) {}
        return r;
      };
      window.renderManualTransactions.__fs = true;
    }
  }

  /* ---------------------------------------------------------------- init */
  function init() {
    injectCSS();
    layout();
    wrapGlobals();
    markSelected();
    if (detailsOpen()) renderOverview();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  /* other scripts re-run their own relayout on DOMContentLoaded / tab open — re-apply after them */
  document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
  window.addEventListener('load', function () { setTimeout(init, 50); });
})();
