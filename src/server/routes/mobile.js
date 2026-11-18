/**
 * JSON API for the TestverQA Mobile app (Android). Same in-memory store,
 * accounts, products, coupons and orders as the web Playground — so a
 * journey can be tested on the web and on mobile against the same shop.
 *
 * Auth: POST /login returns a token; send it as `Authorization: Bearer <token>`.
 * Tokens live in the store, so POST /api/reset signs every app out.
 */
const express = require('express');
const crypto = require('crypto');
const { getStore, nextId } = require('../store/store');
const router = express.Router();

const PAGE_SIZE = 20;
const SHIPPING = { standard: 9.99, express: 19.99, overnight: 39.99 };
const TEST_CARD = '4242424242424242';

// Login lockout per username, kept per store (a reset clears it, like the web).
function attempts() {
  const store = getStore();
  if (!store.mobileAttempts) store.mobileAttempts = {};
  return store.mobileAttempts;
}
function sessions() {
  const store = getStore();
  if (!store.mobileSessions) store.mobileSessions = {};
  return store.mobileSessions;
}
function publicUser(u) {
  return { id: u.id, username: u.username, fullName: u.fullName, email: u.email, role: u.role, createdAt: u.createdAt };
}
function issueToken(user) {
  const token = crypto.randomBytes(18).toString('hex');
  sessions()[token] = { userId: user.id, pending2fa: false };
  return token;
}

function auth(req, res, next) {
  const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const s = token && sessions()[token];
  if (!s || s.pending2fa) return res.status(401).json({ error: 'Not signed in' });
  const user = getStore().users.find((u) => u.id === s.userId);
  if (!user) return res.status(401).json({ error: 'Not signed in' });
  req.token = token;
  req.user = user;
  next();
}

// The app's cart is kept per sign-in, next to the web carts.
function cartOf(req) {
  const store = getStore();
  const key = 'mobile:' + req.token;
  if (!store.carts[key]) store.carts[key] = { items: [], coupon: null, shippingMethod: 'standard' };
  return store.carts[key];
}
function summary(cart) {
  const subtotal = cart.items.reduce((s, i) => s + i.price * i.quantity, 0);
  const coupon = cart.coupon && getStore().coupons.find((c) => c.code === cart.coupon);
  const discount = coupon ? subtotal * coupon.discountPct / 100 : 0;
  const shipping = subtotal > 0 ? SHIPPING[cart.shippingMethod] || SHIPPING.standard : 0;
  const tax = (subtotal - discount) * 0.08;
  const r = (n) => Math.round(n * 100) / 100;
  return {
    items: cart.items, coupon: cart.coupon, shippingMethod: cart.shippingMethod,
    count: cart.items.reduce((s, i) => s + i.quantity, 0),
    subtotal: r(subtotal), discount: r(discount), shipping: r(shipping), tax: r(tax), total: r(subtotal - discount + shipping + tax),
  };
}

/* ---------- sign-in ---------- */

router.post('/login', (req, res) => {
  const { username = '', password = '' } = req.body || {};
  const tries = attempts();
  tries[username] = tries[username] || 0;
  if (tries[username] >= 5) return res.status(423).json({ error: 'Account locked after 5 failed attempts. Try again later.' });
  const user = getStore().users.find((u) => u.username === username || u.email === username);
  if (!user || user.password !== password) {
    tries[username]++;
    return res.status(401).json({ error: `Invalid credentials. Attempts left: ${5 - tries[username]}`, attemptsLeft: 5 - tries[username] });
  }
  if (user.status !== 'active') return res.status(403).json({ error: `Account is ${user.status}.` });
  tries[username] = 0;
  const token = issueToken(user);
  if (user.role === 'admin') {
    // Admins confirm a one-time code, as on the web (code: 123456).
    sessions()[token].pending2fa = true;
    return res.json({ twoFactor: true, token });
  }
  res.json({ token, user: publicUser(user) });
});

router.post('/login/2fa', (req, res) => {
  const { token, otp } = req.body || {};
  const s = token && sessions()[token];
  if (!s || !s.pending2fa) return res.status(401).json({ error: 'Sign in again' });
  if (otp !== '123456') return res.status(400).json({ error: 'Invalid code. (Hint: 123456)' });
  s.pending2fa = false;
  res.json({ token, user: publicUser(getStore().users.find((u) => u.id === s.userId)) });
});

router.post('/logout', auth, (req, res) => {
  delete sessions()[req.token];
  delete getStore().carts['mobile:' + req.token];
  res.json({ ok: true });
});

/* ---------- profile ---------- */

router.get('/me', auth, (req, res) => {
  const mine = getStore().orders.filter((o) => o.userId === req.user.id);
  res.json({
    user: publicUser(req.user),
    stats: { orders: mine.length, spent: Math.round(mine.reduce((s, o) => s + o.total, 0) * 100) / 100 },
    recentOrders: mine.slice(-5).reverse(),
  });
});

/* ---------- catalogue ---------- */

router.get('/categories', (req, res) => res.json(getStore().categories));

router.get('/products', (req, res) => {
  const { search = '', category = '', sort = 'featured' } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  let list = [...getStore().products];
  if (search) list = list.filter((p) => p.name.toLowerCase().includes(String(search).toLowerCase()));
  if (category) list = list.filter((p) => p.categoryName === category);
  if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);
  if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'featured') list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  res.json({
    items: list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: list.length, page, totalPages: Math.max(1, Math.ceil(list.length / PAGE_SIZE)),
  });
});

router.get('/products/:id', (req, res) => {
  const store = getStore();
  const product = store.products.find((p) => p.id == req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json({ product, reviews: store.reviews.filter((r) => r.productId == product.id).slice(0, 5) });
});

/* ---------- cart ---------- */

router.get('/cart', auth, (req, res) => res.json(summary(cartOf(req))));

router.post('/cart/add', auth, (req, res) => {
  const p = getStore().products.find((x) => x.id == (req.body || {}).productId);
  if (!p) return res.status(404).json({ error: 'Product not found' });
  const qty = Math.max(1, parseInt(req.body.quantity || 1, 10));
  const cart = cartOf(req);
  const line = cart.items.find((i) => i.productId === p.id);
  if (line) line.quantity += qty;
  else cart.items.push({ productId: p.id, name: p.name, price: p.price, categoryName: p.categoryName, quantity: qty });
  res.json(summary(cart));
});

router.post('/cart/update', auth, (req, res) => {
  const cart = cartOf(req);
  const line = cart.items.find((i) => i.productId == (req.body || {}).productId);
  if (!line) return res.status(404).json({ error: 'Not in cart' });
  line.quantity = Math.max(1, parseInt(req.body.quantity, 10) || 1);
  res.json(summary(cart));
});

router.post('/cart/remove', auth, (req, res) => {
  const cart = cartOf(req);
  cart.items = cart.items.filter((i) => i.productId != (req.body || {}).productId);
  res.json(summary(cart));
});

router.post('/cart/coupon', auth, (req, res) => {
  const cart = cartOf(req);
  const code = String((req.body || {}).code || '').trim().toUpperCase();
  if (!code) { cart.coupon = null; return res.json(summary(cart)); }
  const c = getStore().coupons.find((x) => x.code === code);
  if (!c) return res.status(400).json({ error: 'Invalid coupon code' });
  if (new Date(c.expiresAt) < new Date()) return res.status(400).json({ error: 'Coupon expired' });
  if (c.used >= c.usageLimit) return res.status(400).json({ error: 'Coupon usage limit reached' });
  cart.coupon = c.code;
  res.json(summary(cart));
});

router.post('/cart/shipping', auth, (req, res) => {
  const cart = cartOf(req);
  const m = (req.body || {}).method;
  if (!SHIPPING[m]) return res.status(400).json({ error: 'Unknown delivery option' });
  cart.shippingMethod = m;
  res.json(summary(cart));
});

/* ---------- checkout + orders ---------- */

router.post('/checkout', auth, (req, res) => {
  const cart = cartOf(req);
  if (!cart.items.length) return res.status(400).json({ error: 'Your cart is empty' });
  const b = req.body || {};
  const errors = {};
  if (!b.fullName || !String(b.fullName).trim()) errors.fullName = 'Full name is required';
  if (!b.address || !String(b.address).trim()) errors.address = 'Address is required';
  if (!b.city || !String(b.city).trim()) errors.city = 'City is required';
  if (!/^\d{5,6}$/.test(String(b.zip || ''))) errors.zip = 'Enter a 5 or 6 digit ZIP / PIN code';
  const card = String(b.cardNumber || '').replace(/\s/g, '');
  if (card !== TEST_CARD) errors.cardNumber = 'Card declined. Use the test card 4242 4242 4242 4242';
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Please fix the highlighted fields', errors });

  const store = getStore();
  const s = summary(cart);
  const id = nextId('orders');
  const order = {
    id,
    orderNumber: `ORD-${String(id).padStart(6, '0')}`,
    userId: req.user.id,
    userName: b.fullName,
    status: 'pending',
    items: cart.items.map((i) => ({ productId: i.productId, productName: i.name, quantity: i.quantity, price: i.price })),
    total: s.total,
    shipping: { fullName: b.fullName, address: b.address, city: b.city, zip: b.zip, shippingMethod: cart.shippingMethod },
    channel: 'mobile',
    createdAt: new Date().toISOString(),
  };
  store.orders.push(order);
  if (cart.coupon) { const c = store.coupons.find((x) => x.code === cart.coupon); if (c) c.used++; }
  cart.items = [];
  cart.coupon = null;
  res.json({ order });
});

router.get('/orders', auth, (req, res) => {
  res.json(getStore().orders.filter((o) => o.userId === req.user.id).slice().reverse());
});

router.get('/orders/:num', auth, (req, res) => {
  const order = getStore().orders.find((o) => o.orderNumber === req.params.num && o.userId === req.user.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

module.exports = router;
