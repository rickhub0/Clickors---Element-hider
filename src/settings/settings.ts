import "../styles/settings.css";
import { getState, updateState } from "../storage/store";
import type { ClickorsSettings } from "../shared/types";

const app = document.querySelector<HTMLDivElement>("#app")!;

async function render(): Promise<void> {
  const { settings } = await getState();
  app.innerHTML = `
    <section class="settings-shell">
      <header>
        <p class="eyebrow">Clickors</p>
        <h1>Settings</h1>
      </header>
      <label>Theme ${select("theme", settings.theme, ["dark", "light", "system"])}</label>
      <label>Selector generation ${select("selectorMode", settings.selectorMode, ["balanced", "strict", "structural"])}</label>
      ${toggle("enabled", "Extension enabled", settings.enabled)}
      ${toggle("autoBackup", "Automatic backups", settings.autoBackup)}
      ${toggle("shadowDom", "Shadow DOM support", settings.shadowDom)}
      ${toggle("iframeSupport", "Iframe support", settings.iframeSupport)}
      ${toggle("developerMode", "Developer mode", settings.developerMode)}
      ${toggle("highContrast", "High contrast mode", settings.highContrast)}
    </section>
  `;
}

function select(key: keyof ClickorsSettings, value: string, options: string[]): string {
  return `<select data-key="${key}">${options.map((option) => `<option value="${option}" ${option === value ? "selected" : ""}>${option}</option>`).join("")}</select>`;
}

function toggle(key: keyof ClickorsSettings, label: string, checked: boolean): string {
  return `<label class="switch"><span>${label}</span><input type="checkbox" data-key="${key}" ${checked ? "checked" : ""}/></label>`;
}

app.addEventListener("change", async (event) => {
  const target = event.target as HTMLInputElement | HTMLSelectElement;
  const key = target.dataset.key as keyof ClickorsSettings | undefined;
  if (!key) return;
  await updateState((state) => {
    if (target instanceof HTMLInputElement && target.type === "checkbox") {
      (state.settings[key] as boolean) = target.checked;
    } else {
      (state.settings[key] as string) = target.value;
    }
  });
  await render();
});

void render();
