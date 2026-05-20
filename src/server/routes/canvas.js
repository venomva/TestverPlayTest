const express = require('express');
const router = express.Router();
router.get('/', (req, res) => res.renderPage('modules/canvas', { title: 'Canvas & SVG', page: 'canvas' }));
module.exports = router;
