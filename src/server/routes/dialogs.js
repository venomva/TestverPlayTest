const express = require('express');
const router = express.Router();
router.get('/', (req, res) => res.renderPage('modules/dialogs', { title: 'Modals & Dialogs', page: 'dialogs' }));
module.exports = router;
