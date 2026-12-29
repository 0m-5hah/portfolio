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
});
