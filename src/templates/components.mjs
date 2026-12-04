// Reusable page pieces.
import { esc, money, icon, productImg, formatDate, anyImg } from './helpers.mjs';

export const productUrl = (p) => `/product/${p.slug}/`;
export const priceOf = (p) => (p.salePrice != null ? p.salePrice : p.regularPrice);

// Category slug → display name (set once by build.mjs from products.json).
let CATEGORY_NAMES = {};
export function registerCategories(categories) {
  CATEGORY_NAMES = Object.fromEntries(categories.map((c) => [c.slug, c.name]));
}
export const categoryName = (p) => CATEGORY_NAMES[p.categories?.[0]] || '';

export function price(p, size = 'base') {
  const big = size === 'lg';
  if (p.salePrice != null && p.salePrice < p.regularPrice) {
    return `<p class="flex items-baseline gap-2.5 ${big ? 'text-2xl' : 'text-[15px]'}">
      <ins class="font-medium text-ink no-underline"><span class="sr-only">Sale price: </span>${money(p.salePrice)}</ins>
      <del class="${big ? 'text-base' : 'text-[13px]'} text-taupe"><span class="sr-only">Original price: </span>${money(p.regularPrice)}</del>
    </p>`;
  }
  return `<p class="${big ? 'text-2xl' : 'text-[15px]'} font-medium text-ink">${money(p.regularPrice)}</p>`;
}

// Product card used on home, shop, category and related products.
export function productCard(p, { sizes = '(min-width: 1024px) 280px, 50vw', cls = '' } = {}) {
  const hover = p.gallery[0];
  const onSale = p.salePrice != null && p.salePrice < p.regularPrice;
  const pct = onSale ? Math.round((1 - p.salePrice / p.regularPrice) * 100) : 0;
  return `<article class="group relative ${cls}" data-product-id="${p.id}">
  <div class="relative overflow-hidden rounded-frame bg-sand">
    <a href="${productUrl(p)}" class="block" tabindex="-1" aria-hidden="true">
      ${productImg(p.image, { alt: p.name, sizes, cls: 'zoom-img aspect-[3/4] w-full object-cover' })}
      ${hover ? productImg(hover, { alt: '', sizes, cls: 'absolute inset-0 aspect-[3/4] w-full object-cover opacity-0 transition-opacity duration-700 ease-silk group-hover:opacity-100' }) : ''}
    </a>
    ${onSale ? `<span class="absolute left-4 top-4 rounded-full bg-ivory/90 px-3 py-1 text-[11px] font-medium tracking-[0.08em] text-brand">−${pct}%</span>` : ''}
    ${!p.inStock ? '<span class="absolute left-4 top-12 rounded-full bg-ink px-3 py-1 text-[11px] font-medium text-ivory">Sold out</span>' : ''}
    <button type="button" class="group/wl absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-ivory/90 text-ink transition duration-300 hover:scale-105 hover:text-brand aria-pressed:text-brand" data-wishlist="${p.id}" aria-pressed="false" aria-label="Add ${esc(p.name)} to wishlist">${icon('heart', 'h-[18px] w-[18px] group-aria-pressed/wl:fill-current')}</button>
    <div class="absolute inset-x-3 bottom-3 flex gap-2 max-sm:justify-end transition duration-500 ease-silk lg:translate-y-4 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100 lg:focus-within:translate-y-0 lg:focus-within:opacity-100">
      <button type="button" class="flex flex-1 items-center justify-center gap-2 rounded-full bg-ivory/95 py-3 text-[13px] font-medium text-ink shadow-soft transition hover:bg-brand hover:text-ivory disabled:opacity-60 max-sm:h-10 max-sm:w-10 max-sm:flex-none max-sm:py-0" data-add-to-cart="${p.id}" ${p.inStock ? '' : 'disabled'}>${icon('bag', 'h-4 w-4')}<span class="max-sm:sr-only">${p.inStock ? 'Add to bag' : 'Sold out'}</span></button>
      <button type="button" class="inline-flex w-11 shrink-0 max-sm:h-10 max-sm:w-10 items-center justify-center rounded-full bg-ivory/95 text-ink shadow-soft transition hover:bg-brand hover:text-ivory" data-quick-view="${p.id}" aria-label="Quick view ${esc(p.name)}">${icon('eye', 'h-[18px] w-[18px]')}</button>
    </div>
  </div>
  <div class="mt-4 px-1">
    ${categoryName(p) ? `<p class="truncate text-[11px] uppercase tracking-[0.22em] text-taupe">${esc(categoryName(p))}</p>` : ''}
    <h3 class="mt-1 font-serif text-[1.35rem] leading-snug"><a href="${productUrl(p)}" class="transition hover:text-brand">${esc(p.name)}</a></h3>
    <div class="mt-1.5">${price(p)}</div>
    ${p.tryon ? `<a href="${productUrl(p)}#try-on" class="mt-3 inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-[12px] font-medium text-ink transition hover:border-brand hover:bg-brand hover:text-ivory" aria-label="Try on ${esc(p.name)} using your photo">${icon('camera', 'h-4 w-4')} Try on</a>` : ''}
  </div>
</article>`;
}

// Size buttons (radio group). Same markup is built in src/js/ui.js for the quick view – keep them in sync.
export const SIZE_BTN =
  'flex h-11 min-w-[3.25rem] cursor-pointer items-center justify-center rounded-full border border-line bg-white px-4 text-sm font-medium text-ink transition duration-300 hover:border-brand peer-checked:border-brand peer-checked:bg-brand peer-checked:text-ivory peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2 peer-disabled:cursor-not-allowed peer-disabled:bg-soft peer-disabled:text-taupe/60 peer-disabled:line-through peer-disabled:hover:border-line';

export function sizePicker(p, prefix) {
  if (!p.sizes?.length) return '';
  const soldOut = new Set(p.soldOutSizes || []);
  return `<fieldset data-size-picker>
    <legend class="sr-only">Size</legend>
    <div class="flex items-center justify-between gap-4">
      <p class="text-sm text-ink">Size: <span class="text-taupe" data-size-label>Select a size</span></p>
      <button type="button" class="inline-flex items-center gap-1.5 text-sm text-brand underline-offset-4 hover:underline" data-open-size-chart>${icon('ruler', 'h-4 w-4')}Size chart</button>
    </div>
    <div class="mt-3 flex flex-wrap gap-2">
      ${p.sizes
        .map((s) => {
          const out = soldOut.has(s);
          return `<label title="${out ? `${esc(s)} – sold out` : esc(s)}"><input type="radio" name="size" value="${esc(s)}" class="peer sr-only" id="${prefix}-size-${esc(s)}"${out ? ' disabled' : ''}><span class="${SIZE_BTN}">${esc(s)}</span></label>`;
        })
        .join('')}
    </div>
    <p class="mt-2 text-sm text-red-700" data-size-error hidden role="alert">Please select a size.</p>
  </fieldset>`;
}

// Size chart popup (native <dialog>): "Size chart" + "How to measure" tabs, inches/cm switch.
export function sizeChartDialog(chart) {
  if (!chart) return '';
  const cm = (n) => (Math.round(n * 2.54 * 2) / 2).toString();
  const tab = (id, label, on) =>
    `<button type="button" role="tab" aria-selected="${on}" class="flex-1 border-b-2 border-transparent py-3 text-sm text-taupe transition hover:text-ink aria-selected:border-brand aria-selected:text-ink" data-chart-tab="${id}">${label}</button>`;
  return `<dialog id="size-chart" class="m-auto max-h-[90vh] w-[min(680px,calc(100vw-2rem))] overflow-hidden rounded-4xl bg-ivory p-0 text-muted shadow-2xl backdrop:bg-[#2A1F1B]/45 backdrop:backdrop-blur-[2px]" aria-labelledby="size-chart-title">
  <div class="flex max-h-[90vh] flex-col">
    <div class="flex items-center justify-between px-7 pb-2 pt-6">
      <div><p class="eyebrow">Fit guide</p><h2 id="size-chart-title" class="mt-1 font-serif text-2xl">${esc(chart.title)}</h2></div>
      <button type="button" class="icon-btn -mr-2" data-dialog-close aria-label="Close size chart">${icon('close', 'h-6 w-6')}</button>
    </div>
    <div class="flex border-b border-line px-7" role="tablist">${tab('chart', 'Size chart', true)}${tab('measure', 'How to measure', false)}</div>
    <div class="overflow-y-auto px-7 py-6">
      <div data-chart-panel="chart">
        <div class="mb-4 flex items-center justify-between gap-4">
          <p class="text-sm">Body measurements</p>
          <div class="inline-flex rounded-full border border-line bg-white p-1 text-sm" role="group" aria-label="Units">
            <button type="button" class="rounded-full px-4 py-1 aria-pressed:bg-brand aria-pressed:text-ivory" aria-pressed="true" data-unit="in">Inches</button>
            <button type="button" class="rounded-full px-4 py-1 aria-pressed:bg-brand aria-pressed:text-ivory" aria-pressed="false" data-unit="cm">CM</button>
          </div>
        </div>
        <div class="overflow-x-auto rounded-3xl border border-line bg-white">
          <table class="w-full text-center text-sm">
            <thead class="bg-soft text-ink"><tr><th scope="col" class="px-3 py-3 text-left font-medium sm:px-4">Size</th>${chart.columns.map((c) => `<th scope="col" class="px-1.5 py-3 font-medium sm:px-3">${esc(c.label)}</th>`).join('')}</tr></thead>
            <tbody class="divide-y divide-line">
              ${chart.rows
                .map(
                  (r) => `<tr data-chart-row="${esc(r.size)}" class="transition data-[selected]:bg-brand-light data-[selected]:font-medium data-[selected]:text-ink"><th scope="row" class="px-3 py-3 text-left font-medium text-ink sm:px-4">${esc(r.size)}</th>${chart.columns
                    .map((c) => `<td class="px-1.5 py-3 sm:px-3" data-in="${r[c.key]}" data-cm="${cm(r[c.key])}">${r[c.key]}</td>`)
                    .join('')}</tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
        <p class="mt-4 rounded-2xl bg-soft p-4 text-sm">${icon('check', 'mr-1 inline h-4 w-4 text-brand')}${esc(chart.note)}</p>
      </div>
      <div data-chart-panel="measure" hidden>
        <p class="mb-5 text-sm">Use a soft measuring tape and keep it snug but not tight. Measure over light clothing.</p>
        <ol class="space-y-5">
          ${chart.howToMeasure
            .map(
              (m, i) => `<li class="flex gap-4"><span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand font-serif text-lg text-brand">${i + 1}</span><div><p class="font-serif text-lg text-ink">${esc(m.label)}</p><p class="text-sm">${esc(m.text)}</p></div></li>`
            )
            .join('')}
        </ol>
      </div>
    </div>
  </div>
</dialog>`;
}

export function breadcrumbs(items, { center = false } = {}) {
  return `<nav aria-label="Breadcrumb"><ol class="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-taupe ${center ? 'justify-center' : ''}">
    ${items
      .map((c, i) =>
        i < items.length - 1
          ? `<li class="flex items-center gap-2"><a href="${c.href}" class="transition hover:text-brand">${esc(c.label)}</a><span aria-hidden="true" class="text-line">/</span></li>`
          : `<li aria-current="page" class="text-ink">${esc(c.label)}</li>`
      )
      .join('')}
  </ol></nav>`;
}

/**
 * Page heading. banner=true → large editorial header (Shop, Story, FAQ…); banner=false → compact (cart, product…).
 * Optional eyebrow and intro text.
 */
export function pageTitle(title, crumbs, { banner = true, text = '' } = {}) {
  if (banner) {
    return `<section class="container-site pb-10 pt-12 md:pb-16 md:pt-20">
  <div data-rise>${breadcrumbs(crumbs)}</div>
  <h1 class="display mt-6 max-w-4xl text-balance" data-rise style="--d:1">${esc(title)}</h1>
  ${text ? `<p class="lead mt-6 max-w-2xl" data-rise style="--d:2">${esc(text)}</p>` : ''}
</section>`;
  }
  return `<section class="container-site pb-8 pt-12 md:pt-16">
  <div data-rise>${breadcrumbs(crumbs)}</div>
  <h1 class="mt-4 font-serif text-4xl md:text-5xl" data-rise style="--d:1">${esc(title)}</h1>
</section>`;
}

export function blogCard(post, { eager = false } = {}) {
  const url = `/blog/${post.slug}/`;
  return `<article class="card group flex flex-col p-4 transition duration-500 ease-silk hover:-translate-y-1 hover:shadow-lift sm:p-5" data-reveal>
  <a href="${url}" class="block overflow-hidden rounded-frame bg-sand" tabindex="-1" aria-hidden="true">
    ${anyImg(post.image, { alt: '', sizes: '(min-width: 1024px) 380px, 100vw', eager, cls: 'zoom-img aspect-[16/10] w-full object-cover' })}
  </a>
  <div class="flex flex-1 flex-col px-2 pb-2 pt-6">
    <time datetime="${post.date}" class="eyebrow">${formatDate(post.date)}</time>
    <h3 class="mt-3 font-serif text-2xl leading-snug"><a href="${url}" class="transition hover:text-brand">${esc(post.title)}</a></h3>
    <p class="mt-3 line-clamp-3 text-[15px]">${esc(post.excerpt)}</p>
    <a href="${url}" class="link-eyebrow mt-auto pt-6">Read the story ${icon('arrowRight', 'h-3.5 w-3.5')}<span class="sr-only">: ${esc(post.title)}</span></a>
  </div>
</article>`;
}
