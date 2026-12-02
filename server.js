import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');

app.use('/icons', express.static(path.join(__dirname, 'icons'), {
  maxAge: '1d',
}));

app.use('/src/phonetics', express.static(path.join(__dirname, 'src/phonetics'), {
  setHeaders: res => res.setHeader('Cache-Control', 'no-store'),
}));

app.use('/public/assets', express.static(path.join(__dirname, 'public/assets'), {
  setHeaders: res => res.setHeader('Cache-Control', 'no-cache'),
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
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
