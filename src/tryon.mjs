// Prepares the "Try on" overlays: for every product photo, cuts the outfit out of the picture
// (removes the background, face, hair and skin) and records where the model's shoulders and hips are.
// The live try-on (src/js/tryon.js) then pins that cut-out onto the customer's body in the camera view.
//
// Run with: npm run tryon            (only needed when you add or change product photos)
//           npm run tryon -- --force (redo every product, even ones already prepared)
//
// Needs Google Chrome installed. Works fully on this computer – no photos are uploaded anywhere.
import http from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import puppeteer from 'puppeteer-core';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MP = path.join(root, 'node_modules', '@mediapipe', 'tasks-vision');
const MODELS = path.join(root, '.cache', 'tryon-models');
const PHOTOS = path.join(root, 'src', 'images', 'products');
const OUT_IMG = path.join(root, 'src', 'images', 'tryon');
const OUT_DATA = path.join(root, 'src', 'data', 'tryon.json');
const force = process.argv.includes('--force');
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7).split(',');

const MODEL_URLS = {
  'pose_landmarker_heavy.task': 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/latest/pose_landmarker_heavy.task',
  'selfie_multiclass_256x256.tflite': 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite',
};

const CHROME = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((p) => p && existsSync(p));
if (!CHROME) { console.error('Google Chrome was not found. Install it, or set CHROME_PATH.'); process.exit(1); }

await mkdir(MODELS, { recursive: true });
for (const [file, url] of Object.entries(MODEL_URLS)) {
  const dest = path.join(MODELS, file);
  if (existsSync(dest)) continue;
  console.log('downloading', file, '…');
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not download ${url} (${res.status})`);
  await writeFile(dest, Buffer.from(await res.arrayBuffer()));
}

// ---------------------------------------------------------------- the page that runs the models in Chrome
const PAGE = `<!doctype html><meta charset="utf-8"><body><script type="module">
import { FilesetResolver, PoseLandmarker, ImageSegmenter } from '/mp/vision_bundle.mjs';
const files = await FilesetResolver.forVisionTasks('/mp/wasm');
const pose = await PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: '/models/pose_landmarker_heavy.task' }, runningMode: 'IMAGE', numPoses: 1 });
const seg = await ImageSegmenter.createFromOptions(files, { baseOptions: { modelAssetPath: '/models/selfie_multiclass_256x256.tflite' }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false });
const load = (src) => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });

// Segments a square crop of the photo and adds its "outfit" confidence into the full-size mask.
function segmentCrop(img, W, H, sx, sy, side, acc, cnt, shoulderY) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
  g.drawImage(img, sx, sy, side, side, 0, 0, 512, 512);
  const r = seg.segment(c);
  const m = r.confidenceMasks; // 0 background, 1 hair, 2 body skin, 3 face skin, 4 clothes, 5 others (accessories)
  const mw = m[4].width, mh = m[4].height;
  const clothes = m[4].getAsFloat32Array(), other = m[5].getAsFloat32Array();
  for (let y = 0; y < H; y++) {
    const ly = (y - sy) / side; if (ly < 0 || ly >= 1) continue;
    for (let x = 0; x < W; x++) {
      const lx = (x - sx) / side; if (lx < 0 || lx >= 1) continue;
      // bilinear sample
      const fx = lx * mw - 0.5, fy = ly * mh - 0.5;
      const x0 = Math.max(0, Math.floor(fx)), y0 = Math.max(0, Math.floor(fy));
      const x1 = Math.min(mw - 1, x0 + 1), y1 = Math.min(mh - 1, y0 + 1);
      const ax = Math.min(1, Math.max(0, fx - x0)), ay = Math.min(1, Math.max(0, fy - y0));
      // "others" (accessories) only counts below the shoulders: a dupatta yes, earrings no
      const s = (a, b) => clothes[b * mw + a] + (y > shoulderY ? other[b * mw + a] : 0);
      const v = (s(x0, y0) * (1 - ax) + s(x1, y0) * ax) * (1 - ay) + (s(x0, y1) * (1 - ax) + s(x1, y1) * ax) * ay;
      // weight crop centres more than crop edges, so seams between crops disappear
      const w = Math.min(lx, 1 - lx, ly, 1 - ly) + 0.02;
      acc[y * W + x] += v * w; cnt[y * W + x] += w;
    }
  }
  r.close();
}

window.analyze = async (src) => {
  const photo = await load(src);
  const k = Math.min(1, 1200 / photo.naturalWidth);
  const W = Math.round(photo.naturalWidth * k), H = Math.round(photo.naturalHeight * k);
  const img = document.createElement('canvas'); img.width = W; img.height = H;
  img.getContext('2d').drawImage(photo, 0, 0, W, H);
  const p = pose.detect(img);
  const lm = p.landmarks?.[0];
  if (!lm) return { error: 'no person found' };
  const pick = (i) => ({ x: lm[i].x * W, y: lm[i].y * H, v: lm[i].visibility ?? 1 });
  const points = { ls: pick(11), rs: pick(12), lh: pick(23), rh: pick(24), nose: pick(0), lk: pick(25), rk: pick(26) };

  // Overlapping square crops down the picture, plus the whole picture once, for sharper outlines.
  const acc = new Float32Array(W * H), cnt = new Float32Array(W * H);
  const side = Math.min(W, H);
  const steps = Math.max(1, Math.ceil((H - side) / (side * 0.5)));
  const shoulderY = Math.min(points.ls.y, points.rs.y) - 0.1 * Math.abs(points.ls.x - points.rs.x);
  for (let k = 0; k <= steps; k++) segmentCrop(img, W, H, 0, Math.round((H - side) * (k / steps)), side, acc, cnt, shoulderY);
  if (W > side * 0.6) { const s2 = Math.round(side * 0.6); for (let ky = 0; ky * s2 * 0.5 < H - s2 * 0.5; ky++) for (let kx = 0; kx < 3; kx++) segmentCrop(img, W, H, Math.round((W - s2) * kx / 2), Math.min(H - s2, Math.round(ky * s2 * 0.5)), s2, acc, cnt, shoulderY); }

  const alpha = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const a = cnt[i] ? acc[i] / cnt[i] : 0;
    alpha[i] = Math.min(1, Math.max(0, (a - 0.35) / 0.3)); // tighten soft edges
  }
  // Keep only the part that is joined to the body (drops bits of furniture or plants picked up by mistake).
  const keep = new Uint8Array(W * H);
  let seed = Math.round((points.ls.y + points.rs.y + points.lh.y + points.rh.y) / 4) * W + Math.round((points.ls.x + points.rs.x + points.lh.x + points.rh.x) / 4);
  if (alpha[seed] < 0.5) { let bestD = Infinity; for (let i = 0; i < W * H; i += 7) if (alpha[i] >= 0.5) { const d = Math.hypot(i % W - seed % W, ((i / W) | 0) - ((seed / W) | 0)); if (d < bestD) { bestD = d; seed = i; } } }
  const stack = [seed]; keep[seed] = 1;
  while (stack.length) {
    const i = stack.pop(), x = i % W;
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && !keep[j] && alpha[j] > 0.5) { keep[j] = 1; stack.push(j); }
  }
  // grow the kept area a few pixels so its soft outline survives
  for (let pass = 0; pass < 6; pass++) {
    const grow = [];
    for (let i = 0; i < W * H; i++) {
      if (keep[i] || alpha[i] <= 0.02) continue;
      const x = i % W;
      if ((x > 0 && keep[i - 1]) || (x < W - 1 && keep[i + 1]) || (i >= W && keep[i - W]) || (i + W < W * H && keep[i + W])) grow.push(i);
    }
    for (const i of grow) keep[i] = 1;
  }

  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, W, H);
  let minX = W, minY = H, maxX = 0, maxY = 0;
  for (let i = 0; i < W * H; i++) {
    const a = keep[i] ? alpha[i] : 0;
    const y = (i / W) | 0, x = i % W;
    data.data[i * 4 + 3] = Math.round(a * 255);
    if (a > 0.5) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  }
  g.putImageData(data, 0, 0);
  if (maxX <= minX) return { error: 'no outfit found' };
  const pad = 8; minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad); maxX = Math.min(W - 1, maxX + pad); maxY = Math.min(H - 1, maxY + pad);
  const out = document.createElement('canvas'); out.width = maxX - minX + 1; out.height = maxY - minY + 1;
  out.getContext('2d').drawImage(c, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
  for (const k in points) { points[k].x -= minX; points[k].y -= minY; }
  return { png: out.toDataURL('image/png'), w: out.width, h: out.height, points };
};
window.ready = true;
</script>`;

const types = { '.mjs': 'text/javascript', '.js': 'text/javascript', '.wasm': 'application/wasm', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const map = [['/mp/', MP], ['/models/', MODELS], ['/img/', PHOTOS]];
  if (url === '/') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(PAGE); }
  for (const [prefix, dir] of map) {
    if (!url.startsWith(prefix)) continue;
    const file = path.join(dir, url.slice(prefix.length));
    if (!file.startsWith(dir)) break;
    try { const body = await readFile(file); res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' }); return res.end(body); } catch { break; }
  }
  res.writeHead(404); res.end();
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;

// ---------------------------------------------------------------- score each photo and keep the best one per product
const catalog = JSON.parse(readFileSync(path.join(root, 'src', 'data', 'products.json'), 'utf8'));
const data = existsSync(OUT_DATA) ? JSON.parse(await readFile(OUT_DATA, 'utf8')) : {};
await mkdir(OUT_IMG, { recursive: true });

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error('page error:', e.message));
await page.goto(base + '/');
await page.waitForFunction('window.ready === true', { timeout: 120000 });

const photoFile = (name) => ['.jpg', '.jpeg', '.png', '.webp'].map((e) => name + e).find((f) => existsSync(path.join(PHOTOS, f)));

// A good try-on photo: the model faces the camera (wide shoulders), and shoulders + hips are clearly visible.
function score(r) {
  const { ls, rs, lh, rh } = r.points;
  const vis = Math.min(ls.v, rs.v, lh.v, rh.v);
  const shoulderW = Math.hypot(ls.x - rs.x, ls.y - rs.y);
  const torso = Math.hypot((ls.x + rs.x) / 2 - (lh.x + rh.x) / 2, (ls.y + rs.y) / 2 - (lh.y + rh.y) / 2);
  if (vis < 0.5 || !torso) return 0;
  const facing = Math.min(1, (shoulderW / torso) / 0.75); // side-on poses have narrow shoulders
  const level = 1 - Math.min(1, Math.abs(ls.y - rs.y) / shoulderW); // tilted shoulders fit badly
  const upright = rs.x < ls.x ? 1 : 0.2; // model's right shoulder is on the picture's left when facing us
  return vis * facing * level * upright;
}

for (const p of catalog.products) {
  if (only && !only.includes(p.slug) && !only.includes(String(p.id))) continue;
  if (!force && data[p.id] && existsSync(path.join(OUT_IMG, `${data[p.id].image}.webp`))) { console.log('skip', p.slug, '(already prepared)'); continue; }
  let best = null;
  for (const name of [p.image, ...p.gallery]) {
    const file = photoFile(name);
    if (!file) continue;
    const r = await page.evaluate((src) => window.analyze(src), `/img/${file}`);
    if (r.error) { console.log(`  ${name}: ${r.error}`); continue; }
    const s = score(r);
    console.log(`  ${name}: score ${s.toFixed(2)}`);
    if (!best || s > best.s) best = { ...r, s, name };
  }
  if (!best || best.s < 0.35) { delete data[p.id]; console.log('✗', p.slug, '– no photo is suitable for try-on (needs a front-facing photo with shoulders and hips visible)'); continue; }
  // Save at most 900px wide, as WebP with transparency.
  const scale = Math.min(1, 900 / best.w);
  const w = Math.round(best.w * scale), h = Math.round(best.h * scale);
  const webp = await sharp(Buffer.from(best.png.split(',')[1], 'base64')).resize({ width: w, height: h, fit: 'fill' }).webp({ quality: 82, alphaQuality: 90 }).toBuffer();
  await writeFile(path.join(OUT_IMG, `${best.name}.webp`), webp);
  const r1 = (n) => Math.round(n * scale * 10) / 10;
  const pts = Object.fromEntries(Object.entries(best.points).map(([k, v]) => [k, [r1(v.x), r1(v.y)]]));
  data[p.id] = { image: best.name, w, h, points: pts };
  console.log('✓', p.slug, '→', best.name, `(${(webp.length / 1024).toFixed(0)} KB)`);
}

await browser.close();
server.close();
const sorted = Object.fromEntries(Object.entries(data).sort());
await writeFile(OUT_DATA, JSON.stringify({ _help: 'Generated by `npm run tryon`. Each product: the cut-out photo used for Try on, its size, and body points [x, y] (ls/rs = left/right shoulder, lh/rh = hips).', ...sorted }, null, 1) + '\n');
console.log('saved', path.relative(root, OUT_DATA));
