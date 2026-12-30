// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://omshahinfo.com',
  trailingSlash: 'ignore',
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404'),
    }),
  ],
  build: {
    // CSS is small (about 10 KB gzipped), so inline it and remove render-blocking requests.
    inlineStylesheets: 'always',
  },
  vite: {
    server: {
      // Generated output and capture tooling change thousands of files; watching them makes the dev
      // server reload (and can trip an Astro logger bug) for nothing.
      watch: { ignored: ['**/.scratch/**', '**/dist-showcases/**', '**/tools/**', '**/.loopi-capture/**'] },
    },
  },
});
