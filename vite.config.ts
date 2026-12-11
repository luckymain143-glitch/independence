import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import {
  CANONICAL_ORIGIN,
  STATIC_VALID_ROUTES,
  getSitemapEntries,
  injectRouteSeoIntoHtml,
} from './src/data/seoConfig.ts';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets and generates per-route pre-rendered HTML files,
      // 404.html, sitemap.xml, and robots.txt so every indexable route emits
      // its own self-referencing canonical, metadata, JSON-LD, and semantic HTML.
      {
        name: 'copy-unbundled-assets-and-prerender-seo',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }

          const templatePath = path.join(distDir, 'index.html');
          if (!fs.existsSync(templatePath)) {
            return;
          }

          const templateHtml = fs.readFileSync(templatePath, 'utf-8');

          // 1. Pre-render every valid route (including root '/' and all subroutes)
          for (const route of STATIC_VALID_ROUTES) {
            const rendered = injectRouteSeoIntoHtml(templateHtml, route);
            if (route === '/') {
              fs.writeFileSync(templatePath, rendered, 'utf-8');
            } else {
              const outFile = path.join(distDir, `${route.slice(1)}.html`);
              fs.mkdirSync(path.dirname(outFile), { recursive: true });
              fs.writeFileSync(outFile, rendered, 'utf-8');
            }
          }

          // 2. Write dedicated 404.html with noindex and no '/' canonical
          const notFoundHtml = injectRouteSeoIntoHtml(templateHtml, '/404');
          fs.writeFileSync(path.join(distDir, '404.html'), notFoundHtml, 'utf-8');

          // 3. Write static sitemap.xml & robots.txt matching Express endpoints
          const lastmod = new Date().toISOString().split('T')[0];
          const sitemapEntries = getSitemapEntries();
          const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries
  .map(
    (entry) => `  <url>
    <loc>${CANONICAL_ORIGIN}${entry.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;
          fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');

          const robotsTxt = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /track\nDisallow: /api/\n\nSitemap: ${CANONICAL_ORIGIN}/sitemap.xml\n`;
          fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf-8');
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) {
              return undefined;
            }
            if (
              id.includes('/node_modules/react/') ||
              id.includes('/node_modules/react-dom/') ||
              id.includes('/node_modules/scheduler/')
            ) {
              return 'react-vendor';
            }
            if (id.includes('/node_modules/@supabase/')) {
              return 'supabase-vendor';
            }
            if (id.includes('/node_modules/lucide-react/')) {
              return 'icons-vendor';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
