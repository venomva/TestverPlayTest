const express = require('express');
const router = express.Router();

router.get('/', (req, res) => res.renderPage('modules/frames/index', { title: 'iFrames & Windows', page: 'frames' }));
router.get('/inner', (req, res) => res.renderPage('modules/frames/inner', { title: 'Inner Frame', page: 'inner', layout: false }));
router.get('/inner-deep', (req, res) => res.renderPage('modules/frames/inner-deep', { title: 'Inner Deep', page: 'inner-deep', layout: false }));
router.get('/popup', (req, res) => res.renderPage('modules/frames/popup', { title: 'Popup', page: 'popup', layout: false }));

module.exports = router;
