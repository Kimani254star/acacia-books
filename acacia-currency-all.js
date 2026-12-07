/* Acacia Books - all multi-currency code in one file (settings, bills, orders, quotes, credit notes, purchase orders).
   Sections keep the original load order; each section is isolated so one failing cannot stop the others. */

/* ===== acacia-currency-settings.js ===== */
try{
(function(){"use strict";var SUPPORTED=["USD","EUR","GBP","CNY"],FREQ_MS={Daily:864e5,Weekly:6048e5,Monthly:2592e6},PRIMARY="#1e3a8a",BORDER="#dbe3f5",NAMES={KES:"Kenyan Shilling",USD:"US Dollar",EUR:"Euro",GBP:"British Pound",AUD:"Australian Dollar",CAD:"Canadian Dollar",CHF:"Swiss Franc",CNY:"Chinese Yuan",JPY:"Japanese Yen",INR:"Indian Rupee",ZAR:"South African Rand",NGN:"Nigerian Naira",UGX:"Ugandan Shilling",TZS:"Tanzanian Shilling"},$=function(id){return document.getElementById(id)};function parse(v,fallback){try{var x=JSON.parse(v);return x??fallback}catch{return fallback}}function orgInfo(){var x=parse(localStorage.getItem("orgInfo"),{});return x&&typeof x=="object"&&!Array.isArray(x)?x:{}}function companyId(){try{var n=window.__companyNS;return n&&n.activeCompany?String(n.activeCompany()||""):""}catch{return""}}function saveInfo(info){localStorage.setItem("orgInfo",JSON.stringify(info));var id=companyId();if(id)try{localStorage.setItem("orgInfo_"+id,JSON.stringify(info))}catch{}try{window.__companySyncKick&&window.__companySyncKick()}catch{}}function read(key,fallback){var raw=localStorage.getItem(key);if(raw!=null)return parse(raw,fallback);var info=orgInfo(),cfg=info.currencySettings||{};return Object.prototype.hasOwnProperty.call(cfg,key)?cfg[key]:key==="exchangeRates"&&info.exchangeRates?info.exchangeRates:key==="appBaseCurrency"&&info.baseCurrency?info.baseCurrency:fallback}function write(key,value){localStorage.setItem(key,JSON.stringify(value));var info=orgInfo();info.currencySettings=info.currencySettings||{},info.currencySettings[key]=value,key==="exchangeRates"&&(info.exchangeRates=value),key==="appBaseCurrency"&&(info.baseCurrency=String(value||"KES").toUpperCase()),saveInfo(info)}function persistRates(value){var b=base(),existing=parse(localStorage.getItem("currencies"),[]);Array.isArray(existing)||(existing=[]);var byCode={};existing.forEach(function(x){x&&x.code&&(byCode[String(x.code).toUpperCase()]=x)});var keep=allowedCodes().concat([b]),catalog=Object.keys(value).filter(function(c){return keep.indexOf(c)>-1}).map(function(code){var old=byCode[code]||{};return Object.assign({},old,{code,name:old.name||NAMES[code]||code+" Currency",symbol:old.symbol||(code==="KES"?"KSh":code),rate:Number(value[code]),decimals:old.decimals==null?"2":old.decimals,base:code===b,active:!0})});write("exchangeRates",value),write("currencies",catalog);try{window.__CURRENCY_OPTIONS__=catalog.map(function(x){return x.code})}catch{}}function base(){return String(read("appBaseCurrency",orgInfo().baseCurrency||"KES")||"KES").replace(/^"|"$/g,"").toUpperCase()}function rates(){var r=read("exchangeRates",{})||{};(!r||typeof r!="object"||Array.isArray(r))&&(r={});var b=base();return r[b]=1,Object.keys(r).forEach(function(k){var v=Number(r[k]);v>0&&isFinite(v)?r[k]=v:delete r[k]}),r}function extras(){var x=read("acxExtraCurrencies",[]);return Array.isArray(x)?x.filter(function(i){return i&&/^[A-Z]{3}$/.test(i.code)}):[]}function extraCodes(){return extras().map(function(i){return i.code})}function isExtra(c){return extraCodes().indexOf(c)>-1}function allowedCodes(){var b=base();return["KES"].concat(SUPPORTED,extraCodes()).filter(function(c,i,a){return c!==b&&a.indexOf(c)===i})}function esc(v){return String(v??"").replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}function ensureStyle(){if(!$("acxCurrencySettingsCss")){var s=document.createElement("style");s.id="acxCurrencySettingsCss",s.textContent=".acx-cur-wrap{box-sizing:border-box;width:100%;max-width:100%;min-width:0;color:#14234f;font-size:14px}.acx-cur-head{display:flex;align-items:center;gap:12px;margin:0 0 12px}.acx-cur-title{font-size:20px;font-weight:800;color:"+PRIMARY+"}.acx-cur-sub,.acx-cur-muted{font-size:12px;color:#64748b}.acx-cur-card{box-sizing:border-box;width:100%;background:#fff;border:1px solid "+BORDER+";border-radius:12px;padding:14px;margin:0 0 12px}.acx-cur-top{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:start;background:#f8faff;border:1px solid "+BORDER+";border-radius:12px;padding:14px;margin-bottom:16px}.acx-cur-field label{display:block;font-weight:700;margin-bottom:6px;color:#172554}.acx-cur-field input,.acx-cur-field select{box-sizing:border-box;width:100%;min-height:40px;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;background:#fff;color:#172554}.acx-cur-btn{border:1px solid "+PRIMARY+";border-radius:7px;padding:8px 12px;font-weight:700;color:"+PRIMARY+";background:#fff;cursor:pointer}.acx-cur-btn.primary{background:"+PRIMARY+";color:#fff}.acx-cur-btn:disabled{opacity:.55;cursor:wait}.acx-cur-table-wrap{width:100%;overflow-x:auto}.acx-cur-table{width:100%;min-width:620px;border-collapse:collapse}.acx-cur-table th{background:#eef2ff;color:#172554;text-align:left;padding:10px;white-space:nowrap}.acx-cur-table td{border-bottom:1px solid #e5eaf5;padding:8px 10px}.acx-cur-table input{box-sizing:border-box;width:100%;max-width:190px;min-width:100px;border:1px solid #cbd5e1;border-radius:7px;padding:8px}.acx-cur-help{background:#f0f4ff;border:1px solid #cbd8ff;border-radius:10px;padding:13px}.acx-cur-help li{margin:5px 0}.acx-cur-status{font-size:12px;margin-top:8px;color:#475569;overflow-wrap:anywhere}@media(max-width:800px){.acx-cur-top{grid-template-columns:1fr}.acx-cur-head{align-items:flex-start}}",document.head.appendChild(s)}}function panel(){return $("currenciesTab")}function mount(p){var h=$("acxCurrencyRoot");if(!h||h.parentNode!==p){h=document.createElement("div");h.id="acxCurrencyRoot";p.appendChild(h)}Array.prototype.slice.call(p.children).forEach(function(n){var c=n.classList;n!==h&&!(c&&(c.contains("acx-settings-page-head")||c.contains("acx-settings-page-nav")))&&p.removeChild(n)});return h}function render(){var p=panel();if(!p)return!1;ensureStyle();var b=base(),r=rates(),names=Object.assign({},NAMES),updated=read("acxCurrencyLastUpdated","Not updated yet");extras().forEach(function(x){names[x.code]=x.name||x.code+" Currency"}),Object.keys(r).forEach(function(c){names[c]||(names[c]=c+" Currency")}),names[b]||(names[b]=b+" Currency");var baseList=["KES"].concat(SUPPORTED,extraCodes());baseList.indexOf(b)<0&&baseList.push(b);var opts=baseList.sort().map(function(c){return'<option value="'+esc(c)+'" '+(c===b?"selected":"")+">"+esc(c+" — "+names[c])+"</option>"}).join(""),rows=allowedCodes().filter(function(c){return r[c]>0}).sort().map(function(c){return"<tr><td>"+esc(names[c]||c)+"</td><td><strong>"+esc(c)+'</strong></td><td><input type="number" min="0.00000001" step="any" data-cur-rate="'+esc(c)+'" value="'+esc(r[c])+'" aria-label="Rate for '+esc(c)+'"></td><td>'+esc(updated)+'</td><td><button type="button" class="acx-cur-btn" data-cur-save="'+esc(c)+'">Save</button>'+(isExtra(c)?' <button type="button" class="acx-cur-btn" data-cur-del="'+esc(c)+'">Remove</button>':"")+'</td></tr>'}).join(""),auto=read("acxCurrencyAutoUpdate",!0)!==!1,freq=read("acxCurrencyFrequency","Daily");return mount(p).innerHTML='<div class="acx-cur-wrap"><div class="acx-cur-head"><div style="font-size:28px;color:'+PRIMARY+'">💱</div><div><div class="acx-cur-title">Currencies</div><div class="acx-cur-sub">Company base currency and exchange rates used throughout Acacia Books</div></div></div><div class="acx-cur-top"><div class="acx-cur-field"><label for="acxBaseCurrency">Base Currency *</label><select id="acxBaseCurrency">'+opts+'</select><div class="acx-cur-muted" style="margin-top:6px">Applies to this company only.</div></div><div><label style="font-weight:700;color:#172554"><input type="checkbox" id="acxAutoRates" '+(auto?"checked":"")+'> Auto Update Rates</label><div class="acx-cur-muted" style="margin:5px 0 9px">Automatically refresh configured exchange rates.</div><div class="acx-cur-field"><label for="acxRateFrequency">Update Frequency</label><select id="acxRateFrequency"><option '+(freq==="Daily"?"selected":"")+">Daily</option><option "+(freq==="Weekly"?"selected":"")+">Weekly</option><option "+(freq==="Monthly"?"selected":"")+'>Monthly</option></select></div></div><div><button type="button" class="acx-cur-btn primary" id="acxUpdateRates">↻ Update Rates</button><div class="acx-cur-status" id="acxRateStatus">Last updated: '+esc(updated)+'</div><div class="acx-cur-muted">Rates are stored separately for each company.</div></div></div><div class="acx-cur-head" style="justify-content:space-between;flex-wrap:wrap"><div><strong style="font-size:17px;color:'+PRIMARY+'">Exchange Rates</strong><div class="acx-cur-sub">1 unit of foreign currency = value in '+esc(b)+'.</div></div><span class="acx-cur-muted">'+esc(["USD","EUR","GBP","CNY"].concat(extraCodes()).join(" · "))+'</span></div><div class="acx-cur-card acx-cur-table-wrap"><table class="acx-cur-table"><thead><tr><th>Currency</th><th>Code</th><th>Rate (1 Unit = '+esc(b)+")</th><th>Last Updated</th><th>Actions</th></tr></thead><tbody>"+(rows||'<tr><td colspan="5" class="acx-cur-muted">Rates have not been fetched yet. Press Update Rates.</td></tr>')+'</tbody></table></div><div class="acx-cur-card"><strong style="font-size:15px;color:'+PRIMARY+'">Add Currency</strong><div class="acx-cur-muted" style="margin:4px 0 10px">USD, EUR, GBP and CNY are built in. Add any other currency by its 3-letter code; it then refreshes with the other rates and appears on invoices, bills and the other documents.</div><div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end"><div class="acx-cur-field" style="width:110px"><label for="acxNewCurCode">Code *</label><input id="acxNewCurCode" maxlength="3" placeholder="UGX" style="text-transform:uppercase"></div><div class="acx-cur-field" style="width:210px"><label for="acxNewCurName">Name (optional)</label><input id="acxNewCurName" placeholder="Ugandan Shilling"></div><div class="acx-cur-field" style="width:210px"><label for="acxNewCurRate">Rate (optional)</label><input id="acxNewCurRate" type="number" min="0.00000001" step="any" placeholder="1 unit = ? '+esc(b)+'"></div><button type="button" class="acx-cur-btn primary" id="acxAddCurrency">+ Add Currency</button></div><div class="acx-cur-status" id="acxAddCurStatus">Leave the rate empty to fetch the live rate.</div></div><div class="acx-cur-help"><strong>How it works</strong><ul><li>Choose the base currency for the selected company.</li><li>Rates for USD, EUR, GBP and CNY refresh automatically from live forex rates (checked when the app opens and every hour while it stays open). You can still type your own rate and press Save; the next automatic refresh replaces it.</li><li>Currencies you add under Add Currency are refreshed on the same schedule and can be removed again with Remove.</li><li>Rates are used by supported Sales, Purchases, Funds, Banking and Reports workflows.</li></ul></div></div>',$("acxBaseCurrency").onchange=function(){var next=this.value,old=base();if(next!==old){var current=rates(),divisor=Number(current[next]);divisor>0||(divisor=1),Object.keys(current).forEach(function(c){current[c]=c===next?1:current[c]/divisor}),current[next]=1,write("appBaseCurrency",next),persistRates(current),write("acxCurrencyLastUpdated",new Date().toLocaleString()),notify(),render()}},$("acxAutoRates").onchange=function(){write("acxCurrencyAutoUpdate",this.checked)},$("acxRateFrequency").onchange=function(){write("acxCurrencyFrequency",this.value)},p.querySelectorAll("[data-cur-save]").forEach(function(btn){btn.onclick=function(){var c=btn.getAttribute("data-cur-save"),input=p.querySelector('[data-cur-rate="'+c+'"]'),value=Number(input&&input.value);if(!(value>0&&isFinite(value)))return alert("Enter a rate greater than zero.");var current=rates();current[c]=value,persistRates(current),write("acxCurrencyLastUpdated",new Date().toLocaleString()),notify(),render()}}),$("acxUpdateRates").onclick=function(){updateRates()},$("acxAddCurrency").onclick=function(){addCurrency()},p.querySelectorAll("[data-cur-del]").forEach(function(btn){btn.onclick=function(){removeCurrency(btn.getAttribute("data-cur-del"))}}),!0}var SEL_IDS=["invoiceCurrency","orderCurrency","bulkInvoiceCurrency","quoteCurrency","creditNoteCurrency","recurringInvoiceCurrency","billCurrency","rbCurrency","bulkBillCurrency","purchaseOrderCurrency","debitCurrency","customerCurrency","supplierCurrency"];function ensureOptions(){extras().forEach(function(x){SEL_IDS.forEach(function(id){var s=$(id);if(s&&s.tagName==="SELECT"&&!Array.prototype.some.call(s.options,function(o){return o.value===x.code})){var o=document.createElement("option");o.value=x.code,o.textContent=x.code+" ("+(x.name||x.code)+")",s.appendChild(o)}})})}function addCurrency(codeArg,nameArg,rateArg){var code=String(codeArg!==void 0?codeArg:($("acxNewCurCode")||{}).value||"").trim().toUpperCase(),name=String(nameArg!==void 0?nameArg:($("acxNewCurName")||{}).value||"").trim(),rateIn=Number(rateArg!==void 0?rateArg:($("acxNewCurRate")||{}).value);function say(m){var st=$("acxAddCurStatus");st&&(st.textContent=m)}if(!/^[A-Z]{3}$/.test(code))return say("Enter a 3-letter currency code, e.g. UGX."),Promise.resolve(!1);if(code==="KES"||code===base()||allowedCodes().indexOf(code)>-1)return say(code+" is already set up."),Promise.resolve(!1);function finish(rate,src){var list=extras();list.push({code:code,name:name||NAMES[code]||code+" Currency"}),write("acxExtraCurrencies",list);var cur=rates();cur[code]=rate,persistRates(cur),write("acxCurrencyLastUpdated",new Date().toLocaleString()),ensureOptions(),notify(),activeTab()&&render(),say(code+" added ("+src+")."),$("acxAddCurStatus")&&($("acxAddCurStatus").textContent=code+" added ("+src+")."); return!0}if(rateIn>0&&isFinite(rateIn))return Promise.resolve(finish(rateIn,"manual rate"));say("Checking "+code+"…");return fetchRates(base()).then(function(live){var v=live[code];if(!(v>0&&isFinite(v)))throw new Error(code+" was not found in the live rate service. Enter a rate manually.");return finish(1/v,"live rate")}).catch(function(err){return say(err&&err.message||"Could not reach the rate service. Enter a rate manually."),!1})}function removeCurrency(code){if(!confirm("Remove "+code+"? Documents already saved in "+code+" keep their rate."))return;write("acxExtraCurrencies",extras().filter(function(i){return i.code!==code}));var cur=rates();delete cur[code],persistRates(cur),notify(),render()}function notify(){try{window.dispatchEvent(new Event("acx-currency-rates-updated"))}catch{}["renderCurrencyAdjustments","renderProfitLoss","renderBalanceSheet","renderBankTable","loadDashboardBanks","renderDashboard"].forEach(function(name){try{typeof window[name]=="function"&&window[name]()}catch{}});try{window.__companySyncKick&&window.__companySyncKick()}catch{}}function fetchRates(b){function norm(d){var o={};Object.keys(d).forEach(function(k){o[k.toUpperCase()]=Number(d[k])});return o}return fetch("https://open.er-api.com/v6/latest/"+encodeURIComponent(b),{cache:"no-store"}).then(function(res){if(!res.ok)throw new Error("Rate service returned "+res.status);return res.json()}).then(function(d){if(!d||d.result!=="success"||!d.rates)throw new Error("no usable rates");return norm(d.rates)}).catch(function(){return fetch("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/"+b.toLowerCase()+".json",{cache:"no-store"}).then(function(res){if(!res.ok)throw new Error("Backup rate service returned "+res.status);return res.json()}).then(function(d){var m=d&&d[b.toLowerCase()];if(!m)throw new Error("The rate services returned no usable rates.");return norm(m)})})}function updateRates(silent){var status=$("acxRateStatus"),btn=$("acxUpdateRates"),b=base();if(silent!==!0){status&&(status.textContent="Fetching latest rates…"),btn&&(btn.disabled=!0)}return fetchRates(b).then(function(live){var current=rates(),count=0;allowedCodes().forEach(function(c){var v=live[c];v>0&&isFinite(v)&&(current[c]=1/v,count++)});if(!count)throw new Error("No matching currencies were returned.");current[b]=1,persistRates(current),write("acxCurrencyLastUpdated",new Date().toLocaleString()),write("acxCurrencyLastFetched",Date.now()),notify(),activeTab()&&render();var s=$("acxRateStatus");s&&(s.textContent="Rates updated successfully · "+count+" currencies")}).catch(function(err){var s=$("acxRateStatus");s&&(s.textContent="Could not update rates: "+(err.message||"Check your connection"));var b2=$("acxUpdateRates");b2&&(b2.disabled=!1)})}var autoBusy=!1;function autoCheck(){if(autoBusy||navigator.onLine===!1||typeof fetch!="function")return;if(read("acxCurrencyAutoUpdate",!0)===!1)return;var r=rates(),missing=allowedCodes().some(function(c){return!(r[c]>0)}),last=Number(read("acxCurrencyLastFetched",0))||0,gap=FREQ_MS[read("acxCurrencyFrequency","Daily")]||FREQ_MS.Daily;if(!missing&&last&&Date.now()-last<gap)return;autoBusy=!0,updateRates(!0).then(function(){autoBusy=!1},function(){autoBusy=!1})}function limitOptions(){try{window.__CURRENCY_OPTIONS__=[base()].concat(allowedCodes())}catch{}}function activeTab(){return!!(panel()&&!panel().classList.contains("hidden")&&getComputedStyle(panel()).display!=="none")}function hookNavigation(){if(typeof window.showTab=="function"&&!window.showTab.__acxCurrencyHook){var original=window.showTab,wrapped=function(tab){var result=original.apply(this,arguments);return tab==="currenciesTab"&&setTimeout(render,0),result};wrapped.__acxCurrencyHook=!0,window.showTab=wrapped}}var lastCompany=null;function boot(){hookNavigation();try{ensureOptions()}catch{}var cid=companyId();lastCompany!==cid?(lastCompany=cid,limitOptions(),autoCheck(),activeTab()&&render()):activeTab()&&!$("acxBaseCurrency")&&render()}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",function(){boot(),setInterval(boot,700),setInterval(autoCheck,36e5)}):(boot(),setInterval(boot,700),setInterval(autoCheck,36e5)),window.acxUpdateCurrencyRates=function(){return updateRates()},window.acxRenderCurrencySettings=render,window.acxAddCurrency=addCurrency,window.acxRemoveCurrency=removeCurrency,window.acxGetRates=function(){return rates()},window.acxBaseCurrency=function(){return base()},window.acxIsConfigured=function(code){code=String(code||"").toUpperCase();return code===base()||allowedCodes().indexOf(code)>-1},window.acxSetRate=function(code,value){code=String(code||"").toUpperCase();value=Number(value);if(!/^[A-Z]{3}$/.test(code)||code===base()||!(value>0&&isFinite(value)))return Promise.resolve(!1);if(allowedCodes().indexOf(code)>-1){var cur=rates();cur[code]=value,persistRates(cur),write("acxCurrencyLastUpdated",new Date().toLocaleString()),notify(),activeTab()&&render();return Promise.resolve(!0)}return addCurrency(code,"",value)}})();
}catch(e){console.error("[acacia-currency-all:acacia-currency-settings]",e)}

/* ===== acacia-bill-currency.js ===== */
try{
/* Acacia Books - Bills multi-currency, matching Invoices.
   - Bill form: exchange-rate field only shows for a non-base currency, labelled "1 USD = ? KES" (like the invoice form).
   - Bills list: Total / VAT / Paid / Balance shown in the bill's own currency, base equivalent on hover (like the invoice list).
   - Bill preview: lines, subtotal, VAT and total in the bill's currency, with the base-currency equivalent underneath.
   Stored bill data is NOT changed (total stays in base currency, currency + currencyRate already saved), so AP, journals,
   supplier balances and reports keep working exactly as before. */
(function () {
  "use strict";
  if (window.__acxBillCur) return;
  window.__acxBillCur = 1;

  var $ = function (id) { return document.getElementById(id); };
  var num = function (v) { var n = parseFloat(v); return isFinite(n) ? n : 0; };
  var up = function (v) { v = String(v || "").toUpperCase(); return v === "KSH" || v === "KSHS" ? "KES" : v; };
  function base() { try { return up(window.__getBaseCurrencyEarly ? window.__getBaseCurrencyEarly() : "KES") || "KES"; } catch (e) { return "KES"; } }
  function dp() { try { return window.__getDecimalPlaces ? window.__getDecimalPlaces() : 2; } catch (e) { return 2; } }
  function fm(v, c) {
    try { if (typeof window.formatMoneyIn === "function") return window.formatMoneyIn(v, c); } catch (e) { }
    return (c || "") + " " + Number(v).toFixed(dp());
  }
  function isForeign(b) { return b && up(b.currency) && up(b.currency) !== base() && num(b.currencyRate) > 0; }

  /* ---------- 1. bill form: show the rate only for a foreign currency ---------- */
  var lastCur = null;
  function syncRateField() {
    var cs = $("billCurrency"), rate = $("billCurrencyRate");
    if (!cs || !rate) return;
    var cur = up(cs.value), b = base(), box = rate.parentElement, lab = box && box.querySelector("label");
    var key = cur + "|" + b;
    if (key === lastCur && box.__acxSet && box.classList.contains("hidden") === (!cur || cur === b)) return;
    lastCur = key; box.__acxSet = 1;
    if (!cur || cur === b) {
      box.classList.add("hidden");
      rate.value = "1";
    } else {
      box.classList.remove("hidden");
      if (lab) {
        /* currency codes sit in their own <span> (as on the invoice form) so the app's text-conversion layer leaves "1 USD" alone */
        lab.innerHTML = 'Exchange Rate (1 <span class="acx-bill-fx-from"></span> = ? <span class="acx-bill-fx-to"></span>):';
        lab.querySelector(".acx-bill-fx-from").textContent = cur;
        lab.querySelector(".acx-bill-fx-to").textContent = b;
      }
      rate.placeholder = "Enter exchange rate";
    }
  }
  function wireForm() {
    var cs = $("billCurrency");
    if (!cs) return;
    if (!cs.__acxBillCur) { cs.__acxBillCur = 1; cs.addEventListener("change", function () { lastCur = null; syncRateField(); }); }
    syncRateField();
  }

  /* ---------- 2. bills list in the bill's currency ---------- */
  function foreignAmounts(b) {
    var r = num(b.currencyRate) > 0 ? num(b.currencyRate) : 1;
    var sub = num(b.subtotal), vat = num(b.vat), tot = sub + vat;
    if (!(tot > 0) && num(b.total) > 0) { tot = num(b.total) / r; if (!(vat > 0)) vat = 0; }
    var paid = num(b.paidAmount) / r;
    return { r: r, total: tot, vat: vat, paid: paid, bal: Math.max(tot - paid, 0) };
  }
  function setCell(td, v, cur, r) {
    if (!td) return;
    var t = fm(v, cur); if (td.textContent !== t) td.textContent = t;
    td.title = "≈ " + fm(v * r, base());
  }
  var listObs = null;
  function patchList() {
    var tb = $("supplierBillsList"); if (!tb) return;
    var view = window.__acxSupplierBillsView || [];
    if (listObs) listObs.disconnect();
    try {
      [].forEach.call(tb.querySelectorAll("tr"), function (tr) {
        var cb = tr.querySelector(".bill-checkbox"); if (!cb) return;
        var b = view[Number(cb.value)];
        if (!isForeign(b)) return;
        var a = foreignAmounts(b), cur = up(b.currency);
        setCell(tr.cells[6], a.total, cur, a.r);
        setCell(tr.cells[7], a.vat, cur, a.r);
        setCell(tr.cells[8], a.paid, cur, a.r);
        setCell(tr.cells[9], a.bal, cur, a.r);
      });
    } catch (e) { console.warn("[bill-currency] list", e); }
    if (listObs) listObs.observe(tb, { childList: true });
  }
  function wireList() {
    var tb = $("supplierBillsList"); if (!tb || tb.__acxBillCur) return;
    tb.__acxBillCur = 1;
    listObs = new MutationObserver(patchList);
    patchList();
  }

  /* ---------- 3. bill preview in the bill's currency ---------- */
  function swapPrefix(el, cur) {
    if (!el) return;
    var t = el.textContent;
    if (/^\s*KES\s/.test(t)) el.textContent = t.replace(/^(\s*)KES\s/, "$1" + cur + " ");
  }
  function patchPreview(idx) {
    var bills; try { bills = JSON.parse(localStorage.getItem("bills") || "[]"); } catch (e) { return; }
    var stale = $("acxBillPreviewEq"); if (stale) stale.remove();
    var b = bills[idx]; if (!isForeign(b)) return;
    var cur = up(b.currency), r = num(b.currencyRate), bs = base();
    [].forEach.call(document.querySelectorAll("#previewBillItems td"), function (td) { swapPrefix(td, cur); });
    ["previewBillSubtotal", "previewBillVAT", "previewBillTotal"].forEach(function (id) { swapPrefix($(id), cur); });
    var tot = $("previewBillTotal");
    if (tot) {
      var eqId = "acxBillPreviewEq", eq = $(eqId), a = foreignAmounts(b);
      if (!eq) { eq = document.createElement("div"); eq.id = eqId; eq.style.cssText = "font-size:12px;color:#1d4ed8;font-weight:600;margin-top:4px"; tot.parentNode.insertBefore(eq, tot.nextSibling); }
      eq.textContent = "≈ " + fm(a.total * r, bs) + "  ·  rate 1 " + cur + " = " + r + " " + bs;
    }
  }
  function wrapPreview() {
    if (typeof window.previewBill !== "function" || window.previewBill.__acxBillCur) return;
    var orig = window.previewBill;
    var w = function (idx) {
      var res = orig.apply(this, arguments);
      try { patchPreview(idx); } catch (e) { console.warn("[bill-currency] preview", e); }
      return res;
    };
    w.__acxBillCur = 1;
    window.previewBill = w;
  }

  /* ====================================================================================================
     Recurring Invoices + Recurring Bills: multi-currency that works like the Invoice form.
     - Currency list = the full list the Invoice form offers (a customer / supplier in e.g. JPY now gets picked up).
     - Exchange-rate box only for a non-base currency, labelled "1 USD = ? KES", filled from Configuration > Currencies
       whenever the currency changes (it no longer sits at a bare "1", which made every generated invoice / bill 1:1).
     - Saving a foreign-currency template without a usable rate is blocked instead of silently saving 1.
     - Lists: amount in the template's currency, base equivalent on hover. Preview: lines, subtotal, VAT and total in the
       template's currency with the base equivalent underneath.
     Stored data is unchanged (currency + exchangeRate / currencyRate were already saved, generators already use them). */
  var RFORMS = [
    { k: "ri", cur: "recurringInvoiceCurrency", rate: "recurringInvoiceRate" },
    { k: "rb", cur: "rbCurrency", rate: "rbRate" }
  ];
  function cfgRate(cur) {
    cur = up(cur); var b = base();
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
  function fireEv(el, t) { try { el.dispatchEvent(new Event(t, { bubbles: true })); } catch (e) { } }
  function lsList(k) { try { var l = JSON.parse(localStorage.getItem(k) || "[]"); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function ensureOptions(cs) {
    var src = $("invoiceCurrency");
    if (!src || src === cs || cs.__acxFull) return;
    var cur = cs.value, have = {};
    [].forEach.call(cs.options, function (o) { have[up(o.value)] = o; });
    [].forEach.call(src.options, function (o) {
      var c = up(o.value); if (!c) return;
      if (have[c]) { if (have[c].textContent === c) have[c].textContent = o.textContent; return; }
      var n = document.createElement("option"); n.value = o.value; n.textContent = o.textContent; cs.appendChild(n);
    });
    cs.__acxFull = 1;
    if (cur) cs.value = cur;
  }
  function labelFor(f, r) {
    var id = "acxFxLbl_" + f.k, l = $(id);
    if (!l) {
      l = document.createElement("span"); l.id = id;
      l.style.cssText = "font-size:12px;font-weight:600;color:#1e3a8a;white-space:nowrap";
      r.parentNode.insertBefore(l, r);
    }
    return l;
  }
  /* force = the currency was just changed by the user (or by a customer / supplier pick): take the Configuration rate */
  function syncRecur(f, force) {
    var cs = $(f.cur), r = $(f.rate);
    if (!cs || !r) return;
    ensureOptions(cs);
    var cur = up(cs.value), b = base(), lab = labelFor(f, r);
    if (!cur || cur === b) {
      if (r.style.display !== "none") r.style.display = "none";
      if (lab.style.display !== "none") lab.style.display = "none";
      if (r.value !== "1") r.value = "1";
      delete r.dataset.acxFor; delete r.dataset.acxUser;
      return;
    }
    if (r.style.display === "none") r.style.display = "";
    if (lab.style.display === "none") lab.style.display = "";
    var key = cur + "|" + b;
    if (lab.dataset.k !== key) {
      lab.dataset.k = key;
      lab.innerHTML = '1 <span class="acx-fx-from"></span> = ? <span class="acx-fx-to"></span>';
      lab.querySelector(".acx-fx-from").textContent = cur;
      lab.querySelector(".acx-fx-to").textContent = b;
      r.placeholder = "Enter exchange rate";
      r.title = "1 " + cur + " = ? " + b + " (filled from Configuration > Currencies; you can change it for this template)";
    }
    var v = num(r.value), stale = !(v > 0) || (v === 1 && !r.dataset.acxFor && r.dataset.acxUser !== "1");
    if (force || stale) {
      var nr = cfgRate(cur);
      if (nr > 0) { if (num(r.value) !== nr) { r.value = String(nr); fireEv(r, "input"); } }
      else if (force && r.value !== "") r.value = "";   /* no Configuration rate: never keep the previous currency's rate */
      if (force) delete r.dataset.acxUser;
    }
    r.dataset.acxFor = cur;
  }
  function syncAllRecur(force) { RFORMS.forEach(function (f) { try { syncRecur(f, force); } catch (e) { console.warn("[recurring-currency] form", e); } }); }

  /* user-driven changes: a changed currency takes the Configuration rate; a typed rate is the user's own */
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t || !t.id) return;
    RFORMS.forEach(function (f) { if (t.id === f.cur) { var r = $(f.rate); if (r) delete r.dataset.acxUser; syncRecur(f, true); } });
  }, true);
  document.addEventListener("input", function (e) {
    var t = e.target; if (!t || !t.id || !e.isTrusted) return;
    RFORMS.forEach(function (f) { if (t.id === f.rate) t.dataset.acxUser = "1"; });
  }, true);

  /* block saving a foreign template that has no usable rate */
  function guardSave(fname, f) {
    var orig = window[fname];
    if (typeof orig !== "function" || orig.__acxRecurCur) return;
    var w = function () {
      try {
        syncRecur(f, false);
        var cs = $(f.cur), r = $(f.rate), cur = cs ? up(cs.value) : "";
        if (cur && cur !== base() && !(r && num(r.value) > 0)) {
          alert("Enter the exchange rate (1 " + cur + " = ? " + base() + "), or set " + cur + " in Configuration > Currencies.");
          return;
        }
      } catch (e) { console.warn("[recurring-currency] save guard", e); }
      return orig.apply(this, arguments);
    };
    w.__acxRecurCur = 1;
    window[fname] = w;
  }

  /* ---- lists: base equivalent on hover (amounts already show in the template's own currency) ---- */
  function watchBody(id, fn) {
    var tb = $(id); if (!tb || tb.__acxRecurW) return; tb.__acxRecurW = 1;
    var obs = new MutationObserver(run);
    function run() { obs.disconnect(); try { fn(tb); } catch (e) { console.warn("[recurring-currency] list", e); } obs.observe(tb, { childList: true }); }
    run();
  }
  function tipCell(td, amount, cur, r) {
    if (!td) return;
    var t = "≈ " + fm(amount * r, base());
    if (td.title !== t) td.title = t;
  }
  function riList(tb) {
    var list = lsList("recurringInvoices");
    [].forEach.call(tb.querySelectorAll("tr"), function (tr) {
      var cb = tr.querySelector(".recurringCheck"); if (!cb) return;
      var d = list[Number(cb.getAttribute("data-index"))]; if (!d) return;
      var cur = up(d.currency); if (!cur || cur === base()) return;
      var r = num(d.exchangeRate) > 0 ? num(d.exchangeRate) : cfgRate(cur);
      if (r > 0) tipCell(tr.cells[6], num(d.total), cur, r);
    });
  }
  function rbList(tb) {
    var list = lsList("recurringBills");
    [].forEach.call(tb.querySelectorAll("tr"), function (tr) {
      if (tr.cells.length < 8 || !tr.cells[1]) return;
      var no = tr.cells[1].textContent.trim();
      var d = list.filter(function (x) { return x && String(x.number) === no; })[0]; if (!d) return;
      var cur = up(d.currency); if (!cur || cur === base()) return;
      var r = num(d.currencyRate) > 0 ? num(d.currencyRate) : cfgRate(cur);
      if (r > 0) tipCell(tr.cells[6], num(d.total), cur, r);
    });
  }

  /* ---- previews ---- */
  function eqLine(host, id, amount, cur, r) {
    var eq = $(id);
    if (!eq) { eq = document.createElement("div"); eq.id = id; eq.style.cssText = "font-size:12px;color:#1d4ed8;font-weight:600;margin-top:4px"; host.parentNode.insertBefore(eq, host.nextSibling); }
    eq.textContent = "≈ " + fm(amount * r, base()) + "  ·  rate 1 " + cur + " = " + r + " " + base();
  }
  function patchRiPreview(id) {
    var stale = $("acxRiPreviewEq"); if (stale) stale.remove();
    var n = lsList("recurringInvoices").filter(function (x) { return x && String(x.id) === String(id); })[0]; if (!n) return;
    var cur = up(n.currency), b = base(); if (!cur || cur === b) return;
    var r = num(n.exchangeRate) > 0 ? num(n.exchangeRate) : cfgRate(cur); if (!(r > 0)) return;
    var tb = $("previewRecurringInvoiceItems");
    if (tb) [].forEach.call(tb.querySelectorAll("tr"), function (tr, i) {
      var it = (n.items || [])[i]; if (!it || tr.cells.length < 6) return;
      tr.cells[3].textContent = fm(num(it.price), cur);
      tr.cells[4].textContent = fm(num(it.vat), cur);
      tr.cells[5].textContent = fm(num(it.total), cur);
    });
    var set = function (eid, v) { var el = $(eid); if (el) el.textContent = fm(v, cur); };
    set("previewRecurringInvoiceSubtotal", num(n.subtotal)); set("previewRecurringInvoiceVAT", num(n.vat));
    set("previewRecurringInvoiceTotal", num(n.total));
    set("previewRecurringInvoiceBalance", Math.max(num(n.total) - num(n.paid || n.amountPaid) / r, 0));
    var tot = $("previewRecurringInvoiceTotal"); if (tot) eqLine(tot, "acxRiPreviewEq", num(n.total), cur, r);
  }
  function patchRbPreview(id) {
    var stale = $("acxRbPreviewEq"); if (stale) stale.remove();
    var d = lsList("recurringBills").filter(function (x) { return x && String(x.id) === String(id); })[0]; if (!d) return;
    var cur = up(d.currency), b = base(); if (!cur || cur === b) return;
    var r = num(d.currencyRate) > 0 ? num(d.currencyRate) : cfgRate(cur); if (!(r > 0)) return;
    var area = $("rbPrintArea"); if (!area) return;
    var eq = document.createElement("div"); eq.id = "acxRbPreviewEq";
    eq.style.cssText = "font-size:12px;color:#1d4ed8;font-weight:600;margin-top:8px;text-align:right";
    eq.textContent = "Total per bill ≈ " + fm(num(d.total) * r, b) + "  ·  rate 1 " + cur + " = " + r + " " + b;
    area.appendChild(eq);
  }
  function wrapRecurPreview(name, patch) {
    var orig = window[name];
    if (typeof orig !== "function" || orig.__acxRecurCur) return;
    var w = function (id) {
      var res = orig.apply(this, arguments);
      try { patch(id); } catch (e) { console.warn("[recurring-currency] preview", e); }
      return res;
    };
    w.__acxRecurCur = 1;
    window[name] = w;
  }
  /* ---- item tables + summary inside the forms: amounts in the form's currency (as the invoice item table does) ---- */
  function formCur(f) { var cs = $(f.cur); return (cs && up(cs.value)) || base(); }
  function setTxt(td, txt) { if (td && td.textContent !== txt) td.textContent = txt; }
  function riItems(tb) {
    var cur = formCur(RFORMS[0]), arr = [];
    try { if (typeof recurringInvoiceItems !== "undefined" && Array.isArray(recurringInvoiceItems)) arr = recurringInvoiceItems; } catch (e) { }
    [].forEach.call(tb.rows, function (tr, i) {
      var it = arr[i]; if (!it || tr.cells.length < 5) return;
      var vatTxt = fm(num(it.vat), cur), rt = String(it.tax == null ? "" : it.tax).trim();
      setTxt(tr.cells[2], fm(num(it.price), cur));
      setTxt(tr.cells[3], vatTxt + (/^\d+(\.\d+)?$/.test(rt) ? " (" + rt + "%)" : rt ? " (" + rt + ")" : ""));
      setTxt(tr.cells[4], fm(num(it.total), cur));
    });
  }
  function rbItems(tb) {
    var cur = formCur(RFORMS[1]);
    [].forEach.call(tb.rows, function (tr) {
      if (tr.cells.length < 6) return;
      [3, 4, 5].forEach(function (c) {
        var td = tr.cells[c];
        if (td.dataset.acxN === void 0) { var n = parseFloat(String(td.textContent).replace(/[^0-9.\-]/g, "")); if (!isFinite(n)) return; td.dataset.acxN = String(n); }
        setTxt(td, fm(num(td.dataset.acxN), cur));
      });
    });
  }
  function rbSummary(box) {
    var cur = formCur(RFORMS[1]), b = base(), r = num(($("rbRate") || {}).value);
    [].forEach.call(box.children, function (row) {
      var s = row.querySelectorAll("span");
      if (s.length < 2 || String(s[0].textContent).trim() !== "Base currency") return;
      var tot = (box.querySelector("div:nth-child(3) b") || {}).textContent;
      var n = parseFloat(String(tot || "").replace(/[^0-9.\-]/g, ""));
      if (cur === b || !(r > 0) || !isFinite(n)) return;
      s[0].textContent = "Base currency (" + b + ")";
      setTxt(s[1], fm(n * r, b));
    });
  }
  function refreshItemTables() {
    var a = $("recurringInvoiceItemTableBody"), c = $("rbItemTableBody"), d = $("rbSummary");
    try { if (a) riItems(a); if (c) rbItems(c); if (d) rbSummary(d); } catch (e) { console.warn("[recurring-currency] items", e); }
  }
  document.addEventListener("change", function (e) { var id = e.target && e.target.id; if (id === "recurringInvoiceCurrency" || id === "rbCurrency") setTimeout(refreshItemTables, 30); }, true);
  document.addEventListener("input", function (e) { var id = e.target && e.target.id; if (id === "rbRate" || id === "recurringInvoiceRate") setTimeout(refreshItemTables, 30); }, true);

  function wireRecurring() {
    syncAllRecur(false);
    watchBody("recurringInvoiceItemTableBody", riItems);
    watchBody("rbItemTableBody", rbItems);
    watchBody("rbSummary", rbSummary);
    refreshItemTables();
    guardSave("saveRecurringInvoice", RFORMS[0]);
    guardSave("rbSave", RFORMS[1]);
    watchBody("recurringInvoiceTable", riList);
    watchBody("rbTable", rbList);
    wrapRecurPreview("previewRecurring", patchRiPreview);
    wrapRecurPreview("rbPreview", patchRbPreview);
  }

  function boot() { wireForm(); wireList(); wrapPreview(); try { wireRecurring(); } catch (e) { console.warn("[recurring-currency]", e); } }
  /* The app blocks/throttles setTimeout & setInterval while it loads, so start from DOM events and a mutation observer instead of timers. */
  var queued = false;
  function schedule() {
    if (queued) return; queued = true;
    var run = function () { queued = false; try { boot(); } catch (e) { console.warn("[bill-currency]", e); } };
    if (window.requestAnimationFrame) window.requestAnimationFrame(run); else Promise.resolve().then(run);
  }
  function start() {
    boot();
    try { new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) { }
    /* edit/clone set the currency in code without firing change, so also re-check after clicks and changes */
    ["click", "change", "input"].forEach(function (t) { document.addEventListener(t, schedule, true); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.addEventListener("load", schedule);
  window.acxBillCurrency = { refresh: function () { lastCur = null; boot(); patchList(); } };
})();
}catch(e){console.error("[acacia-currency-all:acacia-bill-currency]",e)}

/* ===== acacia-order-currency.js ===== */
try{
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
}catch(e){console.error("[acacia-currency-all:acacia-order-currency]",e)}

/* ===== acacia-quote-currency.js ===== */
try{
/* Acacia Books - Quotes multi-currency, matching Invoices.
   - Quote form: the customer's currency is picked automatically, the exchange-rate box ("1 USD = ? KES") shows only for a
     non-base currency and is filled from Configuration > Currencies. Editing a saved quote restores its own currency and rate.
   - Quotes list: Total / VAT shown in the quote's own currency, base equivalent on hover (like the invoice list).
   - Quote preview / print / download: lines, subtotal, VAT and total in the quote's currency, base equivalent in brackets.
   - Customer Quotes report: Price / Total shown in each quote's own currency.
   Stored quote data is NOT reshaped: total/vat stay in the quote currency, with currency + exchangeRate saved on the quote
   (saved by merges.js from the same #quoteCurrency / #quoteExchangeRate fields). A quote with no currency is a base-currency quote.
   Quotes do not post to the ledger, so no accounting or report totals change. */
(function () {
  "use strict";
  if (window.__acxQuoteCur) return;
  window.__acxQuoteCur = 1;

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
  function quotes() { try { var l = JSON.parse(localStorage.getItem("quotes") || "[]"); return Array.isArray(l) ? l : []; } catch (e) { return []; } }

  /* 1 unit of cur = ? base, from Configuration > Currencies (same source the Invoice and Order forms use) */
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
  /* the quote's own currency and the rate it was saved with (no currency saved = base-currency quote) */
  function docCur(q) { return up(q && q.currency) || base(); }
  function docRate(q, cur) {
    if (cur === base()) return 1;
    var r = num(q && q.exchangeRate);
    return r > 0 ? r : (cfgRate(cur) || 1);
  }
  function docTotal(q) {
    if (q && q.total !== undefined && q.total !== null && q.total !== "" && isFinite(q.total)) return Number(q.total);
    return (Array.isArray(q && q.items) ? q.items : []).reduce(function (s, i) { return s + num(i.subtotal) + num(i.vat); }, 0);
  }

  /* ---------- 1. quote form ---------- */
  function syncRate(force) {
    var cs = $("quoteCurrency"), r = $("quoteExchangeRate"), box = $("quoteExchangeRateContainer");
    if (!cs || !r || !box) return;
    var cur = up(cs.value), b = base(), to = $("quoteBaseCurrencyLabel"), from = $("quoteSelectedCurrencyLabel");
    if (to && to.textContent !== b) to.textContent = b;
    if (!cur || cur === b) {
      box.classList.add("hidden");
      if (r.value !== "") r.value = "";
      delete r.dataset.acxFor; delete r.dataset.fxFor;
      return;
    }
    box.classList.remove("hidden");
    if (from && from.textContent !== cur) from.textContent = cur;
    if (force || !(num(r.value) > 0) || r.dataset.acxFor !== cur) {
      var nr = cfgRate(cur);
      if (nr > 0) { r.value = String(nr); fire(r, "input"); }
    }
    r.dataset.acxFor = cur; r.dataset.fxFor = cur;
  }
  function applyCustomer() {
    var cu = $("quoteCustomer"), cs = $("quoteCurrency");
    if (!cu || !cs) return;
    cs.disabled = false;
    if (!cu.value) { cs.title = ""; return; }
    var c = customerCurrency(cu.value);
    if (c && [].some.call(cs.options, function (o) { return up(o.value) === c; })) {
      var opt = [].filter.call(cs.options, function (o) { return up(o.value) === c; })[0];
      cs.value = opt.value;
      cs.title = "Defaults to " + cu.value + "'s currency (" + c + "). You can change it for this quote.";
      syncRate(true);
      fire(cs, "change");
    } else { cs.title = ""; }
  }
  /* editing a saved quote: put back ITS currency and rate (the app's own edit code does not know them) */
  function restoreForm(q) {
    var cs = $("quoteCurrency"), r = $("quoteExchangeRate");
    if (!cs || !q) return;
    var cur = docCur(q);
    if (![].some.call(cs.options, function (o) { return up(o.value) === cur; })) {
      var op = document.createElement("option"); op.value = cur; op.textContent = cur; cs.appendChild(op);
    }
    cs.value = [].filter.call(cs.options, function (o) { return up(o.value) === cur; })[0].value;
    if (r) {
      if (cur === base()) { r.value = ""; }
      else { r.value = String(docRate(q, cur)); r.dataset.acxFor = cur; r.dataset.fxFor = cur; }
    }
    syncRate(false);
    /* line items were drawn before the currency was put back */
    try { if (typeof window.renderQuoteItems === "function") window.renderQuoteItems(); } catch (e) { }
  }
  var editWrapped = false;
  function wrapEdit() {
    if (editWrapped || typeof window.editQuote !== "function") return;
    editWrapped = true;
    var orig = window.editQuote;
    var w = function (i) {
      var res = orig.apply(this, arguments);
      try { restoreForm(quotes()[Number(i)]); } catch (e) { console.warn("[quote-currency] edit", e); }
      return res;
    };
    window.editQuote = w;
  }
  /* delegated listeners: work no matter when/how the form is built */
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t || !t.id) return;
    if (t.id === "quoteCustomer") applyCustomer();
    else if (t.id === "quoteCurrency") syncRate(true);
  }, true);

  /* ---------- 2. quotes list in the quote's currency ---------- */
  function setCell(td, v, cur, r, b) {
    if (!td) return;
    var t = fm(v, cur);
    if (td.textContent !== t) td.textContent = t;
    td.title = cur !== b ? "≈ " + fm(v * r, b) : "";
  }
  var listObs = null;
  function patchList() {
    var tb = $("quoteTable"); if (!tb) return;
    var view = window.__acxQuotesView || [], b = base();
    if (listObs) listObs.disconnect();
    try {
      [].forEach.call(tb.querySelectorAll("tr"), function (tr) {
        var cb = tr.querySelector(".quoteCheck"); if (!cb) return;
        var q = view[Number(cb.getAttribute("data-index"))]; if (!q) return;
        var cur = docCur(q), r = docRate(q, cur);
        setCell(tr.cells[5], docTotal(q), cur, r, b);
        setCell(tr.cells[6], num(q.vat), cur, r, b);
      });
    } catch (e) { console.warn("[quote-currency] list", e); }
    if (listObs) listObs.observe(tb, { childList: true });
  }
  function wireList() {
    var tb = $("quoteTable"); if (!tb || tb.__acxQuoteCur) return;
    tb.__acxQuoteCur = 1;
    listObs = new MutationObserver(patchList);
    patchList();
  }

  /* ---------- 3. customer quotes report ---------- */
  function patchReport() {
    var tb = $("customerQuotesBody"); if (!tb) return;
    var byNo = {}, b = base();
    quotes().forEach(function (q) { if (q && q.quoteNumber && !(q.quoteNumber in byNo)) byNo[q.quoteNumber] = q; });
    [].forEach.call(tb.querySelectorAll("tr"), function (tr) {
      if (tr.cells.length < 6) return;
      var q = byNo[String(tr.cells[0].textContent).trim()]; if (!q) return;
      var cur = docCur(q), r = docRate(q, cur), items = Array.isArray(q.items) ? q.items : [];
      var price = items.reduce(function (s, i) { return s + num(i.price); }, 0);
      setCell(tr.cells[4], price, cur, r, b);
      setCell(tr.cells[5], items.reduce(function (s, i) { return s + num(i.subtotal) + num(i.vat); }, 0), cur, r, b);
    });
  }
  function wireReport() {
    var tb = $("customerQuotesBody"); if (!tb || tb.__acxQuoteCur) return;
    tb.__acxQuoteCur = 1;
    new MutationObserver(patchReport).observe(tb, { childList: true });
    patchReport();
  }

  /* ---------- 4. quote preview / print / download ---------- */
  function patchPreview(idx) {
    var q = quotes()[idx]; if (!q) return;
    var b = base(), cur = docCur(q), foreign = cur !== b, r = docRate(q, cur);
    var withBase = function (v) { return fm(v, cur) + (foreign ? " (" + fm(v * r, b) + ")" : ""); };
    var items = Array.isArray(q.items) ? q.items : [], rows = document.querySelectorAll("#previewQuoteItems tr"), sub = 0, vat = 0;
    items.forEach(function (it, i) {
      var qty = num(it.qty), price = num(it.price), v = num(it.vat);
      sub += qty * price; vat += v;
      var tr = rows[i], n = tr ? tr.cells.length : 0;
      if (n >= 3) { tr.cells[n - 3].textContent = fm(price, cur); tr.cells[n - 2].textContent = fm(v, cur); tr.cells[n - 1].textContent = fm(qty * price + v, cur); }
    });
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set("previewQuoteSubtotal", withBase(sub));
    set("previewQuoteVAT", withBase(vat));
    set("previewQuoteTotal", withBase(sub + vat));
    set("previewQuotePaymentMade", fm(0, cur));
    set("previewQuoteBalance", fm(0, cur));
    /* the QR code was drawn with the base-currency total */
    try {
      var cv = $("quoteQRCode"), org = JSON.parse(localStorage.getItem("orgInfo") || "{}");
      if (window.QRCode && cv) window.QRCode.toCanvas(cv, "Quote: " + q.quoteNumber + "\nTotal: " + fm(sub + vat, cur) + "\nCompany: " + (org.name || "My Company Ltd"), { width: 120 });
    } catch (e) { }
  }
  function wrapPreview() {
    if (typeof window.previewQuote !== "function" || window.previewQuote.__acxQuoteCur) return;
    var orig = window.previewQuote;
    var w = function (idx) {
      var res = orig.apply(this, arguments);
      try { patchPreview(idx); } catch (e) { console.warn("[quote-currency] preview", e); }
      return res;
    };
    w.__acxQuoteCur = 1;
    window.previewQuote = w;
  }

  function boot() { syncRate(false); wrapEdit(); wrapPreview(); wireList(); wireReport(); }
  /* The app throttles timers while it loads, so start from DOM events and a mutation observer instead. */
  var queued = false;
  function schedule() {
    if (queued) return; queued = true;
    var run = function () { queued = false; try { boot(); } catch (e) { console.warn("[quote-currency]", e); } };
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
  window.acxQuoteCurrency = { applyCustomer: applyCustomer, syncRate: syncRate, refresh: function () { patchList(); patchReport(); } };
})();
}catch(e){console.error("[acacia-currency-all:acacia-quote-currency]",e)}

/* ===== acacia-credit-currency.js ===== */
try{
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
}catch(e){console.error("[acacia-currency-all:acacia-credit-currency]",e)}

/* ===== acacia-po-currency.js ===== */
try{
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
}catch(e){console.error("[acacia-currency-all:acacia-po-currency]",e)}

try{
/* ============================================================
   acacia-bank-rate: Funds > New bank account
   Picking the account currency auto-fills the exchange rate from
   Configuration > Currencies (the single source of truth).
   ============================================================ */
(function(){
  "use strict";
  if(window.__acxBankRate)return;
  window.__acxBankRate=true;

  function $(id){return document.getElementById(id)}
  function base(){try{return window.acxBaseCurrency?window.acxBaseCurrency():"KES"}catch(e){return"KES"}}
  function rates(){
    try{return window.acxGetRates?window.acxGetRates():(JSON.parse(localStorage.getItem("exchangeRates")||"{}")||{})}
    catch(e){return{}}
  }
  function configured(code){var r=Number(rates()[code]);return r>0&&isFinite(r)?r:0}
  function fmt(n){return String(Number(Number(n).toFixed(6)))}
  function curVal(){var s=$("bankCurrency");return s?String(s.value||"").toUpperCase():""}

  /* app-2.js keeps its own in-memory copy of the rates and convertToKES()
     prefers it over localStorage, so keep that copy in step with Configuration. */
  function syncMemory(){
    try{
      var mem=(0,eval)("typeof exchangeRates!=='undefined'?exchangeRates:null");
      if(mem&&typeof mem==="object"){
        var r=rates();Object.keys(r).forEach(function(k){mem[k]=r[k]});
      }
    }catch(e){}
  }

  /* Configured currencies first, everything else under its own group */
  function groupOptions(){
    var s=$("bankCurrency");if(!s)return;
    var b=base(),r=rates(),have=Object.keys(r),keep=s.value;
    var all=[].slice.call(s.querySelectorAll("option"));
    have.forEach(function(c){
      if(!all.some(function(o){return o.value===c})){
        var o=document.createElement("option");o.value=c;o.textContent=c;all.push(o);
      }
    });
    var ok=all.filter(function(o){return o.value===b||have.indexOf(o.value)>-1});
    var rest=all.filter(function(o){return ok.indexOf(o)<0});
    ok.sort(function(x,y){return x.value===b?-1:y.value===b?1:0});
    s.innerHTML="";
    var g1=document.createElement("optgroup");g1.label="Rate set in Configuration";
    ok.forEach(function(o){g1.appendChild(o)});s.appendChild(g1);
    if(rest.length){
      var g2=document.createElement("optgroup");g2.label="No rate yet (enter one below)";
      rest.forEach(function(o){g2.appendChild(o)});s.appendChild(g2);
    }
    if(keep)s.value=keep;
  }

  function parts(){
    var inp=$("rateValue");if(!inp)return null;
    var box=inp.closest("div.bg-white")||inp.parentNode;
    var btn=[].slice.call(box.querySelectorAll("button")).filter(function(x){
      return /saveRates/.test(x.getAttribute("onclick")||"")
    })[0];
    return{inp:inp,sel:$("rateCurrency"),box:box,title:box.querySelector("h3"),btn:btn};
  }

  function ensureUI(){
    var p=parts();if(!p||!p.sel)return null;
    if(!p.inp.__acx){
      p.inp.__acx=true;
      p.inp.setAttribute("step","any");
      p.inp.addEventListener("input",function(){p.inp.dataset.edited="1"});
      var hint=document.createElement("p");
      hint.id="acxBankRateHint";hint.className="text-sm text-gray-500 mb-3";
      var row=p.inp.parentNode;row.parentNode.insertBefore(hint,row.nextSibling);
      p.sel.disabled=true;p.sel.title="Follows the Currency chosen above";
      if(p.btn)p.btn.textContent="Update rate in Configuration";
    }
    return p;
  }

  function sync(force){
    var p=ensureUI();if(!p)return;
    var code=curVal(),b=base(),hint=$("acxBankRateHint");
    if(p.title)p.title.textContent="Exchange Rate (Base: "+b+")";
    p.inp.placeholder="Rate to "+b;
    if(code&&p.sel.value!==code)p.sel.value=code;
    var changed=p.inp.dataset.code!==code;
    if(!code){
      p.inp.value="";p.inp.readOnly=true;if(p.btn)p.btn.disabled=true;
      if(hint)hint.textContent="Choose a currency to see its rate.";
    }else if(code===b){
      p.inp.value="1";p.inp.readOnly=true;if(p.btn)p.btn.disabled=true;
      if(hint)hint.textContent=code+" is your base currency, so the rate is always 1.";
    }else{
      var r=configured(code);
      p.inp.readOnly=false;if(p.btn)p.btn.disabled=false;
      if(r){
        if(force||changed||!p.inp.dataset.edited){p.inp.value=fmt(r);p.inp.dataset.edited=""}
        if(hint)hint.textContent="Auto-filled from Configuration > Currencies: 1 "+code+" = "+fmt(r)+" "+b+". Change it and press Update to change it there too.";
      }else{
        if(force||changed){p.inp.value="";p.inp.dataset.edited=""}
        if(hint)hint.textContent="No rate for "+code+" in Configuration > Currencies yet. Enter one: it is saved there when you add the account.";
      }
    }
    p.inp.dataset.code=code;
  }

  /* Save/Update rate button -> Configuration, not a private copy */
  function saveRates(){
    var code=curVal(),b=base(),p=parts(),v=p?parseFloat(p.inp.value):NaN;
    if(!code)return alert("Please select a currency.");
    if(code===b)return alert(code+" is the base currency; its rate is always 1.");
    if(!(v>0&&isFinite(v)))return alert("Please enter a valid rate.");
    if(!window.acxSetRate)return alert("Currency settings are still loading. Try again in a moment.");
    window.acxSetRate(code,v).then(function(ok){
      if(!ok)return alert("Could not save the rate for "+code+".");
      syncMemory();
      try{typeof renderBankChart==="function"&&renderBankChart();typeof updateBankSummary==="function"&&updateBankSummary()}catch(e){}
      p.inp.dataset.edited="";sync(true);
      alert("Exchange rate saved in Configuration: 1 "+code+" = "+fmt(v)+" "+b);
    });
  }

  function bankList(){try{return JSON.parse(localStorage.getItem("banks")||"[]")||[]}catch(e){return[]}}

  function wrapAddBank(){
    var orig=window.addBank;
    if(typeof orig!=="function"||orig.__acxRate)return;
    var wrapped=function(){
      var code=curVal(),b=base(),p=parts(),v=p?parseFloat(p.inp.value):NaN;
      var before=bankList().length;
      /* make sure the rate typed/auto-filled here exists in Configuration first,
         so the original "No exchange rate saved" prompt never fires */
      if(code&&code!==b&&v>0&&Math.abs(v-configured(code))>1e-9&&window.acxSetRate)window.acxSetRate(code,v);
      syncMemory();
      var res=orig.apply(this,arguments);
      try{
        var list=bankList();
        if(list.length>before){
          var rate=code===b?1:(configured(code)||(v>0?v:0));
          var nb=list[list.length-1];
          if(rate>0){
            nb.exchangeRate=rate;nb.rateBase=b;
            localStorage.setItem("banks",JSON.stringify(list));
            try{var mem=(0,eval)("banks");if(mem&&mem.length){mem[mem.length-1].exchangeRate=rate;mem[mem.length-1].rateBase=b}}catch(e){}
          }
        }
      }catch(e){}
      setTimeout(function(){var q=parts();if(q)q.inp.dataset.edited="";groupOptions();sync(true)},0);
      return res;
    };
    wrapped.__acxRate=true;window.addBank=wrapped;
  }

  function wire(){
    if(!$("bankCurrency")||!$("rateValue"))return false;
    if(window.saveRates!==saveRates)window.saveRates=saveRates;
    wrapAddBank();
    groupOptions();
    sync(false);
    return true;
  }

  document.addEventListener("change",function(e){
    if(e.target&&e.target.id==="bankCurrency"){var p=parts();if(p)p.inp.dataset.edited="";sync(true)}
  });
  window.addEventListener("acx-currency-rates-updated",function(){
    syncMemory();groupOptions();sync(false);
  });

  /* keep the form in step when it is opened / cancelled */
  function observe(){
    var f=$("bankFormSection");
    if(!f||f.__acxObs)return;f.__acxObs=true;
    new MutationObserver(function(){
      if(!f.classList.contains("hidden")){groupOptions();sync(true)}
    }).observe(f,{attributes:true,attributeFilter:["class"]});
  }

  function start(){
    var n=0;
    (function again(){
      var ok=wire();observe();
      if(!ok||++n<10)setTimeout(again,ok?1500:500);
    })();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
}catch(e){console.error("[acacia-currency-all:acacia-bank-rate]",e)}

/* ===== acacia-payment-bank-rate.js ===== */
try{
/* Acacia Books - Record Payment: when the selected bank is in a different currency, fill the exchange rate automatically.
   Covers Invoice, Bulk Invoice, Bill / Recurring Bill (generated bills), Bulk Bill and Recurring Invoice payment screens.
   Rate = how many base-currency units 1 unit of the BANK's currency is worth, taken from Configuration > Currencies rates.
   A rate the user types by hand is never overwritten. Foreign-currency bills keep their own bill-currency rate logic. */
(function(){
  "use strict";
  if(window.__acxPayBankRate)return;window.__acxPayBankRate=true;
  var $=function(id){return document.getElementById(id)};
  var num=function(v){var n=parseFloat(v);return isFinite(n)?n:0};
  var up=function(v){v=String(v==null?"":v).trim().toUpperCase();return v==="KSH"||v==="KSHS"?"KES":v};
  function base(){try{return up(window.__getBaseCurrencyEarly?window.__getBaseCurrencyEarly():"KES")||"KES"}catch(e){return"KES"}}
  function dp(){try{return window.__getDecimalPlaces?window.__getDecimalPlaces():2}catch(e){return 2}}
  function fm(v){return num(v).toLocaleString("en-US",{minimumFractionDigits:dp(),maximumFractionDigits:dp()})}
  function lsList(k){try{var l=JSON.parse(localStorage.getItem(k)||"[]");return Array.isArray(l)?l:[]}catch(e){return[]}}
  function cfgRate(cur){
    cur=up(cur);var b=base();
    if(!cur||cur===b)return 1;
    try{
      var er=JSON.parse(localStorage.getItem("exchangeRates")||"{}")||{};
      var a=Number(er[cur]),c=Number(er[b])||1;
      if(a>0)return Math.round(a/c*1e6)/1e6;
    }catch(e){}
    try{
      if(typeof window.acxKesPer==="function"){
        var k=Number(window.acxKesPer(cur)),kb=b==="KES"?1:Number(window.acxKesPer(b));
        if(k>0&&kb>0)return Math.round(k/kb*1e6)/1e6;
      }
    }catch(e){}
    return 0;
  }
  function rStr(r){return String(Math.round(r*1e6)/1e6)}

  /* ---------- invoice foreign-currency maths (mirrors the bill logic) ----------
     Invoice booked at c (base per 1 invoice-currency unit), received at h. foreign owed = applied / c; received base = foreign * h.
     Bank credit = received base / the bank currency's rate (the invoice currency's own rate h when bank and invoice share a currency). */
  function r2(v){return Math.round(v*100)/100}
  function invFx(inv,bank,e2,h){
    var b=base(),cur=up(inv&&inv.currency)||b,c=num(inv&&inv.exchangeRate);
    if(!inv||cur===b||!(c>0))return null;
    h=num(h);if(!(h>0))h=cfgRate(cur)||c;
    var bc=up(bank&&bank.currency)||b,br=bc===b?1:(bc===cur?h:(cfgRate(bc)||1)),rb=e2*h/c;
    return{cur:cur,c:c,h:h,bankRate:br,bankCur:bc,receivedBase:rb,fx:rb-e2,bankCredit:r2(rb/br)};
  }
  window.acxInvPayCalc=function(inv,bank,e2,h){return invFx(inv,bank,num(e2),h)};
  window.acxInvFxFields=function(inv,bank,e2,applied,rate,credit,fx){
    e2=num(e2);var o={bankCurrency:bank&&bank.currency||"",bankPerBase:e2>0?num(credit)/e2:1,bankAmount:e2>0?r2(num(applied)*num(credit)/e2):0};
    if(fx){o.fxKind="base";o.fxCurrency=fx.cur;o.fxBookRate=fx.c;o.fxPayRate=fx.h}
    return o;
  };
  /* bank-currency value of reversing `amt` (base) of a receipt / recurring payment */
  window.acxRcptBank=function(rec,amt){
    amt=num(amt);if(!rec)return amt;
    var k=num(rec.bankPerBase);if(k>0)return r2(amt*k);
    var ba=Number(rec.bankAmount),a=num(rec.amount);
    if(rec.bankAmount!=null&&rec.bankAmount!==""&&isFinite(ba)&&a>0&&rec.bankCurrency&&up(rec.bankCurrency)!==base())return r2(amt*ba/a);
    return amt;
  };

  var MODALS=[
    {bank:"invoicePaymentBank",rate:"invoicePaymentExchangeRate",amt:"invoicePaymentAmount",kind:"invoice",verb:"receive"},
    {bank:"bulkInvoicePaymentBank",rate:"bulkInvoicePaymentExchangeRate",amt:"bulkInvoicePaymentAmount",kind:"invoice",verb:"receive"},
    {bank:"paymentBankSelect",rate:"paymentExchangeRate",amt:"paymentAmountInput",kind:"bill",verb:"pay out"},
    {bank:"bulkPaymentBankSelect",rate:"bulkPaymentExchangeRate",amt:"bulkPaymentAmountInput",kind:"bill",verb:"pay out"}
  ];
  function byBank(id){for(var i=0;i<MODALS.length;i++)if(MODALS[i].bank===id)return MODALS[i];return null}
  function byRate(id){for(var i=0;i<MODALS.length;i++)if(MODALS[i].rate===id)return MODALS[i];return null}
  function byAmt(id){for(var i=0;i<MODALS.length;i++)if(MODALS[i].amt===id)return MODALS[i];return null}

  function bankOf(sel){
    var i=parseInt(sel.value,10);if(isNaN(i))return null;
    return lsList("banks")[i]||null;
  }
  /* the bill behind a Bill / Bulk Bill payment screen (found from the screen's title) */
  function billOf(sel){
    try{
      var h=sel.parentNode&&sel.parentNode.querySelector("h3");
      var m=h&&/for\s+(?:Bulk\s+)?(?:Invoice|Bill)\s+(.+)$/i.exec(h.textContent.trim());
      if(!m)return null;var no=m[1].trim();
      var all=lsList("bills").concat(lsList("bulkBills"));
      for(var i=0;i<all.length;i++){var b=all[i];if(b&&String(b.billNumber||b.number||b.billNo||"")===no)return b}
    }catch(e){}
    return null;
  }
  function invoiceOf(sel){
    try{
      var h=sel.parentNode&&sel.parentNode.querySelector("h3");
      var m=h&&/for\s+(?:Bulk\s+)?Invoice\s+(.+)$/i.exec(h.textContent.trim());
      if(!m)return null;var no=m[1].trim(),all=lsList("invoices").concat(lsList("bulkInvoices"));
      for(var i=0;i<all.length;i++){var x=all[i];if(x&&String(x.invoiceNumber||x.number||"")===no)return x}
    }catch(e){}
    return null;
  }
  function foreignBill(b){return !!b&&up(b.currency)&&up(b.currency)!==base()&&num(b.currencyRate)>0}

  function hintEl(rate){
    var h=$("acx-fxhint-"+rate.id);
    if(!h){h=document.createElement("div");h.id="acx-fxhint-"+rate.id;h.setAttribute("data-no-i18n","1");h.style.cssText="font-size:12px;color:#1e3a8a;margin:-4px 0 8px;line-height:1.4";rate.parentNode.insertBefore(h,rate.nextSibling)}
    return h;
  }
  function labelEl(rate){var l=rate.previousElementSibling;return l&&l.tagName==="LABEL"?l:null}

  function apply(m,sel,fromChange){
    var rate=$(m.rate);if(!rate)return;
    var bank=bankOf(sel),b=base(),lab=labelEl(rate),hint=hintEl(rate);
    if(lab&&lab.dataset.acxOrig===undefined)lab.dataset.acxOrig=lab.textContent;
    if(!bank){hint.textContent="";if(lab&&lab.dataset.acxOrig!==undefined)lab.textContent=lab.dataset.acxOrig;return}
    var cur=up(bank.currency)||b;
    if(m.kind==="invoice"){
      var inv=invoiceOf(sel),f0=inv?invFx(inv,bank,0,0):null;
      if(f0){   /* foreign-currency invoice: the field is the rate the invoice currency is received at */
        if(lab){lab.setAttribute("data-no-i18n","1");lab.textContent="Exchange Rate (1 "+f0.cur+" = ? "+b+"):"}
        if(fromChange)delete rate.dataset.acxUser;
        var d0=cfgRate(f0.cur);
        if(!rate.dataset.acxUser&&d0>0)rate.value=rStr(d0);
        var a0=num(($(m.amt)||{}).value),f1=invFx(inv,bank,a0,num(rate.value));
        hint.textContent=d0>0||rate.dataset.acxUser?
          "Invoice booked at "+rStr(f1.c)+", received at "+rStr(f1.h)+(a0>0&&Math.abs(f1.fx)>=0.005?" → "+(f1.fx>0?"gain":"loss")+" of "+fm(Math.abs(f1.fx))+" "+b+" goes to Currency Adjustment.":".")+
          (a0>0?" "+(bank.name||"Bank")+" will receive about "+fm(f1.bankCredit)+" "+f1.bankCur+".":""):
          "⚠ No "+f0.cur+" rate in Configuration. Enter the rate for "+f0.cur+" to "+b+" manually.";
        return;
      }
    }
    if(m.kind==="bill"&&foreignBill(billOf(sel))){hint.textContent="";return}   /* foreign bills use the bill-currency rate */
    var foreign=cur!==b,r=cfgRate(cur);
    if(lab&&foreign)lab.setAttribute("data-no-i18n","1");
    if(lab)lab.textContent=foreign?"Exchange Rate (1 "+cur+" = ? "+b+"):":lab.dataset.acxOrig;
    if(fromChange)delete rate.dataset.acxUser;   /* choosing another bank resets to that bank's rate */
    if(!rate.dataset.acxUser){
      if(!foreign)rate.value="1";
      else if(r>0)rate.value=rStr(r);
    }
    var used=num(rate.value);
    if(foreign){
      if(!(r>0)&&!rate.dataset.acxUser)hint.textContent="⚠ No "+cur+" rate in Configuration. Enter the rate for "+cur+" to "+b+" manually.";
      else{
        var a=num(($(m.amt)||{}).value);
        hint.textContent=(bank.name||"Bank")+" is a "+cur+" account. 1 "+cur+" = "+rStr(used)+" "+b+(used>0&&a>0?". It will "+m.verb+" about "+fm(a/used)+" "+cur+".":".");
      }
    }else hint.textContent="";
  }

  document.addEventListener("change",function(e){
    var t=e.target;if(!t||!t.id)return;
    var m=byBank(t.id);if(m){apply(m,t,true);return}
    if(t.id==="erpRpBank")recurApply(true);
  },true);
  document.addEventListener("input",function(e){
    var t=e.target;if(!t||!t.id)return;
    var m=byRate(t.id);
    if(m){if(e.isTrusted)t.dataset.acxUser="1";var s=$(m.bank);if(s)apply(m,s,false);return}
    m=byAmt(t.id);if(m){var s2=$(m.bank);if(s2)apply(m,s2,false);return}
    if(t.id==="erpRpRate"){if(e.isTrusted)t.dataset.acxUser="1";recurApply(false)}
    if(t.id==="erpRpAmount")recurApply(false);
  },true);

  /* ---------- Recurring Invoice payment screen (has no rate field of its own, so one is added) ----------
     Foreign invoice: the field is the rate the invoice currency is received at (booked rate -> Currency Adjustment).
     Base-currency invoice paid into a foreign bank: the field is that bank currency's rate. */
  function recInvoice(){
    var no=($("erpRpInvNo")||{}).textContent;if(!no)return null;no=no.trim();
    var l=lsList("recurringInvoices");
    for(var i=0;i<l.length;i++){var x=l[i];if(x&&String(x.number||x.invoiceNumber)===no)return x}
    return null;
  }
  function recBank(){
    var s=$("erpRpBank");if(!s||!s.value)return null;
    var l=lsList("banks");
    for(var i=0;i<l.length;i++){if(String(l[i].id||l[i].name)===String(s.value))return{b:l[i],i:i}}
    return null;
  }
  function recCalc(inv,bank,amount,F){
    var b=base(),dc=up(inv.currency)||b,bc=up(bank.currency)||b,c=num(inv.exchangeRate),foreign=dc!==b&&c>0;
    if(foreign){
      var f=invFx(inv,bank,amount*c,F);   /* amount*c = base value at booking */
      return{foreign:true,dc:dc,bc:bc,c:c,h:f.h,credit:f.bankCredit,fx:f.fx,applied:amount*c,show:true};
    }
    if(bc===b)return{foreign:false,dc:dc,bc:bc,credit:amount,show:false};
    var br=num(F)>0?num(F):cfgRate(bc);
    return{foreign:false,dc:dc,bc:bc,h:br,credit:br>0?r2(amount/br):amount,show:true};
  }
  function recurEnsure(){
    var s=$("erpRpBank");if(!s||$("erpRpRateBox"))return;
    var box=document.createElement("div");box.id="erpRpRateBox";box.style.display="none";
    box.innerHTML='<label data-no-i18n="1" class="block text-sm font-semibold mb-1" id="erpRpRateLabel">Exchange Rate</label>'+
      '<input id="erpRpRate" type="number" step="0.0001" min="0.0001" value="1" class="border p-2 rounded w-full mb-1" />'+
      '<div id="erpRpRateHint" data-no-i18n="1" style="font-size:12px;color:#1e3a8a;margin-bottom:12px;line-height:1.4"></div>';
    s.parentNode.insertBefore(box,s.nextSibling);
  }
  function recurApply(fromChange){
    recurEnsure();
    var box=$("erpRpRateBox"),rate=$("erpRpRate"),hint=$("erpRpRateHint"),lab=$("erpRpRateLabel");
    if(!box||!rate)return;
    var bk=recBank(),inv=recInvoice(),b=base();
    if(!bk||!inv){box.style.display="none";rate.value="1";return}
    var dc=up(inv.currency)||b,bc=up(bk.b.currency)||b,foreign=dc!==b&&num(inv.exchangeRate)>0;
    if(!foreign&&bc===b){box.style.display="none";rate.value="1";delete rate.dataset.acxUser;return}
    box.style.display="";
    var cur=foreign?dc:bc;
    lab.textContent="Exchange Rate (1 "+cur+" = ? "+b+")";
    if(fromChange)delete rate.dataset.acxUser;
    var d=cfgRate(cur);
    if(!rate.dataset.acxUser&&d>0)rate.value=rStr(d);
    var a=num(($("erpRpAmount")||{}).value),k=recCalc(inv,bk.b,a,num(rate.value));
    if(!(d>0)&&!rate.dataset.acxUser){hint.textContent="⚠ No "+cur+" rate in Configuration. Enter the rate manually.";return}
    hint.textContent=foreign
      ?"Invoice booked at "+rStr(k.c)+", received at "+rStr(k.h)+(a>0&&Math.abs(k.fx)>=0.005?" → "+(k.fx>0?"gain":"loss")+" of "+fm(Math.abs(k.fx))+" "+b+" goes to Currency Adjustment.":".")+(a>0?" "+(bk.b.name||"Bank")+" will receive about "+fm(k.credit)+" "+bc+".":"")
      :(bk.b.name||"Bank")+" is a "+bc+" account."+(a>0?" About "+fm(k.credit)+" "+bc+" will be received.":"");
  }
  /* the original save adds the typed amount to the bank unchanged; correct it to the bank's own currency afterwards and record the rate details */
  document.addEventListener("click",function(e){
    var t=e.target;if(!t||t.id!=="erpRpSave")return;
    var bk=recBank(),inv=recInvoice(),rate=$("erpRpRate");if(!bk||!inv||!rate)return;
    var amount=num(($("erpRpAmount")||{}).value);if(!(amount>0))return;
    var k=recCalc(inv,bk.b,amount,num(rate.value));
    var before=num(bk.b.balance),nPay=lsList("recurringPayments").length,idx=bk.i,bname=bk.b.name;
    setTimeout(function(){
      try{
        var pays=lsList("recurringPayments");if(pays.length<=nPay)return;   /* validation stopped the save */
        var banks=lsList("banks"),bank=banks[idx];if(!bank)return;
        var credit=r2(k.credit),differs=Math.abs(credit-amount)>=0.005;
        if(differs){bank.balance=r2(before+credit);localStorage.setItem("banks",JSON.stringify(banks))}
        var last=pays[pays.length-1],pid=last&&last.id;
        function tag(p){
          p.bankCurrency=k.bc;p.bankAmount=credit;p.invoiceCurrency=k.dc;
          if(k.foreign){p.fxKind="doc";p.fxCurrency=k.dc;p.fxBookRate=k.c;p.fxPayRate=k.h}
          if(k.h)p.exchangeRate=k.h;
        }
        tag(last);localStorage.setItem("recurringPayments",JSON.stringify(pays));
        ["customerPayments","manualTransactions","receipts"].forEach(function(key){
          var l=lsList(key),hit=false;
          l.forEach(function(p){if(p&&(p.id===pid||p.recurringPaymentId===pid||p.receiptId===pid||p.sourceId===pid)){if(key==="receipts"&&p.fxKind==null){p.bankCurrency=k.bc;p.bankAmount=credit}else tag(p);hit=true}});
          hit&&localStorage.setItem(key,JSON.stringify(l));
        });
        ["renderBankList","loadBanks","renderBankTable","renderRecurringInvoices","renderManualTransactions"].forEach(function(fn){try{typeof window[fn]==="function"&&window[fn]()}catch(x){}});
      }catch(x){console.warn("[payment-bank-rate] recurring",x)}
    },0);
  },true);

  /* ---------- Invoice payments -> Currency Adjustment (derived, so deleting / reversing / editing a payment updates it) ---------- */
  var syncing=false,timer=null;
  window.acxSyncInvoiceFx=function(){
    if(syncing)return false;syncing=true;
    try{
      var cur=lsList("currencyAdjustments"),auto=[],tx=lsList("manualTransactions"),have={};
      tx.forEach(function(t){if(!t)return;[t.id,t.receiptId,t.sourceId].forEach(function(k){if(k!=null&&k!=="")have[String(k)]=1})});
      function add(p,foreign,applied){
        var c=num(p.fxBookRate),h=num(p.fxPayRate);
        if(!(c>0&&h>0&&foreign>0))return;
        var diff=foreign*h-applied;if(Math.abs(diff)<.005)return;
        var gain=diff>0,a=Math.abs(diff),bank=p.bankName||p.bank||"Bank",inv=p.invoiceNumber||p.invoiceNo||"";
        auto.push({id:"invfx-"+String(p.id),auto:true,source:"invoicePayment",paymentId:p.id,invoiceNumber:inv,customer:p.customer||p.customerName||"",date:p.date,bank:bank,
          account:"Currency Gain/(Loss)",currency:p.fxCurrency,type:"Realized",balance:foreign,oldRate:c,rate:h,amount:diff,converted:diff,
          note:"Invoice "+inv+(p.customer||p.customerName?" – "+(p.customer||p.customerName):"")+": booked at "+rStr(c)+", received at "+rStr(h),
          journal:gain?[{account:bank,debit:applied+a,credit:0},{account:"Customer Receivables",debit:0,credit:applied},{account:"Currency Gain/(Loss)",debit:0,credit:a}]
                      :[{account:bank,debit:applied-a,credit:0},{account:"Currency Gain/(Loss)",debit:a,credit:0},{account:"Customer Receivables",debit:0,credit:applied}]});
      }
      lsList("receipts").forEach(function(p){
        if(!p||p.fxKind!=="base"||!have[String(p.id)])return;
        var applied=num(p.amount),c=num(p.fxBookRate);if(applied>0&&c>0)add(p,applied/c,applied);
      });
      lsList("recurringPayments").forEach(function(p){
        if(!p||p.fxKind!=="doc"||!have[String(p.id)])return;
        var foreign=num(p.amount),c=num(p.fxBookRate);if(foreign>0&&c>0)add(p,foreign,foreign*c);
      });
      var kept=cur.filter(function(a){return!(a&&a.auto&&a.source==="invoicePayment")}),next=kept.concat(auto);
      if(JSON.stringify(next)===JSON.stringify(cur))return false;
      localStorage.setItem("currencyAdjustments",JSON.stringify(next));
      ["updateTotalCurrencyAdjustment","renderCurrencyAdjustments","renderProfitLoss","renderBalanceSheet","renderBankTable"].forEach(function(fn){try{typeof window[fn]==="function"&&window[fn]()}catch(x){}});
      return true;
    }catch(e){console.warn("[invoice-fx] sync failed",e);return false}
    finally{syncing=false}
  };
  function schedFx(){clearTimeout(timer);timer=setTimeout(function(){window.acxSyncInvoiceFx()},80)}
  try{
    var WATCH={receipts:1,recurringPayments:1,manualTransactions:1,customerPayments:1,invoices:1,recurringInvoices:1};
    var origSet=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k){var r=origSet.apply(this,arguments);if(this===window.localStorage&&WATCH[k])schedFx();return r};
  }catch(e){}
  setTimeout(function(){window.acxSyncInvoiceFx()},1500);

  /* ---------- notice screens as they open ---------- */
  var queued=false;
  function scan(){
    queued=false;
    MODALS.forEach(function(m){
      var s=$(m.bank);if(s&&!s.dataset.acxFx){s.dataset.acxFx="1";apply(m,s,false)}
    });
    if($("erpRpBank")){recurEnsure();var md=$("erpRecurringPayModal");if(md&&!md.classList.contains("hidden")){if(!md.dataset.acxShown){md.dataset.acxShown="1";var r=$("erpRpRate");if(r)delete r.dataset.acxUser;recurApply(false)}}else if(md)delete md.dataset.acxShown}
  }
  function schedule(){if(queued)return;queued=true;(window.requestAnimationFrame||setTimeout)(scan)}
  function start(){
    new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
    scan();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
  /* Funds module: what a transaction is worth in its BANK's own currency.
     Payments recorded from Invoices / Bills keep the base-currency amount in "amount" and the bank-currency amount in "bankAmount". */
  window.acxTxBankAmount=function(t){
    var a=parseFloat(String(t&&t.amount).replace(/[^0-9.-]+/g,""))||0;
    if(!t)return a;
    var ba=t.bankAmount;if(ba==null||ba===""||!isFinite(Number(ba)))return a;
    var banks=lsList("banks"),bank=null;
    for(var i=0;i<banks.length;i++){if(banks[i]&&banks[i].name===t.bank){bank=banks[i];break}}
    var bc=up((bank&&bank.currency)||t.bankCurrency);
    if(!bc||bc===base())return a;
    var v=Math.abs(Number(ba));return a<0?-v:v;
  };
  window.acxPayBankRate={refresh:scan,rateFor:cfgRate};
})();
}catch(e){console.error("[acacia-currency-all:acacia-payment-bank-rate]",e)}
