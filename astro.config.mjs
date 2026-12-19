// @ts-check
import { defineConfig } from 'astro/config';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  // Wird beim Deployment von GitHub Pages gesetzt (siehe .github/workflows/deploy.yml).
  // Ohne eigene Domain: https://ljstroemsdoerfer.github.io + /ai-for-teachers
  // Mit eigener Domain: https://deine-domain.de + leerer Basispfad (passiert automatisch)
  site: process.env.SITE_URL || 'https://ljstroemsdoerfer.github.io',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  output: 'static',
});
