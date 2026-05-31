# Clickors

Clickors is a professional Chrome MV3 element hiding and page customization extension. It is not an ad blocker; it stores cosmetic rules locally and applies them to the page DOM.

## Develop

```bash
npm install
npm run build
```

Then load `dist` as an unpacked extension in Chrome.

Important: load `C:\Users\A\Documents\Codex\clickors\dist`, not the project source folder. Chrome needs the compiled Manifest V3 files from `dist`.

## GitHub

This repository is Chrome-focused. `dist` is included so the extension can be loaded directly in Chrome after download. Do not commit `node_modules`; it is generated locally.

## Included

- Element picker and temporary zapper.
- Selector preview overlay.
- Similar element detection.
- Undo stack.
- Rule dashboard with search, sorting, enable, category, note, delete.
- Per-domain profiles and local stats.
- Global/text rule import and JSON export.
- Manual backup and restore.
- Settings page.
- Shadow DOM traversal for open roots and all-frame content script registration.

See `docs/ARCHITECTURE.md` for architecture, schema, UX flows, edge cases, and security notes.
