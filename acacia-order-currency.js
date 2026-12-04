/* Acacia Books - Orders: pick a customer and the order takes that customer's currency and the current exchange rate by itself,
   exactly like the Invoice form. Changing the currency by hand also refreshes the rate. KES hides the rate box. */
(function () {
  "use strict";
  if (window.__acxOrderCur) return;
  window.__acxOrderCur = 1;

  var $ = function (id) { return document.getElementById(id); };
  var up = function (v) { v = String(v == null ? "" : v).trim().toUpperCase(); return v === "KSH" || v === "KSHS" ? "KES" : v; };
  function base() { try { return up(window.__getBaseCurrencyEarly ? window.__getBaseCurrencyEarly() : "KES") || "KES"; } catch (e) { return "KES"; } }
  function rateFor(c) {
    c = up(c);
    if (!c || c === base()) return 1;
    var r = 0;
    try { if (typeof window.acxKesPer === "function") r = Number(window.acxKesPer(c)); } catch (e) { }
    if (!(r > 0)) {
      try { var er = JSON.parse(localStorage.getItem("exchangeRates") || "{}") || {}; var a = Number(er[c]), b = Number(er[base()]) || 1; if (a > 0) r = a / b; } catch (e) { }
    }
    return r > 0 ? r : 0;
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
  function fire(el, t) { try { el.dispatchEvent(new Event(t, { bubbles: true })); } catch (e) { } }

  /* label on the rate box, like the invoice form (codes in <span>s so the app's text-conversion layer leaves them alone) */
  function setLabel(cur) {
    var box = $("orderExchangeRateContainer"), r = $("orderExchangeRate");
    if (!box || !r) return;
    var lab = box.querySelector("label.acx-order-fx");
    if (!lab) {
      lab = document.createElement("label"); lab.className = "acx-order-fx block font-semibold mb-1"; lab.htmlFor = "orderExchangeRate";
      lab.innerHTML = 'Exchange Rate (1 <span class="f"></span> = ? <span class="t"></span>):';
      box.insertBefore(lab, box.firstChild);
    }
    lab.querySelector(".f").textContent = cur; lab.querySelector(".t").textContent = base();
    r.placeholder = "Enter exchange rate";
  }

  /* make the rate follow the currency */
  function syncRate(force) {
    var cs = $("orderCurrency"), r = $("orderExchangeRate");
    if (!cs || !r) return;
    var cur = up(cs.value);
    if (typeof window.toggleOrderExchangeRateField === "function") { try { window.toggleOrderExchangeRateField(); } catch (e) { } }
    if (!cur || cur === base()) return;
    setLabel(cur);
    var v = parseFloat(r.value);
    if (force || !(v > 0) || r.dataset.fxFor !== cur) {
      var nr = rateFor(cur);
      if (nr > 0) { r.value = String(nr); fire(r, "input"); }
    }
    r.dataset.fxFor = cur;
  }

  function applyCustomer() {
    var cu = $("orderCustomer"), cs = $("orderCurrency");
    if (!cu || !cs) return;
    cs.disabled = false;
    if (!cu.value) { cs.title = ""; return; }
    var c = customerCurrency(cu.value);
    if (c && [].some.call(cs.options, function (o) { return up(o.value) === c; })) {
      if (up(cs.value) !== c) cs.value = c;
      cs.title = "Defaults to " + cu.value + "'s currency (" + c + "). You can change it for this order.";
      syncRate(true);
      fire(cs, "change");
    } else { cs.title = ""; }
  }

  /* delegated listeners: work no matter when/how the Orders form is built */
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t || !t.id) return;
    if (t.id === "orderCustomer") { applyCustomer(); if (window.requestAnimationFrame) window.requestAnimationFrame(function () { syncRate(false); }); }
    else if (t.id === "orderCurrency" && !e.__acxOrd) { syncRate(true); }
  }, true);

  window.acxOrderCurrency = { applyCustomer: applyCustomer, syncRate: syncRate };
})();
