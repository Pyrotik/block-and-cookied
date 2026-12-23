// Re-hides previously blocked elements for this site on every page load.
(() => {
  const host = location.hostname;
  const style = document.createElement("style");
  style.id = "__bc_blocked_style";

  function render(blocked) {
    const sels = (blocked && blocked[host]) || [];
    style.textContent = sels.length ? sels.join(",\n") + " { display: none !important; }" : "";
  }

  chrome.storage.local.get("blocked").then((d) => render(d.blocked));
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.blocked) render(changes.blocked.newValue);
  });

  (document.head || document.documentElement).appendChild(style);
})();
