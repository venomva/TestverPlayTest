const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { getStore, nextId } = require('../store/store');
const router = express.Router();

const uploadDir = path.join(__dirname, '..', '..', '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 5 * 1024 * 1024 } // 5 MB
});

router.get('/', (req, res) => {
  res.renderPage('modules/files', { title: 'File Operations', page: 'files', uploads: getStore().uploads });
});

router.post('/upload', upload.array('files', 10), (req, res) => {
  const store = getStore();
  const result = (req.files || []).map(f => {
    const id = nextId('uploads');
    const meta = { id, originalName: f.originalname, size: f.size, mime: f.mimetype, path: '/uploads/' + path.basename(f.path), uploadedAt: new Date().toISOString() };
    store.uploads.push(meta);
    return meta;
  });
  trimUploads(store);
  res.json({ ok: true, uploaded: result });
});

// The site is shared and public: keep only the newest uploads (by count and by
// total size) so the server's disk can't fill up.
const MAX_UPLOADS = 50;
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
function trimUploads(store) {
  let total = store.uploads.reduce((n, u) => n + (u.size || 0), 0);
  while (store.uploads.length > MAX_UPLOADS || (total > MAX_UPLOAD_BYTES && store.uploads.length > 1)) {
    const old = store.uploads.shift();
    total -= old.size || 0;
    try { fs.unlinkSync(path.join(uploadDir, path.basename(old.path))); } catch {}
  }
}

router.delete('/upload/:id', (req, res) => {
  const store = getStore();
  const i = store.uploads.findIndex(u => u.id == req.params.id);
  if (i === -1) return res.status(404).json({ error: 'not found' });
  const u = store.uploads[i];
  try { fs.unlinkSync(path.join(uploadDir, path.basename(u.path))); } catch {}
  store.uploads.splice(i, 1);
  res.json({ ok: true });
});

// Pre-built downloadable files
router.get('/download/:type', (req, res) => {
  const t = req.params.type;
  if (t === 'csv') {
    res.set('Content-Disposition', 'attachment; filename="sample.csv"');
    res.set('Content-Type', 'text/csv');
    return res.send('id,name,email\n1,Alice,alice@example.com\n2,Bob,bob@example.com\n3,Charlie,charlie@example.com\n');
  }
  if (t === 'txt') {
    res.set('Content-Disposition', 'attachment; filename="sample.txt"');
    return res.send('Hello from TestverQA Playground!\nThis is a sample plain-text download.\n');
  }
  if (t === 'json') {
    res.set('Content-Disposition', 'attachment; filename="sample.json"');
    return res.json({ project: 'TestverQA', version: '1.0.0', items: [1,2,3] });
  }
  if (t === 'html') {
    res.set('Content-Disposition', 'attachment; filename="sample.html"');
    return res.send('<!doctype html><h1>Hello</h1>');
  }
  res.status(404).send('Unknown type');
});

module.exports = router;
