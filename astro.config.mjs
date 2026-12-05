// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import preact from '@astrojs/preact';

// https://astro.build/config
// output 'static': todo el sitio se prerenderiza igual que antes.
// Sólo las rutas con `export const prerender = false` (la API de /admin) corren en Cloudflare.
export default defineConfig({
  output: 'static',
  adapter: cloudflare({ imageService: 'passthrough' }),
  integrations: [preact()],
});
