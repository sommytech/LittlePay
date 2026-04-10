'use strict';

// ── STATE ──────────────────────────────
const state = {
  cart: [],
  cartMonths: 6,
  calcMonths: 6,
  calcPrice: 350000,
  wishlist: new Set(),
};

// ── HELPERS ────────────────────────────
const fmt = n => '₦' + Math.round(n).toLocaleString('en-NG');
const qs  = s => document.querySelector(s);
const qsa = s => [...document.querySelectorAll(s)];

// ── TOPBAR DISMISS ─────────────────────
qs('.topbar-close')?.addEventListener('click', () => {
  qs('.topbar').style.display = 'none';
});

// ── NAV SCROLL ─────────────────────────
const nav = qs('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 50);
}, { passive: true });

// ── MARQUEE / TICKER duplicate ─────────
const ti = qs('.ticker-inner');
if (ti) ti.innerHTML += ti.innerHTML;

// ── CATEGORY FILTER ────────────────────
qsa('.cat-pill').forEach(pill => {
  pill.addEventListener('click', () => {
    qsa('.cat-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    filterProducts(pill.dataset.cat);
  });
});

// ── PRODUCT FILTER BUTTONS ─────────────
qsa('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    qsa('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    filterProducts(btn.dataset.cat);
  });
});

function filterProducts(cat) {
  qsa('.product-card').forEach(card => {
    const show = !cat || cat === 'all' || card.dataset.cat === cat;
    card.style.display = show ? '' : 'none';
    if (show) {
      card.style.animation = 'none';
      card.offsetHeight; // reflow
      card.style.animation = 'fadeIn .3s ease';
    }
  });
}

// ── WISHLIST ───────────────────────────
qsa('.prod-wish').forEach(btn => {
  btn.addEventListener('click', e => {
    e.stopPropagation();
    btn.classList.toggle('wished');
    btn.textContent = btn.classList.contains('wished') ? '❤️' : '🤍';
  });
});

// ── INSTALMENT CALCULATOR ──────────────
const calcSlider   = qs('#calcSlider');
const calcDisplay  = qs('#calcDisplay');
const calcMonthly  = qs('#calcMonthly');
const calcTotal    = qs('#calcTotal');
const calcDurBtns  = qsa('.dur');

function updateCalc() {
  const price   = +calcSlider.value;
  const monthly = price / state.calcMonths;
  calcDisplay.textContent = fmt(price);
  calcMonthly.textContent = fmt(monthly);
  calcTotal.textContent   = fmt(price);
}

calcSlider.addEventListener('input', () => {
  state.calcPrice = +calcSlider.value;
  updateCalc();
});

calcDurBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    calcDurBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.calcMonths = +btn.dataset.m;
    updateCalc();
  });
});

updateCalc();

// ── CART ───────────────────────────────
const overlay = qs('.drawer-overlay');
const drawer  = qs('.cart-drawer');

function openCart() {
  overlay.classList.add('open');
  drawer.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeCart() {
  overlay.classList.remove('open');
  drawer.classList.remove('open');
  document.body.style.overflow = '';
}

qs('.cart-trigger').addEventListener('click', openCart);
overlay.addEventListener('click', closeCart);
qs('.drawer-close').addEventListener('click', closeCart);

// Drawer plan selector
qsa('.dps-opt').forEach(opt => {
  opt.addEventListener('click', () => {
    qsa('.dps-opt').forEach(o => o.classList.remove('active'));
    opt.classList.add('active');
    state.cartMonths = +opt.dataset.m;
    renderCart();
  });
});

// Add to cart
qsa('.prod-add').forEach(btn => {
  btn.addEventListener('click', e => {
    e.stopPropagation();
    const card = btn.closest('.product-card');
    const item = {
      id:    card.dataset.id,
      name:  card.querySelector('.prod-name').textContent,
      price: +card.dataset.price,
      icon:  card.querySelector('.prod-img').textContent.trim(),
    };
    const existing = state.cart.find(c => c.id === item.id);
    if (!existing) {
      state.cart.push(item);
    }
    updateCartCount();
    renderCart();
    openCart();
    toast(`🛒 ${item.name} added! Pay ${fmt(item.price / state.cartMonths)}/mo`);
  });
});

function updateCartCount() {
  const el = qs('.cart-count');
  el.textContent = state.cart.length;
  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
}

function renderCart() {
  const body  = qs('.drawer-body');
  const empty = qs('.drawer-empty');

  if (state.cart.length === 0) {
    body.innerHTML = `
      <div class="drawer-empty">
        <div class="drawer-empty-icon">🛍️</div>
        <p>Your cart is empty.<br/>Start shopping — pay small small!</p>
      </div>`;
    renderDrawerFoot(0);
    return;
  }

  const planSelect = `
    <div class="drawer-plan-select">
      <div class="dps-label">Choose Repayment Duration</div>
      <div class="dps-opts">
        ${[3,6,9,12].map(m => `
          <button class="dps-opt${state.cartMonths === m ? ' active' : ''}" data-m="${m}">${m} Mo</button>
        `).join('')}
      </div>
    </div>`;

  const items = state.cart.map(item => `
    <div class="drawer-item" data-id="${item.id}">
      <div class="di-img">${item.icon}</div>
      <div style="flex:1;min-width:0">
        <div class="di-name">${item.name}</div>
        <div class="di-plan">${state.cartMonths}-month plan · 0% interest</div>
        <div class="di-monthly">${fmt(item.price / state.cartMonths)}<small>/mo</small></div>
      </div>
      <button class="di-remove" data-id="${item.id}">✕</button>
    </div>`).join('');

  body.innerHTML = planSelect + items;

  // re-attach plan select listeners
  qsa('.dps-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      qsa('.dps-opt').forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      state.cartMonths = +opt.dataset.m;
      renderCart();
    });
  });

  // remove item listeners
  qsa('.di-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      state.cart = state.cart.filter(c => c.id !== btn.dataset.id);
      updateCartCount();
      renderCart();
    });
  });

  const total = state.cart.reduce((s, c) => s + c.price, 0);
  renderDrawerFoot(total);
}

function renderDrawerFoot(total) {
  const monthly = total / state.cartMonths;
  qs('.drawer-summary').innerHTML = `
    <div class="drawer-row"><span>Total Market Price</span><span>${fmt(total)}</span></div>
    <div class="drawer-row"><span>Interest</span><span style="color:var(--teal);font-weight:800">₦0.00 🎉</span></div>
    <div class="drawer-row total"><span>You Pay</span><span>${fmt(total)}</span></div>
    <div class="drawer-row monthly"><span>Monthly Payment (${state.cartMonths} mo)</span><span>${fmt(monthly)}</span></div>`;
}

renderCart();

// ── FAQ ACCORDION ──────────────────────
qsa('.faq-item').forEach(item => {
  item.querySelector('.faq-q').addEventListener('click', () => {
    const open = item.classList.contains('open');
    qsa('.faq-item').forEach(i => i.classList.remove('open'));
    if (!open) item.classList.add('open');
  });
});

// ── SCROLL REVEAL ──────────────────────
const ro = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      ro.unobserve(e.target);
    }
  });
}, { threshold: 0.1 });
qsa('.reveal').forEach(el => ro.observe(el));

// ── TOAST ──────────────────────────────
function toast(msg) {
  const t = document.createElement('div');
  t.style.cssText = `
    position:fixed;bottom:1.75rem;left:50%;transform:translateX(-50%);z-index:9999;
    background:#1B1F5E;color:#fff;
    padding:.85rem 1.5rem;border-radius:999px;
    font-family:'Nunito',sans-serif;font-size:.85rem;font-weight:700;
    box-shadow:0 8px 40px rgba(0,0,0,.25);
    white-space:nowrap;animation:fadeUp .3s ease;
    border:1px solid rgba(255,255,255,.12);
  `;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => {
    t.style.transition = 'opacity .4s';
    t.style.opacity = '0';
    setTimeout(() => t.remove(), 400);
  }, 3200);
}

// ── PLAN CARDS ─────────────────────────
qsa('.plan-cta').forEach(btn => {
  btn.addEventListener('click', () => {
    openCart();
    if (state.cart.length === 0) {
      toast('Add a product first, then choose your plan!');
    }
  });
});