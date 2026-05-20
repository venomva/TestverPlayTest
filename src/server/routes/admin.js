const express = require('express');
const { getStore } = require('../store/store');
const router = express.Router();

router.get('/', (req, res) => {
  const s = getStore();
  const stats = {
    users: s.users.length,
    products: s.products.length,
    orders: s.orders.length,
    revenue: s.orders.reduce((t, o) => t + o.total, 0).toFixed(2),
    pending: s.orders.filter(o => o.status === 'pending').length,
    delivered: s.orders.filter(o => o.status === 'delivered').length
  };
  const ordersByStatus = ['pending','processing','shipped','delivered','cancelled'].map(st => ({ st, count: s.orders.filter(o=>o.status===st).length }));
  const recentOrders = s.orders.slice(-7).reverse();
  res.renderPage('modules/admin', { title: 'Admin Dashboard', page: 'admin', stats, ordersByStatus, recentOrders, notifications: s.notifications });
});

module.exports = router;
