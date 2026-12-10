/* Acacia Books - Automation Settings engine
   Makes the four Automation Settings take effect in BOTH workflow engines:
   the Workflow screen engine (merges.js) and the legacy rules engine (window.AX in app-3.js).

   - Workflow  disabled -> no rule runs automatically (explicit Test runs still work).
   - Workflow Actions manual -> matching rules wait for approval (Run / Reject); they expire
                after "Manual Action Timeout (minutes)".
   - Schedules daily / weekly (Monday) / monthly (1st) at the chosen time -> a "Workflow summary"
                notification. Rules still fire immediately when their event happens.
   - Workflow Logs off -> new runs are not recorded.
   Settings are read live from localStorage "preferences" (written by the selects). */
(function (W, D) {
  'use strict';
  if (W.__acxAutoSettingsLoaded) return;
  W.__acxAutoSettingsLoaded = true;

  var PEND_KEY = 'acxWorkflowPending';
  var LS = W.localStorage;

  function prefs() { try { return JSON.parse(LS.getItem('preferences') || '{}') || {}; } catch (e) { return {}; } }
  function savePrefs(patch) { try { var p = prefs(); Object.keys(patch).forEach(function (k) { p[k] = patch[k]; }); LS.setItem('preferences', JSON.stringify(p)); } catch (e) {} }
  function ctx() { return W.acxWfCtx || null; }
  function timeoutMin() { var n = Number(prefs().manualTimeout); return isFinite(n) && n >= 1 ? n : 30; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---------- gates used by merges.js ----------
  W.acxWfMode = function (event) {
    if (event && event.__approved) return 'auto';
    var p = prefs();
    if (p.workflow === 'disabled') return 'off';
    if (p.workflowActions === 'manual') return 'manual';
    return 'auto';
  };
  W.acxWfLogsOn = function () { return prefs().workflowLogs !== 'off'; };

  // ---------- pending approvals ----------
  function cid() { var c = ctx(); return c ? c.companyId() : ''; }
  function readPending() {
    var c = ctx(); var all = c ? c.read(PEND_KEY, []) : [];
    return (Array.isArray(all) ? all : []);
  }
  function writePending(list) { var c = ctx(); if (c) c.write(PEND_KEY, list.slice(0, 200)); }
  function mine() { var id = cid(); return readPending().filter(function (x) { return String(x.companyId || '') === id; }); }

  function logRun(item, status, extra) {
    var c = ctx(); if (!c || !W.acxWfLogsOn()) return;
    var ev = item.event || {}, rec = ev.record || {};
    c.pushRun(Object.assign({
      id: c.uid('RUN'), ruleId: item.ruleId, ruleName: item.ruleName, module: ev.moduleName || '', event: ev.type || item.eventName || '',
      recordId: rec.id || rec._id || rec.number || '', status: status, createdAt: c.stamp(), companyId: item.companyId, actions: []
    }, extra || {}));
  }

  W.acxWfQueue = function (item) {
    var c = ctx(); if (!c) return;
    var now = Date.now();
    var entry = Object.assign({}, item, { id: c.uid('PND'), createdAt: c.stamp(), expiresAt: new Date(now + timeoutMin() * 60000).toISOString(), companyId: item.companyId || cid() });
    var all = readPending(); all.unshift(entry); writePending(all);
    logRun(entry, 'Pending');
    try { c.toast('Workflow action waiting for approval: ' + (entry.ruleName || 'rule')); } catch (e) {}
    renderPending(); try { c.renderIfOpen(); } catch (e) {}
  };

  function take(id) {
    var all = readPending(), hit = null;
    var rest = all.filter(function (x) { if (x.id === id) { hit = x; return false; } return true; });
    if (hit) writePending(rest);
    return hit;
  }

  function approve(id) {
    var it = take(id); if (!it) return;
    var c = ctx();
    if (it.engine === 'legacy') {
      W.__acxWfApproving = true;
      try { W.AX && W.AX.__origRun && W.AX.__origRun(it.rule, it.eventName, it.payload); } finally { W.__acxWfApproving = false; }
    } else if (c) {
      var ev = it.event; ev.__approved = true; ev.__onlyRule = it.ruleId; c.execute(ev);
    }
    renderPending();
  }
  function reject(id, status) {
    var it = take(id); if (!it) return;
    logRun(it, status || 'Rejected');
    renderPending(); try { ctx() && ctx().renderIfOpen(); } catch (e) {}
  }

  function sweep() {
    var c = ctx(); if (!c) return;
    var p = prefs(), now = Date.now(), changed = false;
    mine().forEach(function (it) {
      if (p.workflow === 'disabled') { reject(it.id, 'Rejected'); changed = true; }
      else if (new Date(it.expiresAt).getTime() <= now) { reject(it.id, 'Expired'); changed = true; }
    });
    if (changed) renderPending();
  }

  // ---------- pending UI (banner on the Workflow screen + card in Automation Settings) ----------
  function left(it) { var m = Math.max(0, Math.round((new Date(it.expiresAt) - Date.now()) / 60000)); return m + ' min left'; }
  // Site-wide badge: visible on every page while something waits for approval.
  function updateBadge(list) {
    var b = D.getElementById('acxWfGlobalBadge');
    var tab = D.getElementById('workflowRulesTab');
    var onWorkflow = !!tab && !tab.classList.contains('hidden') && tab.style.display !== 'none';   // the Workflow screen has its own banner
    if (!list.length || onWorkflow) { if (b) b.style.display = 'none'; return; }
    if (!b) {
      b = D.createElement('button'); b.type = 'button'; b.id = 'acxWfGlobalBadge';
      b.setAttribute('aria-live', 'polite');
      b.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 10px);right:12px;z-index:9990;border:1px solid #d97706;background:#fffbeb;color:#92400e;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.15)';
      b.addEventListener('click', function () { if (W.acxAutomation) W.acxAutomation.open('settings'); });
      D.body.appendChild(b);
    }
    b.style.display = '';
    b.textContent = '⏳ ' + list.length + ' workflow action' + (list.length > 1 ? 's' : '') + ' waiting for approval';
    b.title = 'Open Automation Settings to approve or reject';
  }

  function renderPending() {
    var list = mine();
    updateBadge(list);
    var tab = D.getElementById('workflowRulesTab');
    var banner = D.getElementById('acxWfPendingBanner');
    if (tab) {
      var nav = tab.querySelector('.wf-nav');
      if (list.length && nav) {
        if (!banner) { banner = D.createElement('div'); banner.id = 'acxWfPendingBanner'; nav.parentNode.insertBefore(banner, nav); }
        banner.style.cssText = 'margin:0 0 10px;padding:10px 14px;border:1px solid #fcd34d;background:#fffbeb;color:#92400e;border-radius:10px;font-size:13px;display:flex;gap:10px;align-items:center;flex-wrap:wrap';
        banner.innerHTML = '⏳ <b>' + list.length + '</b> workflow action' + (list.length > 1 ? 's are' : ' is') + ' waiting for approval. <button type="button" data-acx-pend="open" style="border:1px solid #d97706;background:#fff;color:#92400e;border-radius:8px;padding:3px 10px;cursor:pointer">Review</button>';
      } else if (banner) banner.remove();
    }
    var pane = D.getElementById('acxAutoSettingsPane');
    if (pane) {
      var card = D.getElementById('acxWfPendingCard');
      if (!card) { card = D.createElement('div'); card.id = 'acxWfPendingCard'; card.className = 'wf-card'; card.style.cssText = 'padding:18px;margin-bottom:15px'; pane.insertBefore(card, pane.firstChild); }
      if (!list.length) { card.style.display = 'none'; return; }
      card.style.display = '';
      card.innerHTML = '<div style="font-weight:800;font-size:14px;margin-bottom:8px">⏳ Waiting for approval (' + list.length + ')</div>' + list.map(function (it) {
        var ev = it.event || {}, rec = ev.record || {};
        var what = it.engine === 'legacy' ? (it.eventName || '') : ((ev.moduleName || '') + ' · ' + (ev.type || ''));
        var ref = rec.id || rec.number || rec.invoiceNumber || (it.payload && it.payload.ref) || '';
        return '<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:8px 0;border-top:1px solid #e5e7eb"><div><b>' + esc(it.ruleName || 'Rule') + '</b><div style="font-size:12px;color:#6b7280">' + esc(what) + (ref ? ' · ' + esc(ref) : '') + ' · ' + esc(left(it)) + '</div></div><div style="display:flex;gap:6px"><button type="button" data-acx-pend="approve" data-id="' + esc(it.id) + '" style="border:0;background:#047857;color:#fff;border-radius:8px;padding:5px 12px;cursor:pointer">Run now</button><button type="button" data-acx-pend="reject" data-id="' + esc(it.id) + '" style="border:1px solid #d1d5db;background:#fff;color:#111827;border-radius:8px;padding:5px 12px;cursor:pointer">Reject</button></div></div>';
      }).join('');
    }
  }
  W.acxWfPendingUI = renderPending;

  D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-acx-pend]'); if (!b) return;
    var act = b.getAttribute('data-acx-pend');
    if (act === 'open') { W.acxWfSwitch && W.acxWfSwitch('settings'); }
    else if (act === 'approve') approve(b.getAttribute('data-id'));
    else if (act === 'reject') reject(b.getAttribute('data-id'), 'Rejected');
  });

  // ---------- schedule summary ----------
  function dueTime(p) {
    var t = String(p.scheduleTime || '08:00').split(':'), now = new Date();
    var due = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(t[0]) || 0, Number(t[1]) || 0, 0);
    if (p.schedule === 'weekly') due.setDate(due.getDate() - ((due.getDay() + 6) % 7));
    else if (p.schedule === 'monthly') due.setDate(1);
    return now >= due ? due : null;
  }
  function digest() {
    var c = ctx(), p = prefs(); if (!c || p.workflow === 'disabled' || !c.companyId()) return;
    var due = dueTime(p); if (!due) return;
    var key = 'acxWfDigestLast_' + c.companyId(), last = LS.getItem(key);
    if (!last) { LS.setItem(key, due.toISOString()); return; }          // first time: start counting, don't notify
    if (new Date(last) >= due) return;
    var since = new Date(last).getTime(), id = c.companyId();
    var runs = (c.read(c.RUNS_KEY, []) || []).filter(function (r) { return String(r.companyId || '') === id && new Date(r.createdAt).getTime() > since; });
    var legacy = []; try { legacy = (JSON.parse(LS.getItem('workflowRunLog') || '[]') || []).filter(function (r) { return new Date(r.t).getTime() > since; }); } catch (e) {}
    var failed = runs.filter(function (r) { return r.status === 'Failed'; }).length + legacy.filter(function (r) { return r.status === 'failed'; }).length;
    var total = runs.filter(function (r) { return r.status === 'Success' || r.status === 'Failed'; }).length + legacy.length;
    var pending = mine().length;
    var label = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' }[p.schedule] || 'Daily';
    var notices = c.read(c.NOTICES_KEY, []) || [];
    notices.unshift({ id: c.uid('WFA'), ruleId: '', ruleName: 'Workflow summary', module: 'Workflow', recordId: '', event: 'scheduled_summary', createdAt: c.stamp(), createdBy: 'System', companyId: id, status: 'Open',
      title: label + ' workflow summary', message: total + ' run' + (total === 1 ? '' : 's') + ', ' + failed + ' failed, ' + pending + ' waiting for approval.' + (W.acxWfLogsOn() ? '' : ' (Workflow Logs are off, so counts may be incomplete.)'), read: false });
    c.write(c.NOTICES_KEY, notices.slice(0, 500));
    LS.setItem(key, due.toISOString());
    try { c.toast(label + ' workflow summary is ready in Workflow Work.'); c.renderIfOpen(); } catch (e) {}
  }

  // ---------- legacy engine (window.AX) ----------
  function wrapLegacy() {
    var AX = W.AX; if (!AX || AX.__acxWrapped || typeof AX.runWorkflowRule !== 'function') return false;
    AX.__acxWrapped = true;
    var run = AX.runWorkflowRule, retry = AX.retryWorkflowLog;
    AX.__origRun = run;
    function isTest(payload) { return payload && /^TEST-/i.test(String(payload.ref || '')); }
    AX.runWorkflowRule = function (rule, eventName, payload) {
      var p = prefs(), bypass = W.__acxWfApproving || W.__acxWfRetrying || isTest(payload);
      if (!bypass) {
        if (p.workflow === 'disabled') return;
        if (p.workflowActions === 'manual') {
          var c = ctx();
          if (c) { W.acxWfQueue({ engine: 'legacy', ruleId: rule && rule.id, ruleName: rule && rule.name, rule: rule, eventName: eventName, payload: payload || {} }); return; }
        }
      }
      var before = null;
      if (!W.acxWfLogsOn()) { try { before = LS.getItem('workflowRunLog'); } catch (e) {} }
      var out = run.apply(this, arguments);
      if (!W.acxWfLogsOn()) { try { before == null ? LS.removeItem('workflowRunLog') : LS.setItem('workflowRunLog', before); } catch (e) {} }
      return out;
    };
    if (typeof retry === 'function') AX.retryWorkflowLog = function () { W.__acxWfRetrying = true; try { return retry.apply(this, arguments); } finally { W.__acxWfRetrying = false; } };
    return true;
  }

  // ---------- advanced inputs: persist, restore ----------
  function bindInputs() {
    var t = D.getElementById('manualActionTimeout'), s = D.getElementById('scheduleTime');
    if (!t || !s || t.__acxBound) return !!(t && s);
    t.__acxBound = true;
    var p = prefs();
    if (p.manualTimeout) t.value = p.manualTimeout;
    if (p.scheduleTime) s.value = p.scheduleTime;
    t.addEventListener('change', function () { var n = Math.max(1, Math.floor(Number(t.value) || 30)); t.value = n; savePrefs({ manualTimeout: n }); });
    s.addEventListener('change', function () { savePrefs({ scheduleTime: s.value || '08:00' }); LS.removeItem('acxWfDigestLast_' + cid()); });
    return true;
  }

  var tries = 0;
  (function boot() {
    tries++;
    var a = wrapLegacy(), b = bindInputs();
    if ((!a || !b) && tries < 100) setTimeout(boot, 300);
  })();
  setInterval(function () { try { sweep(); digest(); renderPending(); } catch (e) { console.warn('[Automation settings]', e); } }, 20000);
  W.addEventListener('acx:wf:nav', function () { setTimeout(renderPending, 0); });
  W.addEventListener('storage', renderPending);   // another tab changed the queue
  W.addEventListener('focus', function () { sweep(); renderPending(); });
  setTimeout(renderPending, 1500);
  W.acxWfSettings = { prefs: prefs, approve: approve, reject: reject, sweep: sweep, digest: digest, pending: mine };
})(window, document);
