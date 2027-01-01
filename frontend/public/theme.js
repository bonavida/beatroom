// Runs before the first paint, so the page never flashes in another theme. It is not in the page because the
// content security policy forbids scripts there, and not in the app because that one starts later.
// The key, the names and the icons match src/features/theme/utils/theme.ts.
(() => {
  let saved = null;
  try {
    saved = localStorage.getItem("beatroom:theme");
  } catch {
    // Storage can be blocked. The device setting still applies.
  }
  const device = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  const isKnown = ["light", "dark", "yellow"].includes(saved);
  const theme = isKnown ? saved : device;
  document.documentElement.dataset.theme = theme;
  document.querySelector('link[rel="icon"]').href = `/favicon-${theme}.svg`;
})();
