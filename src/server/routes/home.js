const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.renderPage('modules/home', { title: 'Home', page: 'home' });
});

module.exports = router;
