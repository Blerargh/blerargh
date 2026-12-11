import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

// No `server` block: the dev and preview servers must stay on localhost.
export default defineConfig({
  site: 'https://blerargh.github.io',
  base: '/blerargh',
  vite: { plugins: [tailwindcss()] },
  // The toolbar floats over the page text while reviewing the page in the dev server.
  devToolbar: { enabled: false },
});
