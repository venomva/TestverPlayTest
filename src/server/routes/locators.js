const express = require('express');
const router = express.Router();
router.get('/', (req, res) => {
  // generate dynamic ids each request
  const dyn = Math.random().toString(36).slice(2, 8);
  res.renderPage('modules/locators', { title: 'Locator Challenges', page: 'locators', dyn });
});
module.exports = router;
