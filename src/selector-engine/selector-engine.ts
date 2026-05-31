import type { SelectorCandidate } from "../shared/types";

const BAD_CLASS_PARTS = [
  /^css-/,
  /^sc-/,
  /^jsx-/,
  /^_[a-z0-9]{5,}$/i,
  /^[a-z0-9_-]{12,}$/i,
  /emotion/i,
  /tailwind/i,
  /^hover:/,
  /^md:/,
  /^lg:/
];

const STABLE_ATTRS = ["data-testid", "data-test", "data-cy", "data-qa", "aria-label", "role", "name", "title"];

function cssEscape(value: string): string {
  return typeof CSS !== "undefined" && typeof CSS.escape === "function"
    ? CSS.escape(value)
    : value.replace(/["\\#.:,[\]>+~*]/g, "\\$&");
}

function isStableClass(name: string): boolean {
  if (name.length < 3) return false;
  if (BAD_CLASS_PARTS.some((pattern) => pattern.test(name))) return false;
  if (/^\d+$/.test(name)) return false;
  return true;
}

function unique(selector: string, root: ParentNode): boolean {
  try {
    return root.querySelectorAll(selector).length === 1;
  } catch {
    return false;
  }
}

function tagOf(element: Element): string {
  return element.tagName.toLowerCase();
}

function structuralPath(element: Element, root: ParentNode): SelectorCandidate {
  const parts: string[] = [];
  let current: Element | null = element;
  while (current && current !== root && current.nodeType === Node.ELEMENT_NODE) {
    let part = tagOf(current);
    const parent = current.parentElement;
    if (parent) {
      const sameTag = [...parent.children].filter((child) => tagOf(child) === part);
      if (sameTag.length > 1) part += `:nth-of-type(${sameTag.indexOf(current) + 1})`;
    }
    parts.unshift(part);
    const selector = parts.join(" > ");
    if (unique(selector, root)) return { selector, confidence: 0.46, reason: "Unique structural path" };
    current = current.parentElement;
  }
  return { selector: parts.join(" > "), confidence: 0.32, reason: "Structural fallback" };
}

export function generateSelector(element: Element, root: ParentNode = document): SelectorCandidate {
  const tag = tagOf(element);
  const candidates: SelectorCandidate[] = [];

  const id = element.getAttribute("id");
  if (id && !/[0-9a-f]{8,}/i.test(id)) {
    candidates.push({ selector: `#${cssEscape(id)}`, confidence: 0.98, reason: "Stable element id" });
    candidates.push({ selector: `${tag}#${cssEscape(id)}`, confidence: 0.97, reason: "Stable element id with tag" });
  }

  for (const attr of STABLE_ATTRS) {
    const value = element.getAttribute(attr);
    if (value && value.length < 80) {
      candidates.push({ selector: `${tag}[${attr}="${cssEscape(value)}"]`, confidence: 0.91, reason: `Stable ${attr} attribute` });
      candidates.push({ selector: `[${attr}="${cssEscape(value)}"]`, confidence: 0.88, reason: `Stable ${attr} attribute` });
    }
  }

  const classes = [...element.classList].filter(isStableClass).slice(0, 3);
  if (classes.length) {
    candidates.push({
      selector: `${tag}.${classes.map(cssEscape).join(".")}`,
      confidence: 0.76,
      reason: "Stable class signature"
    });
    candidates.push({
      selector: `.${classes.map(cssEscape).join(".")}`,
      confidence: 0.7,
      reason: "Stable classes"
    });
  }

  candidates.push(structuralPath(element, root));
  return candidates.sort((a, b) => b.confidence - a.confidence).find((candidate) => unique(candidate.selector, root)) ?? candidates[0];
}

export function findSimilarElements(element: Element, root: ParentNode = document): Element[] {
  const tag = tagOf(element);
  const stableClasses = [...element.classList].filter(isStableClass);
  const probes = [
    stableClasses.length ? `${tag}.${stableClasses.slice(0, 2).map(cssEscape).join(".")}` : "",
    ...STABLE_ATTRS.map((attr) => {
      const value = element.getAttribute(attr);
      return value ? `${tag}[${attr}="${cssEscape(value)}"]` : "";
    })
  ].filter(Boolean);

  for (const selector of probes) {
    try {
      const matches = [...root.querySelectorAll(selector)];
      if (matches.length > 1 && matches.length <= 200) return matches;
    } catch {
      continue;
    }
  }
  return [element];
}
