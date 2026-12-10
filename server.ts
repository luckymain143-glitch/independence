import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createApiApp } from './serverApp.ts';
import { injectRouteSeoIntoHtml, resolvePathToRoute } from './src/data/seoConfig.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = createApiApp();
const PORT = Number(process.env.PORT) || 3000;

function isPageHtmlRoute(reqPath: string): boolean {
  if (
    reqPath.startsWith('/api') ||
    reqPath.startsWith('/@') ||
    reqPath.startsWith('/src/') ||
    reqPath.startsWith('/assets/') ||
    reqPath.startsWith('/node_modules/') ||
    reqPath === '/sitemap.xml' ||
    reqPath === '/robots.txt'
  ) {
    return false;
  }
  return path.extname(reqPath) === '';
}

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  // Normalize non-root trailing slashes (matches vercel.json trailingSlash: false)
  app.use((req, res, next) => {
    if (req.method === 'GET' && req.path.length > 1 && req.path.endsWith('/')) {
      const target = req.path.replace(/\/+$/, '') || '/';
      const query = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      res.redirect(301, `${target}${query}`);
      return;
    }
    next();
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    app.use(async (req, res, next) => {
      if (req.method !== 'GET' || !isPageHtmlRoute(req.path)) {
        next();
        return;
      }
      try {
        const rawTemplate = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const resolved = resolvePathToRoute(req.path);
        const withSeo = injectRouteSeoIntoHtml(rawTemplate, resolved);
        const html = await vite.transformIndexHtml(req.originalUrl, withSeo);
        res
          .status(resolved === '/404' ? 404 : 200)
          .set({ 'Content-Type': 'text/html; charset=utf-8' })
          .end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { extensions: ['html'] }));
    app.get('*', (_req, res) => {
      const notFoundPath = path.join(distPath, '404.html');
      if (fs.existsSync(notFoundPath)) {
        res.status(404).sendFile(notFoundPath);
      } else {
        res.status(404).sendFile(path.join(distPath, 'index.html'));
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`INDEPENDENCE FMCG server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
