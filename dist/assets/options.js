import"./modulepreload-polyfill-B5Qt9EMX.js";import{u as l,a as i}from"./store-1Z0seXM5.js";const c=document.querySelector("#app");async function r(){const{settings:e}=await i();c.innerHTML=`
    <section class="settings-shell">
      <header>
        <p class="eyebrow">Clickors</p>
        <h1>Settings</h1>
      </header>
      <label>Theme ${n("theme",e.theme,["dark","light","system"])}</label>
      <label>Selector generation ${n("selectorMode",e.selectorMode,["balanced","strict","structural"])}</label>
      ${o("enabled","Extension enabled",e.enabled)}
      ${o("autoBackup","Automatic backups",e.autoBackup)}
      ${o("shadowDom","Shadow DOM support",e.shadowDom)}
      ${o("iframeSupport","Iframe support",e.iframeSupport)}
      ${o("developerMode","Developer mode",e.developerMode)}
      ${o("highContrast","High contrast mode",e.highContrast)}
    </section>
  `}function n(e,t,a){return`<select data-key="${e}">${a.map(s=>`<option value="${s}" ${s===t?"selected":""}>${s}</option>`).join("")}</select>`}function o(e,t,a){return`<label class="switch"><span>${t}</span><input type="checkbox" data-key="${e}" ${a?"checked":""}/></label>`}c.addEventListener("change",async e=>{const t=e.target,a=t.dataset.key;a&&(await l(s=>{t instanceof HTMLInputElement&&t.type==="checkbox"?s.settings[a]=t.checked:s.settings[a]=t.value}),await r())});r();
//# sourceMappingURL=options.js.map
