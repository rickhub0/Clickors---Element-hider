export function getHostname(url = location.href): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "global";
  }
}

export function todayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function uid(prefix = "rule"): string {
  return `${prefix}_${Date.now().toString(36)}_${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`;
}
