import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  integrations: [mdx(), sitemap({
    filter: url => !/^\/(account|site|search|404)(?:\/|\.|$)/.test(new URL(url).pathname),
  })],
  site: 'https://yjatlas.com',
  build: {
    assets: 'assets'
  }
});
