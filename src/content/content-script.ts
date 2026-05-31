import type { ClickorsRule, ClickorsState, RuntimeCommand, RuleCategory } from "../shared/types";
import { generateSelector, findSimilarElements } from "../selector-engine/selector-engine";
import { PickerOverlay } from "./overlay";

type Mode = "idle" | "picker" | "zapper";

const STORE_KEY = "clickors.state";
const domain = getHostname();
const hiddenClass = "clickors-hidden";
const hiddenNodes = new WeakSet<Element>();
const undoStack: Array<{ elements: Element[]; ruleId?: string }> = [];
const overlay = new PickerOverlay();
let mode: Mode = "idle";
let lastHover: Element | null = null;
let rules: ClickorsRule[] = [];
let previewEnabled = true;
let observer: MutationObserver | null = null;

const fallbackState: ClickorsState = {
  schemaVersion: 1,
  rules: [],
  profiles: {},
  backups: [],
  settings: {
    enabled: true,
    theme: "dark",
    selectorMode: "balanced",
    autoBackup: true,
    shadowDom: true,
    iframeSupport: true,
    developerMode: false,
    highContrast: false
  },
  stats: {
    totalRules: 0,
    domainsManaged: 0,
    lifetimeHidden: 0,
    hiddenOnPage: 0,
    rulesTriggeredToday: 0
  }
};

const style = document.createElement("style");
style.id = "clickors-hide-style";
style.textContent = `.${hiddenClass}{display:none!important;visibility:hidden!important;}`;

function getHostname(url = location.href): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "global";
  }
}

function ensureStyle() {
  if (!style.isConnected) document.documentElement.append(style);
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function uid(prefix = "rule"): string {
  return `${prefix}_${Date.now().toString(36)}_${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`;
}

function normalize(raw?: Partial<ClickorsState>): ClickorsState {
  const state = { ...clone(fallbackState), ...raw } as ClickorsState;
  state.rules = Array.isArray(raw?.rules) ? raw.rules : [];
  state.profiles = raw?.profiles ?? {};
  state.backups = Array.isArray(raw?.backups) ? raw.backups : [];
  state.settings = { ...fallbackState.settings, ...(raw?.settings ?? {}) };
  state.stats = {
    totalRules: state.rules.length,
    domainsManaged: new Set(state.rules.filter((rule) => !rule.global).map((rule) => rule.domain)).size,
    lifetimeHidden: Object.values(state.profiles).reduce((sum, profile) => sum + profile.lifetimeHidden, 0),
    hiddenOnPage: 0,
    rulesTriggeredToday: state.rules.filter((rule) => rule.lastTriggeredAt?.startsWith(new Date().toISOString().slice(0, 10))).length
  };
  return state;
}

async function getState(): Promise<ClickorsState> {
  const result = await chrome.storage.local.get(STORE_KEY);
  return normalize(result[STORE_KEY]);
}

async function setState(state: ClickorsState): Promise<void> {
  await chrome.storage.local.set({ [STORE_KEY]: normalize(state) });
}

async function updateState(mutator: (state: ClickorsState) => void): Promise<void> {
  const state = await getState();
  const draft = clone(state);
  mutator(draft);
  await setState(draft);
}

async function createRule(input: { selector: string; category?: RuleCategory }): Promise<ClickorsRule> {
  const rule: ClickorsRule = {
    id: uid("rule"),
    domain,
    selector: input.selector,
    createdAt: new Date().toISOString(),
    enabled: true,
    note: "",
    category: input.category ?? "custom",
    global: false,
    triggerCount: 0
  };
  await updateState((state) => {
    state.rules.unshift(rule);
    state.profiles[domain] ??= {
      domain,
      enabled: true,
      shadowDom: state.settings.shadowDom,
      iframeSupport: state.settings.iframeSupport,
      hiddenToday: 0,
      lifetimeHidden: 0,
      lastVisitedAt: new Date().toISOString()
    };
  });
  return rule;
}

async function markRulesTriggered(ruleIds: string[], count: number): Promise<void> {
  if (!ruleIds.length && count === 0) return;
  await updateState((state) => {
    const now = new Date().toISOString();
    const profile = state.profiles[domain] ?? {
      domain,
      enabled: true,
      shadowDom: state.settings.shadowDom,
      iframeSupport: state.settings.iframeSupport,
      hiddenToday: 0,
      lifetimeHidden: 0,
      lastVisitedAt: now
    };
    profile.hiddenToday += count;
    profile.lifetimeHidden += count;
    profile.lastVisitedAt = now;
    state.profiles[domain] = profile;
    for (const rule of state.rules) {
      if (ruleIds.includes(rule.id)) {
        rule.triggerCount += 1;
        rule.lastTriggeredAt = now;
      }
    }
  });
}

function eligibleRules(all: ClickorsRule[]): ClickorsRule[] {
  return all.filter((rule) => rule.enabled && (rule.global || rule.domain === domain || rule.domain === "*"));
}

function hideElements(elements: Element[], ruleId?: string, persistUndo = true): number {
  ensureStyle();
  let count = 0;
  for (const element of elements) {
    if (element === document.documentElement || element === document.body || hiddenNodes.has(element)) continue;
    element.classList.add(hiddenClass);
    hiddenNodes.add(element);
    count += 1;
  }
  if (persistUndo && count) undoStack.push({ elements, ruleId });
  return count;
}

function unhide(elements: Element[]): void {
  for (const element of elements) element.classList.remove(hiddenClass);
}

function queryDeep(selector: string, root: ParentNode = document): Element[] {
  const found: Element[] = [];
  try {
    found.push(...root.querySelectorAll(selector));
  } catch {
    return found;
  }
  if (!root.querySelectorAll) return found;
  for (const host of root.querySelectorAll("*")) {
    const shadow = (host as HTMLElement).shadowRoot;
    if (shadow) found.push(...queryDeep(selector, shadow));
  }
  return found;
}

async function applyRules(): Promise<void> {
  const state = await getState();
  if (!state.settings.enabled) return;
  rules = eligibleRules(state.rules);
  const triggered = new Set<string>();
  let count = 0;
  for (const rule of rules) {
    const matches = queryDeep(rule.selector);
    const hidden = hideElements(matches, rule.id, false);
    if (hidden) {
      count += hidden;
      triggered.add(rule.id);
    }
  }
  await markRulesTriggered([...triggered], count);
}

function scheduleApply(): void {
  window.clearTimeout((scheduleApply as unknown as { timer?: number }).timer);
  (scheduleApply as unknown as { timer?: number }).timer = window.setTimeout(() => void applyRules(), 80);
}

function startObserver(): void {
  observer?.disconnect();
  observer = new MutationObserver(scheduleApply);
  observer.observe(document.documentElement, { childList: true, subtree: true });
}

function targetFromEvent(event: Event): Element | null {
  const path = event.composedPath();
  return path.find((node): node is Element => node instanceof Element && node.id !== "clickors-root") ?? null;
}

function updateHover(event: MouseEvent): void {
  if (mode === "idle") return;
  const target = targetFromEvent(event);
  if (!target || target === lastHover) return;
  lastHover = target;
  const candidate = generateSelector(target);
  const similar = findSimilarElements(target);
  overlay.update(target, candidate, similar.length);
}

async function pick(event: MouseEvent): Promise<void> {
  if (mode === "idle") return;
  event.preventDefault();
  event.stopPropagation();
  const target = targetFromEvent(event);
  if (!target) return;

  if (mode === "zapper") {
    hideElements([target]);
    stopMode();
    return;
  }

  const candidate = generateSelector(target);
  const similar = findSimilarElements(target);
  const elements = similar.length > 1 && confirm(`Hide all ${similar.length} similar elements?`) ? similar : [target];
  const rule = await createRule({ selector: candidate.selector });
  hideElements(elements, rule.id);
  stopMode();
}

function stopMode(): void {
  mode = "idle";
  lastHover = null;
  overlay.unmount();
  document.removeEventListener("mousemove", updateHover, true);
  document.removeEventListener("click", pick, true);
}

function startMode(next: Mode): void {
  stopMode();
  mode = next;
  overlay.mount();
  document.addEventListener("mousemove", updateHover, true);
  document.addEventListener("click", pick, true);
}

function undo(): void {
  const item = undoStack.pop();
  if (!item) return;
  unhide(item.elements);
}

function togglePreview(): void {
  previewEnabled = !previewEnabled;
  if (previewEnabled) {
    void applyRules();
  } else {
    document.querySelectorAll(`.${hiddenClass}`).forEach((element) => element.classList.remove(hiddenClass));
  }
}

chrome.runtime.onMessage.addListener((message: RuntimeCommand, _sender, sendResponse) => {
  if (message.name === "picker:start") startMode("picker");
  if (message.name === "zapper:start") startMode("zapper");
  if (message.name === "preview:toggle") togglePreview();
  if (message.name === "undo") undo();
  if (message.name === "rules:apply") void applyRules();
  if (message.name === "stats:get") sendResponse({ hiddenOnPage: document.querySelectorAll(`.${hiddenClass}`).length });
  return true;
});

void applyRules();
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startObserver, { once: true });
} else {
  startObserver();
}
