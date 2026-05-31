import type { SelectorCandidate } from "../shared/types";

export class PickerOverlay {
  private box = document.createElement("div");
  private tooltip = document.createElement("div");
  private root = document.createElement("div");

  constructor() {
    this.root.id = "clickors-root";
    const shadow = this.root.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = `
      :host { all: initial; }
      .box { position: fixed; z-index: 2147483646; pointer-events: none; border: 2px solid #6ee7ff; background: rgb(110 231 255 / 14%); border-radius: 6px; box-shadow: 0 0 0 99999px rgb(0 0 0 / 12%), 0 8px 28px rgb(0 0 0 / 26%); transition: all 80ms ease; }
      .tip { position: fixed; z-index: 2147483647; max-width: 420px; pointer-events: none; font: 12px/1.4 ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif; color: #e8fbff; background: #070b12; border: 1px solid rgb(110 231 255 / 36%); border-radius: 8px; padding: 8px 10px; box-shadow: 0 12px 36px rgb(0 0 0 / 34%); }
      .selector { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #86efac; }
      .muted { color: #8b98a8; }
    `;
    this.box.className = "box";
    this.tooltip.className = "tip";
    shadow.append(style, this.box, this.tooltip);
  }

  mount(): void {
    if (!this.root.isConnected) document.documentElement.append(this.root);
  }

  unmount(): void {
    this.root.remove();
  }

  update(target: Element, candidate: SelectorCandidate, similarCount: number): void {
    const rect = target.getBoundingClientRect();
    this.box.style.left = `${Math.max(0, rect.left)}px`;
    this.box.style.top = `${Math.max(0, rect.top)}px`;
    this.box.style.width = `${Math.max(0, rect.width)}px`;
    this.box.style.height = `${Math.max(0, rect.height)}px`;
    this.tooltip.style.left = `${Math.min(window.innerWidth - 440, Math.max(8, rect.left))}px`;
    this.tooltip.style.top = `${Math.max(8, rect.top - 72)}px`;
    this.tooltip.innerHTML = `
      <strong>Click to hide</strong>
      <span class="selector">${candidate.selector}</span>
      <span class="muted">${Math.round(candidate.confidence * 100)}% confidence · ${candidate.reason}${similarCount > 1 ? ` · ${similarCount} similar` : ""}</span>
    `;
  }
}
