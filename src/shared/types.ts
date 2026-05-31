export type RuleCategory = "ads" | "cookie" | "newsletter" | "chat" | "social" | "custom" | "global";

export type SortKey = "createdAt" | "domain" | "category" | "enabled";

export interface ClickorsRule {
  id: string;
  domain: string;
  selector: string;
  createdAt: string;
  enabled: boolean;
  note: string;
  category: RuleCategory;
  global: boolean;
  triggerCount: number;
  lastTriggeredAt?: string;
}

export interface DomainProfile {
  domain: string;
  enabled: boolean;
  shadowDom: boolean;
  iframeSupport: boolean;
  hiddenToday: number;
  lifetimeHidden: number;
  lastVisitedAt: string;
}

export interface BackupSnapshot {
  id: string;
  createdAt: string;
  reason: "auto" | "manual" | "import";
  state: ClickorsState;
}

export interface ClickorsSettings {
  enabled: boolean;
  theme: "dark" | "light" | "system";
  selectorMode: "balanced" | "strict" | "structural";
  autoBackup: boolean;
  shadowDom: boolean;
  iframeSupport: boolean;
  developerMode: boolean;
  highContrast: boolean;
}

export interface ClickorsStats {
  totalRules: number;
  domainsManaged: number;
  lifetimeHidden: number;
  hiddenOnPage: number;
  rulesTriggeredToday: number;
}

export interface ClickorsState {
  schemaVersion: 1;
  rules: ClickorsRule[];
  profiles: Record<string, DomainProfile>;
  backups: BackupSnapshot[];
  settings: ClickorsSettings;
  stats: ClickorsStats;
}

export interface SelectorCandidate {
  selector: string;
  confidence: number;
  reason: string;
}

export type CommandName =
  | "picker:start"
  | "zapper:start"
  | "preview:toggle"
  | "undo"
  | "rules:apply"
  | "stats:get";

export interface RuntimeCommand {
  name: CommandName;
  payload?: unknown;
}
