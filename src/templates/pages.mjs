// One function per page type. Each returns { meta, body } which build.mjs wraps in the layout.
import { esc, icon, money, productImg, IMG, formatDate, anyImg, strip, imgUrl, honeypot, waAttrs } from './helpers.mjs';
import { productCard, pageTitle, breadcrumbs, price, productUrl, blogCard, priceOf, sizePicker, categoryName } from './components.mjs';
import { featureOn } from './layout.mjs';
import { styleIcon } from './style-icons.mjs';

const HOME = { label: 'Home', href: '/' };

/* ------------------------------------------------------------------ shared editorial sections */
// Design motif: arched frames (after the jharokha windows of Indian architecture), hairline rules,
// numbered editorial typography and one deep espresso band – warm, quiet and crafted.

// Elliptical top corners (50% of the width, 40% of the height) make a true arch without the browser
// shrinking the rounded bottom corners, which happens when radii add up to more than the box.
const FRAME = 'rounded-frame'; // every photo frame: crisp, near-square corners (tailwind.config.js → borderRadius.frame)
const ROMAN = ['i', 'ii', 'iii', 'iv', 'v'];

// Product photo that drifts gently with scroll inside its frame. overflow-clip (not hidden) keeps the
// page as the scroll timeline, so the drift follows the page.
const driftPhoto = (name, { alt = '', sizes = '50vw', eager = false, frame = '', pos = '' } = {}) =>
  `<div class="relative overflow-clip ${frame}">${productImg(name, { alt, sizes, eager, cls: `absolute inset-0 h-full w-full object-cover ${pos}` }).replace('<img ', '<img data-drift ')}</div>`;

// A close-up crop of a product photo (embroidery, borders…): zoomed in on one point of the image.
const detailImg = (t, { sizes = '300px', cls = '' } = {}) =>
  productImg(t.image, { alt: t.label || '', sizes, cls: `h-full w-full object-cover scale-[var(--z)] transition-transform duration-[1600ms] ease-silk group-hover:scale-[calc(var(--z)*1.06)] ${cls}` })
    .replace('<img ', `<img style="--z:${t.zoom || 1}; transform-origin:${t.focus || '50% 50%'}; object-position:${t.focus || '50% 50%'}" `);

/** Curated collections (pages.json → home.collections.items): their page address and their pieces. */
export const collectionUrl = (c) => `/collections/${c.slug}/`;
function collectionProducts(ctx, c) {
  const all = ctx.catalog.products;
  if (c.products?.length) return c.products.map((id) => all.find((p) => p.id === id)).filter(Boolean);
  return all.filter((p) => p.categories.some((s) => (c.categories || []).includes(s)));
}
const pieces = (n) => `${n} piece${n === 1 ? '' : 's'}`;

/**
 * Product grid (shop, categories, collections) under a toolbar that stays pinned below the header:
 * piece count, 3/4-per-row switch (desktop, remembered) and sorting (app.js).
 * tiles = [{ slot, html }] – editorial cells placed before product number `slot`; sorting keeps them in place.
 */
function catalogGrid(items, { label = '', tiles = [] } = {}) {
  const tileAt = (i) => tiles.filter((t) => t.slot === i && items.length > t.slot).map((t) => t.html).join('');
  return `<section class="container-site pb-6">
  <div class="sticky top-[72px] z-20 -mx-5 mb-10 border-y border-line bg-ivory/[0.97] px-5 py-3 sm:-mx-8 sm:px-8 lg:top-[88px] xl:mx-0 xl:px-0">
    <div class="flex items-center justify-between gap-4">
      <p class="truncate text-sm text-muted"><span class="font-medium text-ink">${items.length}</span> ${items.length === 1 ? 'piece' : 'pieces'}${label ? ` <span class="hidden sm:inline">in ${esc(label)}</span>` : ''}</p>
      <div class="flex items-center gap-3">
        <div class="hidden items-center gap-0.5 rounded-full border border-line bg-white p-1 lg:flex" role="group" aria-label="Pieces per row">
          ${[3, 4].map((n) => `<button type="button" class="inline-flex h-8 w-8 items-center justify-center rounded-full text-taupe transition hover:text-ink aria-pressed:bg-brand aria-pressed:text-ivory" data-view="${n}" aria-pressed="${n === 3}" aria-label="${n} per row">${icon(`cols${n}`, 'h-4 w-4')}</button>`).join('')}
        </div>
        <label class="relative flex items-center text-sm"><span class="sr-only">Sort by</span>
          <select class="appearance-none rounded-full border border-line bg-white py-2.5 pl-4 pr-10 text-ink transition hover:border-brand/50 focus:border-brand focus:outline-none" data-sort>
            <option value="latest">Newest first</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="name">Name A–Z</option>
          </select>
          ${icon('chevronDown', 'pointer-events-none absolute right-3.5 h-4 w-4 text-taupe')}
        </label>
      </div>
    </div>
  </div>
  <div class="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-14 lg:data-[dense]:grid-cols-4 lg:data-[dense]:gap-x-6" data-grid>
    ${items
      .map((p, i) => `${tileAt(i)}<div data-sort-price="${priceOf(p)}" data-sort-name="${esc(p.name)}" data-sort-index="${i}" data-reveal>${productCard(p, { sizes: '(min-width: 1024px) 380px, 50vw' })}</div>`)
      .join('')}
    ${items.length ? tiles.filter((t) => t.slot >= items.length).map((t) => t.html).join('') : ''}
  </div>
  ${items.length ? '' : '<p class="py-10 text-center">No pieces here yet – new arrivals are on their way.</p>'}
</section>`;
}

/**
 * Full-width band inside the grid: "Made for you" – customise a piece on WhatsApp, or ask the chat assistant.
 * It sits after the first two rows (or after all pieces when there are fewer), so no row is left half-empty.
 */
function customiseTile(ctx, count) {
  const s = ctx.settings;
  const slot = Math.min(6, count);
  return {
    slot,
    html: `<div class="relative col-span-full overflow-hidden rounded-[2rem] bg-brand-dark px-7 py-10 text-ivory sm:px-10 md:py-12 lg:px-14" data-slot="${slot}" data-reveal>
    <span class="pointer-events-none absolute -bottom-24 right-[8%] h-64 w-44 rounded-t-full border border-ivory/10" aria-hidden="true"></span>
    <span class="pointer-events-none absolute -bottom-32 right-[3%] h-64 w-44 rounded-t-full border border-ivory/[0.06]" aria-hidden="true"></span>
    <div class="relative grid gap-8 md:grid-cols-[1.4fr_1fr] md:items-center md:gap-12">
      <div>
        <p class="eyebrow !text-ivory/50">Made for you</p>
        <p class="mt-4 font-serif text-[2rem] leading-[1.15] sm:text-[2.6rem]">Your size, your length, <em class="font-light italic text-gold-light">your colour.</em></p>
        <p class="mt-4 max-w-lg text-[15px] leading-relaxed text-ivory/70">Love a piece but want it a little different? Tell us what you have in mind and we’ll make it yours.</p>
      </div>
      <div class="flex flex-col items-start gap-4 md:items-end">
        <a ${waAttrs(s, `Hi ${s.siteName}, I'd like to customise a piece.`)} class="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-ivory px-6 py-3.5 text-[15px] font-medium text-brand-dark transition hover:bg-white">${icon('whatsapp', 'h-4 w-4')} Customise on WhatsApp</a>
        ${featureOn(ctx, 'chatbot') ? '<button type="button" class="text-[14px] text-ivory/65 underline decoration-ivory/25 underline-offset-4 transition hover:text-ivory" data-chat-open>or ask our concierge</button>' : ''}
      </div>
    </div>
  </div>`,
  };
}

/** Band under the grid: the curated collections. */
function collectionsBand(ctx) {
  const col = ctx.pages.home.collections;
  return `<section class="container-site pt-20 md:pt-28">
  <div class="grid items-center gap-10 rounded-[2rem] bg-soft p-6 sm:p-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14 lg:p-12" data-reveal>
    <div>
      <p class="eyebrow">Curated edits</p>
      <h2 class="section-title mt-4 text-balance">Shop by <em class="font-light italic text-brand">collection</em></h2>
      <p class="lead mt-4 max-w-md">${esc(col.text)}</p>
      <a href="/collections/" class="btn-outline btn-arrow mt-8">All collections ${icon('arrowRight', 'h-4 w-4')}</a>
    </div>
    <div class="grid grid-cols-3 gap-3 sm:gap-5">
      ${col.items.map((c) => `<a href="${collectionUrl(c)}" class="group block">
        <span class="block overflow-hidden ${FRAME} bg-sand">${productImg(c.image, { alt: '', sizes: '(min-width: 1024px) 200px, 30vw', cls: 'zoom-img aspect-[3/4] w-full object-cover object-top' })}</span>
        <span class="mt-3 block font-serif text-[15px] leading-snug text-ink transition group-hover:text-brand sm:text-[1.2rem]">${esc(c.title)}</span>
        <span class="block text-[11px] uppercase tracking-[0.2em] text-taupe">${pieces(collectionProducts(ctx, c).length)}</span>
      </a>`).join('')}
    </div>
  </div>
</section>`;
}

// Highlight one word of a heading in light italic.
const accent = (text, word) => esc(text).replace(new RegExp(`\\b${word}\\b`), `<em class="font-light italic text-brand">${word}</em>`);

function sectionHead({ eyebrow, title, text = '', center = false, as = 'h2', em = '' }) {
  return `<div class="${center ? 'mx-auto text-center' : ''} max-w-3xl" data-reveal>
    <p class="eyebrow">${esc(eyebrow)}</p>
    <${as} class="section-title mt-4 text-balance">${em ? accent(title, em) : esc(title)}</${as}>
    ${text ? `<p class="lead mt-5 ${center ? 'mx-auto' : ''} max-w-2xl">${esc(text)}</p>` : ''}
  </div>`;
}

/** Our story as three chapters on a thin timeline, beside an arched portrait. */
function storySection(ctx, { heading = 'h2', withLink = true } = {}) {
  const st = ctx.pages.story;
  return `<section class="container-site grid gap-16 py-20 md:py-28 lg:grid-cols-[0.82fr_1.18fr] lg:gap-24">
  <div class="relative mx-auto w-full max-w-md lg:sticky lg:top-32 lg:h-max" data-reveal>
    <div class="grid grid-cols-[1.55fr_1fr] items-end gap-3">
      <figure>
        ${driftPhoto(st.image, { alt: 'Paloveenaa – handcrafted anarkali', sizes: '(min-width: 1024px) 280px, 56vw', frame: `aspect-[3/4.4] ${FRAME} bg-sand`, pos: 'object-top' })}
        <figcaption class="mt-3 flex items-baseline gap-2 text-[11px] uppercase tracking-[0.22em] text-taupe"><span class="font-serif text-sm normal-case italic tracking-normal">i.</span>The piece</figcaption>
      </figure>
      <figure>
        <div class="group relative aspect-[3/4.4] overflow-hidden ${FRAME} bg-sand">${detailImg(st.inset, { sizes: '180px' })}</div>
        <figcaption class="mt-3 flex items-baseline gap-2 text-[11px] uppercase tracking-[0.22em] text-taupe"><span class="font-serif text-sm normal-case italic tracking-normal">ii.</span>The detail</figcaption>
      </figure>
    </div>
  </div>
  <div>
    <div data-reveal>
      <p class="eyebrow">${esc(st.eyebrow)}</p>
      <${heading} class="section-title mt-4 text-balance">${esc(st.title)}</${heading}>
    </div>
    <ol class="relative ml-[1.125rem] mt-14 space-y-14 border-l border-line pl-10 sm:pl-14">
      ${st.chapters.map((c, i) => `<li class="relative" data-reveal>
        <span class="absolute -left-[3.625rem] top-0 flex h-9 w-9 items-center justify-center rounded-full border border-line bg-ivory font-serif text-[15px] italic text-brand sm:-left-[4.625rem]">${ROMAN[i]}</span>
        <p class="eyebrow pt-2">${esc(c.label)}</p>
        <h3 class="mt-3 font-serif text-[1.75rem] leading-snug text-ink">${esc(c.title)}</h3>
        <p class="mt-3 text-[16px] leading-[1.85] text-muted [&_b]:font-semibold [&_b]:text-ink">${c.text}</p>
      </li>`).join('')}
    </ol>
    <blockquote class="mt-16 border-t border-line pt-10" data-reveal>
      <p class="font-serif text-[1.6rem] italic leading-snug text-ink sm:text-[2rem]">“${esc(st.legacy)}”</p>
    </blockquote>
    ${withLink ? `<a href="/about/" class="link-eyebrow mt-10" data-reveal>Read our full story ${icon('arrowRight', 'h-3.5 w-3.5')}</a>` : ''}
  </div>
</section>`;
}

/** Deep espresso band: the meaning of the name, then the three values of the brand. */
function essenceSection(ctx) {
  const st = ctx.pages.story;
  const n = st.name;
  return `<section class="relative overflow-hidden bg-brand-dark py-20 text-ivory md:py-28">
  <span class="pointer-events-none absolute -left-40 -top-40 h-[28rem] w-[28rem] rounded-full border border-ivory/[0.06]" aria-hidden="true"></span>
  <span class="pointer-events-none absolute -bottom-52 -right-32 h-[34rem] w-[34rem] rounded-full border border-ivory/[0.06]" aria-hidden="true"></span>
  <div class="container-site relative">
    <div class="text-center" data-reveal>
      <p class="eyebrow !text-ivory/50">${esc(n.eyebrow)}</p>
      <p class="mt-7 font-serif text-[2.6rem] leading-none text-ivory sm:text-7xl">${esc(n.parts[0])}<span class="mx-3 align-[0.12em] text-[0.6em] font-light italic text-gold-light sm:mx-6">+</span>${esc(n.parts[1])}</p>
      <div class="mx-auto my-8 flex max-w-[16rem] items-center gap-4"><span class="h-px flex-1 bg-ivory/20"></span><img src="${IMG}/brand/favicon.png" alt="" width="50" height="50" class="h-9 w-9 opacity-90"><span class="h-px flex-1 bg-ivory/20"></span></div>
      <p class="font-serif text-4xl italic text-gold-light sm:text-5xl">${esc(n.result)}</p>
      <p class="mx-auto mt-6 max-w-md text-[15px] leading-relaxed text-ivory/65">${esc(n.text)}</p>
    </div>
    <p class="eyebrow mt-20 !text-ivory/50 md:mt-24" data-reveal>${esc(st.essence.eyebrow)}</p>
    <div class="mt-8 grid gap-12 border-t border-ivory/15 pt-12 md:grid-cols-3 md:gap-0 md:divide-x md:divide-ivory/15">
      ${st.essence.items.map((e, i) => `<div class="md:px-10 md:first:pl-0 md:last:pr-0" data-reveal style="--d:${i}">
        <p class="font-serif text-5xl font-light italic text-gold-light/50">0${i + 1}</p>
        <h3 class="mt-6 font-serif text-[1.65rem] text-ivory">${esc(e.title)}</h3>
        <p class="mt-3 text-[15px] leading-relaxed text-ivory/65">${esc(e.text)}</p>
      </div>`).join('')}
    </div>
  </div>
</section>`;
}

/** Craftsmanship: close-up details in staggered arches, a quote, and the techniques we revive. */
function craftSection(ctx) {
  const c = ctx.pages.craft;
  return `<section id="craft" class="scroll-mt-28 py-20 md:py-28">
  <div class="container-site">
    <div class="grid gap-8 lg:grid-cols-2 lg:items-end lg:gap-20" data-reveal>
      <div><p class="eyebrow">${esc(c.eyebrow)}</p><h2 class="section-title mt-4 text-balance">${accent(c.title, 'modern')}</h2></div>
      <p class="lead max-w-xl">${esc(c.text)}</p>
    </div>
    <div class="no-scrollbar -mx-5 mt-14 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0 lg:gap-10" data-reveal>
      ${c.images.map((t, i) => `<figure class="w-[64%] shrink-0 snap-start sm:w-auto">
        <div class="group relative aspect-[3/4] overflow-hidden ${FRAME} bg-sand">${detailImg(t, { sizes: '(min-width: 640px) 360px, 64vw' })}</div>
        <figcaption class="mt-5 flex items-baseline gap-3 border-t border-line pt-4"><span class="font-serif text-sm italic text-taupe">0${i + 1}</span><span class="font-serif text-xl text-ink">${esc(t.label)}</span></figcaption>
      </figure>`).join('')}
    </div>
    <figure class="mx-auto mt-20 max-w-3xl text-center" data-reveal>
      <span class="font-serif text-6xl leading-none text-gold" aria-hidden="true">“</span>
      <blockquote class="-mt-4 font-serif text-[1.65rem] italic leading-snug text-ink sm:text-[2.1rem]">${esc(c.note)}</blockquote>
    </figure>
    <div class="mt-14 border-y border-line py-6" data-reveal>
      <p class="sr-only">Techniques we revive:</p>
      <ul class="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-[11.5px] uppercase tracking-[0.24em] text-muted">
        ${c.techniques.map((t, i) => `${i ? '<li class="text-[9px] text-gold" aria-hidden="true">✦</li>' : ''}<li>${esc(t)}</li>`).join('')}
      </ul>
    </div>
  </div>
</section>`;
}

/** Client stories: real customers' review videos (pages.json → home.reviews, files from `npm run videos`).
 *  Only the cover picture loads with the page; a video downloads when someone presses play (app.js). */
function reviewsSection(ctx) {
  const r = ctx.pages.home.reviews;
  if (!r?.items?.length) return '';
  const card = (it, i) => {
    const who = it.name || 'our client';
    return `<li class="w-[72%] shrink-0 snap-start sm:w-[42%] lg:w-auto" data-reveal style="--d:${i}">
      <figure>
        <div class="group relative aspect-[9/16] overflow-hidden ${FRAME} bg-brand-dark" data-review>
          <video class="absolute inset-0 h-full w-full object-cover" src="/assets/videos/${it.id}.mp4" preload="none" playsinline width="720" height="1280" data-review-video></video>
          <button type="button" class="absolute inset-0 flex flex-col justify-between p-4 text-left text-ivory sm:p-5" data-review-play aria-label="Play the video review from ${esc(who)}">
            <img class="pointer-events-none absolute inset-0 h-full w-full object-cover" src="/assets/videos/${it.id}.webp" alt="" width="720" height="1280" loading="lazy" decoding="async">
            <span class="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#1B1310]/75 to-transparent"></span>
            <span class="relative ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#1B1310]/50 px-3 py-1 text-[11px]" aria-hidden="true">${icon('play', 'h-3 w-3')} Watch</span>
            <span class="relative mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-ivory/90 text-brand shadow-lift transition duration-500 ease-silk group-hover:scale-110" aria-hidden="true">${icon('play', 'ml-1 h-6 w-6')}</span>
            <span class="relative">
              ${it.name ? `<span class="block font-serif text-xl leading-tight sm:text-[1.4rem]">${esc(it.name)}</span>` : ''}
              ${it.piece ? `<span class="mt-1 block text-[10.5px] uppercase tracking-[0.22em] text-ivory/75">${esc(it.piece)}</span>` : ''}
            </span>
          </button>
        </div>
        ${it.quote ? `<figcaption class="mt-4 font-serif text-[1.15rem] italic leading-snug text-ink">“${esc(it.quote)}”</figcaption>` : ''}
      </figure>
    </li>`;
  };
  return `<section class="container-site py-20 md:py-28" aria-labelledby="reviews-title">
  <div class="flex flex-wrap items-end justify-between gap-6" data-reveal>
    <div class="max-w-2xl">
      <p class="eyebrow">${esc(r.eyebrow)}</p>
      <h2 id="reviews-title" class="section-title mt-4 text-balance">${accent(r.title, 'wear')}</h2>
      ${r.text ? `<p class="lead mt-4">${esc(r.text)}</p>` : ''}
    </div>
    <p class="flex items-center gap-2 text-[12px] uppercase tracking-[0.2em] text-taupe">${icon('play', 'h-3.5 w-3.5')} Tap a video to play</p>
  </div>
  <ul class="snap-row -mx-5 mt-10 gap-4 px-5 sm:mx-0 sm:gap-5 sm:px-0 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible">
    ${r.items.map(card).join('')}
  </ul>
</section>`;
}

/* ------------------------------------------------------------------ HOME */
export function home(ctx) {
  const { pages, catalog, blog, settings } = ctx;
  const h = pages.home;
  const hero = h.hero;

  // Hero: the story on the left, a shoppable lookbook of three photos on the right (below the text on phones).
  // Laptops/desktops: one screen tall (window minus the 125px announcement bar + header).
  // Each photo links to the piece it shows, with its category and name in a small caption.
  const [sideTop, main, sideBottom] = hero.images;
  const pieceFor = (img) => catalog.products.find((p) => [p.image, ...p.gallery].includes(img));
  const look = (img, { cls = '', sizes, eager = false, d = 0, big = false }) => {
    const p = pieceFor(img);
    const cat = p && catalog.categories.find((c) => c.slug === p.categories[0]);
    return `<a href="${p ? productUrl(p) : '/shop/'}" class="group relative block overflow-hidden ${FRAME} bg-sand ${cls}" data-rise style="--d:${d}"${p ? ` aria-label="${esc(p.name)}${cat ? ` – ${esc(cat.name)}` : ''}"` : ''}>
      ${productImg(img, { alt: '', sizes, eager, cls: 'zoom-img absolute inset-0 h-full w-full object-cover object-top' })}
      <span class="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#1B1310]/60 to-transparent"></span>
      ${p ? `<span class="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3 text-ivory ${big ? 'sm:p-5' : 'sm:p-4'}">
        <span class="min-w-0">
          ${cat ? `<span class="block truncate text-[9.5px] uppercase tracking-[0.24em] text-ivory/75 sm:text-[10.5px]">${esc(cat.name)}</span>` : ''}
          <span class="mt-0.5 block truncate font-serif ${big ? 'text-[1.15rem] sm:text-2xl' : 'text-[1rem] sm:text-xl'}">${esc(p.name)}</span>
        </span>
        <span class="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ivory/15 backdrop-blur transition duration-300 group-hover:bg-ivory group-hover:text-brand sm:inline-flex">${icon('arrowRight', 'h-4 w-4')}</span>
      </span>` : ''}
    </a>`;
  };
  const heroSection = `<section class="pb-16 pt-10 md:pb-24 md:pt-16 lg:flex lg:min-h-[calc(100svh-125px)] lg:items-center lg:py-10">
  <div class="container-site grid gap-12 lg:w-full lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-center lg:gap-16 xl:gap-24">
    <div>
      <p class="eyebrow flex items-center gap-4 max-sm:tracking-[0.2em]" data-rise><span class="hidden h-px w-10 shrink-0 bg-gold sm:block" aria-hidden="true"></span>${esc(hero.eyebrow)}</p>
      <h1 class="display mt-6 max-w-xl text-balance lg:text-[clamp(2.9rem,7.4svh,4.9rem)]" data-rise style="--d:1">${accent(hero.title, 'reimagined')}</h1>
      <p class="lead mt-6 max-w-lg lg:text-[15.5px] lg:leading-[1.8]" data-rise style="--d:2">${esc(hero.text)}</p>
      <div class="mt-9 flex flex-wrap gap-3" data-rise style="--d:3">
        <a href="${hero.primary.link}" class="btn-brand btn-arrow">${esc(hero.primary.text)} ${icon('arrowRight', 'h-4 w-4')}</a>
        <a href="${hero.secondary.link}" class="btn-outline">${esc(hero.secondary.text)}</a>
      </div>
      ${hero.notes?.length ? `<ul class="mt-10 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-6 text-[11px] uppercase tracking-[0.15em] text-taupe" data-rise style="--d:4">
        ${hero.notes.map((n) => `<li class="flex items-center gap-2.5"><span class="text-[8px] text-gold" aria-hidden="true">✦</span>${esc(n)}</li>`).join('')}
      </ul>` : ''}
    </div>
    <div class="grid h-[118vw] max-h-[620px] grid-cols-[1.3fr_1fr] grid-rows-2 gap-2.5 sm:h-[86vw] sm:max-h-[720px] sm:gap-3 lg:h-[clamp(480px,66svh,680px)]">
      ${look(main, { cls: 'row-span-2', sizes: '(min-width: 1024px) 400px, 56vw', eager: true, d: 2, big: true })}
      ${look(sideTop, { sizes: '(min-width: 1024px) 300px, 42vw', eager: true, d: 3 })}
      ${look(sideBottom, { sizes: '(min-width: 1024px) 300px, 42vw', eager: true, d: 4 })}
    </div>
  </div>
</section>`;

  const ribbonList = (hidden) =>
    `<ul class="flex shrink-0 items-center"${hidden ? ' aria-hidden="true"' : ''}>${h.ribbon
      .map((w) => `<li class="flex items-center whitespace-nowrap font-serif text-xl italic text-ink/80 sm:text-2xl"><span class="px-7">${esc(w)}</span><span class="text-sm not-italic text-gold" aria-hidden="true">✦</span></li>`)
      .join('')}</ul>`;
  const ribbon = `<section class="overflow-hidden border-y border-line bg-white/50 py-5" aria-label="Our crafts">
  <div class="flex w-max animate-marquee-slow hover:[animation-play-state:paused]">${ribbonList(false)}${ribbonList(true)}</div>
</section>`;

  // Collections: an editorial index. Hovering (or focusing) a title brings its photo into the arch (app.js).
  const col = h.collections;
  const collections = `<section id="collections" class="mt-20 scroll-mt-28 bg-soft py-20 md:mt-28 md:py-28">
  <div class="container-site grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20" data-coll>
    <div>
      ${sectionHead({ ...col, em: 'grace' })}
      <ol class="mt-12 border-t border-line" data-reveal>
        ${col.items.map((c, i) => `<li>
          <a href="${collectionUrl(c)}" class="group flex items-start gap-5 border-b border-line py-7 sm:gap-8" data-coll-item="${i}"${i === 0 ? ' data-active' : ''}>
            <span class="mt-3 font-serif text-[15px] italic text-taupe">0${i + 1}</span>
            <span class="min-w-0 flex-1">
              <span class="block font-serif text-[1.95rem] leading-tight text-ink transition-colors duration-500 sm:text-[2.5rem] lg:text-ink/35 lg:group-hover:text-ink lg:group-data-[active]:text-ink">${esc(c.title)}</span>
              <span class="grid transition-[grid-template-rows] duration-500 ease-silk lg:grid-rows-[0fr] lg:group-hover:grid-rows-[1fr] lg:group-data-[active]:grid-rows-[1fr]">
                <span class="overflow-hidden">
                  <span class="block pt-2 text-[11px] uppercase tracking-[0.22em] text-taupe">${pieces(collectionProducts(ctx, c).length)}</span>
                  <span class="block max-w-md pt-3 text-[15px] leading-relaxed">${esc(c.text)}</span>
                  <span class="mt-4 block overflow-hidden rounded-frame bg-sand lg:hidden">${productImg(c.image, { alt: '', sizes: '90vw', cls: 'aspect-[4/3.4] w-full object-cover object-[50%_22%]' })}</span>
                  <span class="link-eyebrow mt-5">View collection ${icon('arrowRight', 'h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1')}</span>
                </span>
              </span>
            </span>
            <span class="mt-3 hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-ink transition duration-500 group-hover:border-brand group-hover:bg-brand group-hover:text-ivory lg:inline-flex">${icon('arrowRight', 'h-4 w-4')}</span>
          </a>
        </li>`).join('')}
      </ol>
      <a href="/collections/" class="btn-outline btn-arrow mt-10" data-reveal>All collections ${icon('arrowRight', 'h-4 w-4')}</a>
    </div>
    <div class="hidden lg:block">
      <div class="sticky top-32" data-reveal>
        <div class="relative aspect-[4/5] overflow-hidden ${FRAME} bg-sand">
          ${col.items.map((c, i) => productImg(c.image, { alt: '', sizes: '520px', cls: `absolute inset-0 h-full w-full object-cover object-top transition-[opacity,transform] duration-[900ms] ease-silk${i ? ' scale-[1.04] opacity-0' : ''}` }).replace('<img ', `<img data-coll-img="${i}" `)).join('')}
        </div>
      </div>
    </div>
  </div>
</section>`;

  const latest = `<section class="container-site py-20 md:py-28" data-carousel>
  <div class="flex flex-wrap items-end justify-between gap-6" data-reveal>
    <div><p class="eyebrow">${esc(h.latest.eyebrow)}</p><h2 class="section-title mt-4">${esc(h.latest.title)}</h2></div>
    <div class="flex items-center gap-3">
      <a href="/shop/" class="link-eyebrow mr-3 hidden sm:inline-flex">View all ${icon('arrowRight', 'h-3.5 w-3.5')}</a>
      <button type="button" class="arrow-btn" data-prev aria-label="Previous products">${icon('arrowLeft', 'h-4 w-4')}</button>
      <button type="button" class="arrow-btn" data-next aria-label="Next products">${icon('arrowRight', 'h-4 w-4')}</button>
    </div>
  </div>
  <div class="snap-row -mx-5 mt-10 gap-5 px-5 sm:mx-0 sm:gap-6 sm:px-0" data-track>
    ${catalog.products.slice(0, 8).map((p) => productCard(p, { cls: 'w-[72%] shrink-0 snap-start sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)]' })).join('')}
  </div>
</section>`;

  // Shop by style: arched tiles with the name underneath.
  const cats = `<section class="container-site pb-6 pt-20 md:pt-28">
  ${sectionHead({ eyebrow: h.categories.eyebrow, title: h.categories.title, center: true, em: 'silhouette' })}
  <div class="no-scrollbar -mx-5 mt-12 flex gap-4 overflow-x-auto px-5 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0 lg:grid-cols-5" data-reveal>
    ${catalog.categories
      .map(
        (c) => `<a href="/product-category/${c.slug}/" class="group block w-[46%] shrink-0 text-center sm:w-auto">
      <span class="block overflow-hidden ${FRAME} bg-sand">${productImg(c.image, { alt: '', sizes: '(min-width: 1024px) 230px, 46vw', cls: 'zoom-img aspect-[3/4] w-full object-cover object-top' })}</span>
      <span class="mt-4 inline-flex items-center gap-2 font-serif text-[1.35rem] text-ink transition-colors group-hover:text-brand">${esc(c.name)}${icon('arrowRight', 'h-3.5 w-3.5 -translate-x-1 opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100')}</span>
    </a>`
      )
      .join('')}
  </div>
</section>`;

  // Store-wide offer (the first coupon in settings.json → shop.coupons), with a tap-to-copy code.
  const [code, off] = Object.entries(settings.shop?.coupons || {})[0] || [];
  const offer = code
    ? `<section class="container-site">
  <div class="relative overflow-hidden rounded-[2rem] bg-brand-dark px-6 py-14 text-center text-ivory sm:px-12 md:rounded-[2.5rem] md:py-20" data-reveal>
    <span class="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full border border-ivory/[0.07]" aria-hidden="true"></span>
    <span class="pointer-events-none absolute -bottom-32 -right-20 h-96 w-96 rounded-full border border-ivory/[0.07]" aria-hidden="true"></span>
    <p class="eyebrow relative !text-ivory/50">Store-wide offer</p>
    <p class="relative mt-5 font-serif text-[2.6rem] leading-tight sm:text-6xl"><em class="font-light italic text-gold-light">${esc(off)}% off</em> every piece</p>
    <p class="relative mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-ivory/70">Enter the code in your bag before checkout — the discount shows before you pay.</p>
    <div class="relative mt-9 flex flex-wrap items-center justify-center gap-3">
      <button type="button" class="inline-flex items-center gap-3 rounded-full border border-dashed border-gold-light/60 py-3 pl-6 pr-5 text-[15px] font-medium tracking-[0.25em] text-ivory transition hover:border-gold-light hover:bg-ivory/5" data-copy="${esc(code)}" aria-label="Copy the code ${esc(code)}">${esc(code)}<span class="text-[11px] font-normal tracking-normal text-ivory/60" data-copy-label>Tap to copy</span></button>
      <a href="/shop/" class="btn-arrow inline-flex items-center gap-2 rounded-full bg-ivory px-7 py-3.5 text-[15px] font-medium text-brand-dark transition hover:bg-white">Shop now ${icon('arrowRight', 'h-4 w-4')}</a>
    </div>
  </div>
</section>`
    : '';

  // A short invitation to the full story (which lives on the Story page, not here).
  const st = pages.story;
  const storyTeaser = `<section class="container-site py-20 md:py-28">
  <div class="grid items-center gap-10 rounded-[2rem] bg-soft p-6 sm:p-10 md:grid-cols-[0.75fr_1.25fr] md:rounded-[2.5rem] lg:gap-16 lg:p-14" data-reveal>
    <div class="mx-auto w-full max-w-[19rem]">${driftPhoto(st.teaserImage || st.image, { alt: '', sizes: '(min-width: 768px) 300px, 80vw', frame: `aspect-[4/5] ${FRAME} bg-sand`, pos: 'object-top' })}</div>
    <div>
      <p class="eyebrow">${esc(st.eyebrow)}</p>
      <h2 class="section-title mt-4 text-balance">${esc(st.title)}</h2>
      <p class="mt-6 font-serif text-xl italic leading-snug text-ink/80 sm:text-2xl">“${esc(st.legacy)}”</p>
      <a href="/about/" class="btn-outline btn-arrow mt-9">Read our story ${icon('arrowRight', 'h-4 w-4')}</a>
    </div>
  </div>
</section>`;

  const journal = `<section class="container-site pt-20 md:pt-28">
  <div class="flex flex-wrap items-end justify-between gap-6">
    ${sectionHead({ eyebrow: h.journal.eyebrow, title: h.journal.title })}
    <a href="/blog/" class="link-eyebrow" data-reveal>All stories ${icon('arrowRight', 'h-3.5 w-3.5')}</a>
  </div>
  <div class="mt-12 grid gap-6 md:grid-cols-3">${blog.posts.slice(0, 3).map((p) => blogCard(p)).join('')}</div>
</section>`;

  return {
    meta: {
      jsonLd: { '@context': 'https://schema.org', '@type': 'Organization', name: settings.siteName, url: settings.siteUrl, logo: settings.siteUrl + `${IMG}/brand/logo-480.webp`, email: settings.email },
    },
    // Shop-first: categories and new pieces straight after the hero; the full story/essence/craft live on /about/.
    body: heroSection + ribbon + cats + latest + offer + collections + reviewsSection(ctx) + storyTeaser + (featureOn(ctx, 'journal') ? journal : ''),
  };
}

/* ------------------------------------------------------------------ COLLECTIONS */
// Shop = the whole catalogue with filters. Collections = curated, themed edits with their own story.
export function collections(ctx) {
  const col = ctx.pages.home.collections;
  const body = `${pageTitle('Collections', [HOME, { label: 'Collections' }], { text: col.text })}
<section class="container-site space-y-24 pb-6 md:space-y-36">
  ${col.items
    .map((c, i) => {
      const items = collectionProducts(ctx, c);
      return `<article class="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
    <a href="${collectionUrl(c)}" class="group block ${i % 2 ? 'lg:order-2' : ''}" data-reveal aria-label="${esc(c.title)}">
      ${driftPhoto(c.image, { alt: '', eager: i === 0, sizes: '(min-width: 1024px) 560px, 90vw', frame: `aspect-[4/4.7] ${FRAME} bg-sand`, pos: 'object-top' })}
    </a>
    <div data-reveal>
      <p class="flex items-center gap-4 text-[11px] uppercase tracking-[0.26em] text-taupe"><span class="font-serif text-lg normal-case italic tracking-normal">0${i + 1}</span><span class="h-px w-10 bg-line"></span>${pieces(items.length)}</p>
      <h2 class="mt-5 font-serif text-[2.6rem] leading-[1.05] text-ink sm:text-6xl">${esc(c.title)}</h2>
      <p class="lead mt-6 max-w-lg">${esc(c.text)}</p>
      ${items.length
        ? `<ul class="mt-10 grid grid-cols-3 gap-3 sm:gap-4">${items.slice(0, 3).map((p) => `<li><a href="${productUrl(p)}" class="group block">
          <span class="block overflow-hidden rounded-frame bg-sand">${productImg(p.image, { alt: '', sizes: '170px', cls: 'zoom-img aspect-[3/4] w-full object-cover object-top' })}</span>
          <span class="mt-2.5 block truncate font-serif text-[17px] text-ink transition group-hover:text-brand">${esc(p.name)}</span>
          <span class="block text-[13px] text-muted">${money(priceOf(p))}</span>
        </a></li>`).join('')}</ul>`
        : ''}
      <a href="${collectionUrl(c)}" class="btn-brand btn-arrow mt-10">Explore the collection ${icon('arrowRight', 'h-4 w-4')}</a>
    </div>
  </article>`;
    })
    .join('')}
</section>
<section class="container-site pt-24 text-center md:pt-32" data-reveal>
  <div class="mx-auto flex max-w-[14rem] items-center gap-4"><span class="h-px flex-1 bg-line"></span><img src="${IMG}/brand/favicon.png" alt="" width="50" height="50" class="h-8 w-8"><span class="h-px flex-1 bg-line"></span></div>
  <p class="section-title mx-auto mt-8 max-w-2xl text-balance">Looking for something specific?</p>
  <p class="lead mx-auto mt-4 max-w-xl">Browse every piece in the shop, filter by style and sort by price.</p>
  <a href="/shop/" class="btn-outline btn-arrow mt-9">Shop all pieces ${icon('arrowRight', 'h-4 w-4')}</a>
</section>`;
  return { meta: { title: 'Collections', description: `${col.title} – ${col.text}` }, body };
}

export function collection(ctx, c) {
  const all = ctx.pages.home.collections.items;
  const i = all.indexOf(c);
  const items = collectionProducts(ctx, c);
  const others = all.filter((x) => x !== c);
  const body = `<section class="container-site grid gap-10 pb-14 pt-10 md:pt-16 lg:grid-cols-[1.15fr_0.85fr] lg:items-end lg:gap-20">
  <div>
    <div data-rise>${breadcrumbs([HOME, { label: 'Collections', href: '/collections/' }, { label: c.title }])}</div>
    <p class="mt-10 flex items-center gap-4 text-[11px] uppercase tracking-[0.26em] text-taupe" data-rise style="--d:1"><span class="font-serif text-lg normal-case italic tracking-normal">Collection 0${i + 1}</span><span class="h-px w-10 bg-line"></span>${pieces(items.length)}</p>
    <h1 class="display mt-5 text-balance" data-rise style="--d:2">${esc(c.title)}</h1>
    <p class="lead mt-6 max-w-xl" data-rise style="--d:3">${esc(c.text)}</p>
  </div>
  <figure class="mx-auto w-full max-w-sm lg:max-w-none" data-rise style="--d:3">
    ${driftPhoto(c.image, { alt: '', eager: true, sizes: '(min-width: 1024px) 420px, 80vw', frame: `aspect-[4/3.6] ${FRAME} bg-sand`, pos: 'object-[50%_18%]' })}
  </figure>
</section>
${catalogGrid(items, { label: c.title, tiles: [customiseTile(ctx, items.length)] })}
<section class="container-site pt-24 md:pt-32">
  ${sectionHead({ eyebrow: 'Keep exploring', title: 'More collections' })}
  <div class="mt-12 grid gap-6 sm:grid-cols-2">
    ${others
      .map((o) => `<a href="${collectionUrl(o)}" class="group grid grid-cols-[0.8fr_1.2fr] items-center gap-6 rounded-[2rem] bg-soft p-4 pr-6 transition hover:bg-sand/60 sm:p-5" data-reveal>
      <span class="block overflow-hidden ${FRAME} bg-sand">${productImg(o.image, { alt: '', sizes: '220px', cls: 'zoom-img aspect-[3/4] w-full object-cover object-top' })}</span>
      <span>
        <span class="block text-[11px] uppercase tracking-[0.24em] text-taupe">${pieces(collectionProducts(ctx, o).length)}</span>
        <span class="mt-2 block font-serif text-[1.9rem] leading-tight text-ink">${esc(o.title)}</span>
        <span class="mt-2 block text-[14px] leading-relaxed">${esc(o.text)}</span>
        <span class="link-eyebrow mt-5">Explore ${icon('arrowRight', 'h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1')}</span>
      </span>
    </a>`)
      .join('')}
  </div>
</section>`;
  return { meta: { title: c.title, description: `${c.title} – ${c.text}` }, body };
}

/* ------------------------------------------------------------- SHOP / CATEGORY */
export function shop(ctx, category = null) {
  const { catalog } = ctx;
  const items = category ? catalog.products.filter((p) => p.categories.includes(category.slug)) : catalog.products;
  const crumbs = category ? [HOME, { label: 'Shop', href: '/shop/' }, { label: category.name }] : [HOME, { label: 'Shop' }];
  const intro = category
    ? `Heritage-inspired ${category.name.toLowerCase()} pieces, finished with craft and care.`
    : 'Every piece carries old crafts, prints and embroideries into elegant, contemporary silhouettes.';

  // Style rail: an icon tile for "All" + every category (src/templates/style-icons.mjs), with piece counts.
  // The current one is filled in brand brown.
  const styleTile = (href, name, count, iconName, active, d) => `<li class="shrink-0" data-rise style="--d:${d}"><a href="${href}" class="group flex w-[84px] flex-col items-center text-center sm:w-[104px]"${active ? ' aria-current="page"' : ''}>
      <span class="flex aspect-square w-full items-center justify-center rounded-frame border transition duration-300 ${active ? 'border-brand bg-brand text-ivory' : 'border-line bg-ivory text-brand group-hover:border-brand/40 group-hover:bg-white'}">${styleIcon(iconName, 'h-10 w-10 transition duration-500 group-hover:scale-110 sm:h-12 sm:w-12')}</span>
      <span class="mt-3 text-[13px] leading-tight ${active ? 'font-medium text-ink' : 'text-muted transition group-hover:text-ink'}">${esc(name)}</span>
      <span class="mt-0.5 text-[11px] text-taupe">${count}</span>
    </a></li>`;
  const rail = `<ul class="no-scrollbar -mx-5 mt-10 flex gap-4 overflow-x-auto px-5 pb-1 pt-1 sm:mx-0 sm:gap-6 sm:px-0 md:mt-12" aria-label="Shop by style">
      ${styleTile('/shop/', 'All pieces', catalog.products.length, 'all', !category, 2)}
      ${catalog.categories
        .map((c, i) => styleTile(`/product-category/${c.slug}/`, c.name, catalog.products.filter((p) => p.categories.includes(c.slug)).length,
          c.icon || c.slug, category?.slug === c.slug, 3 + i))
        .join('')}
    </ul>`;

  // Store-wide offer (first coupon in settings.json): a card on desktop, a slim pill on phones. Tap copies the code.
  const [code, off] = Object.entries(ctx.settings.shop?.coupons || {})[0] || [];
  const offerCard = code
    ? `<div class="relative hidden w-[300px] overflow-hidden rounded-[1.75rem] bg-brand-dark p-7 text-ivory lg:block" data-rise style="--d:3">
      <span class="pointer-events-none absolute -bottom-16 -right-10 h-52 w-40 rounded-t-full border border-ivory/10" aria-hidden="true"></span>
      <p class="eyebrow relative !text-ivory/50">Store-wide offer</p>
      <p class="relative mt-3 font-serif text-[2.6rem] leading-none"><em class="font-light italic text-gold-light">${esc(off)}% off</em></p>
      <p class="relative mt-2 text-[14px] text-ivory/70">every piece, with the code</p>
      <button type="button" class="relative mt-5 inline-flex items-center gap-3 rounded-full border border-dashed border-gold-light/60 py-2.5 pl-5 pr-4 text-[14px] font-medium tracking-[0.25em] transition hover:border-gold-light hover:bg-ivory/5" data-copy="${esc(code)}" aria-label="Copy the code ${esc(code)}">${esc(code)}<span class="text-[11px] font-normal tracking-normal text-ivory/60" data-copy-label>Tap to copy</span></button>
    </div>`
    : '';
  const offerPill = code
    ? `<button type="button" class="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-dark py-2.5 pl-4 pr-4 text-[13px] text-ivory lg:hidden" data-copy="${esc(code)}" data-rise style="--d:3"><span class="text-gold-light">${esc(off)}% off</span> with <b class="tracking-[0.18em]">${esc(code)}</b><span class="text-[11px] text-ivory/60" data-copy-label>Tap to copy</span></button>`
    : '';

  const body = `<section class="bg-soft">
  <div class="container-site pb-10 pt-10 md:pb-12 md:pt-14">
    <div class="lg:flex lg:items-end lg:justify-between lg:gap-12">
      <div>
        <div data-rise>${breadcrumbs(crumbs)}</div>
        <h1 class="display mt-6 text-balance" data-rise style="--d:1">${category ? esc(category.name) : accent('Shop all pieces', 'pieces')}</h1>
        <p class="lead mt-5 max-w-xl" data-rise style="--d:2">${esc(intro)}</p>
        ${offerPill}
      </div>
      ${offerCard}
    </div>
    ${rail}
  </div>
</section>
<div class="pt-8 md:pt-10">${catalogGrid(items, { label: category?.name || '', tiles: [customiseTile(ctx, items.length)] })}</div>
${collectionsBand(ctx)}`;
  return {
    meta: { title: category ? category.name : 'Shop', description: category ? `Shop ${category.name} at ${ctx.settings.siteName} – ${ctx.settings.description}` : undefined },
    body,
  };
}

/* ------------------------------------------------------------------ PRODUCT */
export function product(ctx, p) {
  const { catalog, settings } = ctx;
  const cat = catalog.categories.find((c) => c.slug === p.categories[0]);
  const images = [p.image, ...p.gallery];
  const related = catalog.products.filter((x) => x.id !== p.id && x.categories.some((c) => p.categories.includes(c)));
  const more = [...related, ...catalog.products.filter((x) => x.id !== p.id && !related.includes(x))].slice(0, 4);
  const cats = p.categories.map((s) => catalog.categories.find((c) => c.slug === s)).filter(Boolean);
  const onSale = p.salePrice != null && p.salePrice < p.regularPrice;

  // Thumbnails: a row under the photo on mobile; a column beside it (same height as the photo) from md up.
  const gallery = `<div class="relative flex min-w-0 flex-col-reverse gap-4 self-start ${images.length > 1 ? 'md:block md:pl-[104px]' : ''}" data-gallery data-rise style="--d:1">
    ${images.length > 1 ? `<div class="no-scrollbar flex gap-3 overflow-x-auto md:absolute md:inset-y-0 md:left-0 md:w-[88px] md:flex-col md:overflow-y-auto">
      ${images.map((img, i) => `<button type="button" class="w-[70px] shrink-0 overflow-hidden rounded-frame opacity-60 ring-brand ring-offset-2 ring-offset-ivory transition hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:ring-1 md:w-full" data-thumb="${i}" aria-label="Show image ${i + 1}"${i ? '' : ' aria-current="true"'}>${productImg(img, { alt: '', sizes: '90px', cls: 'aspect-[3/4] w-full object-cover' })}</button>`).join('')}
    </div>` : ''}
    <div class="relative flex-1 overflow-hidden rounded-frame bg-sand">
      ${images.map((img, i) => `<div class="${i ? 'absolute inset-0 opacity-0' : ''} transition-opacity duration-500" data-main="${i}">${productImg(img, { alt: i ? `${p.name} – image ${i + 1}` : p.name, eager: i === 0, sizes: '(min-width: 1024px) 560px, 100vw', cls: 'aspect-[3/4] w-full object-cover' })}</div>`).join('')}
      ${onSale ? `<span class="absolute left-5 top-5 rounded-full bg-ivory/90 px-3 py-1 text-xs font-medium text-brand">Save ${money(p.regularPrice - p.salePrice)}</span>` : ''}
      ${p.tryon && settings.tryon?.space ? `<button type="button" class="absolute bottom-5 right-5 inline-flex items-center gap-2 rounded-full bg-ivory/95 px-4 py-2.5 text-[13px] font-medium text-ink shadow-soft transition hover:bg-brand hover:text-ivory" data-try-on-open>${icon('camera', 'h-4 w-4')} Try on</button>` : ''}
    </div>
  </div>`;

  // AI "Try on" from an uploaded photo (src/js/tryon.js). Only for products prepared with `npm run tryon`.
  const canTry = !!(p.tryon && settings.tryon?.space);
  const tryOnData = canTry ? esc(JSON.stringify({ garment: `${IMG}/tryon/${p.tryon.image}.webp`, name: p.name })) : '';
  const tryOnBtn = canTry ? `<button type="button" class="group flex w-full items-center gap-4 rounded-3xl border border-line bg-white p-2 pr-5 text-left transition hover:border-brand" data-try-on="${tryOnData}">
        <span class="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-dark text-ivory transition group-hover:bg-brand">${icon('camera', 'h-5 w-5')}</span>
        <span class="min-w-0 flex-1"><span class="block text-[15px] font-medium text-ink">Try it on</span><span class="block text-[13px] text-taupe">Upload a photo and see yourself wearing it</span></span>
        ${icon('arrowRight', 'h-5 w-5 text-taupe transition group-hover:translate-x-0.5 group-hover:text-brand')}
      </button>` : '';

  const accordion = (title, html, open = false) => `<details class="group border-b border-line" ${open ? 'open' : ''}>
    <summary class="flex items-center justify-between py-5 font-serif text-xl text-ink transition hover:text-brand"><span>${title}</span><span class="faq-arrow text-taupe transition-transform duration-300">${icon('plus', 'h-5 w-5')}</span></summary>
    <div class="pb-6 text-[15px] leading-relaxed">${html}</div>
  </details>`;

  const info = `<div class="lg:sticky lg:top-28 lg:self-start" data-rise style="--d:2">
    ${cats.length ? `<p class="eyebrow">${cats.map((c) => esc(c.name)).join(' · ')}</p>` : ''}
    <h1 class="mt-3 font-serif text-4xl leading-[1.08] md:text-5xl">${esc(p.name)}</h1>
    <div class="mt-5">${price(p, 'lg')}</div>
    <p class="mt-1 text-sm text-taupe">Inclusive of all taxes · Free shipping across India</p>
    ${p.shortDescription ? `<div class="prose-content mt-6">${p.shortDescription}</div>` : ''}
    <form class="mt-8 space-y-6 border-t border-line pt-8" data-product-form="${p.id}" novalidate>
      ${sizePicker(p, `p${p.id}`)}
      <div>
        <p class="text-sm text-ink">Quantity</p>
        <div class="mt-3 inline-flex items-center rounded-full border border-line bg-white" data-qty>
          <button type="button" class="flex h-11 w-11 items-center justify-center rounded-full text-taupe hover:text-brand" data-qty-dec aria-label="Decrease quantity">${icon('minus', 'h-4 w-4')}</button>
          <label class="sr-only" for="qty-${p.id}">Quantity</label>
          <input id="qty-${p.id}" name="qty" type="number" min="1" max="99" value="1" inputmode="numeric" class="h-11 w-10 bg-transparent text-center text-ink [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none">
          <button type="button" class="flex h-11 w-11 items-center justify-center rounded-full text-taupe hover:text-brand" data-qty-inc aria-label="Increase quantity">${icon('plus', 'h-4 w-4')}</button>
        </div>
      </div>
      <div class="flex gap-3">
        <button type="submit" class="btn-brand flex-1 py-4" ${p.inStock ? '' : 'disabled'}>${p.inStock ? `${icon('bag', 'h-4 w-4')} Add to bag` : 'Sold out'}</button>
        <button type="button" class="group/wl inline-flex w-14 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-brand hover:text-brand aria-pressed:border-brand aria-pressed:text-brand" data-wishlist="${p.id}" aria-pressed="false" aria-label="Add to wishlist">${icon('heart', 'h-5 w-5 group-aria-pressed/wl:fill-current')}</button>
      </div>
      <button type="button" class="btn-outline w-full py-4" data-buy-now="${p.id}" ${p.inStock ? '' : 'disabled'}>Buy now</button>
      ${tryOnBtn}
      <div class="rounded-3xl bg-soft p-2 pl-5">
        <div class="flex items-center gap-4">
          <p class="min-w-0 flex-1 text-[13px] leading-snug text-muted">Want a different size, length or colour?</p>
          <a ${waAttrs(settings, `Hi ${settings.siteName}, I'd like to customise "${p.name}".\n${settings.siteUrl}${productUrl(p)}`)} class="inline-flex shrink-0 items-center gap-2 rounded-full bg-brand-dark px-5 py-3 text-[14px] font-medium text-ivory transition hover:bg-brand" data-wa-customise="${esc(p.name)}">${icon('whatsapp', 'h-4 w-4')} Customise order</a>
        </div>
      </div>
    </form>
    <ul class="mt-8 grid grid-cols-3 gap-3 text-center text-[12px] leading-snug">
      <li class="rounded-2xl bg-soft px-2 py-4">${icon('truck', 'mx-auto mb-2 h-5 w-5 text-brand')}Free shipping<br>across India</li>
      <li class="rounded-2xl bg-soft px-2 py-4">${icon('needle', 'mx-auto mb-2 h-5 w-5 text-brand')}Handcrafted<br>details</li>
      <li class="rounded-2xl bg-soft px-2 py-4">${icon('chat', 'mx-auto mb-2 h-5 w-5 text-brand')}Sizing help<br>on request</li>
    </ul>
    <div class="mt-8 border-t border-line">
      ${accordion('Description', p.description || `<p>A ${cat ? esc(cat.name.toLowerCase()) : 'piece'} from ${esc(settings.siteName)}, where heritage artistry meets contemporary silhouettes. Each piece is finished with care – the details, borders and motifs are made to be noticed up close.</p>`, true)}
      ${accordion('Size &amp; fit', `<p>Available in ${(p.sizes || []).map(esc).join(', ') || 'multiple sizes'}. Check the <button type="button" class="text-brand underline underline-offset-4" data-open-size-chart>size chart</button> for bust, waist, hip and shoulder measurements. Between two sizes? Choose the larger one.</p>`)}
      ${accordion('Shipping &amp; returns', `<p>Free shipping on all orders within India, with one-day delivery in select cities. Track every step in <a href="/account/" class="text-brand underline underline-offset-4">My orders</a>. See our <a href="/refund-returns/" class="text-brand underline underline-offset-4">refund &amp; returns policy</a> for details.</p>`)}
      ${accordion('Care', p.care ? `<p>${esc(p.care)}</p>` : '<p>Gentle hand wash or dry clean to protect embroidery and prints. Dry in shade, and iron on low heat on the reverse side.</p>')}
    </div>
  </div>`;

  const body = `<div class="container-site pt-8 md:pt-12" data-rise>${breadcrumbs([HOME, cat ? { label: cat.name, href: `/product-category/${cat.slug}/` } : { label: 'Shop', href: '/shop/' }, { label: p.name }])}</div>
<section class="container-site grid grid-cols-1 gap-10 pt-6 md:pt-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-16">
  ${gallery}
  ${info}
</section>
<section class="container-site pt-24 md:pt-32">
  ${sectionHead({ eyebrow: 'Complete the look', title: 'You may also love' })}
  <div class="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">${more.map((x) => `<div data-reveal>${productCard(x)}</div>`).join('')}</div>
</section>`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    image: images.map((i) => settings.siteUrl + imgUrl(i, 1200)),
    description: strip(p.shortDescription || p.description) || `${p.name} – ${cat ? cat.name : 'ethnic wear'} by ${settings.siteName}`,
    sku: p.sku || String(p.id),
    brand: { '@type': 'Brand', name: settings.siteName },
    offers: {
      '@type': 'Offer',
      url: settings.siteUrl + productUrl(p),
      priceCurrency: 'INR',
      price: priceOf(p).toFixed(2),
      availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };
  return { meta: { scripts: p.tryon && settings.tryon?.space ? ['tryon.js'] : [], title: p.name, description: `${p.name} – ${cat ? cat.name : ''} at ${settings.siteName}. Now ${money(priceOf(p))}. Free shipping in India.`, image: imgUrl(p.image, 1200), jsonLd }, body };
}

/* ------------------------------------------------------------------ OUR STORY (/about/) */
export function about(ctx) {
  const st = ctx.pages.story;
  const a = ctx.pages.about;
  const hero = ctx.pages.home.hero;
  const body = `<section class="container-site pt-10 md:pt-16">
  <div data-rise>${breadcrumbs([HOME, { label: 'Our story' }])}</div>
  <div class="mt-10 grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-end lg:gap-16">
    <h1 class="display text-balance" data-rise style="--d:1">${accent(a.title, 'craft')}</h1>
    <p class="lead max-w-xl" data-rise style="--d:2">${esc(hero.text)}</p>
  </div>
  <div class="mt-12 grid grid-cols-[1.7fr_1fr] items-end gap-3 sm:gap-6 md:mt-16">
    <figure data-rise style="--d:3">${driftPhoto(a.images[0], { alt: 'Paloveenaa – the collection', eager: true, sizes: '(min-width: 1024px) 750px, 62vw', frame: 'aspect-[4/3.4] rounded-frame bg-sand', pos: 'object-[50%_20%]' })}</figure>
    <figure data-rise style="--d:4">${driftPhoto(a.images[1], { alt: '', sizes: '(min-width: 1024px) 440px, 36vw', frame: `aspect-[3/4.6] ${FRAME} bg-sand`, pos: 'object-top' })}</figure>
  </div>
</section>
${storySection(ctx, { withLink: false })}
${essenceSection(ctx)}
${craftSection(ctx)}
<section class="container-site pb-6 pt-4 text-center md:pt-8" data-reveal>
  <div class="mx-auto flex max-w-[14rem] items-center gap-4"><span class="h-px flex-1 bg-line"></span><img src="${IMG}/brand/favicon.png" alt="" width="50" height="50" class="h-8 w-8"><span class="h-px flex-1 bg-line"></span></div>
  <p class="section-title mx-auto mt-8 max-w-2xl text-balance">${accent('Heritage artistry, ready to be worn.', 'ready')}</p>
  <a href="/shop/" class="btn-brand btn-arrow mt-10">Shop the collection ${icon('arrowRight', 'h-4 w-4')}</a>
</section>`;
  return { meta: { title: 'Our story', description: `${st.title} – ${hero.text}`.slice(0, 300) }, body };
}

/* ------------------------------------------------------------------ FAQ */
export function faq(ctx) {
  const s = ctx.settings;
  const body = `${pageTitle('Questions, answered', [HOME, { label: 'FAQ' }], { text: 'Everything about sizing, orders and delivery. Can’t find what you’re looking for? We’re a message away.' })}
<section class="container-site grid gap-10 pb-6 lg:grid-cols-[1fr_340px] lg:gap-16">
  <div class="space-y-3">
    ${ctx.pages.faq
      .map(
        (f, i) => `<details class="group rounded-3xl border border-line bg-white px-6 transition open:shadow-card sm:px-8" name="faq"${i === 0 ? ' open' : ''} data-reveal>
      <summary class="flex items-center justify-between gap-6 py-6 font-serif text-xl text-ink transition hover:text-brand md:text-[1.4rem]"><span>${esc(f.q)}</span><span class="faq-arrow flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft text-brand transition-transform duration-300">${icon('plus', 'h-4 w-4')}</span></summary>
      <p class="pb-7 text-[15.5px] leading-relaxed">${esc(f.a)}</p>
    </details>`
      )
      .join('')}
  </div>
  <aside class="h-max rounded-4xl bg-brand p-8 text-ivory/85 lg:sticky lg:top-28" data-reveal>
    <p class="eyebrow !text-ivory/55">Still wondering?</p>
    <p class="mt-4 font-serif text-3xl leading-snug text-ivory">We’re happy to help.</p>
    <p class="mt-3 text-[15px] leading-relaxed">Sizing, styling or an order – write to us and we’ll get back to you soon.</p>
    <a href="/contact/" class="mt-7 inline-flex items-center gap-2 rounded-full bg-ivory px-6 py-3 text-sm font-medium text-brand-dark transition hover:bg-white">Contact us ${icon('arrowRight', 'h-4 w-4')}</a>
    <p class="mt-5 text-sm"><a href="mailto:${esc(s.email)}" class="underline underline-offset-4">${esc(s.email)}</a></p>
  </aside>
</section>`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: ctx.pages.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  return { meta: { title: 'FAQ', jsonLd }, body };
}

/* ------------------------------------------------------------------ CONTACT */
export function contact(ctx) {
  const c = ctx.pages.contact;
  const s = ctx.settings;
  const body = `${pageTitle(c.title, [HOME, { label: 'Contact' }], { text: c.text })}
<section class="container-site grid gap-8 pb-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
  <figure data-reveal>
    ${driftPhoto(c.image, { alt: 'Paloveenaa – yellow anarkali with dupatta', sizes: '(min-width: 1024px) 480px, 90vw', frame: 'aspect-[4/5] rounded-frame bg-sand' })}
  </figure>
  <div class="card p-7 sm:p-10" data-reveal>
    <p class="eyebrow">${esc(c.eyebrow || 'Get in touch')}</p>
    <ul class="mt-5 flex flex-wrap gap-3 text-sm text-ink">
      <li><a href="mailto:${esc(s.email)}" class="pill gap-2 hover:border-brand">${icon('mail', 'h-4 w-4 text-brand')}${esc(s.email)}</a></li>
      ${s.phone ? `<li><a href="tel:${esc(s.phone.replace(/\s/g, ''))}" class="pill gap-2 hover:border-brand">${icon('phone', 'h-4 w-4 text-brand')}${esc(s.phone)}</a></li>` : ''}
      ${s.address ? `<li class="pill gap-2">${icon('pin', 'h-4 w-4 text-brand')}${esc(s.address)}</li>` : ''}
    </ul>
    <form class="mt-8 space-y-4" data-form="contact" novalidate>
      ${honeypot}
      <div class="grid gap-4 sm:grid-cols-2">
        <div><label for="c-name" class="field-label">Name</label><input id="c-name" name="name" required autocomplete="name" placeholder="Your name" class="field"></div>
        <div><label for="c-email" class="field-label">Email</label><input id="c-email" name="email" type="email" required autocomplete="email" placeholder="you@example.com" class="field"></div>
      </div>
      <div><label for="c-msg" class="field-label">Message</label><textarea id="c-msg" name="message" rows="6" required placeholder="How can we help?" class="field resize-y"></textarea></div>
      <label class="flex items-center gap-3 text-sm"><input type="checkbox" name="remember" class="h-4 w-4 accent-brand" data-remember> Save my name and email in this browser.</label>
      <button type="submit" class="btn-brand btn-arrow">Send message ${icon('arrowRight', 'h-4 w-4')}</button>
      <p class="text-sm" data-form-status role="status"></p>
    </form>
  </div>
</section>`;
  return { meta: { title: 'Contact', description: `Contact ${s.siteName} – ${s.email}` }, body };
}

/* ------------------------------------------------------------------ JOURNAL (blog) */
export function blogIndex(ctx) {
  const body = `${pageTitle('Notes on style & craft', [HOME, { label: 'Journal' }], { text: 'Stories about the pieces we make, the crafts behind them, and how to wear them.' })}
<section class="container-site pb-6">
  <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">${ctx.blog.posts.map((p, i) => blogCard(p, { eager: i < 2 })).join('')}</div>
</section>`;
  return { meta: { title: 'Journal' }, body };
}

export function blogPost(ctx, post) {
  const others = ctx.blog.posts.filter((p) => p.id !== post.id).slice(0, 3);
  const body = `<section class="container-site pt-12 text-center md:pt-20">
  <div data-rise>${breadcrumbs([HOME, { label: 'Journal', href: '/blog/' }, { label: 'Story' }], { center: true })}</div>
  <time datetime="${post.date}" class="eyebrow mt-8 block" data-rise style="--d:1">${formatDate(post.date)}</time>
  <h1 class="mx-auto mt-5 max-w-4xl font-serif text-4xl leading-[1.08] text-balance md:text-6xl" data-rise style="--d:2">${esc(post.title)}</h1>
</section>
<article class="container-site pt-12">
  <div class="overflow-hidden rounded-frame bg-sand" data-rise style="--d:3">
    ${anyImg(post.image, { alt: post.title, eager: true, sizes: '(min-width: 1200px) 1200px, 100vw', cls: 'aspect-[16/9] w-full object-cover' })}
  </div>
  <div class="prose-content mx-auto max-w-[720px] pt-14">${post.content}</div>
</article>
${others.length ? `<section class="container-site pt-24 md:pt-32">${sectionHead({ eyebrow: 'Journal', title: 'Keep reading' })}<div class="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">${others.map((p) => blogCard(p)).join('')}</div></section>` : ''}`;
  const jsonLd = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, datePublished: post.date, image: ctx.settings.siteUrl + imgUrl(post.image, 1280), author: { '@type': 'Organization', name: ctx.settings.siteName } };
  return { meta: { title: post.title, description: post.excerpt.slice(0, 160), image: imgUrl(post.image, 1280), jsonLd }, body };
}

/* ------------------------------------------------------------------ CART / CHECKOUT / WISHLIST */
export function cart() {
  const body = `${pageTitle('Cart', [HOME, { label: 'Cart' }], { banner: false })}
<section class="container-site pb-8 lg:px-10" data-cart-page>
  <p class="py-10 text-center">Loading your cart…</p>
  <noscript><p class="text-center">Please enable JavaScript to use the cart.</p></noscript>
</section>`;
  return { meta: { title: 'Cart', noindex: true }, body };
}

export function checkout(ctx) {
  const f = (id, label, attrs = '', full = false) =>
    `<div class="${full ? 'sm:col-span-2' : ''}"><label for="co-${id}" class="field-label">${label}</label><input id="co-${id}" name="${id}" class="field !py-3" ${attrs}></div>`;
  const body = `${pageTitle('Checkout', [HOME, { label: 'Cart', href: '/cart/' }, { label: 'Checkout' }], { banner: false })}
<section class="container-site pb-8 lg:px-10" data-checkout-page data-needs-signin="1">
  <div data-checkout-empty hidden class="rounded-md bg-[#F8F8F8] px-8 py-6">Your cart is currently empty. <a href="/shop/" class="font-medium text-brand underline">Return to shop</a></div>
  <div data-checkout-signin hidden class="mx-auto max-w-md rounded-lg bg-soft p-6 text-center sm:p-10">
    <h2 class="text-2xl font-medium">Sign in to place your order</h2>
    <p class="mt-2 text-sm">Your cart is saved. Sign in or create an account so you can track your order and see its status any time.</p>
    <div class="mt-6 grid gap-3"><a href="/login/?next=/checkout/" class="btn-brand">Sign in</a><a href="/register/?next=/checkout/" class="btn-outline">Create an account</a></div>
  </div>
  <form class="grid gap-10 lg:grid-cols-[1fr_420px]" data-checkout-form novalidate hidden>
    ${honeypot}
    <div>
      <h2 class="mb-6 text-2xl font-medium">Billing &amp; shipping details</h2>
      <div class="grid gap-5 sm:grid-cols-2">
        ${f('firstName', 'First name *', 'required autocomplete="given-name"')}
        ${f('lastName', 'Last name *', 'required autocomplete="family-name"')}
        ${f('phone', 'Phone *', 'type="tel" required autocomplete="tel" inputmode="tel" pattern="[\\d\\s\\+\\(\\)\\-]{10,}" title="Please enter a valid phone number (at least 10 digits)"')}
        ${f('email', 'Email *', 'type="email" required autocomplete="email"')}
        ${f('address', 'Street address *', 'required autocomplete="street-address" placeholder="House number and street name"', true)}
        ${f('city', 'Town / City *', 'required autocomplete="address-level2"')}
        ${f('state', 'State *', 'required autocomplete="address-level1"')}
        ${f('pincode', 'PIN code *', 'required autocomplete="postal-code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6"')}
        <div><label class="field-label" for="co-country">Country</label><input id="co-country" name="country" value="India" readonly class="field !py-3 text-muted"></div>
        <div class="sm:col-span-2"><label for="co-notes" class="field-label">Order notes (optional)</label><textarea id="co-notes" name="notes" rows="4" class="field !py-3" placeholder="Notes about your order, e.g. size or delivery instructions"></textarea></div>
      </div>
    </div>
    <aside class="h-max rounded-lg bg-soft p-6 md:p-8 lg:sticky lg:top-6">
      <h2 class="mb-6 text-2xl font-medium">Your order</h2>
      <div data-checkout-summary></div>
      <div class="mt-6 rounded-md bg-white p-4 text-sm leading-relaxed">
        <p class="font-medium text-ink">Payment: Cash on delivery</p>
        <p class="mt-1">Pay when your order arrives. We’ll confirm your order by phone or email before it ships. Online payment is coming soon.</p>
      </div>
      <label class="mt-5 flex items-start gap-3 text-sm"><input type="checkbox" required name="terms" class="mt-1 h-4 w-4 accent-brand"> <span>I have read and agree to the <a href="/privacy-policy/" class="text-brand underline">privacy policy</a> and <a href="/refund-returns/" class="text-brand underline">refund &amp; returns policy</a>.</span></label>
      <button type="submit" class="btn-brand mt-6 w-full py-4">Place order</button>
      <p class="mt-3 text-sm" data-form-status role="status"></p>
    </aside>
  </form>
</section>`;
  return { meta: { title: 'Checkout', noindex: true, scripts: ['orders.js'] }, body };
}

export function orderReceived() {
  const body = `${pageTitle('Order received', [HOME, { label: 'Order received' }], { banner: false })}
<section class="mx-auto max-w-3xl px-4 pb-8 sm:px-6" data-order-received>
  <p class="py-10 text-center">Loading…</p>
</section>`;
  return { meta: { title: 'Order received', noindex: true, scripts: ['orders.js'] }, body };
}

export function wishlist() {
  const body = `${pageTitle('Wishlist', [HOME, { label: 'Wishlist' }], { banner: false })}
<section class="container-site pb-8" data-wishlist-page>
  <p class="py-10 text-center">Loading your wishlist…</p>
</section>`;
  return { meta: { title: 'Wishlist', noindex: true }, body };
}

/* ------------------------------------------------------------------ LOGIN / REGISTER / ACCOUNT */
// Defined in auth-pages.mjs
export { login, register, account, authAction } from './auth-pages.mjs';
export { admin } from './admin-page.mjs';

/* ------------------------------------------------------------------ POLICY / 404 */
export function policy(ctx, key) {
  const pg = ctx.policies[key];
  const body = `${pageTitle(pg.title, [HOME, { label: pg.title }], { banner: false })}
<section class="mx-auto max-w-[1120px] px-4 pb-8 sm:px-6"><div class="prose-content">${pg.content}</div></section>`;
  return { meta: { title: pg.title }, body };
}

export function notFound() {
  const body = `<section class="container-site py-24 text-center md:py-32">
  <p class="text-[120px] font-medium leading-none text-brand/20">404</p>
  <h1 class="mt-4 text-4xl font-medium">Page not found</h1>
  <p class="mt-4">Sorry, the page you are looking for doesn't exist or has moved.</p>
  <div class="mt-10 flex flex-wrap justify-center gap-4"><a href="/" class="btn-brand">Back to home</a><a href="/shop/" class="btn-outline">Visit the shop</a></div>
</section>`;
  return { meta: { title: 'Page not found', noindex: true }, body };
}
