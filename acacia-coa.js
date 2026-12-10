/* Acacia Books - Chart of Accounts integrity: control accounts, standard accounts, safe delete. */
(function (W, D) {
  'use strict';
  var KEY = 'chartOfAccounts';
  var ROLE_BY_CODE = { '1030': 'ar', '2010': 'ap', '1040': 'inv', '2030': 'vat', '5010': 'cogs', '5220': 'bad',
    '3020': 're', '3050': 'obe', '4060': 'ret', '4070': 'disc', '4080': 'fx',
    '2035': 'wht', '2040': 'paye', '2050': 'nssf', '2060': 'shif', '2065': 'housing', '2067': 'nita', '2068': 'pdedother' };
  // old auto-created code -> the standard account it duplicates
  var LEGACY = { '1070': '1060', CUSTREC: '1030', ACCTPAY: '2010', SUPPAY: '2010', BDEBT: '5220' };
  var BASE = {
    '1060': ['VAT Receivable', 'VAT Receivable', 'Asset', '1000'],
    '1030': ['Accounts Receivable', 'Accounts Receivable', 'Asset', '1000'],
    '2010': ['Accounts Payable', 'Accounts Payable', 'Liability', '2000'],
    '5220': ['Bad Debts', 'Bad Debts', 'Expense', '5100']
  };
  var EXTRA = [
    ['Withholding Tax Receivable', '1065', 'Other Current Asset', 'Asset', '1000'],
    ['Suspense', '1095', 'Other Current Asset', 'Asset', '1000'],
    ['Withholding Tax Payable', '2035', 'Other Current Liability', 'Liability', '2000'],
    ['Opening Balance Equity', '3050', 'Equity', 'Equity', '3000'],
    ['Sales Returns', '4060', 'Income', 'Income', '4000'],
    ['Discounts Allowed', '4070', 'Income', 'Income', '4000'],
    ['Currency Gain/(Loss)', '4080', 'Other Income', 'Income', '4000'],
    ['Stock Adjustments', '5020', 'Expense', 'Expense', '5000']
  ];

  var PAYROLL = [
    ['PAYE Payable', '2040', 'PAYE', 'Liability', '2000'],
    ['NSSF Payable', '2050', 'NSSF', 'Liability', '2000'],
    ['SHIF Payable', '2060', 'SHIF', 'Liability', '2000'],
    ['Housing Levy Payable', '2065', 'Other Current Liability', 'Liability', '2000'],
    ['NITA Payable', '2067', 'Other Current Liability', 'Liability', '2000'],
    ['Payroll Deductions Payable', '2068', 'Other Current Liability', 'Liability', '2000']
  ];

  function read() { try { var v = JSON.parse(W.localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function low(v) { return String(v == null ? '' : v).trim().toLowerCase(); }
  function byCode(list, code) { return list.find(function (a) { return a && String(a.code) === code; }); }
  function parentName(list, code) { var p = byCode(list, code); return p ? p.name : ''; }

  function migrate() {
    var list = read();
    if (!list.length) return;
    var before = JSON.stringify(list), dropped = [];
    Object.keys(LEGACY).forEach(function (old) {
      var dup = byCode(list, old);
      // 1070 is merged only when it really is Input Tax; its balance was typed by the user, so it is carried over
      var carry = old === '1070';
      if (!dup || (carry && low(dup.name) !== 'input tax')) return;
      var code = LEGACY[old], b = BASE[code];
      var main = byCode(list, code) || list.find(function (a) { return a && low(a.name) === low(b[0]); });
      if (!carry && parseFloat(dup.amount)) dropped.push(dup.name + ': ' + Number(dup.amount).toFixed(2));
      if (!main) {
        main = { name: b[0], code: code, type: b[1], category: b[2], amount: 0,
          parentCode: byCode(list, b[3]) ? b[3] : '', parentName: parentName(list, b[3]) };
        list.push(main);
      }
      if (carry) main.amount = (parseFloat(main.amount) || 0) + (parseFloat(dup.amount) || 0);
      main.aliases = (main.aliases || []).concat(dup.name, old);
      list.forEach(function (a) { if (a && String(a.parentCode) === old) { a.parentCode = main.code; a.parentName = main.name; } });
      list.splice(list.indexOf(dup), 1);
    });
    // add missing standard accounts to standard-numbered charts; payroll ones also whenever payroll exists
    var standard = byCode(list, '1000') && byCode(list, '2000');
    var payroll = (W.localStorage.getItem('payrollRecords') || '[]').length > 2;
    {
      EXTRA.concat(PAYROLL).forEach(function (x) {
        if (!standard && !(payroll && PAYROLL.indexOf(x) >= 0)) return;
        if (byCode(list, x[1]) || list.some(function (a) { return a && low(a.name) === low(x[0]); })) return;
        list.push({ name: x[0], code: x[1], type: x[2], category: x[3], amount: 0,
          parentCode: byCode(list, x[4]) ? x[4] : '', parentName: parentName(list, x[4]) });
      });
    }
    // "Taxes" is not an accounting class: file each account as asset, liability or expense by its type
    list.forEach(function (a) {
      if (!a || a.category !== 'Taxes') return;
      var c = (W.COA_TYPE_TO_CATEGORY || {})[a.type];
      a.category = c === 'Asset' || c === 'Liability' ? c : 'Expense';
    });
    list.forEach(function (a) { if (a && !a.systemRole && ROLE_BY_CODE[a.code]) a.systemRole = ROLE_BY_CODE[a.code]; });
    if (JSON.stringify(list) === before) return;
    if (!W.localStorage.getItem('chartOfAccounts_backup_coa')) W.localStorage.setItem('chartOfAccounts_backup_coa', before);
    W.localStorage.setItem(KEY, JSON.stringify(list));
    if (dropped.length) W.alert('Duplicate control accounts were merged. Their old stored figures were not carried over, because balances now come from your documents:\n\n' +
      dropped.join('\n') + '\n\nPlease compare with your trial balance. A backup of the old chart was kept.');
  }

  function used(a) {
    try { var r = W.getCOALedger && W.getCOALedger(true).get(a); return !!r && !!(r.debit || r.credit || r.opening); }
    catch (e) { return true; }
  }

  function wrap() {
    var render = W.renderAccounts, del = W.deleteAccount, std = W.loadStandardCOA;
    if (render) W.renderAccounts = function () { migrate(); return render.apply(this, arguments); };
    if (std) W.loadStandardCOA = function () { var r = std.apply(this, arguments); W.renderAccounts(); return r; };
    if (del) W.deleteAccount = function (i) {
      var list = read(), a = list[i];
      if (!a) return;
      var may = function () { return !W.requirePermission || W.requirePermission('chartOfAccountsTab', 'delete', 'delete chart of accounts'); };
      var flip = function (off, msg) {
        if (!may() || !W.confirm(msg)) return;
        a.inactive = off;
        W.localStorage.setItem(KEY, JSON.stringify(list));
        W.renderAccounts();
      };
      if (a.systemRole) return W.alert('"' + a.name + '" is a system account used for automatic posting, so it cannot be deleted.');
      if (a.inactive) return flip(false, '"' + a.name + '" is inactive. Reactivate it?');
      if (used(a)) return flip(true, '"' + a.name + '" has a balance or transactions, so it cannot be deleted. Mark it inactive instead? It will be hidden from account lists.');
      return del.apply(this, arguments);
    };
  }

  // Hide inactive accounts (and duplicate account types) from dropdowns, keeping any current selection.
  function tidy(sel) {
    if (!sel || sel.tagName !== 'SELECT') return;
    var off = {};
    read().forEach(function (a) { if (a && a.inactive) { off[low(a.name)] = 1; off[low(a.code)] = 1; } });
    if (sel.id === 'accountType') { off.stock = 1; off.receivables = 1; }
    if (sel.id === 'accountCategory') off.taxes = 1;
    Array.prototype.forEach.call(sel.options, function (o) {
      var hide = !!o.value && !o.selected && !!off[low(o.value)];
      if (hide) { o.hidden = o.disabled = true; o.dataset.acxOff = '1'; }
      else if (o.dataset.acxOff) { o.hidden = o.disabled = false; delete o.dataset.acxOff; }
    });
  }
  ['mousedown', 'focusin'].forEach(function (ev) { D.addEventListener(ev, function (e) { tidy(e.target); }, true); });

  // Account dropdowns: each parent as a heading with its accounts listed under it.
  var SKIP = { parentAccountSelect: 1, accountType: 1, accountCategory: 1 };
  function group(sel) {
    if (!sel || sel.tagName !== 'SELECT' || sel.multiple || SKIP[sel.id] || sel.querySelector('optgroup')) return;
    var list = read(), key = {};
    list.forEach(function (a) { if (a) { if (a.name) key[low(a.name)] = a; if (a.code) key[low(a.code)] = a; } });
    function match(o) {
      if (!o.value) return null;
      var t = String(o.dataset.acxBase || o.textContent), m = t.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
      return key[low(o.value)] || (m && (key[low(m[2])] || key[low(m[1])])) || key[low(t)] || null;
    }
    function parentOf(a) {
      var p = (a.parentCode && key[low(a.parentCode)]) || (a.parentName && key[low(a.parentName)]) || null;
      return p === a ? null : p;
    }
    var opts = Array.prototype.slice.call(sel.options), hits = opts.map(match);
    var real = opts.filter(function (o) { return o.value; }).length, found = hits.filter(Boolean).length;
    if (found < 2 || found / real < 0.6 || !hits.some(function (a) { return a && parentOf(a); })) return;
    var chosen = opts[sel.selectedIndex], groups = [], map = new Map(), top = [], rest = [];
    function top1(a) { var seen = [a], p; while ((p = parentOf(a)) && seen.indexOf(p) < 0) { seen.push(p); a = p; } return a; }
    function isHead(a) { return list.some(function (x) { return x && x !== a && parentOf(x) === a; }); }
    opts.forEach(function (o, i) {
      var a = hits[i];
      if (!a) { (o.value ? rest : top).push(o); return; }
      var head = top1(a);
      if (head === a && !isHead(a)) { groups.push({ a: a, option: o }); return; }
      var g = map.get(head);
      if (!g) { g = { a: head, items: [] }; map.set(head, g); groups.push(g); }
      // the parent itself is only a heading, unless it is the current selection
      if (a !== head || o === chosen) g.items.push(o);
    });
    groups.sort(function (x, y) { return String(x.a.code || x.a.name).localeCompare(String(y.a.code || y.a.name), undefined, { numeric: true }); });
    var frag = D.createDocumentFragment();
    top.forEach(function (o) { frag.appendChild(o); });
    groups.forEach(function (g) {
      if (g.option) return frag.appendChild(g.option);
      if (!g.items.length) return;
      var el = D.createElement('optgroup');
      el.label = (g.a.code ? g.a.code + ' · ' : '') + g.a.name;
      g.items.sort(function (x, y) { return String((match(x) || {}).code).localeCompare(String((match(y) || {}).code), undefined, { numeric: true }); });
      g.items.forEach(function (o) { el.appendChild(o); });
      frag.appendChild(el);
    });
    rest.forEach(function (o) { frag.appendChild(o); });
    sel.textContent = '';
    sel.appendChild(frag);
    if (chosen) chosen.selected = true; else sel.selectedIndex = -1;
  }
  var queued = new Set(), timer = null;
  function queue(s) {
    queued.add(s);
    if (!timer) timer = setTimeout(function () { timer = null; queued.forEach(function (x) { try { group(x); tidy(x); } catch (e) { console.warn('[coa dropdown]', e); } }); queued.clear(); }, 50);
  }
  function watch() {
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        var s = m.target.nodeType === 1 && m.target.closest('select');
        if (s) queue(s);
        Array.prototype.forEach.call(m.addedNodes, function (n) {
          if (n.nodeType !== 1) return;
          if (n.tagName === 'SELECT') queue(n); else Array.prototype.forEach.call(n.querySelectorAll('select'), queue);
        });
      });
    }).observe(D.body, { childList: true, subtree: true });
    Array.prototype.forEach.call(D.querySelectorAll('select'), queue);
  }

  function boot() { wrap(); migrate(); watch(); }
  if (D.readyState === 'complete') boot(); else W.addEventListener('load', boot);
})(window, document);
