// Customer side of orders:
//   • Checkout   – sign-in required; details pre-filled from the profile; order saved to the database.
//   • Confirmation (/order-received/?id=…) – reads the saved order.
//   • My orders  – on the account page: status, tracking, cancel before packing.
// The database security rules decide what is allowed (see src/firestore.rules); this file is just the UI.
import { configured, link, currentUser } from './fb.js';
import { db, doc, getDoc, getDocs, setDoc, updateDoc, collection, query, where, serverTimestamp, Timestamp, loadProfile } from './db.js';
import { cart, cartSummary, money, imageUrl } from './store.js';
import { esc } from './ui.js';
import { send, hasService, validate } from './forms.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export const STATUS = {
  new: { label: 'Order placed', cls: 'bg-sand text-brand' },
  confirmed: { label: 'Confirmed', cls: 'bg-sand text-brand' },
  packed: { label: 'Packed', cls: 'bg-sand text-brand' },
  shipped: { label: 'Shipped', cls: 'bg-[#F3E9D8] text-[#7A5A2E]' },
  delivered: { label: 'Delivered', cls: 'bg-green-50 text-green-800' },
  cancelled: { label: 'Cancelled', cls: 'bg-red-50 text-red-700' },
};
const badge = (s) => `<span class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${STATUS[s]?.cls || 'bg-soft text-ink'}"><span class="h-1.5 w-1.5 rounded-full bg-current opacity-70"></span>${esc(STATUS[s]?.label || s)}</span>`;
// The steps an order goes through, shown as a tracker on each order card.
const STEPS = [['new', 'Placed'], ['confirmed', 'Confirmed'], ['packed', 'Packed'], ['shipped', 'Shipped'], ['delivered', 'Delivered']];
const when = (ts) => (ts?.toDate ? ts.toDate() : ts ? new Date(ts) : null);
const fmtDate = (ts) => when(ts)?.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) || '—';
const clip = (v, max) => String(v ?? '').trim().slice(0, max);
const CANCEL_REASONS = ['Ordered by mistake', 'Want a different size', 'Want a different product', 'Delivery is taking too long', 'Other'];

function orderText(o, id) {
  const c = o.customer;
  return `New order ${o.number}  (id ${id})

ITEMS
${o.items.map((l) => `• ${l.name}${l.size ? ` – SIZE ${l.size}` : ''} (product #${l.id}) — ${l.qty} × ${money(l.price)} = ${money(l.lineTotal)}`).join('\n')}

Subtotal: ${money(o.subtotal)}${o.coupon ? `\nCoupon ${o.coupon.code} (${o.coupon.pct}% off): −${money(o.discount)}` : ''}
Shipping: ${o.shipping ? money(o.shipping) : 'Free'}
TOTAL: ${money(o.total)} – Cash on delivery

CUSTOMER
${c.firstName} ${c.lastName} · ${c.phone} · ${c.email}
${c.address}, ${c.city}, ${c.state} ${c.pincode}, ${c.country}
${c.notes ? `\nNOTES: ${c.notes}` : ''}

Open the admin panel to confirm it.`;
}

/* ------------------------------------------------------------------ checkout */
async function initCheckout(root) {
  const form = $('[data-checkout-form]', root);
  const gate = $('[data-checkout-signin]', root);
  const status = $('[data-form-status]', root);
  const user = configured ? await currentUser() : null;
  if (!user) {
    // Sign-in needed: show the sign-in box (form stays hidden – see renderCheckoutSummary in ui.js).
    gate.hidden = false;
    return;
  }
  delete root.dataset.needsSignin;
  gate.hidden = true;
  form.hidden = !(await cartSummary()).lines.length;

  // Pre-fill from the saved profile.
  const profile = await loadProfile(user.uid);
  const set = (name, v) => { if (v && form[name] && !form[name].value) form[name].value = v; };
  set('firstName', profile?.firstName);
  set('lastName', profile?.lastName);
  set('phone', (profile?.phone || user.phoneNumber || '').replace(/^\+91/, ''));
  set('email', user.email);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.botcheck?.checked) return; // spam bot
    if (!validate(form)) return;
    const s = await cartSummary();
    if (!s.lines.length) return;
    const btn = $('[type=submit]', form);
    btn.disabled = true;
    btn.textContent = 'Placing order…';
    const f = Object.fromEntries(new FormData(form).entries());
    const now = new Date();
    const order = {
      number: `PV-${now.toISOString().slice(2, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`,
      uid: user.uid,
      customer: {
        firstName: clip(f.firstName, 50), lastName: clip(f.lastName, 50), phone: clip(f.phone, 20), email: clip(f.email, 254),
        address: clip(f.address, 300), city: clip(f.city, 80), state: clip(f.state, 80), pincode: clip(f.pincode, 10),
        country: 'India', notes: clip(f.notes, 500),
      },
      items: s.lines.map((l) => ({ id: l.id, name: l.name, size: l.size || '', qty: l.qty, price: l.price, lineTotal: l.lineTotal, image: l.image })),
      subtotal: s.subtotal,
      discount: s.discount,
      coupon: s.coupon ? { code: s.coupon.code, pct: s.coupon.pct } : null,
      shipping: s.shipping,
      total: s.total,
      paymentMethod: 'cod',
      status: 'new',
      history: [{ status: 'new', at: Timestamp.now(), by: 'customer' }],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      const ref = doc(collection(db, 'orders'));
      await setDoc(ref, order);
      cart.clear();
      // Optional email to the shop (only if a form service is set up in settings.json).
      if (hasService()) send(`New order ${order.number} – ${money(order.total)}`, { name: `${order.customer.firstName} ${order.customer.lastName}`, email: order.customer.email, replyto: order.customer.email }, orderText(order, ref.id)).catch(() => {});
      location.href = link(`/order-received/?id=${encodeURIComponent(ref.id)}`);
    } catch {
      btn.disabled = false;
      btn.textContent = 'Place order';
      status.textContent = 'Sorry, we couldn’t place your order. Please check your connection and try again.';
      status.className = 'mt-3 text-sm text-red-700';
    }
  });
}

/* ------------------------------------------------------------------ order confirmation */
async function initOrderReceived(root) {
  const id = new URLSearchParams(location.search).get('id') || '';
  const user = configured ? await currentUser() : null;
  const msg = (html) => (root.innerHTML = `<p class="py-10 text-center">${html}</p>`);
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return msg(`There is no order to show. <a href="${link('/shop/')}" class="text-brand underline">Continue shopping</a>`);
  if (!user) return msg(`Please <a href="${link(`/login/?next=/account/`)}" class="text-brand underline">sign in</a> to see your order.`);
  let o;
  try {
    const snap = await getDoc(doc(db, 'orders', id));
    if (!snap.exists()) throw new Error('missing');
    o = snap.data();
  } catch {
    return msg(`We couldn’t find this order. You can see all your orders in <a href="${link('/account/')}" class="text-brand underline">My account</a>.`);
  }
  root.innerHTML = `<div class="rounded-lg border-t-[3px] border-brand bg-[#F8F8F8] p-6 text-ink md:p-8">
    <p class="text-xl font-medium">Thank you! Your order has been placed.</p>
    <p class="mt-2 text-muted">We’ll confirm it shortly. You can follow its progress any time in <a href="${link('/account/#orders')}" class="text-brand underline">My account → My orders</a>.</p>
  </div>
  <dl class="mt-8 grid gap-4 text-sm sm:grid-cols-4">
    <div><dt class="uppercase tracking-[0.12em]">Order number</dt><dd class="mt-1 text-lg font-medium text-ink">${esc(o.number)}</dd></div>
    <div><dt class="uppercase tracking-[0.12em]">Date</dt><dd class="mt-1 font-medium text-ink">${esc(fmtDate(o.createdAt))}</dd></div>
    <div><dt class="uppercase tracking-[0.12em]">Total</dt><dd class="mt-1 text-lg font-medium text-ink">${money(o.total)}</dd></div>
    <div><dt class="uppercase tracking-[0.12em]">Payment</dt><dd class="mt-1 font-medium text-ink">Cash on delivery</dd></div>
  </dl>
  <h2 class="mb-4 mt-10 text-2xl font-medium">Order details</h2>
  <ul class="divide-y divide-line border-y border-line">${o.items.map((l) => `<li class="flex justify-between gap-4 py-3"><span class="text-ink">${esc(l.name)}${l.size ? ` – Size ${esc(l.size)}` : ''} × ${Number(l.qty) || 0}</span><span class="text-ink">${money(l.lineTotal)}</span></li>`).join('')}</ul>
  <p class="mt-6 text-sm"><span class="font-medium text-ink">Delivering to:</span> ${esc(`${o.customer.firstName} ${o.customer.lastName}, ${o.customer.address}, ${o.customer.city}, ${o.customer.state} ${o.customer.pincode}`)}</p>
  <div class="mt-10 flex flex-wrap gap-3"><a href="${link('/account/#orders')}" class="btn-brand">View my orders</a><a href="${link('/shop/')}" class="btn-outline">Continue shopping</a></div>`;
}

/* ------------------------------------------------------------------ my orders (account page) */
const safeImage = (name) => (/^[\w-]{1,80}$/.test(String(name || '')) ? imageUrl(name, 400) : '');

/** Progress tracker: Placed → Confirmed → Packed → Shipped → Delivered. */
function tracker(status) {
  const at = STEPS.findIndex(([s]) => s === status);
  return `<ol class="flex items-start" aria-label="Order progress">${STEPS.map(([, label], i) => {
    const done = i <= at;
    return `<li class="relative flex flex-1 flex-col items-center text-center"${i === at ? ' aria-current="step"' : ''}>
      ${i ? `<span class="absolute right-1/2 top-[7px] h-[2px] w-full ${done ? 'bg-brand' : 'bg-line'}" aria-hidden="true"></span>` : ''}
      <span class="relative h-4 w-4 rounded-full border-2 ${done ? 'border-brand bg-brand' : 'border-line bg-white'} ${i === at ? 'ring-4 ring-brand/15' : ''}" aria-hidden="true"></span>
      <span class="mt-2 text-[11px] leading-tight sm:text-xs ${done ? 'text-ink' : 'text-taupe'}">${label}</span>
    </li>`;
  }).join('')}</ol>`;
}

function orderCard(o) {
  const canCancel = ['new', 'confirmed'].includes(o.status);
  const items = Array.isArray(o.items) ? o.items : [];
  const shipped = ['shipped', 'delivered'].includes(o.status) && (o.courier || o.trackingNumber);
  return `<li class="overflow-hidden rounded-3xl bg-white shadow-card" data-order="${esc(o.id)}">
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line bg-soft/50 px-5 py-4 sm:px-6">
      <div class="flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <p><span class="block text-[11px] font-medium uppercase tracking-eyebrow text-taupe">Order</span><span class="font-serif text-xl text-ink">${esc(o.number)}</span></p>
        <p><span class="block text-[11px] font-medium uppercase tracking-eyebrow text-taupe">Placed on</span><span class="text-sm text-ink">${esc(fmtDate(o.createdAt))}</span></p>
      </div>
      ${badge(o.status)}
    </div>

    <div class="px-5 py-5 sm:px-6">
      ${o.status === 'cancelled'
        ? `<p class="rounded-2xl bg-red-50/70 px-4 py-3 text-sm text-red-800">This order was cancelled${o.cancelReason ? `: ${esc(o.cancelReason)}` : '.'}</p>`
        : tracker(o.status)}
      ${shipped ? `<p class="mt-5 rounded-2xl bg-soft px-4 py-3 text-sm text-ink">Shipped with <span class="font-medium">${esc(o.courier || '—')}</span>${o.trackingNumber ? ` · Tracking no. <span class="font-medium">${esc(o.trackingNumber)}</span>` : ''}</p>` : ''}

      <ul class="mt-5 divide-y divide-line">${items
        .map((l) => {
          const src = safeImage(l.image);
          const qty = Number(l.qty) || 0;
          return `<li class="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
          <span class="block w-12 shrink-0 overflow-hidden rounded-frame bg-sand">${src ? `<img src="${src}" alt="" width="56" height="75" loading="lazy" decoding="async" class="aspect-[3/4] w-full object-cover object-top">` : '<span class="block aspect-[3/4]"></span>'}</span>
          <span class="min-w-0 flex-1">
            <span class="block truncate text-[15px] text-ink">${esc(l.name)}</span>
            <span class="mt-0.5 block text-[13px] text-taupe">${l.size ? `Size ${esc(l.size)} · ` : ''}Qty ${qty}</span>
          </span>
          <span class="shrink-0 text-[15px] text-ink">${money(l.lineTotal)}</span>
        </li>`;
        })
        .join('')}</ul>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line px-5 py-4 sm:px-6">
      <p class="text-sm text-taupe">Cash on delivery${o.coupon?.code ? ` · Code ${esc(o.coupon.code)}` : ''}</p>
      <p class="text-sm text-taupe">Total <span class="ml-1 font-serif text-xl text-ink">${money(o.total)}</span></p>
      ${canCancel ? `<div class="w-full" data-cancel-area>
        <button type="button" class="text-[13px] text-taupe underline decoration-line underline-offset-4 transition hover:text-red-700 hover:decoration-red-700" data-cancel-open>Cancel this order</button>
        <form class="mt-1 hidden flex-wrap items-center gap-3 rounded-2xl bg-soft p-4" data-cancel-form>
          <label class="sr-only" for="reason-${esc(o.id)}">Reason</label>
          <select id="reason-${esc(o.id)}" name="reason" required class="min-w-0 flex-1 rounded-full border border-line bg-white px-4 py-2.5 text-sm text-ink focus:border-brand focus:outline-none">
            <option value="">Why are you cancelling?</option>${CANCEL_REASONS.map((r) => `<option>${esc(r)}</option>`).join('')}
          </select>
          <button type="submit" class="rounded-full bg-red-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-800 disabled:opacity-50">Cancel order</button>
          <button type="button" class="text-sm text-ink underline underline-offset-4" data-cancel-close>Keep it</button>
        </form>
      </div>` : ''}
    </div>
  </li>`;
}

/** The "My orders" list (or a friendly empty state). Exported so it can be previewed with sample orders. */
export function orderListHtml(orders) {
  if (!orders.length) {
    return `<div class="rounded-3xl bg-white px-6 py-10 text-center shadow-card">
      <span class="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-sand text-brand"><svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 7V6a3 3 0 0 1 6 0v1"/></svg></span>
      <p class="mt-5 font-serif text-2xl text-ink">No orders yet</p>
      <p class="mx-auto mt-2 max-w-xs text-sm text-taupe">When you place an order, you can follow every step of it here.</p>
      <a href="${link('/shop/')}" class="btn-brand mt-7">Start shopping</a>
    </div>`;
  }
  return `<ul class="space-y-4">${orders.map(orderCard).join('')}</ul>`;
}

async function initMyOrders(box) {
  const user = configured ? await currentUser() : null;
  if (!user) return;
  let orders = [];
  const load = async () => {
    try {
      const snap = await getDocs(query(collection(db, 'orders'), where('uid', '==', user.uid)));
      orders = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (when(b.createdAt) || 0) - (when(a.createdAt) || 0));
      render();
    } catch {
      box.innerHTML = '<p class="py-4 text-sm text-red-700">Couldn’t load your orders. Please refresh the page.</p>';
    }
  };
  const count = $('[data-orders-count]');
  const render = () => {
    if (count) {
      count.textContent = orders.length;
      count.hidden = !orders.length;
    }
    box.innerHTML = orderListHtml(orders);
  };

  box.addEventListener('click', (e) => {
    const area = e.target.closest('[data-cancel-area]');
    if (!area) return;
    if (e.target.matches('[data-cancel-open]')) { $('[data-cancel-form]', area).classList.replace('hidden', 'flex'); e.target.hidden = true; }
    if (e.target.matches('[data-cancel-close]')) { $('[data-cancel-form]', area).classList.replace('flex', 'hidden'); $('[data-cancel-open]', area).hidden = false; }
  });
  box.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const id = form.closest('[data-order]').dataset.order;
    const o = orders.find((x) => x.id === id);
    if (!o || !form.reason.value) return form.reason.focus();
    $('[type=submit]', form).disabled = true;
    try {
      await updateDoc(doc(db, 'orders', id), {
        status: 'cancelled',
        cancelReason: clip(form.reason.value, 300),
        history: [...o.history, { status: 'cancelled', at: Timestamp.now(), by: 'customer' }],
        updatedAt: serverTimestamp(),
      });
      await load();
    } catch {
      $('[type=submit]', form).disabled = false;
      alert('Sorry, this order can no longer be cancelled online – it may already be packed. Please contact us.');
      await load();
    }
  });
  await load();
}

/* ------------------------------------------------------------------ boot */
const checkout = $('[data-checkout-page]');
if (checkout) initOrdersSafely(() => initCheckout(checkout));
const received = $('[data-order-received]');
if (received) initOrdersSafely(() => initOrderReceived(received));
const mine = $('[data-my-orders]');
if (mine) initOrdersSafely(() => initMyOrders(mine));

function initOrdersSafely(fn) {
  fn().catch((err) => console.error('Orders:', err?.code || err?.message || err));
}
