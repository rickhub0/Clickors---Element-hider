import type { ClickorsState } from "../shared/types";

export const defaultState: ClickorsState = {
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
