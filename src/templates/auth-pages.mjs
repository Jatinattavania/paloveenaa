// Login, registration and account pages. Behaviour lives in src/js/auth.js.
import { icon, esc, productImg, IMG, waAttrs } from './helpers.mjs';
import { wordmark, featureOn } from './layout.mjs';
import { breadcrumbs } from './components.mjs';

const unconfigured = `<div data-auth-unconfigured hidden class="mt-6 rounded-md border-l-4 border-brand bg-white p-4 text-sm text-ink">Login is being set up and will be available soon.</div>`;

const legal = `<p class="mt-6 text-xs leading-relaxed">By continuing you agree to our <a href="/privacy-policy/" class="text-brand underline">privacy policy</a>. This site is protected by reCAPTCHA and the Google <a href="https://policies.google.com/privacy" target="_blank" rel="noopener" class="underline">Privacy Policy</a> and <a href="https://policies.google.com/terms" target="_blank" rel="noopener" class="underline">Terms of Service</a> apply.</p>`;

const status = (attr) => `<p class="mt-4 min-h-[1.5rem] text-sm" ${attr} role="status" aria-live="polite"></p>`;

// Indian mobile input with a fixed +91 prefix.
const phoneInput = (id, { required = true } = {}) => `<div class="flex overflow-hidden rounded-2xl border border-line bg-white transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
  <span class="flex items-center border-r border-line px-4 text-taupe" aria-hidden="true">+91</span>
  <input id="${id}" name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="17" ${required ? 'required' : ''} placeholder="98765 43210" class="min-w-0 flex-1 px-4 py-3.5 text-ink placeholder:text-taupe/70 focus:outline-none">
</div>`;

// Password input with a show/hide toggle.
const passwordInput = (id, name, autocomplete, placeholder = '') => `<div class="relative">
  <input id="${id}" name="${name}" type="password" autocomplete="${autocomplete}" required minlength="8" maxlength="128" placeholder="${placeholder}" class="field !bg-white pr-14">
  <button type="button" class="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted hover:text-brand" data-toggle-password="${id}" aria-label="Show password" aria-pressed="false">${icon('eye', 'h-5 w-5')}</button>
</div>`;

/**
 * Reusable "phone → SMS code" block (used for OTP login, sign-up verification and account verification).
 * JS hooks: [data-otp-block] [data-phone-form] [data-otp-form] [data-resend] [data-change-number] [data-otp-status] [data-recaptcha]
 */
export function otpBlock(prefix, { sendLabel = 'Send code', verifyLabel = 'Verify & sign in' } = {}) {
  return `<div data-otp-block>
  <form data-phone-form novalidate>
    <label for="${prefix}-phone" class="field-label">Mobile number</label>
    ${phoneInput(`${prefix}-phone`)}
    <button type="submit" class="btn-brand mt-5 w-full py-4">${sendLabel}</button>
  </form>
  <form data-otp-form hidden novalidate>
    <p class="text-sm">Code sent to <span class="font-medium text-ink" data-phone-display></span> · <button type="button" class="text-brand underline underline-offset-2" data-change-number>Change</button></p>
    <label for="${prefix}-code" class="field-label mt-5">6-digit code</label>
    <input id="${prefix}-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required placeholder="••••••" class="field !bg-white text-center text-2xl tracking-[0.6em]">
    <button type="submit" class="btn-brand mt-5 w-full py-4">${verifyLabel}</button>
    <button type="button" class="mt-4 w-full text-sm text-ink underline-offset-2 hover:underline disabled:text-muted disabled:no-underline" data-resend disabled>Resend code</button>
  </form>
  ${status('data-otp-status')}
  <div data-recaptcha></div>
</div>`;
}

/* ------------------------------------------------------------------ LOGIN & REGISTER FRAME */
// Pages of their own: no shop header, footer, chat or banners – just the brand and the form.
// Wide screens: a dark brand panel with an arched photo on the left (it stays put while the form
// scrolls), the form on the right. Phones: back arrow + centred logo on top, then the form.
const ARCH = 'rounded-t-[50%_40%] rounded-b-[1.75rem]';

function authFrame(ctx, { root, image, note, width = 'max-w-[25rem]', content }) {
  const name = esc(ctx.settings.siteName);
  // "Where grace meets style" → last word in gold italics
  const words = esc(ctx.pages.brand?.tagline || '').split(' ');
  const tagline = words.length > 1 ? `${words.slice(0, -1).join(' ')} <em class="text-gold-light">${words.at(-1)}.</em>` : words.join(' ');
  return `<div class="flex min-h-svh" ${root}>
  <aside class="sticky top-0 hidden h-svh w-[46%] max-w-[46rem] shrink-0 flex-col justify-between overflow-hidden bg-brand-dark p-12 text-ivory lg:flex xl:p-14">
    <span class="pointer-events-none absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-ivory/[0.03]" aria-hidden="true"></span>
    <span class="pointer-events-none absolute -bottom-40 -right-24 h-[30rem] w-[30rem] rounded-full bg-ivory/[0.025]" aria-hidden="true"></span>
    <a href="/" class="relative self-start" aria-label="${name} – home">${wordmark(ctx)}</a>
    <div class="relative mx-auto my-10 w-[min(21rem,38svh)]" data-rise style="--d:1">
      <span class="absolute -inset-3.5 rounded-t-[50%_40%] rounded-b-[2.25rem] border border-gold/45" aria-hidden="true"></span>
      <div class="relative aspect-[3/4] overflow-hidden ${ARCH} bg-sand">${productImg(image, { alt: '', sizes: '340px', eager: true, cls: 'h-full w-full object-cover object-top' })}</div>
    </div>
    <div class="relative" data-rise style="--d:2">
      <p class="font-serif text-[2.1rem] leading-[1.1] xl:text-[2.4rem]">${tagline}</p>
      <p class="mt-3 max-w-sm text-sm leading-relaxed text-ivory/60">${note}</p>
    </div>
  </aside>

  <main id="main" class="flex min-w-0 flex-1 flex-col bg-ivory px-5 pb-6 pt-4 sm:px-10 sm:pt-6 lg:px-14 lg:pt-8">
    <div class="grid grid-cols-[1fr_auto_1fr] items-center lg:flex lg:justify-end">
      <a href="/shop/" class="link-eyebrow justify-self-start" aria-label="Back to the shop">${icon('arrowLeft', 'h-4 w-4')}<span class="max-sm:hidden">Back to shop</span></a>
      <a href="/" class="lg:hidden" aria-label="${name} – home">${wordmark(ctx)}</a>
    </div>

    <div class="mx-auto flex w-full ${width} flex-1 flex-col justify-center py-10 sm:py-12 lg:py-6">
${content}
    </div>

    <div class="mx-auto w-full ${width} text-center text-taupe [&_p]:mt-0">${legal}</div>
  </main>
</div>`;
}
const authMeta = (title) => ({ title, noindex: true, bare: true, bodyClass: 'bg-ivory', scripts: ['auth.js'] });

// Eyebrow, serif title (one word in italics) and a short intro – the top of each form.
const authHead = (eyebrow, title, intro) => `<p class="eyebrow" data-rise style="--d:1">${eyebrow}</p>
      <h1 class="mt-3 font-serif text-[2.5rem] leading-[1.05] tracking-[-0.01em] text-ink sm:text-[3rem]" data-rise style="--d:2">${title}</h1>
      <p class="mt-3 text-[15px] leading-relaxed text-taupe" data-rise style="--d:3">${intro}</p>`;

// "New to Paloveenaa?" divider + outline button to the other page (keeps ?next=).
const switchLink = (label, href, button) => `<div class="mt-4 flex items-center gap-4 whitespace-nowrap text-[11px] font-medium uppercase tracking-eyebrow text-taupe"><span class="h-px flex-1 bg-line"></span>${label}<span class="h-px flex-1 bg-line"></span></div>
        <a href="${href}" class="btn-outline mt-5 w-full py-3.5" data-keep-next>${button}</a>`;

/* ------------------------------------------------------------------ LOGIN */
export function login(ctx) {
  const name = esc(ctx.settings.siteName);
  const tab = (id, label, active) =>
    `<button type="button" role="tab" id="tab-${id}" aria-controls="panel-${id}" aria-selected="${active}" tabindex="${active ? 0 : -1}" class="relative pb-3.5 text-[14.5px] font-medium text-taupe transition hover:text-ink aria-selected:text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-[2px] after:origin-left after:scale-x-0 after:rounded-full after:bg-brand after:transition-transform after:duration-300 aria-selected:after:scale-x-100" data-tab="${id}">${label}</button>`;

  const content = `      ${authHead('Welcome back', `Sign in to <em class="text-brand">${name}</em>`, 'Choose how you’d like to sign in.')}
      ${unconfigured}

      <div data-rise style="--d:4">
        <div class="mt-8 flex gap-7 border-b border-line" role="tablist" aria-label="Sign-in method">
          ${tab('email', 'Email &amp; password', true)}
          ${tab('phone', 'Mobile number', false)}
        </div>

        <div id="panel-email" role="tabpanel" aria-labelledby="tab-email" class="mt-7" data-panel="email">
          <form class="space-y-5" data-email-login novalidate>
            <div><label for="login-email" class="field-label">Email</label><input id="login-email" name="email" type="email" autocomplete="username email" required maxlength="254" placeholder="you@example.com" class="field"></div>
            <div>
              <div class="flex items-baseline justify-between gap-3"><label for="login-password" class="field-label">Password</label><button type="button" class="mb-1.5 text-[13px] text-taupe underline decoration-line underline-offset-4 transition hover:text-brand hover:decoration-brand" data-forgot>Forgot password?</button></div>
              ${passwordInput('login-password', 'password', 'current-password', 'Your password')}
            </div>
            <button type="submit" class="btn-brand w-full py-4">Sign in</button>
          </form>
          ${status('data-email-status')}
        </div>

        <div id="panel-phone" role="tabpanel" aria-labelledby="tab-phone" class="mt-7" data-panel="phone" hidden>
          <p class="mb-5 text-sm text-taupe">We’ll send a one-time code by SMS. No password needed.</p>
          ${otpBlock('login')}
        </div>

        ${switchLink(`New to ${name}?`, '/register/', 'Create an account')}
      </div>`;
  const body = authFrame(ctx, {
    root: 'data-login-page',
    image: 'IMG_2703',
    note: 'Sign in to check out, follow your orders and manage your account.',
    content,
  });
  return { meta: authMeta('Login'), body };
}

/* ------------------------------------------------------------------ REGISTER */
// Deliberately different from the login page: the form sits on the left in numbered sections, and a
// light panel on the right shows two arched photos and what an account is for. Phones: logo on top,
// then the form.
const PERKS = [
  ['Faster checkout', 'Your name and contact details are filled in for you when you order.'],
  ['Your orders in one place', 'See every order you’ve placed, any time, from your account.'],
  ['Sign in your way', 'Use your email and password, or your mobile number.'],
];
const ROMAN = ['I', 'II', 'III'];

export function register(ctx) {
  const name = esc(ctx.settings.siteName);
  const text = (id, label, attrs) => `<div><label for="reg-${id}" class="field-label">${label}</label><input id="reg-${id}" name="${id}" class="field" ${attrs}></div>`;
  const section = (n, title) => `<div class="flex items-center gap-3 pt-1">
              <span class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/60 font-serif text-[13px] text-brand">${n}</span>
              <span class="text-[11px] font-medium uppercase tracking-eyebrow text-taupe">${title}</span>
              <span class="h-px flex-1 bg-line"></span>
            </div>`;
  const signInLink = `<a href="/login/" class="font-medium text-brand underline decoration-brand/30 underline-offset-4 transition hover:decoration-brand" data-keep-next>Sign in</a>`;

  const body = `<div class="flex min-h-svh" data-register-page>
  <main id="main" class="flex min-w-0 flex-1 flex-col bg-ivory px-5 pb-6 pt-4 sm:px-10 sm:pt-6 lg:px-14 lg:pt-8">
    <div class="grid grid-cols-[1fr_auto_1fr] items-center lg:flex lg:justify-between">
      <a href="/shop/" class="link-eyebrow justify-self-start lg:hidden" aria-label="Back to the shop">${icon('arrowLeft', 'h-4 w-4')}<span class="max-sm:hidden">Back to shop</span></a>
      <a href="/" aria-label="${name} – home">${wordmark(ctx)}</a>
      <p class="hidden text-sm text-taupe lg:block">Already a member? ${signInLink}</p>
    </div>

    <div class="mx-auto flex w-full max-w-[30rem] flex-1 flex-col justify-center py-10 sm:py-12">
      <div data-register-step="details">
        <div class="text-center">${authHead(`Join ${name}`, 'Create your <em class="text-brand">account</em>', 'It takes a minute. Sign in later with your email and password, or with your mobile number.')}</div>
        ${unconfigured}

        <div data-rise style="--d:4">
          <form class="mt-9 space-y-5" data-register-form novalidate>
            ${section('1', 'About you')}
            <div class="grid gap-5 sm:grid-cols-2">
              ${text('firstName', 'First name', 'required autocomplete="given-name" maxlength="50"')}
              ${text('lastName', 'Last name', 'required autocomplete="family-name" maxlength="50"')}
            </div>
            ${text('email', 'Email', 'type="email" required autocomplete="email" maxlength="254" placeholder="you@example.com"')}
            <div><label for="reg-phone" class="field-label">Mobile number</label>${phoneInput('reg-phone')}</div>

            <div class="pt-3">${section('2', 'Your password')}</div>
            <div>
              <label for="reg-password" class="field-label">Password</label>
              ${passwordInput('reg-password', 'password', 'new-password', 'Create a password')}
              <ul class="mt-3 flex flex-wrap gap-2 text-[12px] text-taupe" data-password-rules aria-live="polite">
                <li class="rounded-full bg-soft px-3 py-1 transition" data-rule="length">• 8+ characters</li>
                <li class="rounded-full bg-soft px-3 py-1 transition" data-rule="upper">• Uppercase</li>
                <li class="rounded-full bg-soft px-3 py-1 transition" data-rule="lower">• Lowercase</li>
                <li class="rounded-full bg-soft px-3 py-1 transition" data-rule="number">• A number</li>
              </ul>
            </div>
            <div><label for="reg-confirm" class="field-label">Confirm password</label>${passwordInput('reg-confirm', 'confirm', 'new-password', 'Type it again')}</div>

            <label class="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-white/60 p-4 text-[13.5px] leading-relaxed text-taupe"><input type="checkbox" name="terms" required class="mt-1 h-4 w-4 shrink-0 accent-brand"> <span>I agree to the <a href="/privacy-policy/" class="text-ink underline decoration-line underline-offset-4 hover:text-brand">privacy policy</a> and the <a href="/refund-returns/" class="text-ink underline decoration-line underline-offset-4 hover:text-brand">refund &amp; returns policy</a>.</span></label>
            <button type="submit" class="btn-brand w-full py-4" disabled aria-describedby="register-hint">Create account</button>
            <p id="register-hint" class="text-center text-[13px] text-taupe" data-register-hint aria-live="polite">Fill in all fields and accept the policies to continue.</p>
          </form>
          ${status('data-register-status')}
          <p class="text-center text-sm text-taupe lg:hidden">Already a member? ${signInLink}</p>
        </div>
      </div>

      <div data-register-step="verify" hidden>
        <div class="text-center">${authHead('One last step', 'Verify your <em class="text-brand">mobile</em>', 'Confirm your mobile number with the code we send by SMS. Your account is created as soon as it’s verified.')}</div>
        <div class="mt-8">${otpBlock('reg-verify', { sendLabel: 'Send code', verifyLabel: 'Verify &amp; create account' })}</div>
        <button type="button" class="link-eyebrow mx-auto mt-4 flex" data-register-back>${icon('arrowLeft', 'h-3.5 w-3.5')} Back to edit details</button>
      </div>
    </div>

    <div class="mx-auto w-full max-w-[30rem] text-center text-taupe [&_p]:mt-0">${legal}</div>
  </main>

  <aside class="sticky top-0 hidden h-svh w-[44%] max-w-[44rem] shrink-0 flex-col justify-center overflow-hidden bg-soft p-12 lg:flex xl:p-16">
    <span class="pointer-events-none absolute -right-28 -top-28 h-[26rem] w-[26rem] rounded-full border border-sand" aria-hidden="true"></span>
    <span class="pointer-events-none absolute -bottom-36 -left-20 h-[24rem] w-[24rem] rounded-full bg-sand/40" aria-hidden="true"></span>
    <div class="relative mx-auto w-full max-w-[25rem]">
      <div class="relative ml-auto mr-6 w-[min(16rem,30svh)]" data-rise style="--d:1">
        <div class="aspect-[3/4] overflow-hidden ${ARCH} bg-sand shadow-lift">${productImg('IMG_2690', { alt: '', sizes: '280px', eager: true, cls: 'h-full w-full object-cover object-top' })}</div>
        <div class="absolute -bottom-6 -left-24 aspect-square w-[46%] overflow-hidden rounded-full bg-sand ring-[10px] ring-soft">${productImg('IMG_2652', { alt: '', sizes: '140px', eager: true, cls: 'h-full w-full object-cover object-top' })}</div>
      </div>
      <p class="mt-12 font-serif text-[1.85rem] leading-[1.15] text-ink xl:text-[2.1rem]" data-rise style="--d:2">Why create an <em class="text-brand">account?</em></p>
      <ol class="mt-6 space-y-5" data-rise style="--d:3">
        ${PERKS.map(([t, d], i) => `<li class="flex gap-4"><span class="w-7 shrink-0 pt-0.5 font-serif text-[1.15rem] text-gold">${ROMAN[i]}</span><span><span class="block font-medium text-ink">${t}</span><span class="mt-0.5 block text-sm leading-relaxed text-taupe">${d}</span></span></li>`).join('')}
      </ol>
    </div>
  </aside>
</div>`;
  return { meta: authMeta('Create account'), body };
}

/* ------------------------------------------------------------------ EMAIL LINKS (verify email / reset password) */
// Firebase's email links point here once "Action URL" is set in the Firebase console (see README).
export function authAction() {
  const body = `<section class="mx-auto max-w-md px-4 pb-8 pt-14 sm:px-6 md:pt-24" data-action-page>
  <div class="rounded-lg bg-soft p-6 text-center sm:p-10">
    <div data-action-loading><p class="py-8">One moment…</p></div>

    <div data-action-result hidden>
      <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full" data-action-icon></div>
      <h1 class="mt-5 text-3xl font-medium" data-action-title></h1>
      <p class="mt-3" data-action-text></p>
      <a href="/account/" class="btn-brand mt-8 w-full py-4" data-action-button></a>
    </div>

    <div data-reset-form-wrap hidden class="text-left">
      <h1 class="text-center text-3xl font-medium">Set a new password</h1>
      <p class="mt-3 text-center text-sm">For <span class="font-medium text-ink" data-reset-email></span></p>
      <form class="mt-8 space-y-4" data-reset-form novalidate>
        <div>
          <label for="reset-password" class="field-label">New password</label>
          ${passwordInput('reset-password', 'password', 'new-password')}
          <ul class="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs" aria-live="polite">
            <li data-rule="length">8+ characters</li>
            <li data-rule="upper">An uppercase letter</li>
            <li data-rule="lower">A lowercase letter</li>
            <li data-rule="number">A number</li>
          </ul>
        </div>
        <div><label for="reset-confirm" class="field-label">Re-enter new password</label>${passwordInput('reset-confirm', 'confirm', 'new-password')}</div>
        <button type="submit" class="btn-brand w-full py-4" disabled>Save new password</button>
      </form>
      ${status('data-reset-status')}
    </div>
  </div>
</section>`;
  // no-referrer: the one-time code in this page's address is never sent to any other site.
  return { meta: { title: 'Account', noindex: true, referrer: 'no-referrer', scripts: ['auth.js'] }, body };
}

/* ------------------------------------------------------------------ ACCOUNT */
// Same look as the shop pages: site header + footer (without the Instagram strip and features row),
// a soft title band with breadcrumbs and "My account", then a profile card (arched monogram, name,
// shortcuts, sign out) beside two tabs – "My details" (default) and "My orders" (/account/#orders).
// Everything that comes from the account is filled in by auth.js / orders.js with textContent.
export function account(ctx) {
  const s = ctx.settings;
  const row = (ico, label, attr, badge = '') => `<div class="flex items-center gap-4 px-5 py-4 sm:px-7">
            <span class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft text-brand">${icon(ico, 'h-[18px] w-[18px]')}</span>
            <div class="min-w-0 flex-1 sm:flex sm:items-center sm:gap-6">
              <dt class="text-xs text-taupe sm:w-36 sm:shrink-0 sm:text-sm">${label}</dt>
              <dd class="text-[15px] text-ink [overflow-wrap:anywhere]"><span ${attr}></span>${badge}</dd>
            </div>
          </div>`;
  const pill = (attr) => ` <span class="ml-1.5 inline-block rounded-full px-2 py-0.5 align-middle text-[11px] font-medium" ${attr} hidden></span>`;
  // Phones: three small tiles in a row. Wide screens: a list with arrows.
  const shortcut = (href, ico, label) => `<li><a href="${href}" class="group flex flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 text-center text-[12.5px] text-ink transition hover:bg-soft hover:text-brand lg:flex-row lg:gap-3 lg:rounded-xl lg:px-2 lg:py-3 lg:text-left lg:text-[15px]">
            <span class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft text-brand transition group-hover:bg-brand group-hover:text-ivory">${icon(ico, 'h-4 w-4')}</span>
            <span class="lg:flex-1">${label}</span>
            ${icon('chevronRight', 'hidden h-4 w-4 text-taupe transition group-hover:translate-x-0.5 group-hover:text-brand lg:block')}
          </a></li>`;
  const tab = (id, label, active, extra = '') =>
    `<button type="button" role="tab" id="acc-tab-${id}" aria-controls="acc-panel-${id}" aria-selected="${active}" tabindex="${active ? 0 : -1}" class="relative inline-flex items-center gap-2 pb-3.5 text-[15px] font-medium text-taupe transition hover:text-ink aria-selected:text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-[2px] after:origin-left after:scale-x-0 after:rounded-full after:bg-brand after:transition-transform after:duration-300 aria-selected:after:scale-x-100" data-acc-tab="${id}">${label}${extra}</button>`;

  const body = `<div data-account-page>
<section class="bg-soft">
  <div class="container-site pb-10 pt-10 md:pb-12 md:pt-14">
    <div data-rise>${breadcrumbs([{ label: 'Home', href: '/' }, { label: 'My account' }])}</div>
    <h1 class="display mt-6" data-rise style="--d:1">My <em class="font-light italic text-brand">account</em></h1>
    <p class="lead mt-5 max-w-xl" data-rise style="--d:2">Welcome back<span data-greeting-wrap hidden>, <span class="text-ink" data-account-greeting></span></span>. Your details and orders, all in one place.</p>
  </div>
</section>

<div class="container-site pt-10 md:pt-12">
  <div class="flex items-center justify-center py-16" data-account-loading>
    <p class="flex items-center gap-3 text-taupe"><span class="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-brand" aria-hidden="true"></span> Loading your account…</p>
  </div>

  <div class="grid items-start gap-8 lg:grid-cols-[290px_minmax(0,1fr)] lg:gap-12" hidden data-account-body>
    <aside class="lg:sticky lg:top-[112px]">
      <div class="rounded-[1.75rem] bg-white p-5 shadow-card sm:p-6 lg:p-7">
        <div class="flex items-center gap-4 lg:flex-col lg:gap-5 lg:text-center">
          <span class="relative flex aspect-[3/4] w-16 shrink-0 items-center justify-center rounded-t-[50%_40%] rounded-b-xl bg-brand-dark font-serif text-xl text-gold-light lg:w-28 lg:rounded-b-2xl lg:text-[2.1rem]" aria-hidden="true">
            <span class="absolute inset-1.5 rounded-t-[50%_40%] rounded-b-lg border border-gold/40 lg:inset-2 lg:rounded-b-xl"></span>
            <span class="relative" data-account-initials></span>
          </span>
          <div class="min-w-0">
            <p class="font-serif text-[1.6rem] leading-tight text-ink [overflow-wrap:anywhere]" data-account-fullname></p>
            <p class="mt-1 text-[13px] text-taupe">Member since <span data-account-since></span></p>
          </div>
        </div>
        <nav class="mt-5 border-t border-line pt-3 lg:mt-6" aria-label="Shortcuts">
          <ul class="grid grid-cols-3 gap-1 lg:grid-cols-1">
            ${shortcut('/wishlist/', 'heart', 'Wishlist')}
            ${shortcut('/cart/', 'bag', 'Shopping bag')}
            ${shortcut('/contact/', 'chat', 'Help &amp; contact')}
          </ul>
        </nav>
        <button type="button" class="btn-outline mt-4 w-full py-3" data-sign-out>Sign out</button>
      </div>
      <a href="/admin/" class="btn-dark mt-4 w-full" data-admin-link hidden>Open admin panel</a>
    </aside>

    <div class="min-w-0">
      <div class="flex gap-8 border-b border-line" role="tablist" aria-label="My account">
        ${tab('details', 'My details', true)}
        ${tab('orders', 'My orders', false, '<span class="rounded-full bg-brand px-2 py-px text-[11px] text-ivory" data-orders-count hidden></span>')}
      </div>

      <section id="acc-panel-details" role="tabpanel" aria-labelledby="acc-tab-details" class="mt-7 space-y-5" data-acc-panel="details">
        <div class="overflow-hidden rounded-[1.75rem] bg-white shadow-card">
          <dl class="divide-y divide-line">
            ${row('user', 'Name', 'data-account-name')}
            ${row('mail', 'Email', 'data-account-email', pill('data-email-badge'))}
            ${row('phone', 'Mobile number', 'data-account-phone', pill('data-phone-badge'))}
            ${row('calendar', 'Last sign-in', 'data-account-last')}
          </dl>
          <div class="mx-5 mb-5 rounded-2xl bg-[#FBF3E4] p-4 text-sm leading-relaxed text-ink sm:mx-7" data-email-unverified hidden>
            Please confirm your email address using the link we sent you. <button type="button" class="font-medium text-brand underline underline-offset-4" data-resend-verification>Resend email</button>
          </div>
        </div>
        <p class="text-sm empty:hidden" data-account-status role="status" aria-live="polite"></p>

        <div class="relative overflow-hidden rounded-[1.75rem] bg-brand-dark px-6 py-7 text-ivory sm:px-8">
          <span class="pointer-events-none absolute -bottom-20 right-[6%] h-48 w-32 rounded-t-full border border-ivory/10" aria-hidden="true"></span>
          <span class="pointer-events-none absolute -bottom-24 right-[2%] h-48 w-32 rounded-t-full border border-ivory/[0.06]" aria-hidden="true"></span>
          <div class="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div>
              <p class="eyebrow !text-ivory/50">Made for you</p>
              <p class="mt-2 font-serif text-[1.6rem] leading-tight">Your size, your length, <em class="font-light italic text-gold-light">your colour.</em></p>
            </div>
            <div class="flex flex-col items-start gap-2 md:items-end">
              <a ${waAttrs(s, `Hi ${s.siteName}, I'd like to customise a piece.`)} class="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-ivory px-5 py-3 text-[14px] font-medium text-brand-dark transition hover:bg-white">${icon('whatsapp', 'h-4 w-4')} Customise on WhatsApp</a>
              ${featureOn(ctx, 'chatbot') ? '<button type="button" class="text-[13px] text-ivory/65 underline decoration-ivory/25 underline-offset-4 transition hover:text-ivory" data-chat-open>or ask our concierge</button>' : ''}
            </div>
          </div>
        </div>

        <div class="rounded-[1.75rem] bg-white p-5 shadow-card sm:p-7" data-verify-phone-card hidden>
          <h2 class="font-serif text-2xl text-ink">Verify your <em class="font-light italic text-brand">mobile</em></h2>
          <p class="mt-1 text-sm text-taupe">Then you can also sign in with an SMS code.</p>
          <div class="mt-5 max-w-md">${otpBlock('acc-verify', { verifyLabel: 'Verify mobile' })}</div>
        </div>
      </section>

      <section id="acc-panel-orders" role="tabpanel" aria-labelledby="acc-tab-orders" class="mt-7" data-acc-panel="orders" hidden>
        <div data-my-orders><p class="py-6 text-sm text-taupe">Loading your orders…</p></div>
      </section>
    </div>
  </div>
</div>
</div>`;
  return { meta: { title: 'My account', noindex: true, slimFooter: true, scripts: ['auth.js', 'orders.js'] }, body };
}
