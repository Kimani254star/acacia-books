/* Acacia Books - Credit Notes: pick a customer and the credit note takes that customer's currency and the current exchange rate
   by itself, exactly like the Invoice, Order and Quote forms.
   - Changing the currency by hand also refreshes the rate from Configuration > Currencies (rates update daily).
   - The rate box reads "Exchange Rate (1 USD = ? KES)" and is hidden for the base currency.
   - You can still type your own rate; it is kept until the currency or customer changes.
   - Editing a saved credit note puts back ITS currency and rate; a new / cleared form goes back to the base currency.
   - USD, EUR, GBP, CNY, the base currency and any currency added under Configuration > Currencies are always in the list.
   Why it was not working: app-3.js looks for a rate box called #creditNoteExchangeRate (and injects its own copy), but the form's
   real rate box is #creditNoteRate (the one merges.js reads when it saves the credit note). The two never matched, so the real
   box stayed on its default of 1. This file drives the real box and hides the injected duplicate (kept in step for old code).
   Stored data is NOT reshaped: merges.js still saves currency + exchangeRate on the credit note from these same fields. */
(function () {
  "use strict";
  if (window.__acxCreditCur) return;
  window.__acxCreditCur = 1;

  var $ = function (id) { return document.getElementById(id); };
  var num = function (v) { var n = parseFloat(v); return isFinite(n) ? n : 0; };
  var up = function (v) { v = String(v == null ? "" : v).trim().toUpperCase(); return v === "KSH" || v === "KSHS" ? "KES" : v; };
  function base() { try { return up(window.__getBaseCurrencyEarly ? window.__getBaseCurrencyEarly() : "KES") || "KES"; } catch (e) { return "KES"; } }
  function fire(el, t) { try { el.dispatchEvent(new Event(t, { bubbles: true })); } catch (e) { } }
  function readJSON(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }

  /* 1 unit of cur = ? base, from Configuration > Currencies (same source the Invoice, Order and Quote forms use) */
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
  function customerCurrency(name) {
    if (!name) return "";
    var c = "";
    try { if (typeof window.__customerCurrency === "function") c = window.__customerCurrency(name) || ""; } catch (e) { }
    if (c) return up(c);
    var n = String(name).trim().toLowerCase(), list = readJSON("customers", []);
    for (var i = 0; Array.isArray(list) && i < list.length; i++) {
      if (list[i] && String(list[i].name || "").trim().toLowerCase() === n) return up(list[i].currency || "");
    }
    return "";
  }

  /* ---------- currency list: built-ins + base + whatever is set up in Configuration ---------- */
  function ensureOptions() {
    var cs = $("creditNoteCurrency"); if (!cs || cs.tagName !== "SELECT") return;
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

  /* ---------- the rate box: label + hide for base currency + hide the injected duplicate ---------- */
  function ensureStyle() {
    if ($("acxCreditCurCss")) return;
    var s = document.createElement("style"); s.id = "acxCreditCurCss";
    s.textContent = "#creditNoteExchangeRateContainer{display:none!important}";
    document.head.appendChild(s);
  }
  function ensureLabel() {
    var r = $("creditNoteRate"); if (!r || !r.parentNode) return null;
    var lab = $("creditNoteRateLbl");
    if (!lab) {
      lab = document.createElement("label"); lab.id = "creditNoteRateLbl"; lab.htmlFor = "creditNoteRate";
      lab.className = "text-sm font-semibold whitespace-nowrap";
      /* currency codes sit in their own <span>s so the app's text-conversion layer leaves them alone */
      lab.innerHTML = 'Exchange Rate (1 <span class="f"></span> = ? <span class="t"></span>)';
      r.parentNode.insertBefore(lab, r);
    }
    return lab;
  }
  function mirror(r) {
    /* keep the old injected box and window.__creditNoteRate in step for any code that still reads them */
    var v = num(r.value) > 0 ? num(r.value) : 1, dup = $("creditNoteExchangeRate");
    if (dup && dup.value !== (r.value === "" ? "" : String(r.value))) dup.value = r.value;
    window.__creditNoteRate = v;
  }

  /* make the rate follow the currency */
  function syncRate(force) {
    var cs = $("creditNoteCurrency"), r = $("creditNoteRate");
    if (!cs || !r) return;
    var cur = up(cs.value), b = base(), lab = ensureLabel();
    if (!cur || cur === b) {
      if (lab) lab.style.display = "none";
      r.style.display = "none";
      if (r.value !== "1") r.value = "1";
      delete r.dataset.acxFor; delete r.dataset.fxFor;
      mirror(r);
      return;
    }
    if (lab) {
      lab.style.display = "";
      var f = lab.querySelector(".f"), t = lab.querySelector(".t");
      if (f && f.textContent !== cur) f.textContent = cur;
      if (t && t.textContent !== b) t.textContent = b;
    }
    r.style.display = "";
    r.placeholder = "Enter exchange rate";
    r.step = "0.0001";
    if (force || !(num(r.value) > 0) || r.dataset.acxFor !== cur) {
      var nr = cfgRate(cur);
      if (nr > 0) { r.value = String(nr); fire(r, "input"); }
    }
    r.dataset.acxFor = cur; r.dataset.fxFor = cur;
    mirror(r);
  }

  /* pick the customer -> use the customer's currency and its current rate (the user can still change both) */
  function applyCustomer() {
    var cu = $("creditCustomer"), cs = $("creditNoteCurrency");
    if (!cu || !cs) return;
    cs.disabled = false;
    if (!cu.value) { cs.title = ""; return; }
    var c = customerCurrency(cu.value);
    if (!c) { cs.title = ""; return; }
    ensureOptions();
    var opt = [].filter.call(cs.options, function (o) { return up(o.value) === c; })[0];
    if (!opt) { cs.title = ""; return; }
    cs.value = opt.value;
    cs.title = "Defaults to " + cu.value + "'s currency (" + c + "). You can change it for this credit note.";
    syncRate(true);
    fire(cs, "change");
  }

  /* ---------- edit / clear ---------- */
  function noteById(id) {
    var l = readJSON("creditNotes", []);
    for (var i = 0; Array.isArray(l) && i < l.length; i++) if (l[i] && String(l[i].id) === String(id)) return l[i];
    return null;
  }
  function restoreForm(n) {
    var cs = $("creditNoteCurrency"), r = $("creditNoteRate");
    if (!cs || !r || !n) return;
    var cur = up(n.currency) || base();
    if (![].some.call(cs.options, function (o) { return up(o.value) === cur; })) {
      var op = document.createElement("option"); op.value = cur; op.textContent = cur; cs.appendChild(op);
    }
    cs.value = [].filter.call(cs.options, function (o) { return up(o.value) === cur; })[0].value;
    if (cur === base()) { r.value = "1"; delete r.dataset.acxFor; }
    else { r.value = String(num(n.exchangeRate) > 0 ? num(n.exchangeRate) : (cfgRate(cur) || 1)); r.dataset.acxFor = cur; r.dataset.fxFor = cur; }
    syncRate(false);
    /* item rows were drawn before the currency was put back */
    try { if (typeof window.renderCreditNoteItems === "function") window.renderCreditNoteItems(); } catch (e) { }
  }
  function wrapFns() {
    if (typeof window.editCreditNote === "function" && !window.editCreditNote.__acxCC) {
      var oe = window.editCreditNote;
      var we = function (id) {
        var res = oe.apply(this, arguments);
        try { restoreForm(noteById(id)); } catch (e) { console.warn("[credit-currency] edit", e); }
        return res;
      };
      we.__acxCC = 1; window.editCreditNote = we;
    }
    if (typeof window.clearCreditNoteForm === "function" && !window.clearCreditNoteForm.__acxCC) {
      var oc = window.clearCreditNoteForm;
      var wc = function () {
        var res = oc.apply(this, arguments);
        try { restoreForm({ currency: base() }); } catch (e) { console.warn("[credit-currency] clear", e); }
        return res;
      };
      wc.__acxCC = 1; window.clearCreditNoteForm = wc;
    }
  }

  /* delegated listeners: work no matter when/how the Credit Note form is built */
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t || !t.id) return;
    if (t.id === "creditCustomer") applyCustomer();
    else if (t.id === "creditNoteCurrency") syncRate(true);
  }, true);
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t && t.id === "creditNoteRate") {
      /* a rate typed by hand is kept until the currency or customer changes */
      if (e.isTrusted) t.dataset.acxFor = up(($("creditNoteCurrency") || {}).value);
      mirror(t);
    }
  }, true);

  function boot() { ensureStyle(); ensureOptions(); syncRate(false); wrapFns(); }
  /* The app throttles timers while it loads, so start from DOM events and a mutation observer instead. */
  var queued = false;
  function schedule() {
    if (queued) return; queued = true;
    var run = function () { queued = false; try { boot(); } catch (e) { console.warn("[credit-currency]", e); } };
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
  window.acxCreditCurrency = { applyCustomer: applyCustomer, syncRate: syncRate, restoreForm: restoreForm };
})();
