const express = require('express');
const router = express.Router();
router.get('/', (req, res) => res.renderPage('modules/edge', { title: 'Edge Cases', page: 'edge' }));
module.exports = router;
