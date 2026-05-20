const express = require('express');
const router = express.Router();
router.get('/', (req, res) => res.renderPage('modules/a11y', { title: 'Accessibility', page: 'a11y' }));
module.exports = router;
