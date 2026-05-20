const express = require('express');
const router = express.Router();

router.get('/', (req, res) => res.renderPage('modules/dynamic', { title: 'Loaders & Waits', page: 'dynamic' }));

router.get('/echo', (req, res) => {
  const delay = parseInt(req.query.delay || 0);
  setTimeout(() => res.json({ ok: true, when: new Date().toISOString() }), delay);
});

let scrollSeed = 0;
router.get('/scroll-items', (req, res) => {
  const items = [];
  for (let i = 0; i < 20; i++) {
    scrollSeed++;
    items.push({ id: scrollSeed, text: `Infinite scroll item #${scrollSeed}`, color: ['#6366f1','#10b981','#f59e0b','#ef4444','#06b6d4'][scrollSeed % 5] });
  }
  setTimeout(() => res.json(items), 600);
});

module.exports = router;
