const express = require('express');
const router = express.Router();
router.get('/', (req, res) => {
  res.renderPage('modules/elements', { title: 'Buttons & Interactions', page: 'elements' });
});
module.exports = router;
