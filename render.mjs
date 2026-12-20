// usage: node render.mjs <outdir> <frames: "a-b" or "1,2,3"> [step] [quality]
// Optional env: WORKERS=2 (parallel Chromium pages), RESUME=1, WEB=web
import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';

const [, , outdir, spec, step = '1', qual = '0.96'] = process.argv;
fs.mkdirSync(outdir, { recursive: true });

let frames = [];
for (const part of spec.split(',')) {
  if (part.includes('-')) {
    const [a, b] = part.split('-').map(Number);
    for (let f = a; f <= b; f += +step) frames.push(f);
  } else if (part.trim() !== '') {
    frames.push(+part);
  }
}

if (process.env.RESUME) {
  frames = frames.filter((f) => !fs.existsSync(path.join(outdir, `f${String(f).padStart(4, '0')}.jpg`)));
}
if (!frames.length) {
  console.log('nothing to render (all frames already exist)');
  process.exit(0);
}

const root = process.env.WEB || path.resolve('web');
const srv = http.createServer((q, s) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' });
  fs.createReadStream(p).pipe(s);
}).listen(0);
await new Promise((r) => srv.on('listening', r));
const url = `http://localhost:${srv.address().port}/index.html${process.env.HASH || ''}`;

const workers = Math.max(1, Math.min(frames.length, +(process.env.WORKERS || '1')));
const t0 = Date.now();
let done = 0;
let cursor = 0;

async function runWorker(wid) {
  const b = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  pg.on('console', (m) => console.log(`W${wid} PAGE`, m.text()));
  pg.on('pageerror', (e) => { console.error(`W${wid} ERR`, e.message); process.exitCode = 1; });
  await pg.goto(url);
  await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 180000 });
  if (await pg.evaluate(() => window.err)) {
    console.error(`W${wid} page error`);
    await b.close();
    process.exit(1);
  }
  while (true) {
    const idx = cursor++;
    if (idx >= frames.length) break;
    const f = frames[idx];
    const d = await pg.evaluate(([fr, q]) => {
      if (window.location.hash === '#nd') window.DEBUG_ND = 1;
      if (window.location.hash === '#e') window.DEBUG_E = 1;
      window.renderFrame(fr);
      return document.getElementById('c').toDataURL('image/jpeg', q);
    }, [f, +qual]);
    fs.writeFileSync(path.join(outdir, `f${String(f).padStart(4, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
    done++;
    if (done % 25 === 0 || done === frames.length) {
      const rate = ((Date.now() - t0) / done / 1000).toFixed(2);
      console.log(`progress ${done}/${frames.length} (${rate} s/frame wall)`);
    }
  }
  await b.close();
}

await Promise.all(Array.from({ length: workers }, (_, i) => runWorker(i + 1)));
console.log(`done ${frames.length} frames with ${workers} worker(s), ${((Date.now() - t0) / frames.length / 1000).toFixed(2)} s/frame`);
srv.close();
