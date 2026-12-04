/* Acacia Books - Purchase Orders: pick a supplier and the PO takes that supplier's currency and the current exchange rate by
   itself, exactly like the Invoice, Order, Quote and Credit Note forms.
   - Changing the currency by hand also refreshes the rate from Configuration > Currencies (rates update daily).
   - The rate box reads "Exchange Rate (1 USD = ? KES)" and is hidden for the base currency. A rate typed by hand is kept until the
     currency or supplier changes.
   - Editing a saved PO puts back ITS currency and rate (the app's own edit code did not, so an edited USD PO could be re-saved in KES);
     a cleared / new form goes back to the base currency.
   - PO preview shows the total in the PO's currency (it was hard-coded to "KES") with the base-currency equivalent.
   - USD, EUR, GBP, CNY, the base currency and any currency added under Configuration > Currencies are always in the list.
   Stored data is NOT reshaped: savePurchaseOrder / savePOAsDraft already save currency + exchangeRate from these same fields, and
   Convert to Bill already carries both onto the bill. */
(function () {
  "use strict";
  if (window.__acxPoCur) return;
  window.__acxPoCur = 1;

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
  function readJSON(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }

  /* 1 unit of cur = ? base, from Configuration > Currencies (same source as the other document forms) */
  function cfgRate(cur) {
    cur = up(cur);
    var b = base();
    if (!cur || cur === b) return 1;
    var er = readJSON("exchangeRates", {}) || {}, a = Number(er[cur]), c = Number(er[b]) || 1;
    if (a > 0) return Math.round(a / c * 1e6) / 1e6;
    try {
      if (typeof window.acxKesPer === "function") {
        var k = Number(window.acxKesPer(cur)), kb = b === "KES" ? 1 : Number(window.acxKesPer(b));
        if (k > 0 && kb > 0) return Math.round(k / kb * 1e6) / 1e6;
      }
    } catch (e) { }
    return 0;
  }
  function supplierCurrency(name) {
    if (!name) return "";
    var c = "";
    try { if (typeof window.__supplierCurrency === "function") c = window.__supplierCurrency(name) || ""; } catch (e) { }
    if (c) return up(c);
    var n = String(name).trim().toLowerCase(), list = readJSON("suppliers", []);
    for (var i = 0; Array.isArray(list) && i < list.length; i++) {
      if (list[i] && String(list[i].name || "").trim().toLowerCase() === n) return up(list[i].currency || "");
    }
    return "";
  }
  function poList() {
    try { if (typeof window.getPOList === "function") { var l = window.getPOList(); if (Array.isArray(l)) return l; } } catch (e) { }
    var l2 = readJSON("purchaseOrders", []); return Array.isArray(l2) ? l2 : [];
  }

  /* ---------- currency list ---------- */
  function ensureOptions() {
    var cs = $("purchaseOrderCurrency"); if (!cs || cs.tagName !== "SELECT") return;
    var want = [base(), "USD", "EUR", "GBP", "CNY"];
    (readJSON("acxExtraCurrencies", []) || []).forEach(function (x) { if (x && x.code) want.push(up(x.code)); });
    var er = readJSON("exchangeRates", {}) || {};
    Object.keys(er).forEach(function (k) { if (Number(er[k]) > 0) want.push(up(k)); });
    want.forEach(function (c) {
      if (!/^[A-Z]{3}$/.test(c)) return;
      if ([].some.call(cs.options, function (o) { return up(o.value) === c; })) return;
      var op = document.createElement("option"); op.value = c; op.textContent = c; cs.appendChild(op);
    });
  }

  /* ---------- rate box: label + hide for base currency ---------- */
  function syncRate(force) {
    var cs = $("purchaseOrderCurrency"), r = $("purchaseOrderCurrencyRate");
    if (!cs || !r) return;
    var cur = up(cs.value), b = base(), box = r.parentElement, lab = box && box.querySelector("label");
    if (!cur || cur === b) {
      if (box) box.style.display = "none";
      if (r.value !== "1") r.value = "1";
      delete r.dataset.acxFor; delete r.dataset.fxFor;
      return;
    }
    if (box) box.style.display = "";
    if (lab) {
      /* currency codes sit in their own <span>s so the app's text-conversion layer leaves them alone */
      if (!lab.querySelector(".acx-po-from")) lab.innerHTML = 'Exchange Rate (1 <span class="acx-po-from"></span> = ? <span class="acx-po-to"></span>):';
      var f = lab.querySelector(".acx-po-from"), t = lab.querySelector(".acx-po-to");
      if (f.textContent !== cur) f.textContent = cur;
      if (t.textContent !== b) t.textContent = b;
    }
    r.placeholder = "Enter exchange rate"; r.step = "0.0001";
    if (force || !(num(r.value) > 0) || r.dataset.acxFor !== cur) {
      var nr = cfgRate(cur);
      if (nr > 0) { r.value = String(nr); fire(r, "input"); }
    }
    r.dataset.acxFor = cur; r.dataset.fxFor = cur;
  }

  /* pick the supplier -> use the supplier's currency and its current rate (the user can still change both) */
  function applySupplier() {
    var su = $("poSupplier"), cs = $("purchaseOrderCurrency");
    if (!su || !cs) return;
    cs.disabled = false;
    if (!su.value) { cs.title = ""; return; }
    var c = supplierCurrency(su.value);
    if (!c) { cs.title = ""; return; }
    ensureOptions();
    var opt = [].filter.call(cs.options, function (o) { return up(o.value) === c; })[0];
    if (!opt) { cs.title = ""; return; }
    cs.value = opt.value;
    cs.title = "Defaults to " + su.value + "'s currency (" + c + "). You can change it for this purchase order.";
    syncRate(true);
    fire(cs, "change");
  }

  /* ---------- edit / clear ---------- */
  function restoreForm(po) {
    var cs = $("purchaseOrderCurrency"), r = $("purchaseOrderCurrencyRate");
    if (!cs || !r || !po) return;
    var cur = up(po.currency) || base();
    ensureOptions();
    if (![].some.call(cs.options, function (o) { return up(o.value) === cur; })) {
      var op = document.createElement("option"); op.value = cur; op.textContent = cur; cs.appendChild(op);
    }
    cs.value = [].filter.call(cs.options, function (o) { return up(o.value) === cur; })[0].value;
    if (cur === base()) { r.value = "1"; delete r.dataset.acxFor; }
    else { r.value = String(num(po.exchangeRate) > 0 ? num(po.exchangeRate) : (cfgRate(cur) || 1)); r.dataset.acxFor = cur; r.dataset.fxFor = cur; }
    syncRate(false);
    try { if (typeof window.renderPOItems === "function") window.renderPOItems(); } catch (e) { }
  }
  function wrapFns() {
    if (typeof window.editPurchaseOrder === "function" && !window.editPurchaseOrder.__acxPC) {
      var oe = window.editPurchaseOrder;
      var we = function (i) {
        var res = oe.apply(this, arguments);
        try { restoreForm(poList()[Number(i)]); } catch (e) { console.warn("[po-currency] edit", e); }
        return res;
      };
      we.__acxPC = 1; window.editPurchaseOrder = we;
    }
    if (typeof window.clearPOForm === "function" && !window.clearPOForm.__acxPC) {
      var oc = window.clearPOForm;
      var wc = function () {
        var res = oc.apply(this, arguments);
        try { restoreForm({ currency: base() }); } catch (e) { console.warn("[po-currency] clear", e); }
        return res;
      };
      wc.__acxPC = 1; window.clearPOForm = wc;
    }
    if (typeof window.previewPO === "function" && !window.previewPO.__acxPC) {
      var op = window.previewPO;
      var wp = function (i) {
        var res = op.apply(this, arguments);
        try { patchPreview(poList()[Number(i)]); } catch (e) { console.warn("[po-currency] preview", e); }
        return res;
      };
      wp.__acxPC = 1; window.previewPO = wp;
    }
  }

  /* ---------- preview: total in the PO's own currency, base equivalent underneath ---------- */
  function patchPreview(po) {
    var tot = $("previewTotal"), stale = $("acxPoPreviewEq"); if (stale) stale.remove();
    if (!tot || !po) return;
    var b = base(), cur = up(po.currency) || b, sum = 0;
    (Array.isArray(po.items) ? po.items : []).forEach(function (it) { sum += num(it.subtotal) + num(it.vat); });
    tot.textContent = fm(sum, cur);
    if (cur === b) return;
    var r = num(po.exchangeRate) > 0 ? num(po.exchangeRate) : cfgRate(cur);
    if (!(r > 0)) return;
    var eq = document.createElement("div");
    eq.id = "acxPoPreviewEq"; eq.style.cssText = "font-size:12px;color:#1d4ed8;font-weight:600;margin-top:4px";
    eq.textContent = "≈ " + fm(sum * r, b) + "  ·  rate 1 " + cur + " = " + r + " " + b;
    tot.parentNode.insertBefore(eq, tot.nextSibling);
  }

  /* delegated listeners: work no matter when/how the PO form is built */
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t || !t.id) return;
    if (t.id === "poSupplier") applySupplier();
    else if (t.id === "purchaseOrderCurrency") syncRate(true);
  }, true);
  document.addEventListener("input", function (e) {
    var t = e.target;
    /* a rate typed by hand is kept until the currency or supplier changes */
    if (t && t.id === "purchaseOrderCurrencyRate" && e.isTrusted) t.dataset.acxFor = up(($("purchaseOrderCurrency") || {}).value);
  }, true);

  /* ---------- PO list: Total in the PO's own currency (it showed the base-currency equivalent), base equivalent on hover ---------- */
  function allPOs() {
    try { if (typeof window.getPOList === "function") { var l = window.getPOList(); if (Array.isArray(l)) return l; } } catch (e) { }
    var l2 = readJSON("purchaseOrders", []); return Array.isArray(l2) ? l2 : [];
  }
  function patchPOList() {
    var tb = $("supplierPOsTable"), body = tb && tb.querySelector("tbody"); if (!body) return;
    var list = allPOs(), b = base();
    body.querySelectorAll("tr").forEach(function (tr) {
      if (tr.cells.length < 7 || !tr.querySelector(".po-checkbox")) return;
      var no = tr.cells[1].textContent.trim(), po = null;
      for (var i = 0; i < list.length; i++) { if (list[i] && String(list[i].poNumber || "") === no) { po = list[i]; break; } }
      if (!po) return;
      var cur = up(po.currency) || b; if (cur === b) return;
      var r = num(po.exchangeRate) > 0 ? num(po.exchangeRate) : cfgRate(cur), sum = 0;
      (Array.isArray(po.items) ? po.items : []).forEach(function (it) { sum += num(it.subtotal) + num(it.vat); });
      var td = tr.cells[5], t = fm(sum, cur);
      if (td.textContent.trim() !== t) td.textContent = t;
      td.title = r > 0 ? "\u2248 " + fm(sum * r, b) : "";
    });
  }
  /* ---------- PO form line items: Price / VAT / Subtotal in the PO's currency, like the Invoice form ---------- */
  function patchPORows() {
    var tb = $("poItemsTableBody"); if (!tb || typeof poItems === "undefined" || !Array.isArray(poItems)) return;
    var cs = $("purchaseOrderCurrency"), cur = up(cs && cs.value) || base();
    tb.querySelectorAll("tr").forEach(function (tr, i) {
      var it = poItems[i]; if (!it || tr.cells.length < 5) return;
      [[2, it.price], [3, it.vat], [4, it.subtotal]].forEach(function (p) {
        var t = fm(num(p[1]), cur); if (tr.cells[p[0]].textContent !== t) tr.cells[p[0]].textContent = t;
      });
    });
  }

  function boot() { ensureOptions(); syncRate(false); wrapFns(); patchPOList(); patchPORows(); }
  /* The app throttles timers while it loads, so start from DOM events and a mutation observer instead. */
  var queued = false;
  function schedule() {
    if (queued) return; queued = true;
    var run = function () { queued = false; try { boot(); } catch (e) { console.warn("[po-currency]", e); } };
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
  window.acxPoCurrency = { applySupplier: applySupplier, syncRate: syncRate, restoreForm: restoreForm };
})();
