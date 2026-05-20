const express = require('express');
const router = express.Router();
router.get('/', (req, res) => res.renderPage('modules/shadow', { title: 'Shadow DOM', page: 'shadow' }));
module.exports = router;
