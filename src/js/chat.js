// Chat assistant: answers common questions from /assets/data/chatbot.json (edit src/data/chatbot.json)
// and suggests pieces from the catalogue. Runs entirely in the browser – nothing the customer types is sent
// anywhere. The conversation is kept for the current visit only (sessionStorage).
import { link, money, getCatalog, imageUrl } from './store.js';
import { esc } from './ui.js';

const root = document.querySelector('[data-chat]');
if (root) init(root);

/* ------------------------------------------------------------------ text matching */
const STOP = new Set(('a an the i im i’m me my mine to is are am was do does did can could would will shall should how what when where which who why '
  + 'you your we our us of for in on at it its and or be with this that there please pls plz any some about tell know want need get have has '
  + 'if so just also too very really ok okay hmm').split(' '));
const norm = (s = '') => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Edit distance, stopping early once it exceeds max (for forgiving small spelling slips). */
function near(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return false;
    prev = cur;
  }
  return prev[b.length] <= max;
}

/** Does the keyword appear in the message? Phrases must appear as-is; single words may be plural or slightly misspelt. */
function hit(text, words, keyword) {
  const k = norm(keyword);
  if (!k) return false;
  if (k.includes(' ')) return ` ${text} `.includes(` ${k} `);
  return words.some((w) => w === k || (k.length >= 4 && w.startsWith(k) && w.length - k.length <= 3)
    || (k.length >= 5 && near(w, k, k.length >= 8 ? 2 : 1)));
}

function score(topic, text, words) {
  let s = 0;
  for (const k of topic.keywords || []) if (hit(text, words, k)) s += k.includes(' ') ? 3 : 2;
  const q = new Set(norm(topic.question).split(' ').filter((w) => w.length > 2 && !STOP.has(w)));
  for (const w of words) if (q.has(w)) s += 1;
  return s;
}

/* ------------------------------------------------------------------ widget */
function init(root) {
  const $ = (s) => root.querySelector(s);
  const panel = $('[data-chat-panel]');
  const log = $('[data-chat-log]');
  const chips = $('[data-chat-chips]');
  const form = $('[data-chat-form]');
  const input = form.elements.q;
  const launcher = $('[data-chat-launcher]');
  const launcherLabel = $('[data-chat-launcher-label]');
  const teaser = $('[data-chat-teaser]');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'pv-chat';

  const saved = (() => { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { return null; } })();
  const state = { msgs: [], teased: false, ...saved };
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode – fine */ } };

  let dataPromise;
  const loadData = () => (dataPromise ??= fetch(link('/assets/data/chatbot.json')).then((r) => {
    if (!r.ok) throw new Error('chat data ' + r.status);
    return r.json();
  }));
  let data = null;
  let queue = Promise.resolve();
  let rendered = false;

  launcher.hidden = false;

  /* ---------- open / close */
  const isOpen = () => root.hasAttribute('data-open');
  async function open() {
    hideTeaser();
    root.setAttribute('data-open', '');
    panel.setAttribute('aria-hidden', 'false');
    launcher.setAttribute('aria-expanded', 'true');
    launcher.setAttribute('aria-label', 'Close chat');
    if (launcherLabel) launcherLabel.textContent = 'Close';
    try {
      data ??= await loadData();
    } catch {
      dataPromise = undefined; // try again next time it's opened
      log.innerHTML = botRow(`<p>Sorry — the assistant couldn’t load. Please write to us from the <a class="underline" href="${link('/contact/')}">Contact page</a>.</p>`);
      return;
    }
    if (!rendered) renderHistory();
    // Focusing on phones pops the keyboard over the answers, so only do it on larger screens.
    if (matchMedia('(min-width: 640px)').matches) setTimeout(() => input.focus(), 120);
  }
  function close() {
    root.removeAttribute('data-open');
    panel.setAttribute('aria-hidden', 'true');
    launcher.setAttribute('aria-expanded', 'false');
    launcher.setAttribute('aria-label', 'Open chat');
    if (launcherLabel) launcherLabel.textContent = 'Need help?';
    if (panel.contains(document.activeElement)) launcher.focus();
  }

  launcher.addEventListener('click', () => (isOpen() ? close() : open()));
  // Any [data-chat-open] button on the page (e.g. "or ask our concierge" in the shop) opens the assistant.
  document.addEventListener('click', (e) => { if (e.target.closest('[data-chat-open]')) { e.preventDefault(); open(); } });
  $('[data-chat-close]').addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen() && !document.querySelector('dialog[open]')) close(); });
  $('[data-chat-reset]').addEventListener('click', () => {
    state.msgs = [];
    save();
    log.innerHTML = '';
    rendered = true;
    greet();
  });

  /* ---------- teaser bubble (product pages only, once per visit) */
  function hideTeaser() { teaser?.removeAttribute('data-show'); }
  if (teaser && !state.teased && !state.msgs.length && /\/product\//.test(location.pathname)) {
    setTimeout(() => {
      if (isOpen()) return;
      teaser.setAttribute('data-show', '');
      state.teased = true;
      save();
      setTimeout(hideTeaser, 9000);
    }, 7000);
    teaser.addEventListener('click', (e) => { if (e.target.closest('[data-chat-teaser-close]')) hideTeaser(); else open(); });
  }

  /* ---------- rendering */
  const fmt = (text = '') => text.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>')}</p>`).join('');
  const href = (h) => (h.startsWith('/') ? link(h) : h);
  const linksHtml = (links = []) => (links.length
    ? `<div class="mt-3 flex flex-wrap gap-2">${links.map((l) => {
      const external = /^https?:/.test(l.href);
      return `<a href="${esc(href(l.href))}"${external ? ' target="_blank" rel="noopener"' : ''} class="inline-flex items-center gap-1.5 rounded-full border border-line bg-ivory px-3.5 py-1.5 text-[13px] font-medium text-ink transition hover:border-brand hover:text-brand">${esc(l.text)}<svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>`;
    }).join('')}</div>`
    : '');

  const botRow = (inner, { animate = false } = {}) => `<div class="${animate ? 'chat-msg ' : ''}flex items-end gap-2.5">
    ${AVATAR}
    <div class="min-w-0 max-w-[86%] rounded-[1.25rem] rounded-bl-md bg-white px-3.5 py-2.5 text-[14px] leading-relaxed sm:px-4 sm:py-2.5 text-ink/85 shadow-soft ring-1 ring-line/60 [&_b]:font-semibold [&_b]:text-ink [&_p+p]:mt-2.5">${inner}</div>
  </div>`;
  const AVATAR = `<span class="mb-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-line" aria-hidden="true"><img src="${link('/assets/images/brand/favicon.png')}" alt="" width="50" height="50" class="h-[18px] w-[18px]"></span>`;
  const userRow =(text, { animate = false } = {}) => `<div class="${animate ? 'chat-msg ' : ''}flex justify-end">
    <div class="max-w-[86%] break-words rounded-[1.25rem] rounded-br-md bg-brand px-3.5 py-2 text-[14px] sm:px-4 leading-relaxed text-ivory">${esc(text)}</div>
  </div>`;

  function productsHtml(products) {
    if (!products.length) return '';
    return `<div class="mt-3 space-y-2">${products.map((p) => `<a href="${esc(p.url)}" class="group flex items-center gap-3 rounded-2xl bg-ivory p-2 pr-3 ring-1 ring-line/70 transition hover:ring-brand/40">
      <img src="${imageUrl(p.image, 400)}" alt="" width="48" height="64" loading="lazy" class="h-16 w-12 shrink-0 rounded-xl object-cover">
      <span class="min-w-0 flex-1">
        <span class="block truncate font-serif text-[17px] leading-snug text-ink transition group-hover:text-brand">${esc(p.name)}</span>
        <span class="mt-0.5 flex items-baseline gap-2 text-[13px]"><span class="font-medium text-ink">${money(p.price)}</span>${p.regularPrice > p.price ? `<del class="text-taupe">${money(p.regularPrice)}</del>` : ''}${p.inStock ? '' : '<span class="text-taupe">· Sold out</span>'}</span>
      </span>
      <svg class="h-4 w-4 shrink-0 text-taupe transition group-hover:translate-x-0.5 group-hover:text-brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
    </a>`).join('')}</div>`;
  }

  const topic = (id) => data.topics.find((t) => t.id === id);
  const style = (slug) => data.styles.find((s) => s.slug === slug);

  /** HTML for one bot message (from the saved history entry). */
  async function botHtml(m) {
    if (m.kind === 'greeting') return fmt(data.greeting);
    if (m.kind === 'fallback') return fmt(data.fallback) + linksHtml(data.fallbackLinks);
    if (m.style) {
      const s = style(m.style);
      if (!s) return fmt(data.fallback);
      const items = (await getCatalog().catch(() => [])).filter((p) => p.categories.includes(s.name)).slice(0, 4);
      return fmt(items.length ? `Here are our **${s.name}** pieces:` : `Our ${s.name} pieces will be back soon.`)
        + productsHtml(items) + linksHtml([{ text: `See all ${s.name}`, href: s.url }]);
    }
    const t = topic(m.topic);
    return t ? fmt(t.answer) + linksHtml(t.links) : fmt(data.fallback);
  }

  /** Quick replies offered after a bot message. */
  function chipsFor(m) {
    const t = m?.topic && topic(m.topic);
    if (t?.showCategories) return data.styles.map((s) => ({ label: s.name, style: s.slug }));
    const ids = m?.kind === 'greeting' ? data.start : m?.style ? ['size', 'shipping', 'browse'] : t?.related?.length ? t.related : data.start;
    return ids.map((id) => topic(id)).filter((x) => x?.chip).map((x) => ({ label: x.chip, topic: x.id }));
  }
  function setChips(list) {
    chips.innerHTML = list.map((c) => `<button type="button" class="chat-msg shrink-0 rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] text-ink transition hover:border-brand hover:text-brand" ${c.style ? `data-chip-style="${esc(c.style)}"` : `data-chip-topic="${esc(c.topic)}"`}>${esc(c.label)}</button>`).join('');
    chips.scrollLeft = 0;
  }

  const scrollDown = () => log.scrollTo({ top: log.scrollHeight, behavior: reduceMotion ? 'auto' : 'smooth' });

  async function renderHistory() {
    rendered = true;
    if (!state.msgs.length) return greet();
    log.innerHTML = '<p class="pb-1 text-center text-[10.5px] uppercase tracking-[0.3em] text-taupe">Earlier today</p>';
    for (const m of state.msgs) log.insertAdjacentHTML('beforeend', m.who === 'user' ? userRow(m.text) : botRow(await botHtml(m)));
    setChips(chipsFor([...state.msgs].reverse().find((m) => m.who === 'bot')));
    log.scrollTop = log.scrollHeight;
  }

  function greet() {
    log.innerHTML = '<p class="pb-1 text-center text-[10.5px] uppercase tracking-[0.3em] text-taupe">Today</p>';
    return say({ who: 'bot', kind: 'greeting' }, { delay: 350 });
  }

  /** Show a bot message after a short "typing" pause, then offer its quick replies. */
  function say(m, { delay } = {}) {
    queue = queue.then(async () => {
      chips.innerHTML = '';
      const html = await botHtml(m);
      if (!reduceMotion) {
        log.insertAdjacentHTML('beforeend', `<div class="chat-msg flex items-end gap-2.5" data-typing>
          ${AVATAR}
          <span class="inline-flex items-center gap-1 rounded-[1.35rem] rounded-bl-md bg-white px-4 py-4 shadow-soft ring-1 ring-line/60"><span class="sr-only">Typing…</span><span class="chat-dot h-1.5 w-1.5 rounded-full bg-taupe"></span><span class="chat-dot h-1.5 w-1.5 rounded-full bg-taupe"></span><span class="chat-dot h-1.5 w-1.5 rounded-full bg-taupe"></span></span>
        </div>`);
        scrollDown();
        await new Promise((r) => setTimeout(r, delay ?? Math.min(1100, 450 + html.length / 3)));
        log.querySelector('[data-typing]')?.remove();
      }
      log.insertAdjacentHTML('beforeend', botRow(html, { animate: true }));
      state.msgs.push(m);
      state.msgs = state.msgs.slice(-40);
      save();
      setChips(chipsFor(m));
      scrollDown();
    });
    return queue;
  }

  function ask(text, reply) {
    log.insertAdjacentHTML('beforeend', userRow(text, { animate: true }));
    state.msgs.push({ who: 'user', text });
    save();
    scrollDown();
    return say(reply);
  }

  /** Work out the best reply to free text. */
  function answer(raw) {
    const text = norm(raw);
    const words = text.split(' ').filter((w) => w && !STOP.has(w));
    if (!words.length && !text) return { who: 'bot', kind: 'fallback' };
    const ranked = data.topics.map((t) => [t, score(t, text, words)]).sort((a, b) => b[1] - a[1]);
    const [best, bestScore] = ranked[0] || [];
    const s = data.styles.find((st) => st.words.some((w) => hit(text, words, w)));
    // "Do you have lehenga?" → show pieces; "lehenga size chart" / "return my lehenga" → the topic wins.
    if (s && bestScore < 3) return { who: 'bot', style: s.slug };
    if (best && bestScore >= 2) return { who: 'bot', topic: best.id };
    if (s) return { who: 'bot', style: s.slug };
    return { who: 'bot', kind: 'fallback' };
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim().slice(0, 200);
    if (!text || !data) return;
    input.value = '';
    ask(text, answer(text));
  });

  chips.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !data) return;
    if (b.dataset.chipStyle) {
      const s = style(b.dataset.chipStyle);
      ask(s.name, { who: 'bot', style: s.slug });
    } else {
      const t = topic(b.dataset.chipTopic);
      ask(t.question || t.chip, { who: 'bot', topic: t.id });
    }
  });
}
