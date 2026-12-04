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

  function boot() { wireForm(); wireList(); wrapPreview(); }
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
