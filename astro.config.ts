import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

// No `server` block: the dev and preview servers must stay on localhost.
export default defineConfig({
  site: 'https://blerargh.github.io',
  base: '/blerargh',
  vite: { plugins: [tailwindcss()] },
  // The toolbar floats over the page text while reviewing the page in the dev server.
  devToolbar: { enabled: false },
  // The site has no Markdown; this stops Shiki's inline styles from clashing with the CSP.
  markdown: { syntaxHighlight: false },
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
      ],
    },
  },
});
