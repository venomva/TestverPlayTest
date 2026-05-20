const express = require('express');
const { getStore, seed } = require('../store/store');
const router = express.Router();

router.get('/state', (req, res) => {
  const s = getStore();
  res.renderPage('modules/debug', {
    title: 'State Inspector', page: 'debug',
    counts: {
      users: s.users.length,
      products: s.products.length,
      orders: s.orders.length,
      reviews: s.reviews.length,
      tasks: s.tasks.length,
      notifications: s.notifications.length,
      uploads: s.uploads.length,
      coupons: s.coupons.length,
      carts: Object.keys(s.carts).length
    },
    seedSize: s.settings.seedSize,
    seededAt: s.settings.seededAt
  });
});

router.get('/state/json', (req, res) => res.json(getStore()));

router.post('/reset', (req, res) => {
  const size = req.body.size || 'medium';
  seed(size);
  res.redirect('/debug/state');
});

module.exports = router;
