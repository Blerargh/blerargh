// The storage key and values must match the inline pre-paint script in src/layouts/Base.astro.
document.querySelector('[data-theme-toggle]')?.addEventListener('click', () => {
  const root = document.documentElement;
  const systemLight = matchMedia('(prefers-color-scheme: light)').matches;
  const inUse = root.dataset.theme ?? (systemLight ? 'light' : 'dark');
  root.dataset.theme = inUse === 'light' ? 'dark' : 'light';
  try {
    localStorage.setItem('theme', root.dataset.theme);
  } catch {
    // Storage can be blocked; the choice then lasts for the page view.
  }
});
