import { createBackup, getState, updateState } from "../storage/store";

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  const state = await getState();
  await updateState((next) => {
    next.settings = { ...state.settings };
  });
  if (reason === "install") await createBackup("auto");
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  void (async () => {
    if (message?.type === "state:get") sendResponse(await getState());
    if (message?.type === "backup:create") sendResponse(await createBackup("manual"));
  })();
  return true;
});

chrome.commands?.onCommand?.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab.id) return;
  if (command === "start-picker") await chrome.tabs.sendMessage(tab.id, { name: "picker:start" });
  if (command === "undo") await chrome.tabs.sendMessage(tab.id, { name: "undo" });
});
