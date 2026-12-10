/* Acacia Books - Chart of Accounts integrity: control accounts, standard accounts, safe delete. */
(function (W, D) {
  'use strict';
  var KEY = 'chartOfAccounts';
  var ROLE_BY_CODE = { '1030': 'ar', '2010': 'ap', '1040': 'inv', '2030': 'vat', '5010': 'cogs', '5220': 'bad',
    '3020': 're', '3050': 'obe', '4060': 'ret', '4070': 'disc', '4080': 'fx',
    '2035': 'wht', '2045': 'itw', '2040': 'paye', '2050': 'nssf', '2060': 'shif', '2065': 'housing', '2067': 'nita', '2068': 'pdedother' };
  // old auto-created code -> the standard account it duplicates
  var LEGACY = { '1070': '1060', CUSTREC: '1030', ACCTPAY: '2010', SUPPAY: '2010', BDEBT: '5220' };
  var BASE = {
    '1060': ['VAT Receivable', 'Tax Recoverable', 'Asset', '1000'],
    '1030': ['Accounts Receivable', 'Accounts Receivable', 'Asset', '1000'],
    '2010': ['Accounts Payable', 'Accounts Payable', 'Liability', '2000'],
    '5220': ['Bad Debts', 'Operating Expense', 'Expense', '5100']
  };
  var EXTRA = [
    ['Suspense', '1095', 'Other Current Asset', 'Asset', '1000'],
    ['Opening Balance Equity', '3050', 'Opening Balance Equity', 'Equity', '3000'],
    ['Sales Returns', '4060', 'Sales Returns and Discounts', 'Income', '4000'],
    ['Discounts Allowed', '4070', 'Sales Returns and Discounts', 'Income', '4000'],
    ['Currency Gain/(Loss)', '4080', 'Other Income', 'Income', '4000'],
    ['Stock Adjustments', '5020', 'Cost of Goods Sold', 'Expense', '5000']
  ];

  // country code -> [name, sales tax name, uses withholding tax]
  var REGIONS = {"KE":["Kenya","VAT",1],"TZ":["Tanzania","VAT",0],"UG":["Uganda","VAT",0],"RW":["Rwanda","VAT",0],"NG":["Nigeria","VAT",1],"GH":["Ghana","VAT",0],"ZA":["South Africa","VAT",0],"EG":["Egypt","VAT",0],"MA":["Morocco","VAT",0],"ZM":["Zambia","VAT",0],"ZW":["Zimbabwe","VAT",0],"SA":["Saudi Arabia","VAT",0],"AE":["United Arab Emirates","VAT",0],"IN":["India","GST",1],"PK":["Pakistan","Sales Tax",0],"GB":["United Kingdom","VAT",0],"IE":["Ireland","VAT",0],"DE":["Germany","VAT",0],"FR":["France","VAT",0],"IT":["Italy","VAT",0],"ES":["Spain","VAT",0],"PT":["Portugal","VAT",0],"NL":["Netherlands","VAT",0],"BE":["Belgium","VAT",0],"PL":["Poland","VAT",0],"SE":["Sweden","VAT",0],"NO":["Norway","VAT",0],"CH":["Switzerland","VAT",0],"TR":["Turkey","VAT",0],"US":["United States","Sales Tax",0],"CA":["Canada","GST",0],"MX":["Mexico","VAT",1],"BR":["Brazil","Sales Tax",0],"CL":["Chile","VAT",0],"CO":["Colombia","VAT",1],"PE":["Peru","VAT",0],"AR":["Argentina","VAT",0],"AU":["Australia","GST",0],"NZ":["New Zealand","GST",0],"SG":["Singapore","GST",0],"MY":["Malaysia","Sales Tax",0],"ID":["Indonesia","VAT",0],"PH":["Philippines","VAT",1],"TH":["Thailand","VAT",1],"VN":["Vietnam","VAT",0],"CN":["China","VAT",0],"JP":["Japan","Consumption Tax",0],"KR":["South Korea","VAT",0]};
  var WHT = [
    ['Withholding Tax Receivable', '1065', 'Tax Recoverable', 'Asset', '1000'],
    ['Withholding Tax Payable', '2035', 'Tax Payable', 'Liability', '2000']
  ];
  var PAYROLL_OTHER = [
    ['Income Tax Withheld Payable', '2045', 'Tax Payable', 'Liability', '2000'],
    ['Payroll Deductions Payable', '2068', 'Payroll Liability', 'Liability', '2000']
  ];
  // region from Tax settings, else from the organisation location; null when neither says
  function region() {
    try {
      var code = (JSON.parse(W.localStorage.getItem('taxProfile') || '{}') || {}).country;
      if (!REGIONS[code]) {
        var loc = low((JSON.parse(W.localStorage.getItem('orgInfo') || '{}') || {}).location);
        code = Object.keys(REGIONS).find(function (k) { return loc && loc.indexOf(low(REGIONS[k][0])) >= 0; });
      }
      return REGIONS[code] ? { code: code, tax: REGIONS[code][1], wht: !!REGIONS[code][2] } : null;
    } catch (e) { return null; }
  }
  // show only the tax accounts that apply to the region; accounts with figures are never hidden
  function localise(list, rg) {
    if (!rg) return;
    [['2030', 'Payable'], ['1060', 'Receivable']].forEach(function (x) {
      var a = byCode(list, x[0]), name = rg.tax + ' ' + x[1];
      if (!a || a.name === name || !/^(VAT|GST|Sales Tax|Consumption Tax) (Payable|Receivable)$/.test(a.name)) return;
      a.aliases = (a.aliases || []).concat(a.name);
      a.name = name;
    });
    var ke = rg.code === 'KE';
    var applies = { '2040': ke, '2050': ke, '2060': ke, '2065': ke, '2067': ke, '2045': !ke,
      '1065': rg.wht, '2035': rg.wht, '5920': rg.wht, '1060': rg.tax !== 'Sales Tax', '1070': rg.tax !== 'Sales Tax' };
    list.forEach(function (a) {
      if (!a || !(a.code in applies)) return;
      if (applies[a.code]) { if (a.regionOff) { delete a.regionOff; delete a.inactive; } }
      else if (!a.inactive && !used(a)) { a.inactive = true; a.regionOff = true; }
    });
  }

  var PAYROLL = [
    ['PAYE Payable', '2040', 'Tax Payable', 'Liability', '2000'],
    ['NSSF Payable', '2050', 'Payroll Liability', 'Liability', '2000'],
    ['SHIF Payable', '2060', 'Payroll Liability', 'Liability', '2000'],
    ['Housing Levy Payable', '2065', 'Payroll Liability', 'Liability', '2000'],
    ['NITA Payable', '2067', 'Payroll Liability', 'Liability', '2000'],
    ['Payroll Deductions Payable', '2068', 'Payroll Liability', 'Liability', '2000']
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
      var rg = region();
      var pay = !rg ? [] : rg.code === 'KE' ? PAYROLL : PAYROLL_OTHER;
      EXTRA.concat(rg && rg.wht ? WHT : [], pay).forEach(function (x) {
        if (!standard && !(payroll && pay.indexOf(x) >= 0)) return;
        if (byCode(list, x[1]) || list.some(function (a) { return a && low(a.name) === low(x[0]); })) return;
        list.push({ name: x[0], code: x[1], type: x[2], category: x[3], amount: 0,
          parentCode: byCode(list, x[4]) ? x[4] : '', parentName: parentName(list, x[4]) });
      });
    }
    localise(list, region());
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
    if (sel.id !== 'accountType' && sel.id !== 'accountCategory') read().forEach(function (a) { if (a && a.inactive) { off[low(a.name)] = 1; off[low(a.code)] = 1; } });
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
    if (!timer) timer = setTimeout(function () { timer = null; queued.forEach(function (x) { try { group(x); tidy(x); search(x); } catch (e) { console.warn('[coa dropdown]', e); } }); queued.clear(); }, 50);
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


  // ---------------------------------------------------------------------------------------------
  // Short account-type list, parent-first form, next free code and searchable account dropdowns
  // ---------------------------------------------------------------------------------------------
  var TYPES = [
    ['Assets', 'Asset', ['Cash', 'Bank', 'Accounts Receivable', 'Inventory', 'Prepayments', 'Tax Recoverable', 'Other Current Asset', 'Fixed Asset', 'Accumulated Depreciation', 'Other Non-Current Asset']],
    ['Liabilities', 'Liability', ['Accounts Payable', 'Credit Card', 'Tax Payable', 'Payroll Liability', 'Other Current Liability', 'Loan', 'Other Non-Current Liability']],
    ['Equity', 'Equity', ['Owner Capital', 'Drawings', 'Retained Earnings', 'Opening Balance Equity']],
    ['Income', 'Income', ['Sales', 'Service Revenue', 'Sales Returns and Discounts', 'Other Income']],
    ['Expenses', 'Expense', ['Cost of Goods Sold', 'Payroll', 'Rent and Utilities', 'Operating Expense', 'Depreciation', 'Finance Cost', 'Tax Expense', 'Other Expense']]
  ];
  // old type -> nearest type on the short list (used for new standard charts and for suggestions only;
  // accounts you already have keep the type they have)
  var TM = {
    'Banks': 'Bank', 'Receivables': 'Accounts Receivable', 'Notes Receivable': 'Accounts Receivable', 'Stock': 'Inventory',
    'Prepaid Expenses': 'Prepayments', 'Prepaid Rent': 'Prepayments', 'Prepaid Insurance': 'Prepayments', 'Prepaid Taxes': 'Tax Recoverable',
    'VAT Receivable': 'Tax Recoverable', 'Input Tax': 'Tax Recoverable', 'Tax Refund Receivable': 'Tax Recoverable', 'Income Tax Receivable': 'Tax Recoverable',
    'Employee Advances': 'Other Current Asset', 'Deposits': 'Other Current Asset', 'Short Term Investments': 'Other Current Asset',
    'Fixed Assets': 'Fixed Asset', 'Property Plant & Equipment': 'Fixed Asset', 'Leasehold Improvements': 'Fixed Asset', 'Investment Property': 'Fixed Asset',
    'Intangible Assets': 'Other Non-Current Asset', 'Goodwill': 'Other Non-Current Asset', 'Long Term Investments': 'Other Non-Current Asset',
    'Deferred Tax Assets': 'Other Non-Current Asset', 'Other Asset': 'Other Non-Current Asset', 'Other Long Term Assets': 'Other Non-Current Asset',
    'VAT Payable': 'Tax Payable', 'Output Tax': 'Tax Payable', 'Taxes Payable': 'Tax Payable', 'Sales Tax Payable': 'Tax Payable', 'Value Added Tax Payable': 'Tax Payable', 'PAYE': 'Tax Payable', 'Income Tax Payable': 'Tax Payable',
    'Payroll Liabilities': 'Payroll Liability', 'NSSF': 'Payroll Liability', 'SHIF': 'Payroll Liability', 'Employee Benefits Payable': 'Payroll Liability', 'Social Security Payable': 'Payroll Liability', 'Pension Liabilities': 'Payroll Liability',
    'Accrued Expenses': 'Other Current Liability', 'Unearned Revenue': 'Other Current Liability', 'Deferred Revenue': 'Other Current Liability', 'Customer Deposits': 'Other Current Liability', 'Interest Payable': 'Other Current Liability', 'Dividends Payable': 'Other Current Liability', 'Other Liability': 'Other Current Liability',
    'Short Term Loans': 'Loan', 'Long Term Loans': 'Loan', 'Bank Loan': 'Loan', 'Notes Payable': 'Loan', 'Mortgage Payable': 'Loan', 'Lease Liability': 'Loan',
    'Non Current Liability': 'Other Non-Current Liability', 'Other Long Term Liabilities': 'Other Non-Current Liability', 'Deferred Tax Liabilities': 'Other Non-Current Liability',
    'Owner Contribution': 'Owner Capital', 'Common Stock': 'Owner Capital', 'Paid-In Capital': 'Owner Capital', 'Capital Accounts': 'Owner Capital',
    'Dividends': 'Drawings', 'Partner\u2019s Drawings': 'Drawings',
    'Interest Income': 'Other Income', 'Discount Received': 'Other Income', 'Foreign Exchange Gain': 'Other Income', 'Rental Income': 'Other Income', 'Commission Income': 'Other Income',
    'Personnel Costs': 'Payroll', 'Employee Benefits': 'Payroll', 'Bonus Expense': 'Payroll', 'Overtime Expense': 'Payroll', 'Pension Contributions': 'Payroll', 'Medical Benefits': 'Payroll',
    'Rent Expense': 'Rent and Utilities', 'Utilities Expense': 'Rent and Utilities',
    'Bank Charges': 'Finance Cost', 'Loan Interest Expense': 'Finance Cost', 'Finance Costs': 'Finance Cost', 'Foreign Exchange Loss': 'Finance Cost',
    'Corporate Tax': 'Tax Expense', 'Withholding Tax': 'Tax Payable',
    'Bad Debts': 'Operating Expense', 'Insurance Costs': 'Operating Expense', 'Marketing Expense': 'Operating Expense', 'Office Supplies': 'Operating Expense',
    'Professional Fees': 'Operating Expense', 'Repairs & Maintenance': 'Operating Expense', 'Telephone & Internet': 'Operating Expense', 'Travel Expense': 'Operating Expense'
  };
  var SHORT = {};
  TYPES.forEach(function (g) { g[2].forEach(function (t) { SHORT[t] = g[1]; }); });

  // an old type that sits under a different class (Corporate Tax as a liability, Withholding Tax as an expense) follows the class
  function mapType(t, cat) {
    if (!t) return '';
    if (SHORT[t]) return t;
    var m = TM[t];
    if (t === 'Corporate Tax' || t === 'Withholding Tax') m = cat === 'Asset' ? 'Tax Recoverable' : cat === 'Liability' ? 'Tax Payable' : cat === 'Expense' ? 'Tax Expense' : m;
    return m || '';
  }

  function buildTypes() {
    var map = W.COA_TYPE_TO_CATEGORY = W.COA_TYPE_TO_CATEGORY || {};
    Object.keys(SHORT).forEach(function (t) { map[t] = SHORT[t]; });
    var sel = D.getElementById('accountType');
    if (sel && !sel.dataset.acxShort) {
      sel.dataset.acxShort = '1';
      var html = '<option value="">Select Type</option>';
      TYPES.forEach(function (g) {
        html += '<optgroup label="' + g[0].toUpperCase() + '">' + g[2].map(function (t) { return '<option value="' + t + '">' + t + '</option>'; }).join('') + '</optgroup>';
      });
      sel.innerHTML = html;
      // an account whose type is no longer on the list keeps it: it is added back as "current type" when that account is opened
      var desc = Object.getOwnPropertyDescriptor(W.HTMLSelectElement.prototype, 'value');
      Object.defineProperty(sel, 'value', {
        configurable: true,
        get: function () { return desc.get.call(this); },
        set: function (v) {
          v = v == null ? '' : String(v);
          var old = this.querySelector('optgroup[data-acx-legacy]');
          if (old && (!old.firstChild || old.firstChild.value !== v)) old.parentNode.removeChild(old);
          if (v && !Array.prototype.some.call(this.options, function (o) { return o.value === v; })) {
            var g = D.createElement('optgroup'), o = D.createElement('option');
            g.label = 'CURRENT TYPE'; g.setAttribute('data-acx-legacy', '1');
            o.value = v; o.textContent = v; g.appendChild(o); this.appendChild(g);
          }
          desc.set.call(this, v);
        }
      });
    }
    // when a category is chosen, hide the headings that have no types left under them
    var flt = W.filterAccountTypeByCategory;
    if (flt && !flt.__acx) {
      W.filterAccountTypeByCategory = function () {
        var r = flt.apply(this, arguments), t = D.getElementById('accountType');
        if (t) Array.prototype.forEach.call(t.querySelectorAll('optgroup'), function (g) {
          g.hidden = !Array.prototype.some.call(g.children, function (o) { return !o.hidden; });
        });
        return r;
      };
      W.filterAccountTypeByCategory.__acx = 1;
    }
    // Taxes is no longer a class of its own: each tax account is an asset, a liability or an expense
    var cat = D.getElementById('accountCategory');
    if (cat) Array.prototype.slice.call(cat.options).forEach(function (o) { if (o.value === 'Taxes') o.parentNode.removeChild(o); });
    // new standard charts use the short list
    var std = W.getStandardCOA;
    if (std && !std.__acx) {
      W.getStandardCOA = function () {
        var r = std.apply(this, arguments);
        if (Array.isArray(r)) r.forEach(function (a) { var t = a && mapType(a.type, a.category); if (t) a.type = t; });
        return r;
      };
      W.getStandardCOA.__acx = 1;
    }
  }


  // ---- every tax account, for Tax Payment and the VAT report ----------------------------------------
  var TAX_TYPES = { 'Tax Payable': 1, 'Tax Recoverable': 1, 'Tax Expense': 1, 'Payroll Liability': 1 };
  var TAX_ROLES = { vat: 1, wht: 1, itw: 1, paye: 1, nssf: 1, shif: 1, housing: 1, nita: 1, pdedother: 1 };
  var TAX_WORDS = /\btax|\bvat\b|\bgst\b|\bpaye\b|nssf|shif|nhif|nita|\blevy|\bduty\b|\bduties\b|withh|excise|customs|stamp|social security|housing/i;
  W.acxTaxAccounts = function () {
    var list = read(), out = [];
    function cat(a) {
      var c = W.getCOACategory ? W.getCOACategory(a) : a.category;
      if (c === 'Taxes') {
        var m = (W.COA_TYPE_TO_CATEGORY || {})[a.type], w = low(a.name + ' ' + a.type);
        c = m === 'Asset' || m === 'Liability' ? m : /receivable|recoverable|input|refund|prepaid/.test(w) ? 'Asset' : /payable|withh|output|paye|nssf|shif|nhif|nita|levy|owed/.test(w) ? 'Liability' : 'Expense';
      }
      return c;
    }
    list.forEach(function (a) {
      if (!a || !a.name || a.inactive || a.isParent === true) return;
      var parent = a.parentName || (a.parentCode && (byCode(list, String(a.parentCode)) || {}).name) || '';
      var hit = TAX_TYPES[a.type] || (a.systemRole && TAX_ROLES[a.systemRole]) || a.category === 'Taxes' ||
        TAX_WORDS.test(String(a.type || '')) || TAX_WORDS.test(a.name) || TAX_WORDS.test(parent);
      if (!hit) return;
      var c = cat(a), g = a.type === 'Payroll Liability' ? 'Payroll deductions' : c === 'Asset' ? 'Taxes recoverable' : c === 'Expense' ? 'Tax expenses' : c === 'Liability' ? 'Taxes payable' : 'Other tax accounts';
      out.push({ name: a.name, code: a.code, group: g, type: a.type });
    });
    var order = ['Taxes payable', 'Payroll deductions', 'Taxes recoverable', 'Tax expenses', 'Other tax accounts'];
    out.sort(function (x, y) {
      return order.indexOf(x.group) - order.indexOf(y.group) || String(x.code).localeCompare(String(y.code), undefined, { numeric: true });
    });
    return out;
  };

  // ---- parent first -----------------------------------------------------------------------------
  function num(c) { var s = String(c == null ? '' : c).trim(), n = parseInt(s, 10); return isNaN(n) || String(n) !== s ? NaN : n; }

  // next free code under a parent: one step (10) after its last sub account, else the first gap inside the parent's block
  function nextCode(list, p, cat) {
    var base = num(p.code);
    if (isNaN(base)) return '';
    var used = {}, kids = [];
    list.forEach(function (a) {
      var n = num(a && a.code);
      if (!isNaN(n)) used[n] = 1;
      if (a && a !== p && String(a.parentCode) === String(p.code) && !isNaN(n)) kids.push(n);
    });
    var range = (W.COA_CATEGORY_CODE_RANGES || {})[cat] || [base, base + 999], limit = range[1];
    list.forEach(function (a) {
      if (!a || a === p || !W.coaRole || W.coaRole(list, a) !== 'parent') return;
      var n = num(a.code);
      if (!isNaN(n) && n > base && n - 1 < limit) limit = n - 1;
    });
    var after = Math.max.apply(null, kids.concat([base])) + 10;
    if (after <= limit && !used[after]) return String(after);
    var steps = [10, 1];
    for (var k = 0; k < steps.length; k++) {
      for (var n = base + steps[k]; n <= limit; n += steps[k]) if (!used[n]) return String(n);
    }
    for (var m = after; m <= range[1]; m += 10) if (!used[m]) return String(m);
    return '';
  }

  // the type most of the parent's sub accounts use, else the parent's own type, as long as it is on the short list
  function pickType(list, p, cat) {
    var count = {}, best = '', top = 0;
    list.forEach(function (a) {
      if (!a || a === p || String(a.parentCode) !== String(p.code)) return;
      var t = mapType(a.type, cat);
      if (t) { count[t] = (count[t] || 0) + 1; if (count[t] > top) { top = count[t]; best = t; } }
    });
    return best || mapType(p.type, cat);
  }

  function applyParent(v) {
    var list = read(), p = byCode(list, v) || list.find(function (a) { return a && a.name === v; });
    if (!p) return;
    var cat = W.getCOACategory ? W.getCOACategory(p) : p.category;
    if (cat === 'Taxes') { var c = (W.COA_TYPE_TO_CATEGORY || {})[p.type]; cat = c === 'Asset' || c === 'Liability' ? c : 'Expense'; }
    var catSel = D.getElementById('accountCategory');
    if (catSel && cat && Array.prototype.some.call(catSel.options, function (o) { return o.value === cat; })) {
      catSel.value = cat;
      if (W.filterAccountTypeByCategory) W.filterAccountTypeByCategory(cat);
    }
    var ty = D.getElementById('accountType'), t = pickType(list, p, cat);
    if (ty && t && (!ty.value || ty.dataset.acxAuto === '1')) { ty.value = t; ty.dataset.acxAuto = '1'; }
    var code = D.getElementById('accountCode'), nc = nextCode(list, p, cat);
    if (code && nc && (!code.value.trim() || code.dataset.acxAuto === '1')) { code.value = nc; code.dataset.acxAuto = '1'; }
  }

  function fillParents() {
    var mine = D.getElementById('acxParentFirst'), src = D.getElementById('parentAccountSelect'), sub = D.getElementById('accountIsSub');
    if (!mine || !src) return;
    if (W.populateParentAccountSelect) W.populateParentAccountSelect();
    var keep = sub && sub.checked ? src.value : '';
    mine.innerHTML = src.innerHTML.replace(/<option value="">[^<]*<\/option>/, '<option value="">None (stand-alone account)</option>');
    mine.value = keep;
    if (mine.value !== keep) mine.value = '';
  }

  function buildParentFirst() {
    var wrap = D.getElementById('addAccountFormWrap');
    if (!wrap || D.getElementById('acxParentFirst')) return;
    var card = wrap.firstElementChild, first = card && card.querySelector('div.mb-4');
    if (!first) return;
    var st = D.createElement('style');
    st.textContent = '#parentPickerWrap{display:none!important}';
    D.head.appendChild(st);
    var box = D.createElement('div');
    box.className = 'mb-4';
    box.innerHTML = '<label class="block font-medium mb-1" for="acxParentFirst">Parent Account <span class="text-gray-400 font-normal">(choose this first: category, type and the next free code follow from it)</span></label>' +
      '<select class="border p-2 rounded" id="acxParentFirst" style="width:700px"></select>' +
      '<div class="text-sm text-gray-400 mt-1">Leave on None for a stand-alone account, or tick "This is a Parent Account" below to create a new parent.</div>';
    card.insertBefore(box, first);
    var mine = D.getElementById('acxParentFirst');
    mine.addEventListener('change', function () {
      var v = mine.value, sub = D.getElementById('accountIsSub'), src = D.getElementById('parentAccountSelect');
      if (!v) {
        if (sub && sub.checked) { sub.checked = false; if (W.onAccountRoleChange) W.onAccountRoleChange('sub'); }
        return;
      }
      if (sub && !sub.checked) { sub.checked = true; if (W.onAccountRoleChange) W.onAccountRoleChange('sub'); }
      if (src) { src.value = v; if (W.onParentAccountSelectChange) W.onParentAccountSelectChange(); }
      applyParent(v);
    });
    ['accountCode', 'accountType'].forEach(function (id) {
      var el = D.getElementById(id);
      if (el) ['input', 'change'].forEach(function (ev) { el.addEventListener(ev, function () { delete el.dataset.acxAuto; }); });
    });
    // the real parent picker is hidden, so make sure a chosen parent always reaches the hidden fields before saving
    function syncParent() {
      var sub = D.getElementById('accountIsSub'), src = D.getElementById('parentAccountSelect'), pc = D.getElementById('parentAccountCode');
      if (!sub || !sub.checked || !mine.value) return;
      if (src && src.value !== mine.value) src.value = mine.value;
      if (W.onParentAccountSelectChange) W.onParentAccountSelectChange();
      if (pc && !pc.value.trim()) pc.value = mine.value;
    }
    var subBox = D.getElementById('accountIsSub');
    if (subBox) subBox.addEventListener('change', function () {
      if (!subBox.checked) return;
      if (mine.value) syncParent();
      else { try { mine.focus(); mine.style.outline = '2px solid #dc2626'; } catch (e) {} }
    });
    mine.addEventListener('change', function () { mine.style.outline = ''; });
    if (typeof W.addAccount === 'function' && !W.addAccount.__acx) {
      var add = W.addAccount;
      W.addAccount = function () {
        var sub = D.getElementById('accountIsSub');
        if (sub && sub.checked && !mine.value) {
          alert('Please choose the Parent Account for this sub account using the "Parent Account" dropdown at the top of the form.');
          try { mine.focus(); mine.style.outline = '2px solid #dc2626'; } catch (e) {}
          return;
        }
        syncParent();
        return add.apply(this, arguments);
      };
      W.addAccount.__acx = 1;
    }
    fillParents();
    ['showAddAccountForm', 'coaApplyRoleToForm', 'coaResetRoleForm', 'clearAccountForm', 'editAccount'].forEach(function (name) {
      var f = W[name];
      if (typeof f !== 'function' || f.__acx) return;
      W[name] = function () {
        var r = f.apply(this, arguments);
        try {
          if (name === 'clearAccountForm' || name === 'coaResetRoleForm') ['accountCode', 'accountType'].forEach(function (id) { var el = D.getElementById(id); if (el) delete el.dataset.acxAuto; });
          fillParents();
        } catch (e) { console.warn('[coa parent]', e); }
        return r;
      };
      W[name].__acx = 1;
    });
  }

  // ---- search box on long account dropdowns -----------------------------------------------------
  function search(sel) {
    if (!sel || sel.tagName !== 'SELECT' || sel.multiple || sel.dataset.acxSearch || sel.id === 'accountType' || sel.id === 'accountCategory') return;
    if (sel.closest('table') || sel.options.length < 12) return;
    if (sel.id !== 'acxParentFirst') {
      var key = {};
      read().forEach(function (a) { if (a) { if (a.name) key[low(a.name)] = 1; if (a.code) key[low(a.code)] = 1; } });
      var real = 0, hit = 0;
      Array.prototype.forEach.call(sel.options, function (o) {
        if (!o.value) return;
        real++;
        var t = String(o.dataset.acxBase || o.textContent), m = t.match(/^(.*?)\s*\(([^()]+)\)\s*$/), m2 = t.match(/^(\S+)\s+[\u2014\u00b7-]\s+(.*)$/);
        if (key[low(o.value)] || (m && (key[low(m[2])] || key[low(m[1])])) || key[low(t)] || (m2 && (key[low(m2[1])] || key[low(m2[2])]))) hit++;
      });
      if (real < 10 || hit / real < 0.6) return;
    }
    sel.dataset.acxSearch = '1';
    var inp = D.createElement('input');
    inp.type = 'search'; inp.autocomplete = 'off';
    inp.placeholder = 'Type to search, for example rent or 5120';
    inp.setAttribute('aria-label', 'Search accounts');
    inp.className = 'border p-1 rounded text-sm';
    inp.style.cssText = 'display:block;margin-bottom:4px;max-width:100%;width:' + (sel.style.width || '100%');
    sel.parentNode.insertBefore(inp, sel);
    function filter() {
      var q = low(inp.value);
      Array.prototype.forEach.call(sel.querySelectorAll('option'), function (o) {
        if (o.dataset.acxOff) return;
        var off = !!q && !!o.value && low(o.textContent + ' ' + o.value).indexOf(q) < 0 && !o.selected;
        if (off) { o.hidden = o.disabled = true; o.dataset.acxQ = '1'; }
        else if (o.dataset.acxQ) { o.hidden = o.disabled = false; delete o.dataset.acxQ; }
      });
      Array.prototype.forEach.call(sel.querySelectorAll('optgroup'), function (g) {
        g.hidden = !!q && !Array.prototype.some.call(g.children, function (o) { return !o.hidden; });
      });
    }
    inp.addEventListener('input', filter);
    inp.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      var o = Array.prototype.find.call(sel.options, function (x) { return x.value && !x.hidden && !x.disabled; });
      if (!o) return;
      sel.value = o.value;
      sel.dispatchEvent(new W.Event('change', { bubbles: true }));
      inp.value = ''; filter();
    });
    sel.addEventListener('change', function () { if (inp.value) { inp.value = ''; filter(); } });
  }

  function boot() {
    buildTypes(); buildParentFirst(); wrap(); migrate(); watch();
    var T = W.TaxEngine, save = T && T.saveProfile;
    if (save) T.saveProfile = function () { var r = save.apply(this, arguments); if (W.renderAccounts) W.renderAccounts(); else migrate(); return r; };
  }
  if (D.readyState === 'complete') boot(); else W.addEventListener('load', boot);
})(window, document);
