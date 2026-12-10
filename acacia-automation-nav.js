/* Acacia Books - Automation navigation (six buttons)

   The Workflow screen (#workflowRulesTab, built in merges.js) now has six nav buttons:
     1. Overview             -> Workflow screen, Overview section
     2. Workflows            -> Workflow screen, Workflows section (create and manage rules)
     3. Workflow Automation  -> rule search and filter screen (used to be a tab in User Preferences)
     4. Workflow Work        -> tasks and reminders
     5. Execution History    -> log of what ran
     6. Automation Settings  -> Workflow on/off, Workflow Actions, Schedules, Workflow Logs
                                (used to be in User Preferences > General)

   Sections 3 and 6 are not rebuilt here. Their existing elements are MOVED, never cloned,
   so every listener, element id and saved preference keeps working. The Workflow screen
   re-renders its HTML often, so the moved nodes are kept in memory and re-attached after
   each render (merges.js calls window.acxAutoMount()). */
(function (W, D) {
  'use strict';
  if (W.__acxAutoNavLoaded) return;
  W.__acxAutoNavLoaded = true;

  var rulesEl = null;      // #secWorkflowAuto (old Preferences tab)
  var settingsPane = null; // wrapper holding the controls moved out of General

  var SETTING_FIELDS = ['workflowPreference', 'workflowActionsPreference', 'schedulesPreference', 'workflowLogsPreference'];
  var STATUS_BADGES = ['workflowStatusBadge', 'workflowActionsPreviewBadge', 'schedulePreviewBadge'];

  function byId(id) { return D.getElementById(id); }

  function addStyles() {
    if (byId('acxAutoNavCss')) return;
    var s = D.createElement('style');
    s.id = 'acxAutoNavCss';
    s.textContent = [
      '#workflowRulesTab .acx-auto-head{margin:0 0 14px}',
      '#workflowRulesTab .acx-auto-title{font-size:16px;font-weight:800;color:#111827}',
      '#workflowRulesTab .acx-auto-sub{font-size:12px;color:#6b7280;margin-top:4px}',
      '#workflowRulesTab .acx-auto-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}',
      '#workflowRulesTab .acx-auto-status{display:grid;gap:12px}',
      '#workflowRulesTab #secWorkflowAuto{color:#172033}',
      '#workflowRulesTab #secWorkflowAuto input,#workflowRulesTab #secWorkflowAuto select{background:#fff;color:#111827}',
      '#workflowRulesTab #acxAutoSettingsPane select,#workflowRulesTab #acxAutoSettingsPane input{background:#fff;color:#111827}'
    ].join('\n');
    D.head.appendChild(s);
  }

  function head(title, sub) {
    var h = D.createElement('div');
    h.className = 'acx-auto-head';
    h.innerHTML = '<div class="acx-auto-title"></div><div class="acx-auto-sub"></div>';
    h.firstChild.textContent = title;
    h.lastChild.textContent = sub;
    return h;
  }

  // ---- Section 3: the rule search / filter screen from User Preferences ----
  function prepareRules() {
    if (rulesEl) return rulesEl;
    var s = byId('secWorkflowAuto');
    if (!s) return null;
    s.classList.remove('hidden', 'pref-section');
    rulesEl = s;
    // It is no longer a tab in User Preferences.
    var tabBtn = D.querySelector('#prefSectionTabs [data-sec="secWorkflowAuto"]');
    if (tabBtn && tabBtn.parentNode) tabBtn.parentNode.removeChild(tabBtn);
    return rulesEl;
  }

  // ---- Section 6: the controls moved out of Preferences > General ----
  function prepareSettings() {
    if (settingsPane) return settingsPane;
    for (var i = 0; i < SETTING_FIELDS.length; i++) if (!byId(SETTING_FIELDS[i])) return null;

    var pane = D.createElement('div');
    pane.id = 'acxAutoSettingsPane';

    var top = D.createElement('div');
    top.className = 'wf-card';
    top.style.cssText = 'padding:18px;margin-bottom:15px';
    top.appendChild(head('🛠️ Automation Settings',
      'Turn workflows on or off and choose how actions, schedules and logs behave. Changes are saved as you make them.'));
    var grid = D.createElement('div');
    grid.className = 'acx-auto-grid';
    SETTING_FIELDS.forEach(function (id) {
      var block = byId(id).parentElement; // the <div> holding label + select + status text
      if (block) grid.appendChild(block);
    });
    top.appendChild(grid);
    pane.appendChild(top);

    var status = D.createElement('div');
    status.className = 'wf-card';
    status.style.cssText = 'padding:18px';
    status.appendChild(head('Current status', 'What the settings above mean right now.'));
    var list = D.createElement('div');
    list.className = 'acx-auto-status';
    STATUS_BADGES.forEach(function (id) {
      var badge = byId(id);
      if (badge && badge.parentElement) list.appendChild(badge.parentElement);
    });
    var logsPanel = byId('workflowLogsPanel'); // opened by the "View Logs" button
    if (logsPanel) list.appendChild(logsPanel);
    status.appendChild(list);
    pane.appendChild(status);

    settingsPane = pane;
    return pane;
  }

  function refreshRules() {
    try { if (W.AX && typeof W.AX.refreshPrefPanels === 'function') W.AX.refreshPrefPanels(true); } catch (e) { console.warn('[Automation nav] refresh failed:', e); }
  }

  // Put the kept-alive nodes back into the hosts the Workflow screen just rendered.
  function mount() {
    try {
      addStyles();
      var changed = false;

      var rulesHost = byId('acxWfAutomationHost');
      var r = prepareRules();
      if (rulesHost && r && r.parentNode !== rulesHost) {
        if (!rulesHost.querySelector('.acx-auto-head')) {
          rulesHost.insertBefore(head('⚙️ Workflow Automation',
            'Search, filter and manage automation rules, and review their run log.'), rulesHost.firstChild);
        }
        rulesHost.appendChild(r);
        changed = true;
      }

      var setHost = byId('acxWfSettingsHost');
      var p = prepareSettings();
      if (setHost && p && p.parentNode !== setHost) {
        setHost.appendChild(p);
      }

      if (changed) refreshRules();
      if (typeof W.acxWfPendingUI === 'function') W.acxWfPendingUI();
    } catch (e) {
      console.error('[Automation nav] mount failed:', e);
    }
  }
  W.acxAutoMount = mount;

  // Open one of the six sections from anywhere (e.g. a link or the console).
  W.acxAutomation = {
    sections: ['overview', 'workflows', 'automation', 'work', 'history', 'settings'],
    open: function (section) {
      if (this.sections.indexOf(section) < 0) section = 'overview';
      if (typeof W.showTab === 'function') W.showTab('workflowRulesTab');
      if (typeof W.acxWfSwitch === 'function') W.acxWfSwitch(section);
    }
  };

  // Entering the rules section: make sure its table reflects the latest rules and runs.
  W.addEventListener('acx:wf:nav', function (e) {
    var name = e && e.detail;
    if (name === 'automation' || name === 'settings') mount();
    if (name === 'automation') refreshRules();
  });

  // Start-up: the Workflow screen and Preferences are created at slightly different times.
  var tries = 0;
  var observer = null;
  function boot() {
    tries++;
    mount();
    var tab = byId('workflowRulesTab');
    if (tab && !observer && typeof MutationObserver === 'function') {
      // Safety net: if the screen is re-rendered by any other path, re-attach the nodes.
      observer = new MutationObserver(function () {
        var a = byId('acxWfAutomationHost'), s = byId('acxWfSettingsHost');
        if ((a && rulesEl && rulesEl.parentNode !== a) || (s && settingsPane && settingsPane.parentNode !== s)) mount();
      });
      observer.observe(tab, { childList: true });
    }
    var done = rulesEl && settingsPane && observer;
    if (!done && tries < 80) setTimeout(boot, 300);
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})(window, document);
