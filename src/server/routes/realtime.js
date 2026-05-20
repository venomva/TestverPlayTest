const express = require('express');
const router = express.Router();
router.get('/', (req, res) => res.renderPage('modules/realtime', { title: 'Real-time / WebSocket', page: 'realtime' }));
module.exports = router;
