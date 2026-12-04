/* Acacia Books - Bills multi-currency, matching Invoices.
   - Bill form: exchange-rate field only shows for a non-base currency, labelled "1 USD = ? KES" (like the invoice form).
   - Bills list: Total / VAT / Paid / Balance shown in the bill's own currency, base equivalent on hover (like the invoice list).
   - Bill preview: lines, subtotal, VAT and total in the bill's currency, with the base-currency equivalent underneath.
   Stored bill data is NOT changed (total stays in base currency, currency + currencyRate already saved), so AP, journals,
   supplier balances and reports keep working exactly as before. */
(function () {
  "use strict";
  if (window.__acxBillCur) return;
  window.__acxBillCur = 1;

  var $ = function (id) { return document.getElementById(id); };
  var num = function (v) { var n = parseFloat(v); return isFinite(n) ? n : 0; };
  var up = function (v) { v = String(v || "").toUpperCase(); return v === "KSH" || v === "KSHS" ? "KES" : v; };
  function base() { try { return up(window.__getBaseCurrencyEarly ? window.__getBaseCurrencyEarly() : "KES") || "KES"; } catch (e) { return "KES"; } }
  function dp() { try { return window.__getDecimalPlaces ? window.__getDecimalPlaces() : 2; } catch (e) { return 2; } }
  function fm(v, c) {
    try { if (typeof window.formatMoneyIn === "function") return window.formatMoneyIn(v, c); } catch (e) { }
    return (c || "") + " " + Number(v).toFixed(dp());
  }
  function isForeign(b) { return b && up(b.currency) && up(b.currency) !== base() && num(b.currencyRate) > 0; }

  /* ---------- 1. bill form: show the rate only for a foreign currency ---------- */
  var lastCur = null;
  function syncRateField() {
    var cs = $("billCurrency"), rate = $("billCurrencyRate");
    if (!cs || !rate) return;
    var cur = up(cs.value), b = base(), box = rate.parentElement, lab = box && box.querySelector("label");
    var key = cur + "|" + b;
    if (key === lastCur && box.__acxSet && box.classList.contains("hidden") === (!cur || cur === b)) return;
    lastCur = key; box.__acxSet = 1;
    if (!cur || cur === b) {
      box.classList.add("hidden");
      rate.value = "1";
    } else {
      box.classList.remove("hidden");
      if (lab) {
        /* currency codes sit in their own <span> (as on the invoice form) so the app's text-conversion layer leaves "1 USD" alone */
        lab.innerHTML = 'Exchange Rate (1 <span class="acx-bill-fx-from"></span> = ? <span class="acx-bill-fx-to"></span>):';
        lab.querySelector(".acx-bill-fx-from").textContent = cur;
        lab.querySelector(".acx-bill-fx-to").textContent = b;
      }
      rate.placeholder = "Enter exchange rate";
    }
  }
  function wireForm() {
    var cs = $("billCurrency");
    if (!cs) return;
    if (!cs.__acxBillCur) { cs.__acxBillCur = 1; cs.addEventListener("change", function () { lastCur = null; syncRateField(); }); }
    syncRateField();
  }

  /* ---------- 2. bills list in the bill's currency ---------- */
  function foreignAmounts(b) {
    var r = num(b.currencyRate) > 0 ? num(b.currencyRate) : 1;
    var sub = num(b.subtotal), vat = num(b.vat), tot = sub + vat;
    if (!(tot > 0) && num(b.total) > 0) { tot = num(b.total) / r; if (!(vat > 0)) vat = 0; }
    var paid = num(b.paidAmount) / r;
    return { r: r, total: tot, vat: vat, paid: paid, bal: Math.max(tot - paid, 0) };
  }
  function setCell(td, v, cur, r) {
    if (!td) return;
    var t = fm(v, cur); if (td.textContent !== t) td.textContent = t;
    td.title = "≈ " + fm(v * r, base());
  }
  var listObs = null;
  function patchList() {
    var tb = $("supplierBillsList"); if (!tb) return;
    var view = window.__acxSupplierBillsView || [];
    if (listObs) listObs.disconnect();
    try {
      [].forEach.call(tb.querySelectorAll("tr"), function (tr) {
        var cb = tr.querySelector(".bill-checkbox"); if (!cb) return;
        var b = view[Number(cb.value)];
        if (!isForeign(b)) return;
        var a = foreignAmounts(b), cur = up(b.currency);
        setCell(tr.cells[6], a.total, cur, a.r);
        setCell(tr.cells[7], a.vat, cur, a.r);
        setCell(tr.cells[8], a.paid, cur, a.r);
        setCell(tr.cells[9], a.bal, cur, a.r);
      });
    } catch (e) { console.warn("[bill-currency] list", e); }
    if (listObs) listObs.observe(tb, { childList: true });
  }
  function wireList() {
    var tb = $("supplierBillsList"); if (!tb || tb.__acxBillCur) return;
    tb.__acxBillCur = 1;
    listObs = new MutationObserver(patchList);
    patchList();
  }

  /* ---------- 3. bill preview in the bill's currency ---------- */
  function swapPrefix(el, cur) {
    if (!el) return;
    var t = el.textContent;
    if (/^\s*KES\s/.test(t)) el.textContent = t.replace(/^(\s*)KES\s/, "$1" + cur + " ");
  }
  function patchPreview(idx) {
    var bills; try { bills = JSON.parse(localStorage.getItem("bills") || "[]"); } catch (e) { return; }
    var stale = $("acxBillPreviewEq"); if (stale) stale.remove();
    var b = bills[idx]; if (!isForeign(b)) return;
    var cur = up(b.currency), r = num(b.currencyRate), bs = base();
    [].forEach.call(document.querySelectorAll("#previewBillItems td"), function (td) { swapPrefix(td, cur); });
    ["previewBillSubtotal", "previewBillVAT", "previewBillTotal"].forEach(function (id) { swapPrefix($(id), cur); });
    var tot = $("previewBillTotal");
    if (tot) {
      var eqId = "acxBillPreviewEq", eq = $(eqId), a = foreignAmounts(b);
      if (!eq) { eq = document.createElement("div"); eq.id = eqId; eq.style.cssText = "font-size:12px;color:#1d4ed8;font-weight:600;margin-top:4px"; tot.parentNode.insertBefore(eq, tot.nextSibling); }
      eq.textContent = "≈ " + fm(a.total * r, bs) + "  ·  rate 1 " + cur + " = " + r + " " + bs;
    }
  }
  function wrapPreview() {
    if (typeof window.previewBill !== "function" || window.previewBill.__acxBillCur) return;
    var orig = window.previewBill;
    var w = function (idx) {
      var res = orig.apply(this, arguments);
      try { patchPreview(idx); } catch (e) { console.warn("[bill-currency] preview", e); }
      return res;
    };
    w.__acxBillCur = 1;
    window.previewBill = w;
  }

  /* ====================================================================================================
     Recurring Invoices + Recurring Bills: multi-currency that works like the Invoice form.
     - Currency list = the full list the Invoice form offers (a customer / supplier in e.g. JPY now gets picked up).
     - Exchange-rate box only for a non-base currency, labelled "1 USD = ? KES", filled from Configuration > Currencies
       whenever the currency changes (it no longer sits at a bare "1", which made every generated invoice / bill 1:1).
     - Saving a foreign-currency template without a usable rate is blocked instead of silently saving 1.
     - Lists: amount in the template's currency, base equivalent on hover. Preview: lines, subtotal, VAT and total in the
       template's currency with the base equivalent underneath.
     Stored data is unchanged (currency + exchangeRate / currencyRate were already saved, generators already use them). */
  var RFORMS = [
    { k: "ri", cur: "recurringInvoiceCurrency", rate: "recurringInvoiceRate" },
    { k: "rb", cur: "rbCurrency", rate: "rbRate" }
  ];
  function cfgRate(cur) {
    cur = up(cur); var b = base();
    if (!cur || cur === b) return 1;
    try {
      var er = JSON.parse(localStorage.getItem("exchangeRates") || "{}") || {};
      var a = Number(er[cur]), c = Number(er[b]) || 1;
      if (a > 0) return Math.round(a / c * 1e6) / 1e6;
    } catch (e) { }
    try {
      if (typeof window.acxKesPer === "function") {
        var k = Number(window.acxKesPer(cur)), kb = b === "KES" ? 1 : Number(window.acxKesPer(b));
        if (k > 0 && kb > 0) return Math.round(k / kb * 1e6) / 1e6;
      }
    } catch (e) { }
    return 0;
  }
  function fireEv(el, t) { try { el.dispatchEvent(new Event(t, { bubbles: true })); } catch (e) { } }
  function lsList(k) { try { var l = JSON.parse(localStorage.getItem(k) || "[]"); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function ensureOptions(cs) {
    var src = $("invoiceCurrency");
    if (!src || src === cs || cs.__acxFull) return;
    var cur = cs.value, have = {};
    [].forEach.call(cs.options, function (o) { have[up(o.value)] = o; });
    [].forEach.call(src.options, function (o) {
      var c = up(o.value); if (!c) return;
      if (have[c]) { if (have[c].textContent === c) have[c].textContent = o.textContent; return; }
      var n = document.createElement("option"); n.value = o.value; n.textContent = o.textContent; cs.appendChild(n);
    });
    cs.__acxFull = 1;
    if (cur) cs.value = cur;
  }
  function labelFor(f, r) {
    var id = "acxFxLbl_" + f.k, l = $(id);
    if (!l) {
      l = document.createElement("span"); l.id = id;
      l.style.cssText = "font-size:12px;font-weight:600;color:#1e3a8a;white-space:nowrap";
      r.parentNode.insertBefore(l, r);
    }
    return l;
  }
  /* force = the currency was just changed by the user (or by a customer / supplier pick): take the Configuration rate */
  function syncRecur(f, force) {
    var cs = $(f.cur), r = $(f.rate);
    if (!cs || !r) return;
    ensureOptions(cs);
    var cur = up(cs.value), b = base(), lab = labelFor(f, r);
    if (!cur || cur === b) {
      if (r.style.display !== "none") r.style.display = "none";
      if (lab.style.display !== "none") lab.style.display = "none";
      if (r.value !== "1") r.value = "1";
      delete r.dataset.acxFor; delete r.dataset.acxUser;
      return;
    }
    if (r.style.display === "none") r.style.display = "";
    if (lab.style.display === "none") lab.style.display = "";
    var key = cur + "|" + b;
    if (lab.dataset.k !== key) {
      lab.dataset.k = key;
      lab.innerHTML = '1 <span class="acx-fx-from"></span> = ? <span class="acx-fx-to"></span>';
      lab.querySelector(".acx-fx-from").textContent = cur;
      lab.querySelector(".acx-fx-to").textContent = b;
      r.placeholder = "Enter exchange rate";
      r.title = "1 " + cur + " = ? " + b + " (filled from Configuration > Currencies; you can change it for this template)";
    }
    var v = num(r.value), stale = !(v > 0) || (v === 1 && !r.dataset.acxFor && r.dataset.acxUser !== "1");
    if (force || stale) {
      var nr = cfgRate(cur);
      if (nr > 0) { if (num(r.value) !== nr) { r.value = String(nr); fireEv(r, "input"); } }
      else if (force && r.value !== "") r.value = "";   /* no Configuration rate: never keep the previous currency's rate */
      if (force) delete r.dataset.acxUser;
    }
    r.dataset.acxFor = cur;
  }
  function syncAllRecur(force) { RFORMS.forEach(function (f) { try { syncRecur(f, force); } catch (e) { console.warn("[recurring-currency] form", e); } }); }

  /* user-driven changes: a changed currency takes the Configuration rate; a typed rate is the user's own */
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t || !t.id) return;
    RFORMS.forEach(function (f) { if (t.id === f.cur) { var r = $(f.rate); if (r) delete r.dataset.acxUser; syncRecur(f, true); } });
  }, true);
  document.addEventListener("input", function (e) {
    var t = e.target; if (!t || !t.id || !e.isTrusted) return;
    RFORMS.forEach(function (f) { if (t.id === f.rate) t.dataset.acxUser = "1"; });
  }, true);

  /* block saving a foreign template that has no usable rate */
  function guardSave(fname, f) {
    var orig = window[fname];
    if (typeof orig !== "function" || orig.__acxRecurCur) return;
    var w = function () {
      try {
        syncRecur(f, false);
        var cs = $(f.cur), r = $(f.rate), cur = cs ? up(cs.value) : "";
        if (cur && cur !== base() && !(r && num(r.value) > 0)) {
          alert("Enter the exchange rate (1 " + cur + " = ? " + base() + "), or set " + cur + " in Configuration > Currencies.");
          return;
        }
      } catch (e) { console.warn("[recurring-currency] save guard", e); }
      return orig.apply(this, arguments);
    };
    w.__acxRecurCur = 1;
    window[fname] = w;
  }

  /* ---- lists: base equivalent on hover (amounts already show in the template's own currency) ---- */
  function watchBody(id, fn) {
    var tb = $(id); if (!tb || tb.__acxRecurW) return; tb.__acxRecurW = 1;
    var obs = new MutationObserver(run);
    function run() { obs.disconnect(); try { fn(tb); } catch (e) { console.warn("[recurring-currency] list", e); } obs.observe(tb, { childList: true }); }
    run();
  }
  function tipCell(td, amount, cur, r) {
    if (!td) return;
    var t = "≈ " + fm(amount * r, base());
    if (td.title !== t) td.title = t;
  }
  function riList(tb) {
    var list = lsList("recurringInvoices");
    [].forEach.call(tb.querySelectorAll("tr"), function (tr) {
      var cb = tr.querySelector(".recurringCheck"); if (!cb) return;
      var d = list[Number(cb.getAttribute("data-index"))]; if (!d) return;
      var cur = up(d.currency); if (!cur || cur === base()) return;
      var r = num(d.exchangeRate) > 0 ? num(d.exchangeRate) : cfgRate(cur);
      if (r > 0) tipCell(tr.cells[6], num(d.total), cur, r);
    });
  }
  function rbList(tb) {
    var list = lsList("recurringBills");
    [].forEach.call(tb.querySelectorAll("tr"), function (tr) {
      if (tr.cells.length < 8 || !tr.cells[1]) return;
      var no = tr.cells[1].textContent.trim();
      var d = list.filter(function (x) { return x && String(x.number) === no; })[0]; if (!d) return;
      var cur = up(d.currency); if (!cur || cur === base()) return;
      var r = num(d.currencyRate) > 0 ? num(d.currencyRate) : cfgRate(cur);
      if (r > 0) tipCell(tr.cells[6], num(d.total), cur, r);
    });
  }

  /* ---- previews ---- */
  function eqLine(host, id, amount, cur, r) {
    var eq = $(id);
    if (!eq) { eq = document.createElement("div"); eq.id = id; eq.style.cssText = "font-size:12px;color:#1d4ed8;font-weight:600;margin-top:4px"; host.parentNode.insertBefore(eq, host.nextSibling); }
    eq.textContent = "≈ " + fm(amount * r, base()) + "  ·  rate 1 " + cur + " = " + r + " " + base();
  }
  function patchRiPreview(id) {
    var stale = $("acxRiPreviewEq"); if (stale) stale.remove();
    var n = lsList("recurringInvoices").filter(function (x) { return x && String(x.id) === String(id); })[0]; if (!n) return;
    var cur = up(n.currency), b = base(); if (!cur || cur === b) return;
    var r = num(n.exchangeRate) > 0 ? num(n.exchangeRate) : cfgRate(cur); if (!(r > 0)) return;
    var tb = $("previewRecurringInvoiceItems");
    if (tb) [].forEach.call(tb.querySelectorAll("tr"), function (tr, i) {
      var it = (n.items || [])[i]; if (!it || tr.cells.length < 6) return;
      tr.cells[3].textContent = fm(num(it.price), cur);
      tr.cells[4].textContent = fm(num(it.vat), cur);
      tr.cells[5].textContent = fm(num(it.total), cur);
    });
    var set = function (eid, v) { var el = $(eid); if (el) el.textContent = fm(v, cur); };
    set("previewRecurringInvoiceSubtotal", num(n.subtotal)); set("previewRecurringInvoiceVAT", num(n.vat));
    set("previewRecurringInvoiceTotal", num(n.total));
    set("previewRecurringInvoiceBalance", Math.max(num(n.total) - num(n.paid || n.amountPaid) / r, 0));
    var tot = $("previewRecurringInvoiceTotal"); if (tot) eqLine(tot, "acxRiPreviewEq", num(n.total), cur, r);
  }
  function patchRbPreview(id) {
    var stale = $("acxRbPreviewEq"); if (stale) stale.remove();
    var d = lsList("recurringBills").filter(function (x) { return x && String(x.id) === String(id); })[0]; if (!d) return;
    var cur = up(d.currency), b = base(); if (!cur || cur === b) return;
    var r = num(d.currencyRate) > 0 ? num(d.currencyRate) : cfgRate(cur); if (!(r > 0)) return;
    var area = $("rbPrintArea"); if (!area) return;
    var eq = document.createElement("div"); eq.id = "acxRbPreviewEq";
    eq.style.cssText = "font-size:12px;color:#1d4ed8;font-weight:600;margin-top:8px;text-align:right";
    eq.textContent = "Total per bill ≈ " + fm(num(d.total) * r, b) + "  ·  rate 1 " + cur + " = " + r + " " + b;
    area.appendChild(eq);
  }
  function wrapRecurPreview(name, patch) {
    var orig = window[name];
    if (typeof orig !== "function" || orig.__acxRecurCur) return;
    var w = function (id) {
      var res = orig.apply(this, arguments);
      try { patch(id); } catch (e) { console.warn("[recurring-currency] preview", e); }
      return res;
    };
    w.__acxRecurCur = 1;
    window[name] = w;
  }
  /* ---- item tables + summary inside the forms: amounts in the form's currency (as the invoice item table does) ---- */
  function formCur(f) { var cs = $(f.cur); return (cs && up(cs.value)) || base(); }
  function setTxt(td, txt) { if (td && td.textContent !== txt) td.textContent = txt; }
  function riItems(tb) {
    var cur = formCur(RFORMS[0]), arr = [];
    try { if (typeof recurringInvoiceItems !== "undefined" && Array.isArray(recurringInvoiceItems)) arr = recurringInvoiceItems; } catch (e) { }
    [].forEach.call(tb.rows, function (tr, i) {
      var it = arr[i]; if (!it || tr.cells.length < 5) return;
      var vatTxt = fm(num(it.vat), cur), rt = String(it.tax == null ? "" : it.tax).trim();
      setTxt(tr.cells[2], fm(num(it.price), cur));
      setTxt(tr.cells[3], vatTxt + (/^\d+(\.\d+)?$/.test(rt) ? " (" + rt + "%)" : rt ? " (" + rt + ")" : ""));
      setTxt(tr.cells[4], fm(num(it.total), cur));
    });
  }
  function rbItems(tb) {
    var cur = formCur(RFORMS[1]);
    [].forEach.call(tb.rows, function (tr) {
      if (tr.cells.length < 6) return;
      [3, 4, 5].forEach(function (c) {
        var td = tr.cells[c];
        if (td.dataset.acxN === void 0) { var n = parseFloat(String(td.textContent).replace(/[^0-9.\-]/g, "")); if (!isFinite(n)) return; td.dataset.acxN = String(n); }
        setTxt(td, fm(num(td.dataset.acxN), cur));
      });
    });
  }
  function rbSummary(box) {
    var cur = formCur(RFORMS[1]), b = base(), r = num(($("rbRate") || {}).value);
    [].forEach.call(box.children, function (row) {
      var s = row.querySelectorAll("span");
      if (s.length < 2 || String(s[0].textContent).trim() !== "Base currency") return;
      var tot = (box.querySelector("div:nth-child(3) b") || {}).textContent;
      var n = parseFloat(String(tot || "").replace(/[^0-9.\-]/g, ""));
      if (cur === b || !(r > 0) || !isFinite(n)) return;
      s[0].textContent = "Base currency (" + b + ")";
      setTxt(s[1], fm(n * r, b));
    });
  }
  function refreshItemTables() {
    var a = $("recurringInvoiceItemTableBody"), c = $("rbItemTableBody"), d = $("rbSummary");
    try { if (a) riItems(a); if (c) rbItems(c); if (d) rbSummary(d); } catch (e) { console.warn("[recurring-currency] items", e); }
  }
  document.addEventListener("change", function (e) { var id = e.target && e.target.id; if (id === "recurringInvoiceCurrency" || id === "rbCurrency") setTimeout(refreshItemTables, 30); }, true);
  document.addEventListener("input", function (e) { var id = e.target && e.target.id; if (id === "rbRate" || id === "recurringInvoiceRate") setTimeout(refreshItemTables, 30); }, true);

  function wireRecurring() {
    syncAllRecur(false);
    watchBody("recurringInvoiceItemTableBody", riItems);
    watchBody("rbItemTableBody", rbItems);
    watchBody("rbSummary", rbSummary);
    refreshItemTables();
    guardSave("saveRecurringInvoice", RFORMS[0]);
    guardSave("rbSave", RFORMS[1]);
    watchBody("recurringInvoiceTable", riList);
    watchBody("rbTable", rbList);
    wrapRecurPreview("previewRecurring", patchRiPreview);
    wrapRecurPreview("rbPreview", patchRbPreview);
  }

  function boot() { wireForm(); wireList(); wrapPreview(); try { wireRecurring(); } catch (e) { console.warn("[recurring-currency]", e); } }
  /* The app blocks/throttles setTimeout & setInterval while it loads, so start from DOM events and a mutation observer instead of timers. */
  var queued = false;
  function schedule() {
    if (queued) return; queued = true;
    var run = function () { queued = false; try { boot(); } catch (e) { console.warn("[bill-currency]", e); } };
    if (window.requestAnimationFrame) window.requestAnimationFrame(run); else Promise.resolve().then(run);
  }
  function start() {
    boot();
    try { new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) { }
    /* edit/clone set the currency in code without firing change, so also re-check after clicks and changes */
    ["click", "change", "input"].forEach(function (t) { document.addEventListener(t, schedule, true); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.addEventListener("load", schedule);
  window.acxBillCurrency = { refresh: function () { lastCur = null; boot(); patchList(); } };
})();
