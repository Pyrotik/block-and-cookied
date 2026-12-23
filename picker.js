(() => {
  if (window.__bcStop) { window.__bcStop(); return; } // run again = toggle off

  const box = document.createElement("div");
  box.style.cssText =
    "position:fixed;z-index:2147483646;pointer-events:none;outline:2px solid #ff3b3b;" +
    "background:rgba(255,59,59,.12);display:none;";
  const hint = document.createElement("div");
  hint.textContent = "Block mode: click to remove  |  \u2191/\u2193 grow/shrink selection  |  Esc to exit";
  hint.style.cssText =
    "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483647;" +
    "background:#111;color:#fff;padding:8px 14px;border-radius:8px;font:13px system-ui,sans-serif;" +
    "pointer-events:none;box-shadow:0 4px 16px #0006;";
  document.documentElement.append(box, hint);

  const prevCursor = document.documentElement.style.cursor;
  document.documentElement.style.cursor = "crosshair";

  let target = null;
  let stack = [];

  const ok = (el) => el && el !== document.body && el !== document.documentElement && el !== box && el !== hint;

  function draw() {
    if (!target) { box.style.display = "none"; return; }
    const r = target.getBoundingClientRect();
    Object.assign(box.style, {
      display: "block", left: r.left + "px", top: r.top + "px",
      width: r.width + "px", height: r.height + "px",
    });
  }

  function selectorFor(el) {
    const parts = [];
    let cur = el;
    while (cur && cur.nodeType === 1 && cur !== document.documentElement) {
      if (cur.id && document.querySelectorAll("#" + CSS.escape(cur.id)).length === 1) {
        parts.unshift("#" + CSS.escape(cur.id));
        break;
      }
      let part = cur.tagName.toLowerCase();
      const parent = cur.parentElement;
      if (parent) {
        const sibs = [...parent.children].filter((c) => c.tagName === cur.tagName);
        if (sibs.length > 1) part += `:nth-of-type(${sibs.indexOf(cur) + 1})`;
      }
      parts.unshift(part);
      cur = parent;
    }
    return parts.join(" > ");
  }

  const kill = (e) => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };

  function onMove(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (ok(el) && el !== target) { target = el; stack = []; draw(); }
  }

  async function onClick(e) {
    kill(e);
    if (!ok(target)) return;
    const sel = selectorFor(target);
    target.style.setProperty("display", "none", "important");
    target = null; stack = []; draw();
    try {
      const { blocked = {} } = await chrome.storage.local.get("blocked");
      const list = (blocked[location.hostname] = blocked[location.hostname] || []);
      if (!list.includes(sel)) list.push(sel);
      await chrome.storage.local.set({ blocked });
    } catch (_) {}
  }

  function onKey(e) {
    if (e.key === "Escape") { kill(e); stop(); }
    else if (e.key === "ArrowUp" && target) {
      kill(e);
      const p = target.parentElement;
      if (ok(p)) { stack.push(target); target = p; draw(); }
    } else if (e.key === "ArrowDown" && stack.length) {
      kill(e);
      target = stack.pop(); draw();
    }
  }

  const swallow = ["mousedown", "mouseup", "pointerdown", "pointerup", "auxclick", "dblclick"];

  function stop() {
    window.removeEventListener("mousemove", onMove, true);
    window.removeEventListener("click", onClick, true);
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("scroll", draw, true);
    swallow.forEach((t) => window.removeEventListener(t, kill, true));
    document.documentElement.style.cursor = prevCursor;
    box.remove(); hint.remove();
    window.__bcStop = null;
  }

  window.addEventListener("mousemove", onMove, true);
  window.addEventListener("click", onClick, true);
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("scroll", draw, true);
  swallow.forEach((t) => window.addEventListener(t, kill, true));
  window.__bcStop = stop;
})();
