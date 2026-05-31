import"./modulepreload-polyfill-B5Qt9EMX.js";import{u,i as v,b as g,c as h,a as c,s as y}from"./store-1Z0seXM5.js";const b=document.querySelector("#app");let f="",d="createdAt",n="";async function s(){const e=await c(),t=e.rules.filter(a=>`${a.domain} ${a.selector} ${a.note} ${a.category}`.toLowerCase().includes(f.toLowerCase())).sort(x);b.innerHTML=`
    <div class="dashboard">
      <aside>
        <h1>Clickors</h1>
        <a href="#overview">Overview</a>
        <a href="#rules">Rules</a>
        <a href="#domains">Domains</a>
        <a href="#import">Import / Export</a>
        <a href="#backups">Backups</a>
        <a href="options.html">Settings</a>
      </aside>
      <section class="content">
        <section id="overview" class="band">
          <h2>Overview</h2>
          <div class="metrics">
            ${r("Rules",e.stats.totalRules)}
            ${r("Domains",e.stats.domainsManaged)}
            ${r("Lifetime hidden",e.stats.lifetimeHidden)}
            ${r("Triggered today",e.stats.rulesTriggeredToday)}
          </div>
        </section>
        <section id="rules" class="band">
          <div class="section-title">
            <h2>Rules</h2>
            <div class="controls">
              <input id="search" placeholder="Search rules" value="${p(f)}" />
              <select id="sort">
                ${l("createdAt","Newest")}
                ${l("domain","Domain")}
                ${l("category","Category")}
                ${l("enabled","Enabled")}
              </select>
            </div>
          </div>
          <div class="rules">${t.map(k).join("")||'<p class="empty">No rules yet. Use the picker from the popup.</p>'}</div>
        </section>
        <section id="domains" class="band">
          <h2>Domains</h2>
          <div class="domains">${Object.values(e.profiles).map(a=>`
            <article>
              <strong>${a.domain}</strong>
              <span>${a.lifetimeHidden} hidden · ${a.enabled?"Enabled":"Paused"}</span>
            </article>`).join("")||'<p class="empty">Profiles are created as you hide elements.</p>'}
          </div>
        </section>
        <section id="import" class="band">
          <h2>Import / Export</h2>
          ${n?`<p class="status">${p(n)}</p>`:""}
          <textarea id="importText" placeholder="Paste text rules here: domain##selector"></textarea>
          <div class="row">
            <button data-action="importText">Import text rules</button>
            <label class="file-button">Import JSON backup<input id="jsonFile" type="file" accept="application/json,.json" /></label>
            <label class="file-button">Import text file<input id="textFile" type="file" accept="text/plain,.txt" /></label>
            <button data-action="downloadJson">Download JSON backup</button>
            <button data-action="downloadText">Download text rules</button>
            <button data-action="copyJson">Copy JSON</button>
            <button data-action="copyText">Copy text</button>
          </div>
        </section>
        <section id="backups" class="band">
          <div class="section-title">
            <h2>Backups</h2>
            <button data-action="backup">Create backup</button>
          </div>
          <div class="backups">${e.backups.map(a=>`
            <article>
              <strong>${new Date(a.createdAt).toLocaleString()}</strong>
              <span>${a.reason}</span>
              <button data-action="restore" data-id="${a.id}">Restore</button>
            </article>`).join("")||'<p class="empty">No backups yet.</p>'}
          </div>
        </section>
      </section>
    </div>
  `,document.querySelector("#sort").value=d}function x(e,t){return d==="createdAt"?t.createdAt.localeCompare(e.createdAt):d==="enabled"?Number(t.enabled)-Number(e.enabled):String(e[d]).localeCompare(String(t[d]))}function r(e,t){return`<article><strong>${t.toLocaleString()}</strong><span>${e}</span></article>`}function l(e,t){return`<option value="${e}">${t}</option>`}function k(e){return`
    <article class="rule">
      <label><input type="checkbox" data-action="toggle" data-id="${e.id}" ${e.enabled?"checked":""}/> Enabled</label>
      <div>
        <strong>${e.global?"Global":e.domain}</strong>
        <code>${p(e.selector)}</code>
        <input data-action="note" data-id="${e.id}" value="${p(e.note)}" placeholder="Add note" />
      </div>
      <select data-action="category" data-id="${e.id}">
        ${["ads","cookie","newsletter","chat","social","custom","global"].map(t=>`<option value="${t}" ${t===e.category?"selected":""}>${t}</option>`).join("")}
      </select>
      <button data-action="delete" data-id="${e.id}">Delete</button>
    </article>
  `}function p(e){return e.replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"})[t])}b.addEventListener("input",async e=>{const t=e.target;t.id==="search"&&(f=t.value,await s()),t.id==="sort"&&(d=t.value,await s()),t.dataset.action==="note"&&await u(a=>{const o=a.rules.find(i=>i.id===t.dataset.id);o&&(o.note=t.value)}),t.dataset.action==="category"&&await u(a=>{const o=a.rules.find(i=>i.id===t.dataset.id);o&&(o.category=t.value)})});b.addEventListener("change",async e=>{var a;const t=e.target;if((a=t.files)!=null&&a[0]){if(t.id==="jsonFile")try{await v(await t.files[0].text()),n="JSON backup imported."}catch(o){n=o instanceof Error?o.message:"Could not import JSON backup."}if(t.id==="textFile"){const o=await g(await t.files[0].text());n=o?`Imported ${o} text rule${o===1?"":"s"}.`:"No valid text rules found. Use domain##selector."}await s()}});b.addEventListener("click",async e=>{const t=e.target.closest("[data-action]");if(!t)return;const a=t.dataset.action;if(a==="toggle"&&await u(o=>{const i=o.rules.find(m=>m.id===t.dataset.id);i&&(i.enabled=t.checked)}),a==="delete"&&(await u(o=>{o.rules=o.rules.filter(i=>i.id!==t.dataset.id)}),await s()),a==="backup"&&(await h("manual"),await s()),a==="restore"){const o=await c(),i=o.backups.find(m=>m.id===t.dataset.id);i&&confirm("Restore this snapshot? Current state will be replaced.")&&(await y({...i.state,backups:o.backups}),await s())}if(a==="importText"){const o=await g(document.querySelector("#importText").value);n=o?`Imported ${o} text rule${o===1?"":"s"}.`:"No valid text rules found. Use domain##selector.",await s()}if(a==="downloadJson"&&w("clickors-backup.json",JSON.stringify(await c(),null,2),"application/json"),a==="downloadText"){const o=await c();w("clickors-rules.txt",o.rules.map(i=>`${i.global?"*":i.domain}##${i.selector}`).join(`
`),"text/plain")}if(a==="copyJson"&&await $(JSON.stringify(await c(),null,2)),a==="copyText"){const o=await c();await $(o.rules.map(i=>`${i.global?"*":i.domain}##${i.selector}`).join(`
`))}});function w(e,t,a){const o=URL.createObjectURL(new Blob([t],{type:a})),i=document.createElement("a");i.href=o,i.download=e,i.click(),URL.revokeObjectURL(o),n=`Downloaded ${e}.`}async function $(e){try{await navigator.clipboard.writeText(e),n="Copied to clipboard."}catch{w("clickors-export.txt",e,"text/plain"),n="Clipboard was blocked, so a file was downloaded instead."}await s()}s();
//# sourceMappingURL=dashboard.js.map
