const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');

const { getStore, seed } = require('./store/store');

const app = express();
// Hosted behind Google's load balancer: trust its X-Forwarded-* headers so
// req.ip / req.protocol are the visitor's. Harmless when run locally.
app.set('trust proxy', true);
app.disable('x-powered-by');
const server = http.createServer(app);
const io = new Server(server);

// Views
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
const sessionStore = new session.MemoryStore();
app.use(session({
  store: sessionStore,
  secret: process.env.SESSION_SECRET || 'testverqa-playground-secret',
  resave: false,
  saveUninitialized: true,
  cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));

// Static
app.use('/static', express.static(path.join(__dirname, '..', 'public')));
// TestverQA Mobile, the practice Android app that shops in this same store.
app.use('/downloads', express.static(path.join(__dirname, '..', '..', 'downloads'), {
  index: false,
  setHeaders: (res, file) => {
    if (file.endsWith('.apk')) res.set('Content-Type', 'application/vnd.android.package-archive');
    res.set('Content-Disposition', 'attachment');
    res.set('Cache-Control', 'public, max-age=3600');
  },
}));
// Uploaded files are visitor content: always download them, never render them
// as a page on this site.
app.use('/uploads', express.static(path.join(__dirname, '..', '..', 'uploads'), {
  setHeaders: (res) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Content-Disposition', 'attachment');
    res.set('Content-Security-Policy', "default-src 'none'; sandbox");
  },
}));

// Make user + store available to all views
app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.req = req;
  next();
});
app.use(require('./renderHelper'));

// Routes
app.use('/', require('./routes/home'));
app.use('/auth', require('./routes/auth'));
app.use('/forms', require('./routes/forms'));
app.use('/elements', require('./routes/elements'));
app.use('/tables', require('./routes/tables'));
app.use('/widgets', require('./routes/widgets'));
app.use('/dynamic', require('./routes/dynamic'));
app.use('/ajax', require('./routes/ajax'));
app.use('/realtime', require('./routes/realtime'));
app.use('/files', require('./routes/files'));
app.use('/dialogs', require('./routes/dialogs'));
app.use('/frames', require('./routes/frames'));
app.use('/dragdrop', require('./routes/dragdrop'));
app.use('/shadow', require('./routes/shadow'));
app.use('/canvas', require('./routes/canvas'));
app.use('/shop', require('./routes/shop'));
app.use('/admin', require('./routes/admin'));
app.use('/locators', require('./routes/locators'));
app.use('/edge', require('./routes/edge'));
app.use('/i18n', require('./routes/i18n'));
app.use('/a11y', require('./routes/a11y'));
app.use('/api/mobile', require('./routes/mobile'));
app.use('/api', require('./routes/api'));
app.use('/api-docs', require('./routes/apidocs'));
app.use('/debug', require('./routes/debug'));

// 404
app.use((req, res) => {
  res.status(404).render('404', { title: 'Page Not Found' });
});

// Sockets
require('./sockets/index')(io);

// The built-in session store only drops an expired session when it is read
// again; sweep it so a public site doesn't keep every visitor's session.
setInterval(() => sessionStore.all(() => {}), 10 * 60 * 1000).unref();

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`\n🚀 TestverQA Playground running at: http://localhost:${PORT}`);
  console.log(`📦 In-memory store seeded (size: ${getStore().settings.seedSize})`);
  console.log(`👤 Test users: admin/admin123 · tester/test123 · manager/manager123\n`);
});
