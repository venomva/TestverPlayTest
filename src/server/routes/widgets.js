const express = require('express');
const router = express.Router();
router.get('/', (req, res) => {
  res.renderPage('modules/widgets', { title: 'Tabs & Accordions', page: 'widgets' });
});
router.get('/lazy/:tab', (req, res) => {
  setTimeout(() => res.json({ tab: req.params.tab, content: `Lazy-loaded content for tab "${req.params.tab}" at ${new Date().toISOString()}` }), 600);
});
module.exports = router;
