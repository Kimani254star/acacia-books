/* Acacia Books - strict two decimal places for money
   Every amount (funds, expenses, taxes, invoices, bills, reports, ...) is shown and entered with exactly 2 decimals.
   - The old "Decimal Places" setting is locked to 2 (any saved 0/1/3/4 value is reset).
   - Safety nets for code that formats a fractional number or a currency without explicit digits.
   - Amount inputs are rounded to 2 decimals as soon as the user leaves the field.
   Exchange rates, quantities, percentages and day counts are not money and keep their own precision.
   Line items are rounded to cents when they are created (W.__acxR2), so a total always equals the sum of the rows shown. */
(function (W, D) {
  'use strict';
  if (W.__acxTwoDecimalsLoaded) return;
  W.__acxTwoDecimalsLoaded = true;

  // ---- 0. cent rounding helper (used by line-item maths in app-2.js, app-3.js, app-extras-all.js) ----
  // Rounds half away from zero and strips float noise (1.005 -> 1.01, 0.1+0.2 -> 0.3).
  W.__acxR2 = function (v) {
    v = Number(v);
    if (!isFinite(v)) return 0;
    var sgn = v < 0 ? -1 : 1;
    return sgn * Math.round(Number((Math.abs(v) * 100).toPrecision(15))) / 100;
  };

  // ---- 1. lock the setting ----
  try {
    W.localStorage.setItem('appDecimalPlaces', '2');
    var org = JSON.parse(W.localStorage.getItem('orgInfo') || '{}');
    if (org && typeof org === 'object' && String(org.decimalPlaces) !== '2') {
      org.decimalPlaces = '2';
      W.localStorage.setItem('orgInfo', JSON.stringify(org));
    }
  } catch (e) {}

  // ---- 2. formatting safety nets ----
  var FR = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  function hasDigitOpts(o) {
    return o && typeof o === 'object' && (
      o.minimumFractionDigits != null || o.maximumFractionDigits != null ||
      o.minimumSignificantDigits != null || o.maximumSignificantDigits != null);
  }
  var origTLS = Number.prototype.toLocaleString;
  Number.prototype.toLocaleString = function (loc, opts) {
    try {
      var n = Number(this);
      // money: any call that did not ask for specific digits and is not a percent/compact format
      if (!hasDigitOpts(opts) && !(opts && (opts.style === 'percent' || opts.style === 'unit' || opts.notation)) &&
          isFinite(n) && n % 1 !== 0) {
        opts = Object.assign({}, opts || {}, FR);
      }
    } catch (e) {}
    return origTLS.call(this, loc, opts);
  };

  if (W.Intl && Intl.NumberFormat) {
    var OrigNF = Intl.NumberFormat;
    var PatchedNF = function (loc, opts) {
      if (opts && opts.style === 'currency') opts = Object.assign({}, opts, FR);
      return new OrigNF(loc, opts);
    };
    PatchedNF.prototype = OrigNF.prototype;
    PatchedNF.supportedLocalesOf = OrigNF.supportedLocalesOf;
    try { Intl.NumberFormat = PatchedNF; } catch (e) {}
  }

  // ---- 3. amount inputs ----
  var NOT_MONEY = /rate|qty|quantity|percent|pct|margin|markup|days|hours|weight|width|height|size|temperature|margin|lineheight|font|number|phone|year|month|duration|discountpct|%/i;
  var MONEY = /amount|price|balance|total|cost|paid|payment|tax|vat|fee|salary|pay|wage|deposit|withdraw|budget|limit|expense|income|revenue|fund|credit|debit|charge|value|opening|closing|target|allowance|deduction|bonus|commission|levy|duty/i;

  function isMoneyInput(el) {
    if (!el || el.tagName !== 'INPUT' || el.type !== 'number') return false;
    if (el.step === '0.01') return true;
    if (el.step && el.step !== 'any') return false;
    var key = [el.id, el.name, el.getAttribute('data-r'), el.getAttribute('data-re'), el.getAttribute('data-rc'), el.getAttribute('placeholder')].join(' ');
    return MONEY.test(key) && !NOT_MONEY.test(key);
  }
  function round2(v) { return Math.round((v + Number.EPSILON) * 100) / 100; }
  function fix(el) {
    if (!isMoneyInput(el)) return;
    if (el.step === 'any' || !el.step) el.step = '0.01';
    var raw = String(el.value == null ? '' : el.value).trim();
    if (!raw) return;
    var v = Number(raw);
    if (!isFinite(v)) return;
    var dec = raw.indexOf('.') >= 0 ? raw.length - raw.indexOf('.') - 1 : 0;
    if (dec > 2) el.value = String(round2(v));
  }
  D.addEventListener('change', function (e) { fix(e.target); }, true);
  D.addEventListener('blur', function (e) { fix(e.target); }, true);
  D.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') fix(e.target);
  }, true);
  // plain step="any" money fields also get a 0.01 step so the browser agrees
  function sweep(root) {
    try { (root || D).querySelectorAll('input[type=number]').forEach(function (el) {
      if (el.step === 'any' && isMoneyInput(el)) el.step = '0.01';
    }); } catch (e) {}
  }
  if (D.readyState !== 'loading') sweep(); else D.addEventListener('DOMContentLoaded', function () { sweep(); });
  try {
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) sweep(n); }); });
    }).observe(D.documentElement, { childList: true, subtree: true });
  } catch (e) {}
})(window, document);
