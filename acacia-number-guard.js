/* Acacia Books - Duplicate document number guard

   Auto-numbering already picks the next free number, but a number typed by hand could still
   be saved twice (e.g. a second quote "001"). This blocks the save BEFORE anything is written
   and tells the user which number is free instead.

   - Checked per document type, inside the active company (same storage the forms use).
   - Editing a document and keeping its own number is allowed; changing it to a number that
     belongs to another document is not.
   - "QT-001", "qt-001" and "QT-1" count as the same number.
   - Drafts count too, so a draft cannot share a number with a final document.
   - Deleted documents free their number; nothing is renumbered or changed in stored data. */
(function (W, D) {
  'use strict';
  if (W.__acxNumberGuardLoaded) return;
  W.__acxNumberGuardLoaded = true;

  // Which forms to guard. "edit" reports the record being edited (by array index or by id).
  var TYPES = [
    { key: 'quotes', label: 'Quote', input: 'quoteNumber', store: 'quotes', field: 'quoteNumber', fns: ['saveQuote', 'saveQuoteDraft'],
      edit: function () { try { return editingQuoteIndex === null ? null : { index: editingQuoteIndex }; } catch (e) { return null; } } },
    { key: 'invoices', label: 'Invoice', input: 'invoiceNumber', store: 'invoices', field: 'invoiceNumber', fns: ['saveInvoice'],
      edit: function () { try { return editingInvoiceId ? { id: editingInvoiceId } : null; } catch (e) { return null; } } },
    { key: 'orders', label: 'Sales order', input: 'orderNumber', store: 'orders', field: 'number', fns: ['saveOrder'] },
    { key: 'creditNotes', label: 'Credit note', input: 'creditNumber', store: 'creditNotes', field: 'number', fns: ['saveCreditNote', 'saveCreditNoteDraft'],
      edit: function () { try { return editingCreditNoteId ? { id: editingCreditNoteId } : null; } catch (e) { return null; } } },
    { key: 'recurringInvoices', label: 'Recurring invoice', input: 'recurringInvoiceNumber', store: 'recurringInvoices', field: 'number', fns: ['saveRecurringInvoice'],
      edit: function () { try { return editingRecurringInvoiceIndex === null ? null : { index: editingRecurringInvoiceIndex }; } catch (e) { return null; } } },
    { key: 'grns', label: 'Goods received note', input: 'grnNumber', store: 'grns', field: 'number', fns: ['addGRN'] },
    { key: 'purchaseReturns', label: 'Purchase return', input: 'purchaseReturnNumber', store: 'purchaseReturns', field: 'number', fns: ['savePurchaseReturn'],
      edit: function () { try { return editingReturnIndex === null ? null : { index: editingReturnIndex }; } catch (e) { return null; } } },
    { key: 'debitNotes', label: 'Debit note', input: 'debitReference', store: 'supplierDebitNotes', field: 'reference', fns: ['saveDebitNote'],
      edit: function () { try { return editingDebitIndex === null ? null : { index: editingDebitIndex }; } catch (e) { return null; } } },
    { key: 'manualJournals', label: 'Journal', input: 'journalRef', store: 'manualJournals', field: 'reference', fns: ['addManualJournal'] }
  ];

  function norm(v) {
    // case-insensitive, ignores padding: QT-001 == qt-1
    return String(v == null ? '' : v).trim().toLowerCase().replace(/\d+/g, function (d) { return String(parseInt(d, 10)); });
  }
  function readList(store) {
    try { var v = JSON.parse(W.localStorage.getItem(store) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }

  // Returns the existing record that already uses this number, or null.
  function findDuplicate(t) {
    var el = D.getElementById(t.input);
    var value = el ? String(el.value || '').trim() : '';
    if (!value) return null;                 // empty -> the app generates a free number itself
    var want = norm(value), editing = null;
    try { editing = t.edit ? t.edit() : null; } catch (e) { editing = null; }
    var list = readList(t.store);
    for (var i = 0; i < list.length; i++) {
      var rec = list[i];
      if (!rec || typeof rec !== 'object') continue;
      if (editing && editing.index != null && i === editing.index) continue;
      if (editing && editing.id != null && String(rec.id) === String(editing.id)) continue;
      if (norm(rec[t.field]) === want) return rec;
    }
    return null;
  }

  function suggestion(t) {
    try { return typeof W.acxDocNo === 'function' ? W.acxDocNo(t.key) : null; } catch (e) { return null; }
  }
  function message(t, value) {
    var s = suggestion(t);
    return '⚠️ ' + t.label + ' number "' + value + '" is already used by another ' + t.label.toLowerCase() + '.\n\n' +
      'Every ' + t.label.toLowerCase() + ' needs its own number.' + (s ? ' The next free number is ' + s + '.' : ' Please enter a different number.');
  }

  // ---- block the save ----
  function wrap(t, fnName) {
    var orig = W[fnName];
    if (typeof orig !== 'function' || orig.__acxNumGuard) return;
    var guarded = function () {
      try {
        var dup = findDuplicate(t);
        if (dup) {
          var el = D.getElementById(t.input);
          W.alert(message(t, el ? el.value.trim() : ''));
          if (el) { try { el.focus(); el.select(); } catch (e) {} }
          return;
        }
      } catch (e) { console.warn('[Number guard] check skipped:', e); }
      var out = orig.apply(this, arguments);
      setTimeout(function () { hint(t); }, 0);   // the form usually gets a fresh number after saving
      return out;
    };
    guarded.__acxNumGuard = true;
    guarded.__acxOrig = orig;
    W[fnName] = guarded;
  }
  function wrapAll() { TYPES.forEach(function (t) { t.fns.forEach(function (f) { wrap(t, f); }); }); }

  // ---- live hint under the number field ----
  function hint(t) {
    var el = D.getElementById(t.input); if (!el) return;
    var id = 'acxDupHint_' + t.input, h = D.getElementById(id);
    var dup = findDuplicate(t);
    if (!dup) { if (h) h.remove(); el.style.removeProperty('border-color'); return; }
    if (!h) {
      h = D.createElement('div'); h.id = id; h.setAttribute('role', 'alert');
      h.style.cssText = 'color:#b91c1c;font-size:12px;margin-top:3px';
      el.insertAdjacentElement('afterend', h);
    }
    var s = suggestion(t);
    h.textContent = 'This number is already used.' + (s ? ' Next free number: ' + s : '');
    el.style.borderColor = '#dc2626';
  }
  function bindHints() {
    TYPES.forEach(function (t) {
      var el = D.getElementById(t.input);
      if (!el || el.__acxDupBound) return;
      el.__acxDupBound = true;
      ['input', 'change', 'blur'].forEach(function (ev) { el.addEventListener(ev, function () { hint(t); }); });
    });
  }

  function tick() { wrapAll(); bindHints(); }
  tick();
  // Other scripts can replace these functions later; keep the guard in place.
  setInterval(tick, 3000);
  W.addEventListener('acx:wf:nav', tick);

  W.acxNumberGuard = { check: function (key) { var t = TYPES.filter(function (x) { return x.key === key; })[0]; return t ? findDuplicate(t) : null; }, types: TYPES.map(function (t) { return t.key; }) };
})(window, document);
