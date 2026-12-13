/* Readability guard: in dark mode repaints leftover light surfaces; in both modes fixes
   unreadable button, tab and menu text, whatever stylesheet or brand colour caused it. */
(function(){
  "use strict";
  var root=document.documentElement, MO=window.__acxNativeMO||window.MutationObserver;
  var BG="acx-dk-bg", FG="acx-dk-fg", W="acx-dk-w", K="acx-dk-k", queue=new Set(), timer=null, mo=null;
  var CONTROLS="button,a,summary,[role=tab],[onclick],[class*=tab],[class*=nav],[class*=btn],.active";
  var SKIP="script,style,link,meta,br,img,video,canvas,iframe,svg,svg *,option,input[type=checkbox],input[type=radio],input[type=color],input[type=range],.acx-keep-light,.acx-keep-light *,.acxai-mark";
  var css=document.createElement("style");
  css.textContent="html.dark ."+BG+"."+BG+":not(#_):not(#__):not(#_a):not(#_b){background-color:#1f2937!important;background-image:none!important;border-color:#374151!important}"+
    "html.dark ."+FG+"."+FG+":not(#_):not(#__):not(#_a):not(#_b){color:#e5e7eb!important}"+
    "html ."+W+"."+W+":not(#_):not(#__):not(#_a):not(#_b){color:#fff!important}"+
    "html ."+K+"."+K+":not(#_):not(#__):not(#_a):not(#_b){color:#0b1220!important}"+
    "html.acx-dk-busy *{transition:none!important}";
  document.head.appendChild(css);
  function rgb(s){var m=String(s).match(/[\d.]+/g);if(!m||s.indexOf("rgb")!==0)return null;
    var c=m.slice(0,3).map(function(v){v=v/255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);});
    return{l:0.2126*c[0]+0.7152*c[1]+0.0722*c[2],a:m.length>3?+m[3]:1};}
  function backdrop(el){for(;el&&el!==root;el=el.parentElement){var c=rgb(getComputedStyle(el).backgroundColor);if(c&&c.a>0.5)return c.l;var g=getComputedStyle(el).backgroundImage.match(/gradient\(.*?(rgba?\([^)]*\))/);if(g){var f=rgb(g[1]);if(f&&f.a>0.5)return f.l;}}return root.classList.contains("dark")?0.01:1;}
  function ratio(x,y){return(Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);}
  function check(el){
    var dark=root.classList.contains("dark");
    if(el.matches(SKIP)||(!dark&&!el.closest(CONTROLS))||el.closest("button:disabled"))return;
    var cs=getComputedStyle(el), bg=rgb(cs.backgroundColor);
    var lightGradient=/gradient\(.*rgb\(2[2-5]\d, 2[2-5]\d, 2[2-5]\d\)/.test(cs.backgroundImage);
    if(dark&&((bg&&bg.a>0.5&&bg.l>0.55)||lightGradient)){
      if(el.offsetWidth===0||el.offsetWidth>14)el.classList.add(BG);
    }
    var ownText=/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)||Array.prototype.some.call(el.childNodes,function(n){return n.nodeType===3&&n.nodeValue.trim();});
    if(!ownText)return;
    var fg=rgb(getComputedStyle(el).color);if(!fg)return;
    var back=backdrop(el);if(ratio(fg.l,back)>=3)return;
    el.classList.add(dark&&back<0.18?FG:(ratio(1,back)>=ratio(0.006,back)?W:K));
  }
  function run(){
    timer=null;
    root.classList.add("acx-dk-busy");
    var todo=Array.from(queue);queue.clear();
    var seen=new Set();
    todo.forEach(function(top){
      if(!top.isConnected)return;
      var list=[top].concat(Array.from(top.getElementsByTagName("*"))).filter(function(e){if(seen.has(e))return false;seen.add(e);return true;});
      list.forEach(function(e){if(/acx-dk-(bg|fg|w|k)\b/.test(e.getAttribute("class")||""))e.classList.remove(BG,FG,W,K);});
      list.forEach(check);
    });
    root.classList.remove("acx-dk-busy");
    if(mo)mo.takeRecords();
  }
  function add(el){if(el&&el.nodeType===1){queue.add(el);if(!timer)timer=(window.requestAnimationFrame||setTimeout)(run);}}
  function start(){
    mo=new MO(function(records){
      records.forEach(function(r){if(r.type==="childList"){if(r.addedNodes.length)add(r.target);}else add(r.target);});
    });
    mo.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class","style"]});
    new MO(function(){
      if(!root.classList.contains("acx-dk-busy"))add(document.body);
    }).observe(root,{attributes:true,attributeFilter:["data-theme"]});
    add(document.body);
  }
  if(document.readyState==="complete")start();else window.addEventListener("load",start);
})();
