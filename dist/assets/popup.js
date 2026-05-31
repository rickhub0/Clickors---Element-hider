import"./modulepreload-polyfill-B5Qt9EMX.js";import{u as l,a as u,g as m}from"./store-1Z0seXM5.js";async function p(){const[t]=await chrome.tabs.query({active:!0,currentWindow:!0});return t}async function o(t){const a=await p();if(a!=null&&a.id)return chrome.tabs.sendMessage(a.id,t)}async function r(t){await chrome.tabs.create({url:chrome.runtime.getURL(t)})}const s={power:"⏻",picker:"⌖",zapper:"⚡",preview:"◐",rules:"☷",dev:"{}",undo:"↶",export:"⇩",import:"⇧",dashboard:"▦",settings:"⚙"},c=document.querySelector("#app");async function g(){const t=await p();return m(t==null?void 0:t.url)}async function d(){const[t,a]=await Promise.all([u(),g()]),e=t.rules.filter(n=>n.domain===a||n.global);c.innerHTML=`
    <section class="popup-shell">
      <header>
        <div>
          <p class="eyebrow">${a}</p>
          <h1>Clickors</h1>
        </div>
        <button class="power ${t.settings.enabled?"on":""}" data-action="power" aria-label="Toggle Clickors">${s.power}</button>
      </header>
      <section class="stats" aria-label="Statistics">
        <div><strong>${e.length}</strong><span>Rules here</span></div>
        <div><strong>${t.stats.domainsManaged}</strong><span>Domains</span></div>
        <div><strong>${t.stats.lifetimeHidden}</strong><span>Lifetime</span></div>
      </section>
      <section class="tool-grid" aria-label="Tools">
        ${i("picker",s.picker,"Picker")}
        ${i("zapper",s.zapper,"Zapper")}
        ${i("preview",s.preview,"Preview")}
        ${i("rules",s.rules,"Rules")}
        ${i("developer",s.dev,"Developer")}
        ${i("undo",s.undo,"Undo")}
        ${i("export",s.export,"Export")}
        ${i("import",s.import,"Import")}
        ${i("dashboard",s.dashboard,"Dashboard")}
        ${i("settings",s.settings,"Settings")}
      </section>
      <footer>
        <span>v0.1.0</span>
        <span>${new Blob([JSON.stringify(t)]).size.toLocaleString()} bytes</span>
      </footer>
    </section>
  `}function i(t,a,e){return`<button class="tool" data-action="${t}" title="${e}" aria-label="${e}"><span>${a}</span><small>${e}</small></button>`}c.addEventListener("click",async t=>{const a=t.target.closest("[data-action]");if(!a)return;const e=a.dataset.action;e==="power"&&(await l(n=>{n.settings.enabled=!n.settings.enabled}),await o({name:"rules:apply"}),await d()),e==="picker"&&await o({name:"picker:start"}),e==="zapper"&&await o({name:"zapper:start"}),e==="preview"&&await o({name:"preview:toggle"}),e==="undo"&&await o({name:"undo"}),(e==="rules"||e==="dashboard")&&await r("dashboard.html"),e==="settings"&&await r("options.html"),(e==="export"||e==="import")&&await r("dashboard.html#import")});d();
//# sourceMappingURL=popup.js.map
