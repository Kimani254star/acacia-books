/* Acacia Books - unified report filter bar.
   Gives every report that still uses the old "Step 1 / Clear Filter / Apply Filter"
   block the same bar as the Financial reports:
   Period | From | To | Basis | Compare with | More filters | Apply | Reset | CSV | Print.
   The old block stays in the DOM (hidden) so existing logic keeps working;
   "More filters" reveals its extras (Collapse sub-accounts, Customize columns). */
(function () {
  "use strict";
  if (window.__ufBarLoaded) return;
  window.__ufBarLoaded = true;

  var S = {};
  var PRESETS = [["fy","This financial year"],["lastFy","Last financial year"],["ytd","Year to date"],["thisMonth","This month"],["lastMonth","Last month"],["thisQuarter","This quarter"],["lastQuarter","Last quarter"],["last30","Last 30 days"],["last90","Last 90 days"],["last12","Last 12 months"],["thisWeek","This week"],["today","Today"],["all","All time"],["custom","Custom range…"]];

  function css() {
    if (document.getElementById("ufStyles")) return;
    var s = document.createElement("style");
    s.id = "ufStyles";
    s.textContent =
      ".fr-bar{background:#f8fafc;border:1px solid #dbe3ee;border-radius:10px;padding:10px 12px;margin:0 0 12px}" +
      ".fr-row{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}" +
      ".fr-f{display:flex;flex-direction:column;gap:2px;font-size:11px;color:#475569;font-weight:600;text-transform:uppercase;letter-spacing:.02em}" +
      ".fr-f select,.fr-f input{font-size:13px;font-weight:400;text-transform:none;letter-spacing:0;color:#0f172a;border:1px solid #cbd5e1;border-radius:6px;padding:5px 7px;background:#fff;min-width:120px}" +
      ".fr-btn{font-size:13px;border:1px solid #1e3a8a;background:#1e3a8a;color:#fff;border-radius:6px;padding:6px 11px;cursor:pointer;font-weight:600}" +
      ".fr-btn:hover{background:#1d4ed8}.fr-btn.ghost{background:#fff;color:#1e3a8a}.fr-btn.ghost:hover{background:#eff6ff}" +
      "[data-std-bar].uf-off{display:none!important}" +
      "[data-std-bar].uf-more{display:block!important;margin:0 0 12px;padding:10px 12px;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px}" +
      "[data-std-bar].uf-more>div:not(:last-child){display:none!important}" +
      "@media print{.fr-bar,.fr-noprint{display:none!important}}";
    document.head.appendChild(s);
  }

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function range(p) {
    try { if (window.FR && FR.presetRange) { var r = FR.presetRange(p); if (r) return r; } } catch (e) {}
    return { from: "", to: "" };
  }

  /* cfg: {anchor, hide(on), basis, compare, more:bool, setDates(from,to), setBasis(v), setCompare(v), apply(), csv(), print(), reset()} */
  function build(panel, cfg) {
    css();
    var b = document.createElement("div");
    b.className = "fr-bar fr-noprint";
    b.setAttribute("data-uf-bar", "1");
    b.innerHTML =
      '<div class="fr-row">' +
      '<label class="fr-f">Period<select data-uf="preset">' + PRESETS.map(function (p) { return '<option value="' + p[0] + '">' + esc(p[1]) + "</option>"; }).join("") + "</select></label>" +
      '<label class="fr-f">From<input type="date" data-uf="from"></label>' +
      '<label class="fr-f">To<input type="date" data-uf="to"></label>' +
      (cfg.basis ? '<label class="fr-f">Basis<select data-uf="basis"><option value="accrual">Accrual</option><option value="cash">Cash</option></select></label>' : "") +
      (cfg.compare ? '<label class="fr-f">Compare with<select data-uf="compare"><option value="">Nothing</option><option value="previousPeriod">Previous period</option><option value="previousYear">Same period last year</option></select></label>' : "") +
      (cfg.more ? '<button type="button" class="fr-btn ghost" data-uf-act="more">⚙ More filters ▾</button>' : "") +
      '<button type="button" class="fr-btn" data-uf-act="apply">Apply</button>' +
      '<button type="button" class="fr-btn ghost" data-uf-act="reset">Reset</button>' +
      '<button type="button" class="fr-btn ghost" data-uf-act="csv">⬇ CSV</button>' +
      (cfg.print ? '<button type="button" class="fr-btn ghost" data-uf-act="print">🖨 Print</button>' : "") +
      "</div>";
    var q = function (k) { return b.querySelector('[data-uf="' + k + '"]'); };
    function syncDates() {
      var custom = q("preset").value === "custom";
      q("from").disabled = !custom; q("to").disabled = !custom;
      q("from").style.background = q("to").style.background = custom ? "" : "#f1f5f9";
    }
    function save() { S[panel.id] = { preset: q("preset").value, from: q("from").value, to: q("to").value, basis: cfg.basis ? q("basis").value : "", compare: cfg.compare ? q("compare").value : "" }; }
    function apply() {
      save();
      cfg.setDates(q("from").value, q("to").value);
      if (cfg.basis && cfg.setBasis) cfg.setBasis(q("basis").value);
      if (cfg.compare && cfg.setCompare) cfg.setCompare(q("compare").value);
      cfg.apply();
    }
    function setPreset(p) {
      q("preset").value = p;
      if (p !== "custom") { var r = range(p); q("from").value = r.from || ""; q("to").value = r.to || ""; }
      syncDates();
    }
    b.addEventListener("change", function (e) {
      var k = e.target.getAttribute && e.target.getAttribute("data-uf");
      if (!k) return;
      if (k === "preset") {
        if (e.target.value === "custom") { syncDates(); return; }
        setPreset(e.target.value);
      } else if (k === "from" || k === "to") { q("preset").value = "custom"; syncDates(); }
      apply();
    });
    b.addEventListener("click", function (e) {
      var a = e.target.closest("[data-uf-act]"); if (!a) return;
      var act = a.getAttribute("data-uf-act");
      if (act === "apply") apply();
      else if (act === "reset") { setPreset("fy"); if (cfg.basis) q("basis").value = "accrual"; if (cfg.compare) q("compare").value = ""; apply(); }
      else if (act === "csv") cfg.csv();
      else if (act === "print") cfg.print();
      else if (act === "more") cfg.toggleMore();
    });
    cfg.anchor.parentNode.insertBefore(b, cfg.anchor);
    cfg.hide();
    var st = S[panel.id];
    if (st) {
      // bar was rebuilt after the report re-rendered: restore what the person chose, do not re-apply
      q("preset").value = st.preset; q("from").value = st.from; q("to").value = st.to;
      if (cfg.basis && st.basis) q("basis").value = st.basis;
      if (cfg.compare) q("compare").value = st.compare || "";
      syncDates();
      cfg.setDates(st.from, st.to);
      if (cfg.basis && cfg.setBasis && st.basis) cfg.setBasis(st.basis);
      if (cfg.compare && cfg.setCompare) cfg.setCompare(st.compare || "");
    } else { setPreset("fy"); apply(); }
  }

  /* 1. Reports built with the standard "Step 1 / Clear Filter / Apply Filter" block */
  function barStd(panel) {
    var id = panel.id, std = panel.querySelector("[data-std-bar]");
    var sq = function (k) { return std.querySelector('[data-std="' + k + '"]'); };
    build(panel, {
      anchor: std, basis: true, compare: true, more: true, print: true,
      hide: function () { std.classList.add("uf-off"); std.classList.remove("uf-more"); },
      toggleMore: function () { std.classList.toggle("uf-more"); },
      setDates: function (f, t) { if (sq("month")) sq("month").value = ""; if (sq("start")) sq("start").value = f; if (sq("end")) sq("end").value = t; },
      setBasis: function (v) { if (sq("basis")) sq("basis").value = v; },
      setCompare: function (v) {
        var ct = sq("compareType"); if (!ct) return; ct.value = v;
        var lab = sq("compareLabel");
        if (lab) lab.textContent = "Compare With : " + (v === "previousYear" ? "Previous Year(s)" : v === "previousPeriod" ? "Previous Period(s)" : "Applied") + " ▼";
      },
      apply: function () { window.__stdApply && window.__stdApply(id); },
      csv: function () { window.__stdExport && window.__stdExport(id); },
      print: function () { window.__stdPrint && window.__stdPrint(id); }
    });
  }

  /* 2. Reports using repRefresh / repCsv / repPrint (Slow & Fast moving stock) */
  function barRep(panel) {
    var applyBtn = [].slice.call(panel.querySelectorAll("button")).filter(function (x) { return /repRefresh/.test(x.getAttribute("onclick") || ""); })[0];
    var csvBtn = panel.querySelector('button[onclick^="repCsv"]'), prBtn = panel.querySelector('button[onclick^="repPrint"]');
    var month = panel.querySelector('input[type="month"]'), dates = panel.querySelectorAll('input[type="date"]');
    if (!applyBtn || !month || dates.length < 2) return;
    var row = applyBtn.parentNode.parentNode; // block holding month, range and buttons
    build(panel, {
      anchor: row, basis: false, compare: false, more: false, print: !!prBtn,
      hide: function () { row.style.display = "none"; row.setAttribute("data-uf-legacy", "1"); },
      toggleMore: function () {},
      setDates: function (f, t) { month.value = ""; dates[0].value = f; dates[1].value = t; },
      apply: function () { window.repRefresh && window.repRefresh(applyBtn); },
      csv: function () { csvBtn && window.repCsv(csvBtn); },
      print: function () { prBtn && window.repPrint(prBtn); }
    });
  }

  /* 3. Stock History keeps its own filter ids (slFrom, slTo, slWh, slSrc, slQ) */
  function barStockHistory(panel) {
    var f = document.getElementById("slFrom"), t = document.getElementById("slTo"), box = document.getElementById("slFilters"), csv = document.getElementById("slCsv");
    if (!f || !t || !box) return;
    var fire = function (el) { ["input", "change"].forEach(function (n) { el.dispatchEvent(new Event(n, { bubbles: true })); }); };
    // hide the From / To labels inside the old filter row; keep Warehouse, Source and Item for "More filters"
    [].slice.call(box.querySelectorAll("label")).forEach(function (l) { if (l.contains(f) || l.contains(t)) l.style.display = "none"; });
    if (csv) csv.style.display = "none";
    box.style.display = "none";
    box.style.margin = "0 0 12px";
    build(panel, {
      anchor: box, basis: false, compare: false, more: true, print: false,
      hide: function () {},
      toggleMore: function () { box.style.display = box.style.display === "none" ? "flex" : "none"; if (box.style.display === "flex") box.style.flexWrap = "wrap", box.style.gap = "10px", box.style.alignItems = "flex-end"; },
      setDates: function (a, b) { f.value = a; t.value = b; },
      apply: function () { fire(f); },
      csv: function () { csv && csv.click(); }
    });
  }

  function done(p) { return p.querySelector(":scope > .fr-bar, .fr-bar, .bx-bar, .vax-bar"); }
  function all() {
    document.querySelectorAll(".report-view").forEach(function (p) {
      if (!p.id || done(p)) return;
      try {
        if (p.querySelector('button[onclick^="repRefresh"]')) barRep(p);
        else if (p.querySelector("[data-std-bar]")) barStd(p);
        else if (p.id === "stockHistoryReportPanel") barStockHistory(p);
      } catch (e) { console.warn("[unify-bar]", p.id, e); }
    });
  }
  function wrap() {
    var f = window.showReport;
    if (typeof f !== "function" || f.__ufWrapped) return;
    var w = function (id) {
      var r = f.apply(this, arguments);
      try { var p = document.getElementById(id); if (p) setTimeout(function () { all(); }, 0); } catch (e) {}
      return r;
    };
    w.__ufWrapped = true;
    window.showReport = w;
  }
  var tm = 0;
  function init() { all(); wrap(); }
  function watch() {
    var root = document.getElementById("reportsSection"); if (!root || root.__ufObs) return;
    root.__ufObs = true;
    new MutationObserver(function () { clearTimeout(tm); tm = setTimeout(all, 120); }).observe(root, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.addEventListener("load", init);
  var n = 0, t = setInterval(function () { init(); watch(); if (++n > 20) clearInterval(t); }, 1500);
  watch();
})();
