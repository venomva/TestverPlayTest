/**
 * General-purpose JSON API exposing the in-memory store.
 * Useful for direct API tests with Postman, RestAssured, supertest, etc.
 */
const express = require('express');
const { getStore, seed } = require('../store/store');
const router = express.Router();

router.post('/reset', (req, res) => {
  const size = (req.body && req.body.size) || (req.query && req.query.size) || 'medium';
  seed(size);
  res.json({ ok: true, message: 'State reset', size });
});

router.get('/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

router.get('/users', (req, res) => res.json(getStore().users.map(u => ({ id: u.id, username: u.username, email: u.email, role: u.role, status: u.status }))));
router.get('/users/:id', (req, res) => {
  const u = getStore().users.find(u => u.id == req.params.id);
  if (!u) return res.status(404).json({ error: 'not found' });
  res.json(u);
});

router.get('/products', (req, res) => res.json(getStore().products.slice(0, 50)));
router.get('/products/:id', (req, res) => {
  const p = getStore().products.find(p => p.id == req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  res.json(p);
});

router.get('/orders', (req, res) => res.json(getStore().orders.slice(0, 50)));
router.get('/categories', (req, res) => res.json(getStore().categories));
router.get('/notifications', (req, res) => res.json(getStore().notifications));

module.exports = router;
