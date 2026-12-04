// Page shell: <head>, announcement bar, header, drawers, footer.
import { esc, icon, IMG, productImg, honeypot, waAttrs } from './helpers.mjs';
import { sizeChartDialog } from './components.mjs';

const NAV = [
  { label: 'Shop', href: '/shop/', mega: true },
  { label: 'Collections', href: '/collections/' },
  { label: 'Story', href: '/about/' }, // the craftsmanship section lives on this page too
  { label: 'Journal', href: '/blog/', feature: 'journal' },
  { label: 'Contact', href: '/contact/' },
];
/** Is an optional part of the site switched on? (src/data/settings.json → features) */
export const featureOn = (ctx, name) => ctx.settings.features?.[name] ?? name !== 'journal';
const navItems = (ctx) => NAV.filter((n) => !n.feature || featureOn(ctx, n.feature));

const isActive = (href, path) =>
  href.includes('#') ? false : href === '/' ? path === '/' : path.startsWith(href) || (href === '/shop/' && /^\/(product|product-category)\//.test(path));

function head(ctx, { title, description, image, canonical, jsonLd, noindex, scripts = [], referrer = 'strict-origin-when-cross-origin', bare = false, italic = false }) {
  const { settings, v } = ctx;
  const fullTitle = title ? `${title} – ${settings.siteName}` : `${settings.siteName} – Heritage artistry, reimagined for the modern woman`;
  const desc = description || settings.description;
  const url = settings.siteUrl + canonical;
  const ogImage = settings.siteUrl + (image || `${IMG}/products/IMG_2652-1200.webp`);
  return `<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${esc(ctx.csp)}">
<meta name="referrer" content="${referrer}">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta name="theme-color" content="#FAF7F2">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(settings.siteName)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ogImage}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="${IMG}/brand/favicon.png">
<link rel="apple-touch-icon" href="${IMG}/brand/favicon.png">
<link rel="preload" href="/assets/fonts/newsreader.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
${italic ? '<link rel="preload" href="/assets/fonts/newsreader-italic.woff2" as="font" type="font/woff2" crossorigin>\n' : ''}<link rel="stylesheet" href="/assets/css/styles.css?v=${v}">
${bare ? '' : `<script type="module" src="/assets/js/app.js?v=${v}"></script>`}
${!bare && featureOn(ctx, 'chatbot') ? `<script type="module" src="/assets/js/chat.js?v=${v}"></script>` : ''}
${scripts.map((s) => `<script type="module" src="/assets/js/${s}?v=${v}"></script>`).join('\n')}
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}
</head>`;
}

/**
 * The brand logo (gold needle "P" + PALOVEENAA) from src/images/brand/logo.png.
 * The original file is 217×120 px, so it is never shown taller than ~60px to stay crisp on sharp screens.
 * size: 'sm' (menu drawer) · 'md' (header) · 'lg' (footer, with the tagline underneath).
 */
export function wordmark(ctx, { size = 'md' } = {}) {
  const h = { sm: 'h-12', md: 'h-[50px] sm:h-[54px] lg:h-[60px]', lg: 'h-[72px]' }[size];
  const img = `<img src="${IMG}/brand/logo-240.webp" alt="${esc(ctx.settings.siteName)}" width="217" height="120" class="${h} w-auto" decoding="async">`;
  if (size !== 'lg') return img;
  return `<span class="inline-flex flex-col items-start gap-3">${img}<span class="text-[10px] uppercase tracking-[0.42em] text-ivory/55">${esc(ctx.pages.brand?.tagline || '')}</span></span>`;
}

function announcementBar(ctx) {
  const items = ctx.settings.announcements;
  // One message at a time, gently cross-fading (app.js). Without JS the first one simply stays.
  return `<div class="relative z-40 bg-brand text-ivory" data-announce>
  <div class="relative mx-auto flex h-9 max-w-site items-center justify-center overflow-hidden px-5 text-center text-[11.5px] tracking-[0.14em] sm:text-xs">
    ${items.map((t, i) => `<p class="absolute inset-x-5 truncate" data-msg${i ? ' aria-hidden="true"' : ''}>${esc(t)}</p>`).join('')}
  </div>
</div>`;
}

function megaMenu(ctx) {
  // Positioned against the full-width header (not the <li>), centred on the page.
  return `<div class="mega absolute left-1/2 top-full z-40 w-[calc(100vw-2.5rem)] max-w-site -translate-x-1/2 transform pt-3">
  <div class="grid grid-cols-[220px_1fr] gap-8 rounded-4xl border border-line bg-ivory p-7 shadow-lift">
    <div class="flex flex-col justify-between py-2">
      <div>
        <p class="eyebrow">Collections</p>
        <ul class="mt-4 space-y-2.5">
          ${ctx.pages.home.collections.items.map((c) => `<li><a href="/collections/${c.slug}/" class="font-serif text-[1.2rem] leading-snug text-ink transition hover:text-brand">${esc(c.title)}</a></li>`).join('')}
        </ul>
      </div>
      <a href="/shop/" class="link-eyebrow mt-6">Shop everything ${icon('arrowRight', 'h-3.5 w-3.5')}</a>
    </div>
    <div class="grid grid-cols-5 gap-4">
      ${ctx.catalog.categories
        .map(
          (c) => `<a href="/product-category/${c.slug}/" class="group block">
        <span class="block overflow-hidden rounded-frame bg-sand">${productImg(c.image, { alt: '', sizes: '200px', cls: 'zoom-img aspect-[4/5] w-full object-cover object-top' })}</span>
        <span class="mt-3 block text-center text-sm text-ink transition group-hover:text-brand">${esc(c.name)}</span>
      </a>`
        )
        .join('')}
    </div>
  </div>
</div>`;
}

function header(ctx) {
  const path = ctx.path;
  const link = (n) =>
    `<a href="${n.href}" class="nav-link inline-flex items-center gap-1 py-1 text-[15px] text-ink transition-colors hover:text-brand"${isActive(n.href, path) ? ' aria-current="page"' : ''}>${esc(n.label)}${n.mega ? icon('chevronDown', 'mega-chevron mt-0.5 h-3.5 w-3.5 transition-transform duration-300') : ''}</a>`;
  return `<header class="site-header sticky top-0 z-30 border-b border-line/80 bg-ivory" data-site-header>
  <!-- Phones/tablets: three equal columns (menu + account | logo | wishlist + bag) so the logo sits exactly in the
       middle. Desktop: logo left, menu centre, icons right. -->
  <div class="mx-auto grid h-[72px] max-w-site grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:px-6 lg:flex lg:h-[88px] lg:justify-between lg:gap-4 lg:px-8 xl:px-0">
    <div class="flex items-center gap-0.5 lg:hidden">
      <button type="button" class="icon-btn" data-open="mobile-menu" aria-label="Open menu" aria-controls="mobile-menu">${icon('menu', 'h-[22px] w-[22px]')}</button>
      <a href="/account/" class="icon-btn" aria-label="My account">${icon('user', 'h-[21px] w-[21px]')}</a>
    </div>
    <a href="/" class="shrink-0 justify-self-center" aria-label="${esc(ctx.settings.siteName)} – home">${wordmark(ctx)}</a>
    <nav class="hidden self-stretch lg:flex" aria-label="Main">
      <ul class="flex h-full items-center gap-9">
        ${navItems(ctx).map((n) => (n.mega ? `<li class="has-mega flex h-full items-center">${link(n)}${megaMenu(ctx)}</li>` : `<li>${link(n)}</li>`)).join('')}
      </ul>
    </nav>
    <div class="flex items-center justify-end gap-0.5 lg:-mr-2">
      <a ${appointmentAttrs(ctx)} class="mr-3 hidden items-center gap-2 whitespace-nowrap rounded-full border border-brand/25 px-4 py-2.5 text-[13.5px] font-medium text-brand transition hover:border-brand hover:bg-brand hover:text-ivory lg:inline-flex">${icon('calendar', 'h-4 w-4')}Book an appointment</a>
      <a href="/account/" class="icon-btn hidden lg:inline-flex" aria-label="My account">${icon('user', 'h-[21px] w-[21px]')}</a>
      <a href="/wishlist/" class="icon-btn" aria-label="Wishlist">${icon('heart', 'h-[21px] w-[21px]')}<span class="badge-count" data-wishlist-count hidden>0</span></a>
      <button type="button" class="icon-btn" data-open="mini-cart" aria-label="Open bag" aria-controls="mini-cart">${icon('bag', 'h-[21px] w-[21px]')}<span class="badge-count" data-cart-count hidden>0</span></button>
    </div>
  </div>
</header>`;
}

function mobileMenu(ctx) {
  return `<div id="mobile-menu" class="invisible pointer-events-none fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-label="Menu" data-drawer>
<div class="drawer pointer-events-auto absolute inset-y-0 left-0 flex w-[88%] max-w-sm -translate-x-full flex-col bg-ivory shadow-2xl" data-panel>
  <div class="flex items-center justify-between border-b border-line px-6 py-5">
    ${wordmark(ctx, { size: 'sm' })}
    <button type="button" class="icon-btn -mr-2" data-close aria-label="Close menu">${icon('close', 'h-6 w-6')}</button>
  </div>
  <nav class="flex-1 overflow-y-auto px-6 py-6" aria-label="Mobile">
    <ul class="space-y-1">
      ${navItems(ctx).map((n) => `<li><a href="${n.href}" class="block py-2.5 font-serif text-[28px] leading-tight ${isActive(n.href, ctx.path) ? 'text-brand' : 'text-ink'}">${esc(n.label)}</a>${
        n.mega
          ? `<ul class="mb-3 mt-1 flex flex-wrap gap-2">${ctx.catalog.categories.map((c) => `<li><a href="/product-category/${c.slug}/" class="pill !px-4 !py-2 text-[13px]">${esc(c.name)}</a></li>`).join('')}</ul>`
          : ''
      }</li>`).join('')}
    </ul>
    <ul class="mt-8 space-y-3 border-t border-line pt-6 text-[15px] text-ink">
      <li><a href="/account/">My account</a></li>
      <li><a href="/wishlist/">Wishlist</a></li>
      <li><a href="/cart/">Bag</a></li>
      <li><a href="/faq/">Help &amp; FAQ</a></li>
    </ul>
  </nav>
  <div class="border-t border-line px-6 pb-6 pt-5">
    <a ${appointmentAttrs(ctx)} class="btn-brand w-full py-4">${icon('calendar', 'h-[18px] w-[18px]')} Book an appointment</a>
    <p class="mt-3 text-center text-[12.5px] text-taupe">Styling &amp; fittings · we’ll confirm on WhatsApp</p>
  </div>
</div>
</div>`;
}

/** WhatsApp link for "Book an appointment" (header + phone menu). */
const appointmentAttrs = (ctx) =>
  waAttrs(ctx.settings, `Hi ${ctx.settings.siteName}, I'd like to book an appointment.\nPreferred date & time: `);

function miniCart() {
  return `<div id="mini-cart" class="invisible pointer-events-none fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-label="Your bag" data-drawer>
<aside class="drawer pointer-events-auto absolute inset-y-0 right-0 flex w-full max-w-[420px] translate-x-full flex-col bg-ivory shadow-2xl" data-panel>
  <div class="flex items-center justify-between border-b border-line px-6 py-5">
    <h3 class="font-serif text-2xl">Your bag</h3>
    <button type="button" class="icon-btn -mr-2" data-close aria-label="Close bag">${icon('close', 'h-6 w-6')}</button>
  </div>
  <div class="flex-1 overflow-y-auto px-6" data-mini-cart-items></div>
  <div class="border-t border-line bg-white/60 px-6 py-5" data-mini-cart-footer hidden>
    <div class="mb-1 flex items-center justify-between text-ink"><span>Subtotal</span><span class="text-lg font-semibold" data-mini-cart-subtotal></span></div>
    <p class="mb-4 text-xs">Free shipping across India. Taxes included.</p>
    <div class="grid grid-cols-2 gap-3">
      <a href="/cart/" class="btn-outline px-4">View bag</a>
      <a href="/checkout/" class="btn-brand px-4">Checkout</a>
    </div>
  </div>
</aside>
</div>`;
}

function quickView() {
  return `<div id="quick-view" class="invisible fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Quick view" data-drawer data-modal>
  <div class="drawer relative max-h-[90vh] w-full max-w-4xl scale-95 overflow-y-auto rounded-4xl bg-ivory opacity-0 shadow-2xl" data-panel>
    <button type="button" class="icon-btn absolute right-4 top-4 z-10 bg-white/90" data-close aria-label="Close quick view">${icon('close', 'h-6 w-6')}</button>
    <div data-quick-view-body class="min-h-[300px]"></div>
  </div>
</div>`;
}

function instagram(ctx) {
  const ig = ctx.pages.instagram;
  const href = ctx.settings.social.instagram || null;
  const tile = (img, hidden) =>
    `<li class="w-[40vw] shrink-0 sm:w-[220px]"${hidden ? ' aria-hidden="true"' : ''}><span class="group block overflow-hidden rounded-frame bg-sand">${productImg(img, { alt: hidden ? '' : `${ctx.settings.siteName} on Instagram`, sizes: '240px', cls: 'zoom-img aspect-[3/4.2] w-full object-cover object-top' })}</span></li>`;
  const list = (hidden) => `<ul class="flex shrink-0 items-start gap-5 pr-5">${ig.images.map((i) => tile(i, hidden)).join('')}</ul>`;
  return `<section class="pt-24 md:pt-32" aria-label="Instagram">
  <div class="mb-10 text-center" data-reveal>
    <p class="eyebrow">${esc(ig.eyebrow || '')}</p>
    <h2 class="section-title mt-3 inline-flex items-center gap-3">${icon('instagram', 'h-7 w-7 text-taupe')}${href ? `<a href="${esc(href)}" target="_blank" rel="noopener" class="hover:text-brand">${esc(ig.title)}</a>` : esc(ig.title)}</h2>
  </div>
  <div class="overflow-hidden">
    <div class="flex w-max animate-marquee-slow hover:[animation-play-state:paused]">${list(false)}${list(true)}</div>
  </div>
</section>`;
}

function features(ctx) {
  return `<section class="container-site pt-20 md:pt-28" aria-label="Why shop with us">
  <ul class="grid border-y border-line sm:grid-cols-3 sm:divide-x sm:divide-line">
    ${ctx.pages.features
      .map(
        (f, i) => `<li class="flex flex-col items-center px-6 py-9 text-center max-sm:[&:not(:first-child)]:border-t max-sm:border-line" data-reveal style="--d:${i}">
      <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-gold ring-1 ring-gold/40">${icon(f.icon, 'h-5 w-5')}</span>
      <div><h3 class="mt-5 font-serif text-[1.35rem] text-ink">${esc(f.title)}</h3><p class="mx-auto mt-2 max-w-[17rem] text-sm leading-relaxed">${esc(f.text)}</p></div>
    </li>`
      )
      .join('')}
  </ul>
</section>`;
}

// slim: leave out the Instagram strip and the features row (used on the account page).
function footer(ctx, { slim = false } = {}) {
  const s = ctx.settings;
  const socials = [
    ['instagram', s.social.instagram, 'Instagram'],
    ['facebook', s.social.facebook, 'Facebook'],
    ['x', s.social.x, 'X (Twitter)'],
    ['linkedin', s.social.linkedin, 'LinkedIn'],
  ].filter(([, url]) => url);
  const year = new Date().getFullYear();
  const col = (title, links) => `<div>
      <h2 class="eyebrow !text-ivory/50">${title}</h2>
      <ul class="mt-5 space-y-3 text-[15px] [overflow-wrap:anywhere]">${links.map(([label, href]) => `<li><a class="text-ivory/80 transition hover:text-ivory" href="${href}">${label}</a></li>`).join('')}</ul>
    </div>`;
  return `${slim ? '' : `${instagram(ctx)}\n${features(ctx)}`}
<footer class="${slim ? 'mt-20 md:mt-24' : 'mt-24 md:mt-32'} rounded-t-[2.5rem] bg-brand-dark text-ivory/70 md:rounded-t-[3.5rem]">
  <div class="container-site grid grid-cols-1 gap-12 pb-14 pt-16 md:pt-20 lg:grid-cols-[1.2fr_1fr]">
    <div>
      <a href="/" aria-label="${esc(s.siteName)} – home" class="inline-block">${wordmark(ctx, { size: 'lg' })}</a>
      <p class="mt-8 max-w-md font-serif text-3xl leading-snug text-ivory md:text-[2.4rem]">Heritage artistry, reimagined for the modern woman.</p>
      <form class="mt-8 flex max-w-md rounded-full bg-ivory/10 p-1.5 ring-1 ring-ivory/15 focus-within:ring-ivory/40" data-form="newsletter" novalidate>
        ${honeypot}
        <label for="newsletter-email" class="sr-only">Your email address</label>
        <input id="newsletter-email" name="email" type="email" required autocomplete="email" placeholder="Join our letters – your email" class="min-w-0 flex-1 bg-transparent px-5 text-[15px] text-ivory placeholder:text-ivory/45 focus:outline-none">
        <button type="submit" class="inline-flex items-center gap-2 rounded-full bg-ivory px-5 py-3 text-sm font-medium text-brand-dark transition hover:bg-white" aria-label="Subscribe">Subscribe ${icon('arrowRight', 'h-4 w-4')}</button>
      </form>
      <p class="mt-3 text-sm text-ivory/70" data-form-status role="status"></p>
    </div>
    <div class="grid grid-cols-2 gap-10 sm:grid-cols-[1fr_0.85fr_1.25fr] lg:gap-6 xl:gap-10">
      ${col('Shop', ctx.catalog.categories.map((c) => [esc(c.name), `/product-category/${c.slug}/`]).concat([['All pieces', '/shop/'], ['Collections', '/collections/']]))}
      ${col(esc(s.siteName), [['Our story', '/about/'], ...(featureOn(ctx, 'journal') ? [['Journal', '/blog/']] : []), ['Contact', '/contact/']])}
      ${col('Help', [['My account', '/account/'], ['FAQ', '/faq/'], ['Refunds &amp; returns', '/refund-returns/'], ['Privacy policy', '/privacy-policy/'], [esc(s.email), `mailto:${esc(s.email)}`]])}
    </div>
  </div>
  <div class="container-site">
    <div class="flex flex-col items-center justify-between gap-5 border-t border-ivory/15 pt-7 ${featureOn(ctx, 'chatbot') ? 'pb-24' : 'pb-7'} text-sm sm:flex-row">
      <p>© ${year} ${esc(s.siteName)}. Made with grace in India.</p>
      <div class="flex items-center gap-4">
        ${socials.map(([k, url, label]) => `<a href="${esc(url)}" target="_blank" rel="noopener" aria-label="${label}" class="inline-flex h-9 w-9 items-center justify-center rounded-full ring-1 ring-ivory/20 transition hover:bg-ivory hover:text-brand-dark">${icon(k, 'h-4 w-4')}</a>`).join('')}
        <ul class="flex items-center gap-2" aria-label="Accepted payments">
          ${[5, 4, 3, 2, 1].map((n) => `<li class="rounded-md bg-ivory px-2 py-1"><img src="${IMG}/payments/payment-${n}.png" alt="" width="36" height="12" loading="lazy" class="h-3.5 w-auto"></li>`).join('')}
        </ul>
      </div>
    </div>
  </div>
</footer>`;
}

/** Chat assistant: launcher button + panel. Messages are drawn by chat.js from /assets/data/chatbot.json. */
function chatWidget(ctx) {
  const c = ctx.chatbot || {};
  return `<div class="chat" data-chat>
  <section id="chat-panel" class="chat-panel fixed z-[35] flex flex-col overflow-hidden bg-ivory shadow-lift ring-1 ring-line max-sm:inset-x-3 max-sm:bottom-3 max-sm:h-[min(540px,72dvh)] max-sm:rounded-[1.5rem] sm:bottom-[5.25rem] sm:right-6 sm:h-[min(540px,calc(100dvh-7.5rem))] sm:w-[350px] sm:rounded-[1.75rem]" role="dialog" aria-label="${esc(c.title || 'Chat')}" aria-hidden="true" data-chat-panel>
    <header class="relative overflow-hidden bg-brand-dark px-4 py-3.5 sm:px-5 sm:py-4 text-ivory">
      <span class="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full bg-ivory/[0.04]" aria-hidden="true"></span>
      <span class="pointer-events-none absolute -bottom-20 right-16 h-40 w-40 rounded-full bg-ivory/[0.03]" aria-hidden="true"></span>
      <div class="relative flex items-center gap-3.5 pr-10">
        <span class="relative inline-flex h-10 w-10 shrink-0 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-ivory" aria-hidden="true"><img src="${IMG}/brand/favicon.png" alt="" width="50" height="50" class="h-7 w-7"><span class="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-[#8DBF8F] ring-2 ring-brand-dark"></span></span>
        <div class="min-w-0">
          <p class="truncate font-serif text-[18px] sm:text-[19px] leading-tight">${esc(c.title || '')}</p>
          <p class="mt-0.5 text-[11.5px] tracking-wide text-ivory/60">${esc(c.subtitle || '')} <span aria-hidden="true">·</span> <button type="button" class="underline decoration-ivory/30 underline-offset-2 transition hover:text-ivory" data-chat-reset>Start over</button></p>
        </div>
      </div>
      <div class="absolute right-3 top-3 flex items-center">
        <button type="button" class="inline-flex h-9 w-9 items-center justify-center rounded-full text-ivory/80 transition hover:bg-ivory/10 hover:text-ivory" data-chat-close aria-label="Close chat">${icon('close', 'h-5 w-5')}</button>
      </div>
    </header>
    <div class="flex-1 space-y-3 overflow-y-auto overscroll-contain px-3.5 py-4 sm:px-4" role="log" aria-live="polite" aria-label="Conversation" data-chat-log></div>
    <div class="chat-chips flex gap-2 overflow-x-auto px-3.5 pb-2.5 sm:px-4" data-chat-chips></div>
    <form class="flex items-center gap-2 border-t border-line bg-white/60 p-2.5" data-chat-form novalidate>
      <label for="chat-input" class="sr-only">Type your question</label>
      <input id="chat-input" name="q" type="text" autocomplete="off" maxlength="200" enterkeyhint="send" placeholder="${esc(c.placeholder || 'Type your question…')}" class="min-w-0 flex-1 rounded-full bg-soft px-4 py-2.5 text-[15px] sm:text-[14px] text-ink placeholder:text-taupe focus:outline-none focus:ring-1 focus:ring-brand/30">
      <button type="submit" class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-ivory transition hover:bg-brand-dark disabled:opacity-40" aria-label="Send">${icon('arrowRight', 'h-[18px] w-[18px]')}</button>
    </form>
  </section>
  <div class="chat-teaser fixed bottom-[5.25rem] right-6 z-[35] hidden max-w-[250px] rounded-2xl rounded-br-md bg-white py-3 pl-4 pr-9 text-[13.5px] leading-snug text-ink shadow-lift ring-1 ring-line sm:block" data-chat-teaser aria-hidden="true">
    Need help choosing a size? <span class="text-brand">Ask us.</span>
    <button type="button" class="absolute right-1.5 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full text-taupe hover:text-ink" data-chat-teaser-close aria-label="Dismiss" tabindex="-1">${icon('close', 'h-3.5 w-3.5')}</button>
  </div>
  <button type="button" class="chat-launcher fixed bottom-5 right-5 z-[35] inline-flex h-14 items-center gap-2 rounded-full bg-brand pl-[18px] pr-[18px] sm:h-12 sm:pl-4 text-ivory shadow-lift transition duration-300 ease-silk hover:-translate-y-0.5 hover:bg-brand-dark sm:bottom-6 sm:right-6 sm:pr-5" aria-controls="chat-panel" aria-expanded="false" data-chat-launcher hidden>
    <span class="relative h-5 w-5" aria-hidden="true">
      <span class="chat-ico-open absolute inset-0">${icon('chat', 'h-5 w-5')}</span>
      <span class="chat-ico-close absolute inset-0">${icon('close', 'h-5 w-5')}</span>
    </span>
    <span class="text-[13.5px] font-medium max-sm:sr-only" data-chat-launcher-label>Need help?</span>
  </button>
</div>`;
}

/**
 * Wraps page content in the full document.
 * @param ctx  build context ({ settings, catalog, pages, v, path })
 * @param meta { title, description, image, jsonLd, noindex }
 * @param body main content HTML
 */
// Pages that show italic headings also preload that font, so it doesn't arrive late and re-flow the page.
const usesItalic = (body) => /class="[^"]*\bitalic\b/.test(body);

export function layout(ctx, meta, body) {
  // "bare" pages (the admin panel) get only <head> + their own content: no shop header/footer/drawers.
  if (meta.bare) {
    return `<!doctype html>
<html lang="en">
${head(ctx, { ...meta, canonical: ctx.path, italic: usesItalic(body) })}
<body class="${meta.bodyClass || 'bg-soft'}">
${body}
<div class="toast pointer-events-none fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 translate-y-4 rounded-full bg-ink px-5 py-3 text-sm text-ivory opacity-0 shadow-lg" role="status" aria-live="polite" data-toast></div>
</body>
</html>`;
  }
  return `<!doctype html>
<html lang="en">
${head(ctx, { ...meta, canonical: ctx.path, italic: usesItalic(body) })}
<body>
<a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
${announcementBar(ctx)}
${header(ctx)}
<main id="main">
${body}
</main>
${footer(ctx, { slim: meta.slimFooter })}
<div class="overlay invisible fixed inset-0 z-40 bg-[#2A1F1B]/40 opacity-0 backdrop-blur-[2px]" data-overlay></div>
${mobileMenu(ctx)}
${miniCart()}
${quickView()}
${sizeChartDialog(ctx.catalog.sizeChart)}
${featureOn(ctx, 'chatbot') ? chatWidget(ctx) : ''}
<div class="toast pointer-events-none fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 translate-y-4 rounded-full bg-ink px-5 py-3 text-sm text-ivory opacity-0 shadow-lg" role="status" aria-live="polite" data-toast></div>
</body>
</html>`;
}
