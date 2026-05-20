/**
 * Helper that renders a page inside the standard layout.
 * Usage:
 *   res.renderPage('modules/home', { title: 'Home', page: 'home' })
 *   res.renderPage('modules/auth/login', { title: 'Sign in', layout: false })
 */
const path = require('path');
const ejs = require('ejs');

module.exports = function (req, res, next) {
  res.renderPage = function (view, locals = {}) {
    const opts = Object.assign(
      {
        title: 'TestverQA',
        page: 'home',
        currentUser: req.session.user || null,
        req,
        layout: true
      },
      locals
    );
    const viewPath = path.join(req.app.get('views'), view + '.ejs');
    ejs.renderFile(viewPath, opts, (err, body) => {
      if (err) return next(err);
      if (opts.layout === false) {
        // render standalone (still with head)
        ejs.renderFile(
          path.join(req.app.get('views'), 'standalone.ejs'),
          Object.assign({}, opts, { body }),
          (err2, html) => {
            if (err2) return next(err2);
            res.send(html);
          }
        );
      } else {
        res.render('layout', Object.assign({}, opts, { body }));
      }
    });
  };
  next();
};
