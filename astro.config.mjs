// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import optimizeHtml from './src/integrations/optimize-html.ts';

export default defineConfig({
  site: 'https://rafinha.dev',
  output: 'static',
  trailingSlash: 'never',
  build: {
    format: 'file',
    inlineStylesheets: 'always',
  },
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Inter',
      cssVariable: '--font-inter',
      fallbacks: ['Arial', 'sans-serif'],
      options: { variants: [{ src: ['./src/assets/fonts/inter.woff2'], weight: '400 700', style: 'normal' }] },
    },
    {
      provider: fontProviders.local(),
      name: 'Space Grotesk',
      cssVariable: '--font-space-grotesk',
      fallbacks: ['Arial', 'sans-serif'],
      options: { variants: [{ src: ['./src/assets/fonts/space-grotesk.woff2'], weight: '500 700', style: 'normal' }] },
    },
    {
      provider: fontProviders.local(),
      name: 'JetBrains Mono',
      cssVariable: '--font-jetbrains-mono',
      fallbacks: ['monospace'],
      options: { variants: [{ src: ['./src/assets/fonts/jetbrains-mono.woff2'], weight: '400 700', style: 'normal' }] },
    },
  ],
  image: {
    service: { entrypoint: 'astro/assets/services/sharp' },
  },
  integrations: [optimizeHtml()],
  vite: {
    plugins: [tailwindcss()],
  },
});
