// AI "Try on": the customer uploads a full-length photo and an AI draws the outfit on them.
// The AI is a free public demo on Hugging Face (settings.json → tryon), reached with the self-hosted Gradio client.
// The customer's photo is shrunk and sent only to that service, after they choose to; this site never stores it.
// The outfit picture sent with it is the cut-out made by `npm run tryon` (src/images/tryon).
import config from './config.js';
import { link } from './store.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ICON = {
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4M6 12v7h12v-7"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
};
const svg = (name, cls = 'h-5 w-5') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;
const BTN = 'inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-[14px] font-medium transition disabled:opacity-60';
const DARK = `${BTN} bg-brand text-ivory hover:bg-brand-dark`;
const LIGHT = `${BTN} border border-line bg-white text-ink hover:border-brand hover:text-brand`;

// ------------------------------------------------------------ images
const readAsDataUrl = (blob) => new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = bad; r.readAsDataURL(blob); });
const loadImage = (src) => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('image')); i.src = src; });
const toBlob = (canvas) => new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.9));

// The customer's photo: turned upright, at most 1280px tall, re-saved as JPEG (this also drops hidden data like GPS).
async function preparePhoto(file) {
  const img = await loadImage(await readAsDataUrl(file));
  const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k);
  c.height = Math.round(img.naturalHeight * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return { blob: await toBlob(c), url: c.toDataURL('image/jpeg', 0.9), portrait: c.height >= c.width * 1.1 };
}

// The outfit: the transparent cut-out placed on white in a 3:4 frame, like a shop photo.
async function prepareGarment(src) {
  const img = await loadImage(await readAsDataUrl(await (await fetch(src)).blob()));
  const c = document.createElement('canvas');
  c.width = 768; c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  const k = Math.min((c.width * 0.92) / img.naturalWidth, (c.height * 0.94) / img.naturalHeight);
  const w = img.naturalWidth * k, h = img.naturalHeight * k;
  g.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
  return toBlob(c);
}

// Turns the AI service's error into something a customer understands.
function friendly(err) {
  const text = `${err?.title || ''} ${err?.message || err || ''}`;
  const wait = text.match(/try again in (\d+):(\d+):(\d+)/i);
  if (/quota/i.test(text)) {
    const hours = wait ? Number(wait[1]) + (Number(wait[2]) >= 30 ? 1 : 0) : 0;
    return `You've used today's free AI try-on. ${hours ? `It will be available again in about ${hours} hour${hours > 1 ? 's' : ''}.` : 'Please try again later.'} Tip: you can try again on a different network (for example mobile data instead of Wi-Fi).`;
  }
  if (/sleep|build|starting|paused|not running|503|502/i.test(text)) return 'The free AI service is waking up. Please wait a minute and try again.';
  if (/fetch|network|load failed|connection/i.test(text)) return 'Could not reach the AI service. Check your internet connection and try again.';
  return 'The AI could not create your picture this time. Try again, or use a different photo – standing straight, facing the camera, full body in view.';
}

function setup(trigger) {
  const item = JSON.parse(trigger.dataset.tryOn);
  const garmentUrl = link(item.garment);
  let dlg, person = null, job = null, resultUrl = '', timer = 0, startedAt = 0, shot = null, garmentBlob = null;

  // ------------------------------------------------------------ markup (built on first open)
  function build() {
    if (dlg) return;
    dlg = document.createElement('dialog');
    dlg.className = 'm-auto max-h-[calc(100dvh-1.5rem)] w-[min(980px,calc(100vw-1.5rem))] max-w-none overflow-hidden rounded-4xl bg-ivory p-0 text-muted shadow-2xl backdrop:bg-[#2A1F1B]/55 backdrop:backdrop-blur-[2px]';
    dlg.setAttribute('aria-labelledby', 'tryon-title');
    dlg.innerHTML = `
<div class="flex max-h-[calc(100dvh-1.5rem)] flex-col">
  <div class="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
    <div class="min-w-0">
      <p class="text-[11px] font-medium uppercase tracking-[0.32em] text-taupe">Virtual try on</p>
      <h2 id="tryon-title" class="mt-1 truncate font-serif text-2xl text-ink">${esc(item.name)}</h2>
    </div>
    <button type="button" class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-soft hover:text-brand" data-to-close aria-label="Close try on">${svg('close', 'h-6 w-6')}</button>
  </div>

  <div class="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[250px_minmax(0,1fr)]">
    <aside class="flex items-center gap-4 border-b border-line bg-soft p-5 md:flex-col md:items-stretch md:gap-6 md:border-b-0 md:border-r md:p-7">
      <div class="w-20 shrink-0 overflow-hidden rounded-frame bg-white p-2 ring-1 ring-line md:w-full md:p-4">
        <img src="${esc(garmentUrl)}" alt="${esc(item.name)}" class="mx-auto aspect-[3/4] w-full object-contain">
      </div>
      <div class="min-w-0 text-[13px] leading-relaxed">
        <p class="font-medium text-ink">For the best result</p>
        <ul class="mt-2 space-y-1.5">
          <li>· One person, full body in the photo</li>
          <li>· Standing straight, facing the camera</li>
          <li class="max-md:hidden">· Arms a little away from the body</li>
          <li class="max-md:hidden">· Good light, plain background</li>
        </ul>
      </div>
    </aside>

    <div class="flex min-w-0 flex-col p-5 sm:p-7">
      <!-- 1. choose a photo -->
      <label class="group flex min-h-[340px] flex-1 cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed border-line bg-white px-6 py-10 text-center transition hover:border-brand data-[drag]:border-brand data-[drag]:bg-soft" data-to-pick>
        <input type="file" accept="image/*" class="sr-only" data-to-file>
        <span class="inline-flex h-16 w-16 items-center justify-center rounded-full bg-brand text-ivory transition group-hover:scale-105">${svg('upload', 'h-7 w-7')}</span>
        <span class="mt-5 font-serif text-2xl text-ink">Upload a full-length photo</span>
        <span class="mt-2 max-w-xs text-[14px]">Take one now or choose from your gallery. We'll dress you in <em>${esc(item.name)}</em>.</span>
        <span class="${DARK} pointer-events-none mt-6">${svg('upload', 'h-4 w-4')} Choose a photo</span>
      </label>

      <!-- 2–4. photo, working, result -->
      <div class="flex flex-1 flex-col" data-to-stage hidden>
        <div class="relative mx-auto w-full max-w-[420px] overflow-hidden rounded-3xl bg-sand">
          <img alt="Your photo" class="aspect-[3/4] w-full object-contain" data-to-photo>
          <img alt="You wearing ${esc(item.name)}" class="absolute inset-0 h-full w-full object-contain" data-to-result hidden>
          <span class="absolute left-3 top-3 rounded-full bg-ivory/90 px-3 py-1 text-[11px] font-medium text-brand backdrop-blur" data-to-label hidden>Original</span>
          <div class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#2A1F1B]/55 px-6 text-center text-ivory backdrop-blur-[1px]" data-to-busy hidden>
            <span class="h-12 w-12 animate-spin rounded-full border-[3px] border-ivory/30 border-t-ivory" aria-hidden="true"></span>
            <p class="font-serif text-2xl" data-to-status>Creating your look…</p>
            <p class="text-[13px] text-ivory/80" data-to-sub>This usually takes about a minute.</p>
          </div>
        </div>
        <p class="mx-auto mt-4 hidden w-full max-w-[420px] rounded-2xl bg-red-50 px-4 py-3 text-[14px] text-red-800" role="alert" data-to-error></p>
        <p class="sr-only" aria-live="polite" data-to-live></p>

        <div class="mx-auto mt-5 flex w-full max-w-[420px] flex-wrap justify-center gap-3" data-to-actions="ready">
          <button type="button" class="${DARK} flex-1" data-to-go>${svg('sparkle', 'h-4 w-4')} Create my look</button>
          <button type="button" class="${LIGHT}" data-to-change>Change photo</button>
        </div>
        <div class="mx-auto mt-5 flex w-full max-w-[420px] justify-center" data-to-actions="busy" hidden>
          <button type="button" class="${LIGHT}" data-to-cancel>Cancel</button>
        </div>
        <div class="mx-auto mt-5 grid w-full max-w-[420px] grid-cols-2 gap-3" data-to-actions="done" hidden>
          <button type="button" class="${LIGHT} col-span-2 touch-none select-none" data-to-compare>${svg('eye', 'h-4 w-4')} Hold to see the original</button>
          <a class="${LIGHT}" download="try-on.jpg" data-to-save>${svg('download', 'h-4 w-4')} Save</a>
          <button type="button" class="${LIGHT}" data-to-share hidden>${svg('share', 'h-4 w-4')} Share</button>
          <button type="button" class="${LIGHT}" data-to-change>New photo</button>
          <button type="button" class="${DARK} col-span-2" data-to-size>Choose your size ${svg('arrow', 'h-4 w-4')}</button>
        </div>
      </div>

      <p class="mt-5 flex items-start gap-2 text-[12px] leading-relaxed text-taupe">${svg('info', 'mt-0.5 h-4 w-4 shrink-0')}<span>Your photo is sent to a free AI service (Hugging Face) only to make this picture; we don't keep it. The result is an AI preview – colours and fit may differ from the real piece.</span></p>
    </div>
  </div>
</div>`;
    document.body.append(dlg);

    dlg.addEventListener('close', cancel);
    dlg.addEventListener('click', onClick);
    $('[data-to-file]').addEventListener('change', (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) choose(f); });
    const pick = $('[data-to-pick]');
    pick.addEventListener('dragover', (e) => { e.preventDefault(); pick.dataset.drag = ''; });
    pick.addEventListener('dragleave', () => delete pick.dataset.drag);
    pick.addEventListener('drop', (e) => { e.preventDefault(); delete pick.dataset.drag; const f = e.dataTransfer?.files?.[0]; if (f) choose(f); });
    // press and hold to compare with the original photo
    const cmp = $('[data-to-compare]');
    const compare = (on) => { if (!resultUrl) return; $('[data-to-result]').hidden = on; $('[data-to-label]').hidden = !on; };
    cmp.addEventListener('pointerdown', () => compare(true));
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) cmp.addEventListener(ev, () => compare(false));
    cmp.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); compare(true); } });
    cmp.addEventListener('keyup', () => compare(false));
  }

  const $ = (sel) => dlg.querySelector(sel);
  function view(state) { // pick | ready | busy | done
    $('[data-to-pick]').hidden = state !== 'pick';
    $('[data-to-stage]').hidden = state === 'pick';
    $('[data-to-busy]').hidden = state !== 'busy';
    dlg.querySelectorAll('[data-to-actions]').forEach((el) => { el.hidden = el.dataset.toActions !== state; });
    if (state !== 'done') { $('[data-to-result]').hidden = true; $('[data-to-label]').hidden = true; }
  }
  function error(message) {
    const el = $('[data-to-error]');
    el.textContent = message || '';
    el.classList.toggle('hidden', !message);
  }

  function onClick(e) {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.matches('[data-to-close]')) dlg.close();
    else if (t.matches('[data-to-change]')) { error(''); $('[data-to-file]').click(); }
    else if (t.matches('[data-to-go]')) run();
    else if (t.matches('[data-to-cancel]')) { cancel(); view('ready'); }
    else if (t.matches('[data-to-share]')) navigator.share({ files: [shot], title: item.name, text: `Me in ${item.name}` }).catch(() => {});
    else if (t.matches('[data-to-size]')) {
      dlg.close();
      const picker = document.querySelector('[data-size-picker]') || document.querySelector('[data-product-form]');
      picker?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      picker?.querySelector('input:not(:disabled)')?.focus({ preventScroll: true });
    }
  }

  function open() {
    build();
    if (!dlg.open) dlg.showModal();
    if (!person) view('pick');
  }

  async function choose(file) {
    if (!/^image\//.test(file.type)) { view(person ? 'ready' : 'pick'); return error('Please choose a photo (JPG or PNG).'); }
    try { person = await preparePhoto(file); } catch { person = null; view('pick'); return; }
    resultUrl = '';
    $('[data-to-photo]').src = person.url;
    view('ready');
    error(person.portrait ? '' : 'Tip: a tall (portrait) photo showing your whole body works best.');
    $('[data-to-go]').focus();
  }

  // ------------------------------------------------------------ talk to the AI service
  function status(text, sub) {
    $('[data-to-status]').textContent = text;
    if (sub != null) $('[data-to-sub]').textContent = sub;
    $('[data-to-live]').textContent = text;
  }

  async function run() {
    if (!person || job) return;
    error('');
    view('busy');
    status('Connecting…', 'This usually takes about a minute.');
    startedAt = Date.now();
    clearInterval(timer);
    timer = setInterval(() => {
      const s = Math.round((Date.now() - startedAt) / 1000);
      if (s > 5) $('[data-to-sub]').textContent = `${s} seconds… ${s > 90 ? 'the free service is busy, thanks for waiting.' : 'usually about a minute.'}`;
    }, 1000);
    const mine = {}; // marks this run, so a cancelled one can't overwrite a newer one
    job = mine;
    try {
      const [{ Client, handle_file }, garment] = await Promise.all([
        import(link('/assets/vendor/gradio/client.js')),
        garmentBlob || prepareGarment(garmentUrl),
      ]);
      garmentBlob = garment;
      const app = await Client.connect(config.tryon.space, { events: ['data', 'status'] });
      if (job !== mine) return;
      status('Creating your look…');
      const sub = app.submit(config.tryon.endpoint, {
        src_image_path: handle_file(person.blob),
        ref_image_path: handle_file(garment),
        ref_acceleration: false, step: 30, scale: 2.5, seed: 42,
        vt_model_type: 'dress_code', vt_garment_type: 'dresses', vt_repaint: false,
      });
      mine.sub = sub;
      let output = null;
      for await (const m of sub) {
        if (job !== mine) return;
        if (m.type === 'status') {
          if (m.stage === 'error') throw m;
          if (m.stage === 'pending' && m.position > 0) status('Waiting in line…', `${m.position} ${m.position === 1 ? 'person' : 'people'} ahead of you.`);
          else if (m.stage === 'generating' || m.stage === 'pending') status('Creating your look…', 'Usually about a minute.');
        }
        if (m.type === 'data') { output = m.data?.[0]; break; }
      }
      if (!output?.url) throw new Error('no result');
      const blob = await (await fetch(output.url)).blob();
      const url = await readAsDataUrl(blob);
      if (job !== mine) return;
      resultUrl = url;
      const res = $('[data-to-result]');
      res.src = url;
      $('[data-to-save]').href = url;
      shot = new File([blob], 'try-on.jpg', { type: blob.type || 'image/jpeg' });
      $('[data-to-share]').hidden = !navigator.canShare?.({ files: [shot] });
      view('done');
      res.hidden = false;
      $('[data-to-live]').textContent = 'Your try-on picture is ready.';
    } catch (err) {
      if (job !== mine) return;
      view('ready');
      error(friendly(err));
    } finally {
      if (job === mine) { job = null; clearInterval(timer); }
    }
  }

  function cancel() {
    if (job) { try { job.sub?.cancel?.()?.catch?.(() => {}); } catch { /* already finished */ } job = null; }
    clearInterval(timer);
  }

  // ------------------------------------------------------------ open from buttons, or from a product card link (#try-on)
  trigger.addEventListener('click', open);
  document.querySelectorAll('[data-try-on-open]').forEach((b) => b.addEventListener('click', open));
  if (location.hash === '#try-on') {
    history.replaceState(null, '', location.pathname + location.search);
    open();
  }
}

const trigger = document.querySelector('[data-try-on]');
if (trigger && config.tryon?.space) setup(trigger);
