/* Acacia Books - Quotes multi-currency, matching Invoices.
   - Quote form: the customer's currency is picked automatically, the exchange-rate box ("1 USD = ? KES") shows only for a
     non-base currency and is filled from Configuration > Currencies. Editing a saved quote restores its own currency and rate.
   - Quotes list: Total / VAT shown in the quote's own currency, base equivalent on hover (like the invoice list).
   - Quote preview / print / download: lines, subtotal, VAT and total in the quote's currency, base equivalent in brackets.
   - Customer Quotes report: Price / Total shown in each quote's own currency.
   Stored quote data is NOT reshaped: total/vat stay in the quote currency, with currency + exchangeRate saved on the quote
   (saved by merges.js from the same #quoteCurrency / #quoteExchangeRate fields). A quote with no currency is a base-currency quote.
   Quotes do not post to the ledger, so no accounting or report totals change. */
(function () {
  "use strict";
  if (window.__acxQuoteCur) return;
  window.__acxQuoteCur = 1;

  var $ = function (id) { return document.getElementById(id); };
  var num = function (v) { var n = parseFloat(v); return isFinite(n) ? n : 0; };
  var up = function (v) { v = String(v == null ? "" : v).trim().toUpperCase(); return v === "KSH" || v === "KSHS" ? "KES" : v; };
  function base() { try { return up(window.__getBaseCurrencyEarly ? window.__getBaseCurrencyEarly() : "KES") || "KES"; } catch (e) { return "KES"; } }
  function dp() { try { return window.__getDecimalPlaces ? window.__getDecimalPlaces() : 2; } catch (e) { return 2; } }
  function fm(v, c) {
    try { if (typeof window.formatMoneyIn === "function") return window.formatMoneyIn(v, c); } catch (e) { }
    return (c || "") + " " + Number(v).toFixed(dp());
  }
  function fire(el, t) { try { el.dispatchEvent(new Event(t, { bubbles: true })); } catch (e) { } }
  function quotes() { try { var l = JSON.parse(localStorage.getItem("quotes") || "[]"); return Array.isArray(l) ? l : []; } catch (e) { return []; } }

  /* 1 unit of cur = ? base, from Configuration > Currencies (same source the Invoice and Order forms use) */
  function cfgRate(cur) {
    cur = up(cur);
    var b = base();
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
  function customerCurrency(name) {
    if (!name) return "";
    var c = "";
    try { if (typeof window.__customerCurrency === "function") c = window.__customerCurrency(name) || ""; } catch (e) { }
    if (c) return up(c);
    try {
      var n = String(name).trim().toLowerCase(), list = JSON.parse(localStorage.getItem("customers") || "[]");
      for (var i = 0; i < list.length; i++) if (list[i] && String(list[i].name || "").trim().toLowerCase() === n) return up(list[i].currency || "");
    } catch (e) { }
    return "";
  }
  /* the quote's own currency and the rate it was saved with (no currency saved = base-currency quote) */
  function docCur(q) { return up(q && q.currency) || base(); }
  function docRate(q, cur) {
    if (cur === base()) return 1;
    var r = num(q && q.exchangeRate);
    return r > 0 ? r : (cfgRate(cur) || 1);
  }
  function docTotal(q) {
    if (q && q.total !== undefined && q.total !== null && q.total !== "" && isFinite(q.total)) return Number(q.total);
    return (Array.isArray(q && q.items) ? q.items : []).reduce(function (s, i) { return s + num(i.subtotal) + num(i.vat); }, 0);
  }

  /* ---------- 1. quote form ---------- */
  function syncRate(force) {
    var cs = $("quoteCurrency"), r = $("quoteExchangeRate"), box = $("quoteExchangeRateContainer");
    if (!cs || !r || !box) return;
    var cur = up(cs.value), b = base(), to = $("quoteBaseCurrencyLabel"), from = $("quoteSelectedCurrencyLabel");
    if (to && to.textContent !== b) to.textContent = b;
    if (!cur || cur === b) {
      box.classList.add("hidden");
      if (r.value !== "") r.value = "";
      delete r.dataset.acxFor; delete r.dataset.fxFor;
      return;
    }
    box.classList.remove("hidden");
    if (from && from.textContent !== cur) from.textContent = cur;
    if (force || !(num(r.value) > 0) || r.dataset.acxFor !== cur) {
      var nr = cfgRate(cur);
      if (nr > 0) { r.value = String(nr); fire(r, "input"); }
    }
    r.dataset.acxFor = cur; r.dataset.fxFor = cur;
  }
  function applyCustomer() {
    var cu = $("quoteCustomer"), cs = $("quoteCurrency");
    if (!cu || !cs) return;
    cs.disabled = false;
    if (!cu.value) { cs.title = ""; return; }
    var c = customerCurrency(cu.value);
    if (c && [].some.call(cs.options, function (o) { return up(o.value) === c; })) {
      var opt = [].filter.call(cs.options, function (o) { return up(o.value) === c; })[0];
      cs.value = opt.value;
      cs.title = "Defaults to " + cu.value + "'s currency (" + c + "). You can change it for this quote.";
      syncRate(true);
      fire(cs, "change");
    } else { cs.title = ""; }
  }
  /* editing a saved quote: put back ITS currency and rate (the app's own edit code does not know them) */
  function restoreForm(q) {
    var cs = $("quoteCurrency"), r = $("quoteExchangeRate");
    if (!cs || !q) return;
    var cur = docCur(q);
    if (![].some.call(cs.options, function (o) { return up(o.value) === cur; })) {
      var op = document.createElement("option"); op.value = cur; op.textContent = cur; cs.appendChild(op);
    }
    cs.value = [].filter.call(cs.options, function (o) { return up(o.value) === cur; })[0].value;
    if (r) {
      if (cur === base()) { r.value = ""; }
      else { r.value = String(docRate(q, cur)); r.dataset.acxFor = cur; r.dataset.fxFor = cur; }
    }
    syncRate(false);
    /* line items were drawn before the currency was put back */
    try { if (typeof window.renderQuoteItems === "function") window.renderQuoteItems(); } catch (e) { }
  }
  var editWrapped = false;
  function wrapEdit() {
    if (editWrapped || typeof window.editQuote !== "function") return;
    editWrapped = true;
    var orig = window.editQuote;
    var w = function (i) {
      var res = orig.apply(this, arguments);
      try { restoreForm(quotes()[Number(i)]); } catch (e) { console.warn("[quote-currency] edit", e); }
      return res;
    };
    window.editQuote = w;
  }
  /* delegated listeners: work no matter when/how the form is built */
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t || !t.id) return;
    if (t.id === "quoteCustomer") applyCustomer();
    else if (t.id === "quoteCurrency") syncRate(true);
  }, true);

  /* ---------- 2. quotes list in the quote's currency ---------- */
  function setCell(td, v, cur, r, b) {
    if (!td) return;
    var t = fm(v, cur);
    if (td.textContent !== t) td.textContent = t;
    td.title = cur !== b ? "≈ " + fm(v * r, b) : "";
  }
  var listObs = null;
  function patchList() {
    var tb = $("quoteTable"); if (!tb) return;
    var view = window.__acxQuotesView || [], b = base();
    if (listObs) listObs.disconnect();
    try {
      [].forEach.call(tb.querySelectorAll("tr"), function (tr) {
        var cb = tr.querySelector(".quoteCheck"); if (!cb) return;
        var q = view[Number(cb.getAttribute("data-index"))]; if (!q) return;
        var cur = docCur(q), r = docRate(q, cur);
        setCell(tr.cells[5], docTotal(q), cur, r, b);
        setCell(tr.cells[6], num(q.vat), cur, r, b);
      });
    } catch (e) { console.warn("[quote-currency] list", e); }
    if (listObs) listObs.observe(tb, { childList: true });
  }
  function wireList() {
    var tb = $("quoteTable"); if (!tb || tb.__acxQuoteCur) return;
    tb.__acxQuoteCur = 1;
    listObs = new MutationObserver(patchList);
    patchList();
  }

  /* ---------- 3. customer quotes report ---------- */
  function patchReport() {
    var tb = $("customerQuotesBody"); if (!tb) return;
    var byNo = {}, b = base();
    quotes().forEach(function (q) { if (q && q.quoteNumber && !(q.quoteNumber in byNo)) byNo[q.quoteNumber] = q; });
    [].forEach.call(tb.querySelectorAll("tr"), function (tr) {
      if (tr.cells.length < 6) return;
      var q = byNo[String(tr.cells[0].textContent).trim()]; if (!q) return;
      var cur = docCur(q), r = docRate(q, cur), items = Array.isArray(q.items) ? q.items : [];
      var price = items.reduce(function (s, i) { return s + num(i.price); }, 0);
      setCell(tr.cells[4], price, cur, r, b);
      setCell(tr.cells[5], items.reduce(function (s, i) { return s + num(i.subtotal) + num(i.vat); }, 0), cur, r, b);
    });
  }
  function wireReport() {
    var tb = $("customerQuotesBody"); if (!tb || tb.__acxQuoteCur) return;
    tb.__acxQuoteCur = 1;
    new MutationObserver(patchReport).observe(tb, { childList: true });
    patchReport();
  }

  /* ---------- 4. quote preview / print / download ---------- */
  function patchPreview(idx) {
    var q = quotes()[idx]; if (!q) return;
    var b = base(), cur = docCur(q), foreign = cur !== b, r = docRate(q, cur);
    var withBase = function (v) { return fm(v, cur) + (foreign ? " (" + fm(v * r, b) + ")" : ""); };
    var items = Array.isArray(q.items) ? q.items : [], rows = document.querySelectorAll("#previewQuoteItems tr"), sub = 0, vat = 0;
    items.forEach(function (it, i) {
      var qty = num(it.qty), price = num(it.price), v = num(it.vat);
      sub += qty * price; vat += v;
      var tr = rows[i], n = tr ? tr.cells.length : 0;
      if (n >= 3) { tr.cells[n - 3].textContent = fm(price, cur); tr.cells[n - 2].textContent = fm(v, cur); tr.cells[n - 1].textContent = fm(qty * price + v, cur); }
    });
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set("previewQuoteSubtotal", withBase(sub));
    set("previewQuoteVAT", withBase(vat));
    set("previewQuoteTotal", withBase(sub + vat));
    set("previewQuotePaymentMade", fm(0, cur));
    set("previewQuoteBalance", fm(0, cur));
    /* the QR code was drawn with the base-currency total */
    try {
      var cv = $("quoteQRCode"), org = JSON.parse(localStorage.getItem("orgInfo") || "{}");
      if (window.QRCode && cv) window.QRCode.toCanvas(cv, "Quote: " + q.quoteNumber + "\nTotal: " + fm(sub + vat, cur) + "\nCompany: " + (org.name || "My Company Ltd"), { width: 120 });
    } catch (e) { }
  }
  function wrapPreview() {
    if (typeof window.previewQuote !== "function" || window.previewQuote.__acxQuoteCur) return;
    var orig = window.previewQuote;
    var w = function (idx) {
      var res = orig.apply(this, arguments);
      try { patchPreview(idx); } catch (e) { console.warn("[quote-currency] preview", e); }
      return res;
    };
    w.__acxQuoteCur = 1;
    window.previewQuote = w;
  }

  function boot() { syncRate(false); wrapEdit(); wrapPreview(); wireList(); wireReport(); }
  /* The app throttles timers while it loads, so start from DOM events and a mutation observer instead. */
  var queued = false;
  function schedule() {
    if (queued) return; queued = true;
    var run = function () { queued = false; try { boot(); } catch (e) { console.warn("[quote-currency]", e); } };
    if (window.requestAnimationFrame) window.requestAnimationFrame(run); else Promise.resolve().then(run);
  }
  function start() {
    boot();
    try { new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) { }
    ["click", "change"].forEach(function (t) { document.addEventListener(t, schedule, true); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.addEventListener("load", schedule);
  window.addEventListener("acx-currency-rates-updated", schedule);
  window.acxQuoteCurrency = { applyCustomer: applyCustomer, syncRate: syncRate, refresh: function () { patchList(); patchReport(); } };
})();
