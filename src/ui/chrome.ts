import type { RuntimeCommand } from "../shared/types";

export async function activeTab(): Promise<chrome.tabs.Tab | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

export async function sendToActiveTab(command: RuntimeCommand): Promise<unknown> {
  const tab = await activeTab();
  if (!tab?.id) return undefined;
  return chrome.tabs.sendMessage(tab.id, command);
}

export async function openExtensionPage(path: string): Promise<void> {
  await chrome.tabs.create({ url: chrome.runtime.getURL(path) });
}
