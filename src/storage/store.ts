import { getHostname, todayKey, uid } from "../shared/domain";
import type { BackupSnapshot, ClickorsRule, ClickorsState, DomainProfile, RuleCategory } from "../shared/types";
import { defaultState } from "./default-state";

const STORE_KEY = "clickors.state";
const MAX_BACKUPS = 12;

type Mutator = (state: ClickorsState) => ClickorsState | void;

function clone<T>(value: T): T {
  return structuredClone(value);
}

function normalize(raw?: Partial<ClickorsState>): ClickorsState {
  const state = { ...clone(defaultState), ...raw } as ClickorsState;
  state.rules = Array.isArray(raw?.rules) ? raw.rules : [];
  state.profiles = raw?.profiles ?? {};
  state.backups = Array.isArray(raw?.backups) ? raw.backups : [];
  state.settings = { ...defaultState.settings, ...(raw?.settings ?? {}) };
  state.stats = computeStats(state);
  return state;
}

function storageArea(): chrome.storage.StorageArea | null {
  return globalThis.chrome?.storage?.local ?? null;
}

export async function getState(): Promise<ClickorsState> {
  const area = storageArea();
  if (!area) return normalize(JSON.parse(localStorage.getItem(STORE_KEY) || "null") ?? undefined);
  const result = await area.get(STORE_KEY);
  return normalize(result[STORE_KEY]);
}

export async function setState(state: ClickorsState): Promise<void> {
  const next = normalize(state);
  const area = storageArea();
  if (!area) {
    localStorage.setItem(STORE_KEY, JSON.stringify(next));
    return;
  }
  await area.set({ [STORE_KEY]: next });
}

export async function updateState(mutator: Mutator): Promise<ClickorsState> {
  const state = await getState();
  const draft = clone(state);
  const maybeNext = mutator(draft);
  const next = normalize(maybeNext ?? draft);
  await setState(next);
  return next;
}

export function computeStats(state: ClickorsState) {
  const domains = new Set(state.rules.filter((rule) => !rule.global).map((rule) => rule.domain));
  return {
    totalRules: state.rules.length,
    domainsManaged: domains.size,
    lifetimeHidden: Object.values(state.profiles).reduce((sum, profile) => sum + profile.lifetimeHidden, 0),
    hiddenOnPage: 0,
    rulesTriggeredToday: state.rules.filter((rule) => rule.lastTriggeredAt?.startsWith(todayKey())).length
  };
}

export async function createRule(input: {
  domain?: string;
  selector: string;
  note?: string;
  category?: RuleCategory;
  global?: boolean;
}): Promise<ClickorsRule> {
  const rule: ClickorsRule = {
    id: uid("rule"),
    domain: input.global ? "*" : input.domain ?? getHostname(),
    selector: input.selector,
    createdAt: new Date().toISOString(),
    enabled: true,
    note: input.note ?? "",
    category: input.category ?? (input.global ? "global" : "custom"),
    global: input.global ?? false,
    triggerCount: 0
  };
  await updateState((state) => {
    state.rules.unshift(rule);
    touchProfile(state, rule.domain);
  });
  return rule;
}

export function touchProfile(state: ClickorsState, domain = getHostname()): DomainProfile {
  const profile = state.profiles[domain] ?? {
    domain,
    enabled: true,
    shadowDom: state.settings.shadowDom,
    iframeSupport: state.settings.iframeSupport,
    hiddenToday: 0,
    lifetimeHidden: 0,
    lastVisitedAt: new Date().toISOString()
  };
  profile.lastVisitedAt = new Date().toISOString();
  state.profiles[domain] = profile;
  return profile;
}

export async function markRulesTriggered(domain: string, ruleIds: string[], count: number): Promise<void> {
  if (!ruleIds.length && count === 0) return;
  await updateState((state) => {
    const now = new Date().toISOString();
    const profile = touchProfile(state, domain);
    profile.hiddenToday += count;
    profile.lifetimeHidden += count;
    for (const rule of state.rules) {
      if (ruleIds.includes(rule.id)) {
        rule.triggerCount += 1;
        rule.lastTriggeredAt = now;
      }
    }
  });
}

export async function createBackup(reason: BackupSnapshot["reason"]): Promise<BackupSnapshot> {
  const state = await getState();
  const backup: BackupSnapshot = {
    id: uid("backup"),
    createdAt: new Date().toISOString(),
    reason,
    state: { ...state, backups: [] }
  };
  await updateState((next) => {
    next.backups = [backup, ...next.backups].slice(0, MAX_BACKUPS);
  });
  return backup;
}

export async function importTextRules(text: string): Promise<number> {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  let count = 0;
  await updateState((state) => {
    for (const line of lines) {
      const match = line.match(/^(.+?)##(.+)$/);
      if (!match) continue;
      state.rules.unshift({
        id: uid("rule"),
        domain: match[1],
        selector: match[2],
        createdAt: new Date().toISOString(),
        enabled: true,
        note: "Imported text rule",
        category: match[1] === "*" ? "global" : "custom",
        global: match[1] === "*",
        triggerCount: 0
      });
      count += 1;
    }
  });
  return count;
}

export async function importJsonBackup(text: string): Promise<void> {
  const parsed = JSON.parse(text) as Partial<ClickorsState>;
  if (!parsed || !Array.isArray(parsed.rules)) {
    throw new Error("Invalid Clickors JSON backup.");
  }
  await setState({
    ...defaultState,
    ...parsed,
    backups: Array.isArray(parsed.backups) ? parsed.backups : [],
    profiles: parsed.profiles ?? {},
    settings: { ...defaultState.settings, ...(parsed.settings ?? {}) }
  });
  await createBackup("import");
}
