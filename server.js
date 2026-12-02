import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildHtml } from './scripts/build.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');

let builtHtml = '';
function refreshBuiltHtml() {
  builtHtml = buildHtml();
  try {
    fs.writeFileSync(path.join(__dirname, 'index.html'), builtHtml, 'utf8');
  } catch {}
}
refreshBuiltHtml();

app.use('/icons', express.static(path.join(__dirname, 'icons'), {
  maxAge: '1d',
}));

app.get('/manifest.webmanifest', (_req, res) => {
  res.type('application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'manifest.webmanifest'));
});

app.get('/sw.js', (_req, res) => {
  res.type('application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(__dirname, 'sw.js'));
});

app.get(['/', '/index.html'], (_req, res) => {
  res.type('text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.send(builtHtml);
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
