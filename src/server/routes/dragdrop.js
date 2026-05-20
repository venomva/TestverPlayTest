const express = require('express');
const { getStore } = require('../store/store');
const router = express.Router();
router.get('/', (req, res) => res.renderPage('modules/dragdrop', { title: 'Drag & Drop', page: 'dragdrop', tasks: getStore().tasks }));
module.exports = router;
