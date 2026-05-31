# Clickors Architecture

Clickors is a Manifest V3 cosmetic filtering extension. It never blocks network requests; it applies local visual rules to the DOM.

## Product Architecture

```mermaid
flowchart LR
  Popup["Popup UI"] --> Runtime["Chrome runtime messages"]
  Dashboard["Dashboard"] --> Storage["chrome.storage.local"]
  Settings["Settings"] --> Storage
  Runtime --> Content["Content script"]
  Content --> Selector["Selector engine"]
  Content --> Page["Page DOM, Shadow DOM, iframes"]
  Content --> Storage
  Background["Service worker"] --> Storage
```

## Folder Structure

- `src/background`: MV3 service worker and extension lifecycle.
- `src/content`: picker, zapper, preview, undo, live DOM monitoring, rule application.
- `src/popup`: fast popup controls and per-domain stats.
- `src/dashboard`: full rule, domain, import/export, and backup management.
- `src/settings`: options page.
- `src/selector-engine`: resilient selector generation and similar element detection.
- `src/storage`: typed schema, migrations-ready state access, import/export, backups.
- `src/ui`: small shared browser-extension UI helpers.
- `public`: manifest and static assets copied into `dist`.

## Storage Schema

`chrome.storage.local["clickors.state"]` contains:

- `rules`: `{ id, domain, selector, createdAt, enabled, note, category, global, triggerCount, lastTriggeredAt }`.
- `profiles`: per-domain `{ enabled, shadowDom, iframeSupport, hiddenToday, lifetimeHidden, lastVisitedAt }`.
- `backups`: capped local snapshots.
- `settings`: theme, selector mode, backups, Shadow DOM, iframe, developer, contrast.
- `stats`: derived totals for dashboard and popup.

## UX Flows

```mermaid
sequenceDiagram
  participant User
  participant Popup
  participant Content
  participant Storage
  User->>Popup: Click Picker
  Popup->>Content: picker:start
  User->>Content: Hover element
  Content->>Content: Generate selector + similar matches
  User->>Content: Click element
  Content->>Storage: Save rule
  Content->>Content: Hide element(s), push undo
```

```mermaid
sequenceDiagram
  participant User
  participant Dashboard
  participant Storage
  User->>Dashboard: Disable or edit rule
  Dashboard->>Storage: Persist change
  User->>Popup: Preview / apply
  Popup->>Content: rules:apply
```

## Component Hierarchy

- Popup: `PowerButton`, `StatsStrip`, `ToolGrid`, `FooterMeta`.
- Dashboard: `OverviewMetrics`, `RulesTable`, `DomainList`, `ImportExportPanel`, `BackupList`.
- Settings: `SettingsShell`, `SelectSetting`, `ToggleSetting`.
- Content UI: isolated Shadow DOM `PickerOverlay`.

## Feature Specifications

- Element Picker: hover highlight, selector tooltip, similar-element prompt, persistent rule.
- Element Zapper: instant temporary hide, no storage.
- Preview Mode: toggles hidden class application to compare before/after.
- Undo System: in-page undo stack for picker and zapper actions.
- Rule Management: enable, edit note/category, delete, search, sort.
- Domain Profiles: domain-scoped rule filtering and local stats.
- Global Rules: `domain: "*"` rules imported with `*##selector` or saved as global.
- Selector Engine: stable IDs, stable attributes, semantic attributes, filtered class signatures, structural fallback.
- Shadow DOM: open shadow roots are queried recursively.
- Iframes: manifest uses `all_frames`; same-origin and allowed frames receive the content script.
- Live Monitoring: debounced `MutationObserver` reapplies cosmetic rules on SPA updates.
- Import/Export: JSON backup and `domain##selector` text rules via clipboard/dashboard.
- Backups: capped local snapshots, manual and install-time auto backup.
- Analytics: local-only counters; no telemetry.

## Implementation Plan

1. Harden selector scoring with site fixtures and false-positive tests.
2. Add storage migrations when `schemaVersion` changes.
3. Add richer preview confirmation UI instead of `confirm`.
4. Add declarative keyboard shortcuts in `manifest.commands`.
5. Add Playwright extension smoke tests against fixture pages.
6. Package store assets and Chrome Web Store privacy copy.

## Edge Cases

- Never hide `html` or `body`.
- Ignore generated class names and long hashes when possible.
- Open Shadow DOM is supported; closed Shadow DOM cannot be inspected by extensions.
- Cross-origin iframe behavior depends on Chrome extension frame injection permissions.
- SPAs can recreate hidden nodes; mutation handling is debounced to avoid CPU spikes.
- Sites with strict CSP are handled through content-script JS and injected CSS class, not inline page scripts.

## Security Review

- No remote code execution or remote assets.
- No telemetry, analytics upload, or external network calls.
- Uses `chrome.storage.local` only.
- Uses `activeTab`, `storage`, `tabs`, and host permissions because content scripts must run across pages.
- Selector import is stored as text and used only with `querySelectorAll`; invalid selectors fail closed.
- Dashboard restore requires confirmation.
