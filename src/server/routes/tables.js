const express = require('express');
const { getStore } = require('../store/store');
const router = express.Router();

router.get('/', (req, res) => {
  const orders = getStore().orders.slice(0, 5);
  res.renderPage('modules/tables', { title: 'Tables & Grids', page: 'tables', orders });
});

// Server-side paginated/filterable table
router.get('/data', (req, res) => {
  const store = getStore();
  let { page = 1, limit = 10, sort = 'id', dir = 'asc', search = '', category = '' } = req.query;
  page = parseInt(page); limit = parseInt(limit);
  let rows = [...store.products];
  if (search) rows = rows.filter(p => (p.name + p.sku).toLowerCase().includes(search.toLowerCase()));
  if (category) rows = rows.filter(p => p.categoryName === category);
  rows.sort((a, b) => {
    if (a[sort] < b[sort]) return dir === 'asc' ? -1 : 1;
    if (a[sort] > b[sort]) return dir === 'asc' ? 1 : -1;
    return 0;
  });
  const total = rows.length;
  const slice = rows.slice((page - 1) * limit, page * limit);
  res.json({
    rows: slice, total, page, limit,
    totalPages: Math.ceil(total / limit),
    categories: [...new Set(store.products.map(p => p.categoryName))].sort()
  });
});

router.put('/data/:id', (req, res) => {
  const store = getStore();
  const p = store.products.find(p => p.id == req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  Object.assign(p, req.body);
  res.json({ ok: true, product: p });
});

router.delete('/data/:id', (req, res) => {
  const store = getStore();
  const i = store.products.findIndex(p => p.id == req.params.id);
  if (i === -1) return res.status(404).json({ error: 'not found' });
  store.products.splice(i, 1);
  res.json({ ok: true });
});

module.exports = router;
