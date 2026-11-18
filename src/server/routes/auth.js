const express = require('express');
const { getStore, nextId } = require('../store/store');
const router = express.Router();

// Failed sign-ins per username, kept in the store so Reset state (or
// POST /api/reset) unlocks a locked account — the playground is shared.
function attemptsStore() {
  const store = getStore();
  if (!store.webAttempts) store.webAttempts = {};
  return store.webAttempts;
}

router.get('/login', (req, res) => {
  res.renderPage('modules/auth/login', { title: 'Sign in', page: 'auth-login', layout: false });
});

router.post('/login', (req, res) => {
  const { username, password, remember } = req.body;
  const store = getStore();
  const user = store.users.find(u => u.username === username || u.email === username);
  const failedAttempts = attemptsStore();
  failedAttempts[username] = failedAttempts[username] || 0;

  if (failedAttempts[username] >= 5) {
    return res.renderPage('modules/auth/login', {
      title: 'Sign in', page: 'auth-login', layout: false,
      error: 'Account locked after 5 failed attempts. Try again later.', username
    });
  }
  if (!user || user.password !== password) {
    failedAttempts[username]++;
    return res.renderPage('modules/auth/login', {
      title: 'Sign in', page: 'auth-login', layout: false,
      error: `Invalid credentials. Attempts left: ${5 - failedAttempts[username]}`, username
    });
  }
  if (user.status !== 'active') {
    return res.renderPage('modules/auth/login', {
      title: 'Sign in', page: 'auth-login', layout: false,
      error: `Account is ${user.status}.`, username
    });
  }
  failedAttempts[username] = 0;

  if (user.role === 'admin') {
    // Admins go through 2FA
    req.session.pending2fa = user.id;
    return res.redirect('/auth/2fa');
  }
  req.session.user = user;
  res.redirect('/');
});

router.get('/2fa', (req, res) => {
  if (!req.session.pending2fa) return res.redirect('/auth/login');
  res.renderPage('modules/auth/twofa', { title: '2FA', page: 'auth-2fa', layout: false });
});

router.post('/2fa', (req, res) => {
  const { otp } = req.body;
  if (!req.session.pending2fa) return res.redirect('/auth/login');
  if (otp !== '123456') {
    return res.renderPage('modules/auth/twofa', {
      title: '2FA', page: 'auth-2fa', layout: false,
      error: 'Invalid code. (Hint: 123456)'
    });
  }
  const store = getStore();
  req.session.user = store.users.find(u => u.id === req.session.pending2fa);
  delete req.session.pending2fa;
  res.redirect('/');
});

router.get('/signup', (req, res) => {
  res.renderPage('modules/auth/signup', { title: 'Sign up', page: 'auth-signup', layout: false });
});

router.post('/signup', (req, res) => {
  const { username, email, password, confirmPassword, fullName, agree } = req.body;
  const errors = {};
  if (!username || username.length < 3) errors.username = 'Username must be at least 3 characters';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Valid email required';
  if (!password || password.length < 8) errors.password = 'Password must be at least 8 characters';
  if (password !== confirmPassword) errors.confirmPassword = 'Passwords must match';
  if (!agree) errors.agree = 'You must accept the terms';
  const store = getStore();
  if (store.users.find(u => u.username === username)) errors.username = 'Username already taken';
  if (store.users.find(u => u.email === email)) errors.email = 'Email already registered';

  if (Object.keys(errors).length) {
    return res.renderPage('modules/auth/signup', {
      title: 'Sign up', page: 'auth-signup', layout: false, errors, body: req.body
    });
  }
  const id = nextId('users');
  const user = {
    id, username, email, password, fullName: fullName || username,
    role: 'user', status: 'active',
    avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(username)}`,
    createdAt: new Date().toISOString()
  };
  store.users.push(user);
  req.session.user = user;
  res.redirect('/?welcome=1');
});

router.get('/forgot', (req, res) => {
  res.renderPage('modules/auth/forgot', { title: 'Forgot password', page: 'auth-forgot', layout: false });
});

router.post('/forgot', (req, res) => {
  const { email } = req.body;
  const store = getStore();
  const user = store.users.find(u => u.email === email);
  let token = null;
  if (user) {
    token = Math.random().toString(36).slice(2, 12);
    user.resetToken = token;
  }
  res.renderPage('modules/auth/forgot', {
    title: 'Forgot password', page: 'auth-forgot', layout: false,
    sent: true, token, email
  });
});

function profileLocals(req, extra = {}) {
  const store = getStore();
  const u = req.session.user;
  const userOrders = store.orders.filter(o => o.userId === u.id).slice(-5).reverse();
  const totalSpent = userOrders.reduce((s, o) => s + o.total, 0);
  return Object.assign({
    title: 'Profile', page: 'auth-profile',
    userOrders,
    stats: {
      orders: store.orders.filter(o => o.userId === u.id).length,
      spent: totalSpent.toFixed(2),
      memberSince: new Date(u.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long' })
    }
  }, extra);
}

router.get('/profile', (req, res) => {
  if (!req.session.user) return res.redirect('/auth/login');
  res.renderPage('modules/auth/profile', profileLocals(req));
});

// Profile and Settings used to share an edit form. Now Settings owns it.
router.post('/profile', (req, res) => res.redirect(307, '/auth/settings'));

function settingsLocals(req, extra = {}) {
  const u = req.session.user;
  return Object.assign({
    title: 'Account settings', page: 'auth-settings',
    prefs: req.session.prefs || { emailUpdates: true, productNews: false, weeklyDigest: true, smsAlerts: false },
    twoFAEnabled: u.role === 'admin'
  }, extra);
}

router.get('/settings', (req, res) => {
  if (!req.session.user) return res.redirect('/auth/login');
  res.renderPage('modules/auth/settings', settingsLocals(req));
});

router.post('/settings', (req, res) => {
  if (!req.session.user) return res.redirect('/auth/login');
  const store = getStore();
  const user = store.users.find(u => u.id === req.session.user.id);
  const action = req.body.action || 'profile';
  let success = null, error = null;

  if (action === 'profile') {
    user.fullName = req.body.fullName || user.fullName;
    user.email = req.body.email || user.email;
    req.session.user = user;
    success = 'Profile details saved successfully.';
  } else if (action === 'password') {
    if (!req.body.currentPassword || req.body.currentPassword !== user.password) {
      error = 'Current password is incorrect.';
    } else if (!req.body.newPassword || req.body.newPassword.length < 8) {
      error = 'New password must be at least 8 characters.';
    } else if (req.body.newPassword !== req.body.confirmPassword) {
      error = 'New passwords do not match.';
    } else {
      user.password = req.body.newPassword;
      req.session.user = user;
      success = 'Password updated successfully.';
    }
  } else if (action === 'preferences') {
    req.session.prefs = {
      emailUpdates: !!req.body.emailUpdates,
      productNews:  !!req.body.productNews,
      weeklyDigest: !!req.body.weeklyDigest,
      smsAlerts:    !!req.body.smsAlerts
    };
    success = 'Notification preferences saved.';
  } else if (action === 'delete') {
    if (req.body.confirm !== 'DELETE') {
      error = 'Type DELETE to confirm account removal.';
    } else {
      // Demo-mode: just sign out, do not actually remove the seeded user
      return req.session.destroy(() => res.redirect('/?deleted=demo'));
    }
  }
  res.renderPage('modules/auth/settings', settingsLocals(req, { success, error, lastSection: action }));
});

router.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

module.exports = router;
