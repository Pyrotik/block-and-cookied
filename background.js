chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: "block-element", title: "Block element", contexts: ["all"] });
    chrome.contextMenus.create({ id: "cookied", title: "Cookied", contexts: ["all"] });
    chrome.contextMenus.create({ id: "unblock-site", title: "Unblock all on this site", contexts: ["all"] });
  });
});

function toast(tabId, text) {
  chrome.scripting.executeScript({
    target: { tabId },
    args: [text],
    func: (msg) => {
      const t = document.createElement("div");
      t.textContent = msg;
      t.style.cssText =
        "position:fixed;bottom:24px;right:24px;z-index:2147483647;background:#111;color:#fff;" +
        "padding:10px 16px;border-radius:8px;font:14px system-ui,sans-serif;box-shadow:0 4px 16px #0006;";
      document.documentElement.appendChild(t);
      setTimeout(() => t.remove(), 2500);
    },
  }).catch(() => {});
}

async function cookied(tab) {
  const host = new URL(tab.url).hostname;
  const labels = host.split(".");
  const domains = [];
  for (let i = 0; i <= Math.max(0, labels.length - 2); i++) {
    domains.push(labels.slice(i).join("."));
  }

  const seen = new Map();
  for (const domain of domains) {
    const list = await chrome.cookies.getAll({ domain });
    for (const c of list) seen.set(`${c.name}|${c.domain}|${c.path}|${c.storeId}`, c);
  }

  let removed = 0;
  for (const c of seen.values()) {
    const url = `http${c.secure ? "s" : ""}://${c.domain.replace(/^\./, "")}${c.path}`;
    const res = await chrome.cookies.remove({
      url,
      name: c.name,
      storeId: c.storeId,
      partitionKey: c.partitionKey,
    });
    if (res) removed++;
  }
  toast(tab.id, `Cookied: ${removed} cookie${removed === 1 ? "" : "s"} gone from ${host}`);
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab || !/^https?:/.test(tab.url || "")) return;

  if (info.menuItemId === "block-element") {
    chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["picker.js"] });
  } else if (info.menuItemId === "cookied") {
    cookied(tab);
  } else if (info.menuItemId === "unblock-site") {
    const host = new URL(tab.url).hostname;
    const { blocked = {} } = await chrome.storage.local.get("blocked");
    delete blocked[host];
    await chrome.storage.local.set({ blocked });
    toast(tab.id, "Unblocked. Reload to bring everything back.");
  }
});
