/* Acacia Books - Orders multi-currency, working exactly like Invoices.
   - Order form: picking a customer sets the customer's currency and the rate from Configuration > Currencies (the Orders
     customer list holds customer IDs, so the currency is looked up by ID as well as by name). The rate box shows only for a
     non-base currency. Changing the currency by hand refreshes the rate.
   - Saving: the order now stores its own currency + exchangeRate (it stored neither before, so every order showed in the base
     currency). Total / VAT / Paid stay in the order currency, like Quotes. Editing a saved order now updates that order in
     place (it used to save a second copy) and puts back ITS currency and rate.
   - Orders list: Total / VAT / Paid / Balance in the order's own currency (like the Invoice list), base equivalent on hover.
   - Order preview / print / download, the Email body and the Customer Orders report use the order's currency too.
   - Convert to invoice carries the order's currency and rate into the Invoice form.
   Orders do not post to the ledger, so no accounting or report totals change. An order saved before this fix has no currency
   and is read as a base-currency order, the same way an invoice with no currency is. */
(function () {
  "use strict";
  if (window.__acxOrderCur2) return;
  window.__acxOrderCur2 = 1;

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
  function JR(k) { try { var l = JSON.parse(localStorage.getItem(k) || "[]"); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function orders() { return JR("orders"); }

  /* 1 unit of cur = ? base, from Configuration > Currencies (same source the Invoice form uses) */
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

  /* the Orders customer dropdown holds customer IDs (Invoices hold names), so resolve either */
  function customerRec(v) {
    if (v == null || v === "") return null;
    var list = JR("customers"), s = String(v).trim(), n = s.toLowerCase(), i;
    for (i = 0; i < list.length; i++) if (list[i] && String(list[i].id) === s) return list[i];
    for (i = 0; i < list.length; i++) if (list[i] && String(list[i].name || "").trim().toLowerCase() === n) return list[i];
    return null;
  }
  function customerCurrency(v) {
    var rec = customerRec(v), name = rec ? rec.name : v, c = "";
    if (!name) return "";
    try { if (typeof window.__customerCurrency === "function") c = window.__customerCurrency(name) || ""; } catch (e) { }
    if (c) return up(c);
    return rec ? up(rec.currency || "") : "";
  }

  function docCur(o) { return up(o && o.currency) || base(); }
  function docRate(o, cur) {
    if (cur === base()) return 1;
    var r = num(o && o.exchangeRate);
    return r > 0 ? r : (cfgRate(cur) || 1);
  }
  function findOrder(idOrIdx) {
    var l = orders();
    if (typeof idOrIdx === "number") return l[idOrIdx];
    for (var i = 0; i < l.length; i++) if (String(l[i] && l[i].id) === String(idOrIdx)) return l[i];
    return null;
  }

  /* ---------- 1. order form ---------- */
  function setLabel(cur) {
    var box = $("orderExchangeRateContainer"), r = $("orderExchangeRate");
    if (!box || !r) return;
    var lab = box.querySelector("label.acx-order-fx");
    if (!lab) {
      lab = document.createElement("label"); lab.className = "acx-order-fx block font-semibold mb-1"; lab.htmlFor = "orderExchangeRate";
      lab.innerHTML = 'Exchange Rate (1 <span class="f"></span> = ? <span class="t"></span>):';
      box.insertBefore(lab, box.firstChild);
    }
    /* write only on change: a write is a DOM mutation, which would wake this script's own observer again and loop */
    var f = lab.querySelector(".f"), t = lab.querySelector(".t"), b = base();
    if (f.textContent !== cur) f.textContent = cur;
    if (t.textContent !== b) t.textContent = b;
    if (r.placeholder !== "Enter exchange rate") r.placeholder = "Enter exchange rate";
  }
  function syncRate(force) {
    var cs = $("orderCurrency"), r = $("orderExchangeRate"), box = $("orderExchangeRateContainer");
    if (!cs || !r || !box) return;
    var cur = up(cs.value), b = base();
    if (!cur || cur === b) {
      box.classList.add("hidden");
      if (r.value !== "") r.value = "";
      delete r.dataset.acxFor; delete r.dataset.fxFor;
      return;
    }
    box.classList.remove("hidden");
    setLabel(cur);
    if (force || !(num(r.value) > 0) || (r.dataset.acxFor !== cur && r.dataset.fxFor !== cur)) {
      var nr = cfgRate(cur);
      if (nr > 0) { r.value = String(nr); fire(r, "input"); }
    }
    r.dataset.acxFor = cur; r.dataset.fxFor = cur;
  }
  /* the app's own onchange="toggleOrderExchangeRateField()" assumes the base is KES; make it follow the real base */
  window.toggleOrderExchangeRateField = function () { syncRate(false); };

  function applyCustomer() {
    var cu = $("orderCustomer"), cs = $("orderCurrency");
    if (!cu || !cs) return;
    cs.disabled = false;
    if (!cu.value) { cs.title = ""; return; }
    var c = customerCurrency(cu.value);
    var opt = c ? [].filter.call(cs.options, function (o) { return up(o.value) === c; })[0] : null;
    if (opt) {
      var name = (customerRec(cu.value) || {}).name || cu.value;
      cs.value = opt.value;
      cs.title = "Defaults to " + name + "'s currency (" + c + "). You can change it for this order.";
      syncRate(true);
      fire(cs, "change");
    } else { cs.title = ""; }
  }
  function restoreForm(o) {
    var cs = $("orderCurrency"), r = $("orderExchangeRate");
    if (!cs || !o) return;
    var cur = docCur(o);
    if (![].some.call(cs.options, function (x) { return up(x.value) === cur; })) {
      var op = document.createElement("option"); op.value = cur; op.textContent = cur; cs.appendChild(op);
    }
    cs.value = [].filter.call(cs.options, function (x) { return up(x.value) === cur; })[0].value;
    if (r) {
      if (cur === base()) r.value = "";
      else { r.value = String(docRate(o, cur)); r.dataset.acxFor = cur; r.dataset.fxFor = cur; }
    }
    syncRate(false);
    try { if (typeof window.renderOrderItems === "function") window.renderOrderItems(); } catch (e) { }
  }
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t || !t.id) return;
    if (t.id === "orderCustomer") applyCustomer();
    else if (t.id === "orderCurrency") syncRate(true);
  }, true);

  /* ---------- 2. edit + save ---------- */
  var editWrapped = false, saveWrapped = false, prevWrapped = false, mailWrapped = false, convWrapped = false;
  function wrapEdit() {
    if (editWrapped || typeof window.editOrder !== "function") return;
    editWrapped = true;
    var orig = window.editOrder;
    window.editOrder = function (i) {
      var res = orig.apply(this, arguments), o = orders()[Number(i)];
      try {
        if (o) { restoreForm(o); window.__acxEditOrder = { id: o.id, number: o.number }; }
      } catch (e) { console.warn("[order-currency] edit", e); }
      return res;
    };
  }
  function wrapSave() {
    if (saveWrapped || typeof window.saveOrder !== "function") return;
    saveWrapped = true;
    var orig = window.saveOrder;
    window.saveOrder = function () {
      var cs = $("orderCurrency"), r = $("orderExchangeRate"), numEl = $("orderNumber");
      var b = base(), cur = up(cs && cs.value) || b, rate = 1;
      if (cur !== b) {
        rate = num(r && r.value) > 0 ? num(r.value) : cfgRate(cur);
        if (!(rate > 0)) { alert("Enter the exchange rate (1 " + cur + " = ? " + b + ") for this order."); return; }
      }
      var numBefore = numEl ? String(numEl.value) : "";
      var edit = window.__acxEditOrder && String(window.__acxEditOrder.number) === numBefore ? window.__acxEditOrder : null;
      var prev = {}; orders().forEach(function (x) { if (x) prev[x.id] = 1; });
      var res = orig.apply(this, arguments);
      try {
        var list = orders(), pos = -1, i;
        for (i = list.length - 1; i >= 0; i--) if (list[i] && !prev[list[i].id]) { pos = i; break; }
        if (pos < 0) return res;                                  /* nothing was saved (validation stopped it) */
        var n = list[pos];
        n.currency = cur; n.exchangeRate = rate;
        if (cur !== b) n.fxStamped = true; else delete n.fxStamped;
        if (edit) {                                              /* editing: update the original in place, no duplicate */
          var at = -1;
          for (i = 0; i < list.length; i++) if (list[i] && String(list[i].id) === String(edit.id)) { at = i; break; }
          if (at >= 0 && at !== pos) {
            var o = list[at];
            list[at] = Object.assign({}, o, n, { id: o.id, number: o.number, paid: o.paid, converted: o.converted });
            list.splice(pos, 1);
          }
          window.__acxEditOrder = null;
        }
        localStorage.setItem("orders", JSON.stringify(list));
        if (typeof window.renderOrders === "function") window.renderOrders();
      } catch (e) { console.warn("[order-currency] save", e); }
      return res;
    };
  }

  /* ---------- 3. orders list in the order's currency ---------- */
  function setCell(td, v, cur, r, b) {
    if (!td) return;
    var t = fm(v, cur);
    if (td.textContent !== t) td.textContent = t;
    td.title = cur !== b ? "≈ " + fm(v * r, b) : "";
  }
  var listObs = null;
  function patchList() {
    var tb = $("orderTable"); if (!tb) return;
    var view = window.__acxOrdersView || orders(), b = base();
    if (listObs) listObs.disconnect();
    try {
      [].forEach.call(tb.querySelectorAll("tr"), function (tr) {
        var cb = tr.querySelector(".orderCheck"); if (!cb) return;
        var o = view[Number(cb.getAttribute("data-index"))]; if (!o) return;
        var cur = docCur(o), r = docRate(o, cur), t = num(o.total), p = num(o.paid);
        setCell(tr.cells[6], t, cur, r, b);
        setCell(tr.cells[7], num(o.vat), cur, r, b);
        setCell(tr.cells[8], p, cur, r, b);
        setCell(tr.cells[9], t - p, cur, r, b);
      });
    } catch (e) { console.warn("[order-currency] list", e); }
    if (listObs) listObs.observe(tb, { childList: true });
  }
  function wireList() {
    var tb = $("orderTable"); if (!tb || tb.__acxOrderCur) return;
    tb.__acxOrderCur = 1;
    listObs = new MutationObserver(patchList);
    patchList();
  }

  /* ---------- 4. customer orders report ---------- */
  function patchReport() {
    var tb = $("customerOrdersBody"); if (!tb) return;
    var byNo = {}, b = base();
    orders().forEach(function (o) { if (o && o.number && !(o.number in byNo)) byNo[o.number] = o; });
    [].forEach.call(tb.querySelectorAll("tr"), function (tr) {
      if (tr.cells.length < 6) return;
      var o = byNo[String(tr.cells[0].textContent).trim()]; if (!o) return;
      var cur = docCur(o), r = docRate(o, cur), items = Array.isArray(o.items) ? o.items : [];
      setCell(tr.cells[4], items.length ? num(items[0].price) : 0, cur, r, b);
      setCell(tr.cells[5], num(o.total), cur, r, b);
    });
  }
  function wireReport() {
    var tb = $("customerOrdersBody"); if (!tb || tb.__acxOrderCur) return;
    tb.__acxOrderCur = 1;
    new MutationObserver(patchReport).observe(tb, { childList: true });
    patchReport();
  }

  /* ---------- 5. preview / print / download ---------- */
  function patchPreview(id) {
    var o = findOrder(id); if (!o) return;
    var b = base(), cur = docCur(o), foreign = cur !== b, r = docRate(o, cur);
    var withBase = function (v) { return fm(v, cur) + (foreign ? " (" + fm(v * r, b) + ")" : ""); };
    var set = function (i, t) { var el = $(i); if (el) el.textContent = t; };
    var total = num(o.total), paid = num(o.paid);
    set("previewOrderSubtotal", withBase(num(o.subtotal)));
    set("previewOrderVAT", withBase(num(o.vat)));
    set("previewOrderTotal", withBase(total));
    set("previewOrderPaid", fm(paid, cur));
    set("previewOrderBalance", fm(total - paid, cur));
    var rows = document.querySelectorAll("#orderPreviewItems tr");
    (Array.isArray(o.items) ? o.items : []).forEach(function (it, i) {
      var tr = rows[i]; if (!tr || tr.cells.length < 7) return;
      var q = num(it.qty), p = num(it.price), d = num(it.discount), v = num(it.vat);
      tr.cells[3].textContent = fm(p, cur); tr.cells[4].textContent = fm(d, cur);
      tr.cells[5].textContent = fm(v, cur); tr.cells[6].textContent = fm(q * p - d + v, cur);
    });
  }
  function wrapPreview() {
    if (prevWrapped || typeof window.previewOrder !== "function") return;
    prevWrapped = true;
    var orig = window.previewOrder;
    window.previewOrder = function (id) {
      var res = orig.apply(this, arguments);
      try { patchPreview(id); } catch (e) { console.warn("[order-currency] preview", e); }
      return res;
    };
  }

  /* ---------- 6. email body ---------- */
  function wrapEmail() {
    if (mailWrapped || typeof window.emailOrder !== "function") return;
    mailWrapped = true;
    var orig = window.emailOrder;
    window.emailOrder = function (i) {
      var o = null, restore = null;
      try {
        if (typeof i === "number" && !isNaN(i)) o = orders()[i];
        else {
          var no = ($("previewOrderNumber") || {}).textContent;
          o = orders().filter(function (x) { return x && x.number === String(no || "").trim(); })[0];
        }
        if (o && docCur(o) !== base() && typeof window.formatCurrency === "function") {
          var fc = window.formatCurrency, cur = docCur(o);
          window.formatCurrency = function (v) { return fm(v, cur); };
          restore = function () { window.formatCurrency = fc; };
        }
      } catch (e) { }
      try { return orig.apply(this, arguments); } finally { if (restore) restore(); }
    };
  }

  /* ---------- 7. convert to invoice ---------- */
  function wrapConvert() {
    if (convWrapped || typeof window.convertOrder !== "function") return;
    convWrapped = true;
    var orig = window.convertOrder;
    window.convertOrder = function (i) {
      var res = orig.apply(this, arguments), o = orders()[Number(i)];
      try {
        var cs = $("invoiceCurrency"), r = $("invoiceExchangeRate");
        if (o && cs && o.currency) {
          cs.value = up(o.currency); fire(cs, "change");
          if (r && up(o.currency) !== base()) { r.value = String(docRate(o, up(o.currency))); fire(r, "input"); }
        }
      } catch (e) { console.warn("[order-currency] convert", e); }
      return res;
    };
  }

  /* ---------- Order form line items: Unit Price / VAT / Total in the order's currency, like the Invoice form ---------- */
  function patchOrderRows() {
    var tb = $("orderItemTableBody"); if (!tb || typeof orderItems === "undefined" || !Array.isArray(orderItems)) return;
    var cs = $("orderCurrency"), cur = up(cs && cs.value) || base();
    tb.querySelectorAll("tr").forEach(function (tr, i) {
      var it = orderItems[i]; if (!it || tr.cells.length < 6) return;
      [[2, it.price], [4, it.vat], [5, it.total]].forEach(function (p) {
        var t = fm(num(p[1]), cur); if (tr.cells[p[0]].textContent !== t) tr.cells[p[0]].textContent = t;
      });
    });
  }

  function boot() { syncRate(false); wrapEdit(); wrapSave(); wrapPreview(); wrapEmail(); wrapConvert(); wireList(); wireReport(); patchOrderRows(); }
  /* The app throttles timers while it loads, so start from DOM events and a mutation observer instead. */
  var queued = false;
  function schedule() {
    if (queued) return; queued = true;
    var run = function () { queued = false; try { boot(); } catch (e) { console.warn("[order-currency]", e); } };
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
  window.acxOrderCurrency = { applyCustomer: applyCustomer, syncRate: syncRate, refresh: function () { patchList(); patchReport(); } };
})();
