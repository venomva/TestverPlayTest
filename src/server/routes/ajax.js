const express = require('express');
const router = express.Router();

router.get('/', (req, res) => res.renderPage('modules/ajax', { title: 'AJAX & API', page: 'ajax' }));

router.get('/get', (req, res) => res.json({ method: 'GET', when: new Date().toISOString(), random: Math.floor(Math.random()*1000) }));
router.post('/post', (req, res) => res.json({ method: 'POST', received: req.body }));
router.put('/put', (req, res) => res.json({ method: 'PUT', received: req.body }));
router.delete('/delete', (req, res) => res.json({ method: 'DELETE', when: new Date().toISOString() }));

router.get('/slow', (req, res) => {
  setTimeout(() => res.json({ ok: true, after: '4 seconds' }), 4000);
});

router.get('/fail/:code', (req, res) => {
  const code = parseInt(req.params.code) || 500;
  res.status(code).json({ error: `Forced HTTP ${code}` });
});

router.get('/sse', (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  let i = 0;
  const t = setInterval(() => {
    i++;
    res.write(`data: ${JSON.stringify({ tick: i, time: new Date().toISOString() })}\n\n`);
    if (i >= 20) { clearInterval(t); res.end(); }
  }, 1000);
  req.on('close', () => clearInterval(t));
});

module.exports = router;
