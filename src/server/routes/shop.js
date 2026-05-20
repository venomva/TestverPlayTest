const express = require('express');
const { getStore, nextId } = require('../store/store');
const router = express.Router();

function getCart(req) {
  const store = getStore();
  const sid = req.sessionID;
  if (!store.carts[sid]) store.carts[sid] = { items: [], coupon: null };
  return store.carts[sid];
}
function cartSummary(cart) {
  const subtotal = cart.items.reduce((s, i) => s + i.price * i.quantity, 0);
  let discount = 0;
  const store = getStore();
  if (cart.coupon) {
    const c = store.coupons.find(x => x.code === cart.coupon);
    if (c) discount = subtotal * c.discountPct / 100;
  }
  const shipping = subtotal > 0 ? (cart.shippingMethod === 'express' ? 19.99 : cart.shippingMethod === 'overnight' ? 39.99 : 9.99) : 0;
  const tax = (subtotal - discount) * 0.08;
  const total = subtotal - discount + shipping + tax;
  return { subtotal, discount, shipping, tax, total, count: cart.items.reduce((s,i)=>s+i.quantity,0) };
}

router.get('/', (req, res) => {
  const store = getStore();
  let { page = 1, search = '', category = '', sort = 'featured' } = req.query;
  // Empty strings from the form must NOT be treated as 0 / 10000 (would filter out everything)
  const minPrice = req.query.minPrice && req.query.minPrice !== '' ? parseFloat(req.query.minPrice) : 0;
  const maxPrice = req.query.maxPrice && req.query.maxPrice !== '' ? parseFloat(req.query.maxPrice) : Number.MAX_SAFE_INTEGER;
  page = parseInt(page) || 1;
  const limit = 12;
  let products = [...store.products];
  if (search) products = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  if (category) products = products.filter(p => p.categoryName === category);
  if (!isNaN(minPrice)) products = products.filter(p => p.price >= minPrice);
  if (!isNaN(maxPrice)) products = products.filter(p => p.price <= maxPrice);
  if (sort === 'price-asc') products.sort((a,b)=>a.price-b.price);
  if (sort === 'price-desc') products.sort((a,b)=>b.price-a.price);
  if (sort === 'rating') products.sort((a,b)=>b.rating-a.rating);
  if (sort === 'name') products.sort((a,b)=>a.name.localeCompare(b.name));
  if (sort === 'featured') products.sort((a,b)=>(b.featured?1:0)-(a.featured?1:0));
  const total = products.length;
  const slice = products.slice((page-1)*limit, page*limit);
  res.renderPage('modules/shop/list', {
    title: 'Shop', page: 'shop',
    products: slice, total, currentPage: page, totalPages: Math.ceil(total/limit),
    categories: store.categories, q: req.query, cart: cartSummary(getCart(req))
  });
});

router.get('/product/:id', (req, res) => {
  const store = getStore();
  const product = store.products.find(p => p.id == req.params.id);
  if (!product) return res.status(404).send('Not found');
  const reviews = store.reviews.filter(r => r.productId == req.params.id).slice(0, 5);
  const related = store.products.filter(p => p.categoryId === product.categoryId && p.id !== product.id).slice(0, 4);
  res.renderPage('modules/shop/product', { title: product.name, page: 'shop', product, reviews, related, cart: cartSummary(getCart(req)) });
});

router.post('/cart/add', (req, res) => {
  const store = getStore();
  const cart = getCart(req);
  const p = store.products.find(x => x.id == req.body.productId);
  if (!p) return res.status(404).json({ error: 'product not found' });
  const qty = parseInt(req.body.quantity || 1);
  const existing = cart.items.find(i => i.productId === p.id);
  if (existing) existing.quantity += qty;
  else cart.items.push({ productId: p.id, name: p.name, price: p.price, image: p.image, quantity: qty });
  res.json({ ok: true, cart: cartSummary(cart) });
});

router.post('/cart/update', (req, res) => {
  const cart = getCart(req);
  const it = cart.items.find(i => i.productId == req.body.productId);
  if (!it) return res.status(404).json({ error: 'not in cart' });
  it.quantity = Math.max(1, parseInt(req.body.quantity));
  res.json({ ok: true, cart: cartSummary(cart) });
});

router.post('/cart/remove', (req, res) => {
  const cart = getCart(req);
  cart.items = cart.items.filter(i => i.productId != req.body.productId);
  res.json({ ok: true, cart: cartSummary(cart) });
});

router.post('/cart/coupon', (req, res) => {
  const store = getStore();
  const cart = getCart(req);
  const c = store.coupons.find(x => x.code === (req.body.code || '').toUpperCase());
  if (!c) return res.status(400).json({ error: 'Invalid coupon code' });
  if (new Date(c.expiresAt) < new Date()) return res.status(400).json({ error: 'Coupon expired' });
  if (c.used >= c.usageLimit) return res.status(400).json({ error: 'Coupon usage limit reached' });
  cart.coupon = c.code;
  res.json({ ok: true, code: c.code, discountPct: c.discountPct, cart: cartSummary(cart) });
});

router.get('/cart', (req, res) => {
  const cart = getCart(req);
  res.renderPage('modules/shop/cart', { title: 'Cart', page: 'shop', cart, summary: cartSummary(cart) });
});

router.get('/checkout/:step', (req, res) => {
  const cart = getCart(req);
  if (!cart.items.length) return res.redirect('/shop/cart');
  res.renderPage('modules/shop/checkout', {
    title: 'Checkout', page: 'shop',
    step: parseInt(req.params.step) || 1,
    cart, summary: cartSummary(cart),
    data: req.session.checkout || {}
  });
});

router.post('/checkout/:step', (req, res) => {
  req.session.checkout = Object.assign({}, req.session.checkout || {}, req.body);
  const cart = getCart(req);
  if (req.body.shippingMethod) cart.shippingMethod = req.body.shippingMethod;
  const next = parseInt(req.params.step) + 1;
  if (next > 5) {
    // place order
    const store = getStore();
    const id = nextId('orders');
    const order = {
      id,
      orderNumber: `ORD-${String(id).padStart(6,'0')}`,
      userId: req.session.user ? req.session.user.id : null,
      userName: req.session.checkout.fullName || 'Guest',
      status: 'pending',
      items: cart.items,
      total: cartSummary(cart).total,
      shipping: req.session.checkout,
      createdAt: new Date().toISOString()
    };
    store.orders.push(order);
    cart.items = [];
    cart.coupon = null;
    delete req.session.checkout;
    return res.redirect('/shop/order/' + order.orderNumber);
  }
  res.redirect('/shop/checkout/' + next);
});

router.get('/order/:num', (req, res) => {
  const store = getStore();
  const order = store.orders.find(o => o.orderNumber === req.params.num);
  if (!order) return res.status(404).send('Order not found');
  res.renderPage('modules/shop/order', { title: 'Order ' + order.orderNumber, page: 'shop', order });
});

module.exports = router;
