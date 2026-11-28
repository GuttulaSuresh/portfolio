export type Theme = "light" | "dark";

/** Sets the theme on <html> and remembers it; storage can be blocked, which is fine. */
export function applyTheme(t: Theme, btn?: HTMLElement) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem("theme", t); } catch { /* private mode or blocked storage */ }
  if (btn) {
    btn.setAttribute("aria-pressed", String(t === "dark"));
    btn.textContent = t === "dark" ? "light page" : "dark page";
  }
}

export function initThemeToggle(btn: HTMLElement) {
  let t: Theme = "light";
  try { if (localStorage.getItem("theme") === "dark") t = "dark"; } catch { /* default light */ }
  applyTheme(t, btn);
  btn.addEventListener("click", () => { t = t === "dark" ? "light" : "dark"; applyTheme(t, btn); });
}
