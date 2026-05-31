import "../styles/popup.css";
import { getHostname } from "../shared/domain";
import { getState, updateState } from "../storage/store";
import { activeTab, openExtensionPage, sendToActiveTab } from "../ui/chrome";
import { icons } from "../ui/icons";

const app = document.querySelector<HTMLDivElement>("#app")!;

async function currentDomain(): Promise<string> {
  const tab = await activeTab();
  return getHostname(tab?.url);
}

async function render(): Promise<void> {
  const [state, domain] = await Promise.all([getState(), currentDomain()]);
  const profileRules = state.rules.filter((rule) => rule.domain === domain || rule.global);
  app.innerHTML = `
    <section class="popup-shell">
      <header>
        <div>
          <p class="eyebrow">${domain}</p>
          <h1>Clickors</h1>
        </div>
        <button class="power ${state.settings.enabled ? "on" : ""}" data-action="power" aria-label="Toggle Clickors">${icons.power}</button>
      </header>
      <section class="stats" aria-label="Statistics">
        <div><strong>${profileRules.length}</strong><span>Rules here</span></div>
        <div><strong>${state.stats.domainsManaged}</strong><span>Domains</span></div>
        <div><strong>${state.stats.lifetimeHidden}</strong><span>Lifetime</span></div>
      </section>
      <section class="tool-grid" aria-label="Tools">
        ${tool("picker", icons.picker, "Picker")}
        ${tool("zapper", icons.zapper, "Zapper")}
        ${tool("preview", icons.preview, "Preview")}
        ${tool("rules", icons.rules, "Rules")}
        ${tool("developer", icons.dev, "Developer")}
        ${tool("undo", icons.undo, "Undo")}
        ${tool("export", icons.export, "Export")}
        ${tool("import", icons.import, "Import")}
        ${tool("dashboard", icons.dashboard, "Dashboard")}
        ${tool("settings", icons.settings, "Settings")}
      </section>
      <footer>
        <span>v0.1.0</span>
        <span>${new Blob([JSON.stringify(state)]).size.toLocaleString()} bytes</span>
      </footer>
    </section>
  `;
}

function tool(action: string, icon: string, label: string): string {
  return `<button class="tool" data-action="${action}" title="${label}" aria-label="${label}"><span>${icon}</span><small>${label}</small></button>`;
}

app.addEventListener("click", async (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  if (action === "power") {
    await updateState((state) => {
      state.settings.enabled = !state.settings.enabled;
    });
    await sendToActiveTab({ name: "rules:apply" });
    await render();
  }
  if (action === "picker") await sendToActiveTab({ name: "picker:start" });
  if (action === "zapper") await sendToActiveTab({ name: "zapper:start" });
  if (action === "preview") await sendToActiveTab({ name: "preview:toggle" });
  if (action === "undo") await sendToActiveTab({ name: "undo" });
  if (action === "rules" || action === "dashboard") await openExtensionPage("dashboard.html");
  if (action === "settings") await openExtensionPage("options.html");
  if (action === "export" || action === "import") await openExtensionPage("dashboard.html#import");
});

void render();
