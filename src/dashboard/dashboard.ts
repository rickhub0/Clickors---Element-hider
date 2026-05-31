import "../styles/dashboard.css";
import { createBackup, getState, importJsonBackup, importTextRules, setState, updateState } from "../storage/store";
import type { ClickorsRule, RuleCategory, SortKey } from "../shared/types";

const app = document.querySelector<HTMLDivElement>("#app")!;
let query = "";
let sortKey: SortKey = "createdAt";
let status = "";

async function render(): Promise<void> {
  const state = await getState();
  const filtered = state.rules
    .filter((rule) => `${rule.domain} ${rule.selector} ${rule.note} ${rule.category}`.toLowerCase().includes(query.toLowerCase()))
    .sort(sortRules);

  app.innerHTML = `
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
            ${metric("Rules", state.stats.totalRules)}
            ${metric("Domains", state.stats.domainsManaged)}
            ${metric("Lifetime hidden", state.stats.lifetimeHidden)}
            ${metric("Triggered today", state.stats.rulesTriggeredToday)}
          </div>
        </section>
        <section id="rules" class="band">
          <div class="section-title">
            <h2>Rules</h2>
            <div class="controls">
              <input id="search" placeholder="Search rules" value="${escapeHtml(query)}" />
              <select id="sort">
                ${option("createdAt", "Newest")}
                ${option("domain", "Domain")}
                ${option("category", "Category")}
                ${option("enabled", "Enabled")}
              </select>
            </div>
          </div>
          <div class="rules">${filtered.map(ruleRow).join("") || `<p class="empty">No rules yet. Use the picker from the popup.</p>`}</div>
        </section>
        <section id="domains" class="band">
          <h2>Domains</h2>
          <div class="domains">${Object.values(state.profiles).map((profile) => `
            <article>
              <strong>${profile.domain}</strong>
              <span>${profile.lifetimeHidden} hidden · ${profile.enabled ? "Enabled" : "Paused"}</span>
            </article>`).join("") || `<p class="empty">Profiles are created as you hide elements.</p>`}
          </div>
        </section>
        <section id="import" class="band">
          <h2>Import / Export</h2>
          ${status ? `<p class="status">${escapeHtml(status)}</p>` : ""}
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
          <div class="backups">${state.backups.map((backup) => `
            <article>
              <strong>${new Date(backup.createdAt).toLocaleString()}</strong>
              <span>${backup.reason}</span>
              <button data-action="restore" data-id="${backup.id}">Restore</button>
            </article>`).join("") || `<p class="empty">No backups yet.</p>`}
          </div>
        </section>
      </section>
    </div>
  `;
  document.querySelector<HTMLSelectElement>("#sort")!.value = sortKey;
}

function sortRules(a: ClickorsRule, b: ClickorsRule): number {
  if (sortKey === "createdAt") return b.createdAt.localeCompare(a.createdAt);
  if (sortKey === "enabled") return Number(b.enabled) - Number(a.enabled);
  return String(a[sortKey]).localeCompare(String(b[sortKey]));
}

function metric(label: string, value: number): string {
  return `<article><strong>${value.toLocaleString()}</strong><span>${label}</span></article>`;
}

function option(value: SortKey, label: string): string {
  return `<option value="${value}">${label}</option>`;
}

function ruleRow(rule: ClickorsRule): string {
  return `
    <article class="rule">
      <label><input type="checkbox" data-action="toggle" data-id="${rule.id}" ${rule.enabled ? "checked" : ""}/> Enabled</label>
      <div>
        <strong>${rule.global ? "Global" : rule.domain}</strong>
        <code>${escapeHtml(rule.selector)}</code>
        <input data-action="note" data-id="${rule.id}" value="${escapeHtml(rule.note)}" placeholder="Add note" />
      </div>
      <select data-action="category" data-id="${rule.id}">
        ${["ads", "cookie", "newsletter", "chat", "social", "custom", "global"].map((cat) => `<option value="${cat}" ${cat === rule.category ? "selected" : ""}>${cat}</option>`).join("")}
      </select>
      <button data-action="delete" data-id="${rule.id}">Delete</button>
    </article>
  `;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[char]!);
}

app.addEventListener("input", async (event) => {
  const target = event.target as HTMLInputElement | HTMLSelectElement;
  if (target.id === "search") {
    query = target.value;
    await render();
  }
  if (target.id === "sort") {
    sortKey = target.value as SortKey;
    await render();
  }
  if (target.dataset.action === "note") {
    await updateState((state) => {
      const rule = state.rules.find((item) => item.id === target.dataset.id);
      if (rule) rule.note = target.value;
    });
  }
  if (target.dataset.action === "category") {
    await updateState((state) => {
      const rule = state.rules.find((item) => item.id === target.dataset.id);
      if (rule) rule.category = target.value as RuleCategory;
    });
  }
});

app.addEventListener("change", async (event) => {
  const target = event.target as HTMLInputElement;
  if (!target.files?.[0]) return;
  if (target.id === "jsonFile") {
    try {
      await importJsonBackup(await target.files[0].text());
      status = "JSON backup imported.";
    } catch (error) {
      status = error instanceof Error ? error.message : "Could not import JSON backup.";
    }
  }
  if (target.id === "textFile") {
    const count = await importTextRules(await target.files[0].text());
    status = count ? `Imported ${count} text rule${count === 1 ? "" : "s"}.` : "No valid text rules found. Use domain##selector.";
  }
  await render();
});

app.addEventListener("click", async (event) => {
  const target = (event.target as HTMLElement).closest<HTMLElement>("[data-action]");
  if (!target) return;
  const action = target.dataset.action;
  if (action === "toggle") {
    await updateState((state) => {
      const rule = state.rules.find((item) => item.id === target.dataset.id);
      if (rule) rule.enabled = (target as HTMLInputElement).checked;
    });
  }
  if (action === "delete") {
    await updateState((state) => {
      state.rules = state.rules.filter((rule) => rule.id !== target.dataset.id);
    });
    await render();
  }
  if (action === "backup") {
    await createBackup("manual");
    await render();
  }
  if (action === "restore") {
    const state = await getState();
    const backup = state.backups.find((item) => item.id === target.dataset.id);
    if (backup && confirm("Restore this snapshot? Current state will be replaced.")) {
      await setState({ ...backup.state, backups: state.backups });
      await render();
    }
  }
  if (action === "importText") {
    const count = await importTextRules(document.querySelector<HTMLTextAreaElement>("#importText")!.value);
    status = count ? `Imported ${count} text rule${count === 1 ? "" : "s"}.` : "No valid text rules found. Use domain##selector.";
    await render();
  }
  if (action === "downloadJson") downloadFile("clickors-backup.json", JSON.stringify(await getState(), null, 2), "application/json");
  if (action === "downloadText") {
    const state = await getState();
    downloadFile("clickors-rules.txt", state.rules.map((rule) => `${rule.global ? "*" : rule.domain}##${rule.selector}`).join("\n"), "text/plain");
  }
  if (action === "copyJson") await copyText(JSON.stringify(await getState(), null, 2));
  if (action === "copyText") {
    const state = await getState();
    await copyText(state.rules.map((rule) => `${rule.global ? "*" : rule.domain}##${rule.selector}`).join("\n"));
  }
});

function downloadFile(filename: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
  status = `Downloaded ${filename}.`;
}

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    status = "Copied to clipboard.";
  } catch {
    downloadFile("clickors-export.txt", text, "text/plain");
    status = "Clipboard was blocked, so a file was downloaded instead.";
  }
  await render();
}

void render();
