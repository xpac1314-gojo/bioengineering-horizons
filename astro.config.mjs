import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import tailwind from 'tailwindcss'
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.BASE_PATH || '/',
  output: 'static',
  integrations: [react(), sitemap()],
  vite: {
    css: {
      postcss: {
        plugins: [
          tailwind({
            content: ['./src/**/*.{astro,tsx}'],
            corePlugins: { preflight: false },
          }),
        ],
      },
    },
  },
})
