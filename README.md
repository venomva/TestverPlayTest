# TestverQA Playground

A comprehensive Node.js + Express web application for exercising **any test automation tool** (Selenium, Playwright, Cypress, WebdriverIO, Puppeteer, TestCafe, etc.). **No database required** — all state lives in memory and seeds on boot.

## ✨ Highlights
- **21 modules** covering 200+ scenarios — from simple clicks to multi-step e-commerce checkout
- **Elegant, professional UI** with gradient hero cards, glassmorphism header, dark mode
- Stable **`data-testid`** attributes on every interactive element
- **In-memory store** with Faker-seeded data — no Postgres, no Docker, just `npm install && npm start`
- **Reset state** with one click (header ↻ button or `POST /api/reset`)
- Real-time module powered by **Socket.IO**

## 🚀 Quick start

```bash
npm install
npm start
```

App opens at **http://localhost:3000**.

For dev mode with auto-reload:

```bash
npm run dev
```

## 👤 Test users

| Username | Password    | Role    | Notes                  |
|----------|-------------|---------|------------------------|
| admin    | admin123    | admin   | Goes through 2FA (OTP: `123456`) |
| tester   | test123     | user    | Regular user           |
| manager  | manager123  | manager | Manager privileges     |

## 🧪 Modules

| # | URL              | Module                  | Difficulty     |
|---|------------------|-------------------------|----------------|
| 1 | `/`              | Home & module browser   | Simple         |
| 2 | `/auth/login`    | Authentication & 2FA    | Medium         |
| 3 | `/forms`         | Form elements playground | Medium        |
| 4 | `/elements`      | Buttons & interactions  | Simple         |
| 5 | `/tables`        | Tables & data grids     | Complex        |
| 6 | `/widgets`       | Tabs, accordions, mega menu | Simple    |
| 7 | `/dynamic`       | Loaders, waits, infinite scroll | Medium |
| 8 | `/ajax`          | AJAX, slow API, errors, SSE | Medium     |
| 9 | `/realtime`      | WebSocket — chat, counter, ticker | Complex |
| 10 | `/files`        | Upload (single, multi, drag-drop), downloads | Medium |
| 11 | `/dialogs`      | Modals, toasts, alerts, banners | Medium |
| 12 | `/frames`       | iFrames (nested), popups, new tabs | Medium |
| 13 | `/dragdrop`     | Sortable, kanban, splitter | Complex   |
| 14 | `/shadow`       | Shadow DOM (open/closed/nested) | Complex |
| 15 | `/canvas`       | Canvas, signature pad, SVG | Medium    |
| 16 | `/shop`         | Full e-commerce flow    | Complex        |
| 17 | `/admin`        | Admin dashboard with charts | Complex   |
| 18 | `/locators`     | Locator challenges (dynamic, dup IDs) | Medium |
| 19 | `/edge`         | Edge cases (stale element, etc.) | Complex |
| 20 | `/i18n`         | Languages & RTL         | Medium         |
| 21 | `/a11y`         | Accessibility patterns  | Medium         |
| —  | `/debug/state`  | State inspector & reset | Simple         |

## 🔌 API endpoints (for direct API tests)

- `GET /api/health` — health check
- `POST /api/reset` — reset & reseed state (`{ size: small|medium|large }`)
- `GET /api/users[/:id]`
- `GET /api/products[/:id]`
- `GET /api/orders`
- `GET /api/categories`
- `GET /api/notifications`
- E-commerce: `/shop/cart/add`, `/shop/cart/update`, `/shop/cart/remove`, `/shop/cart/coupon`
- AJAX module: `/ajax/get`, `/ajax/post`, `/ajax/slow`, `/ajax/fail/:code`, `/ajax/sse`
- Tables module: `/tables/data` (server-side paging/sorting/filtering)
- Files module: `POST /files/upload`, `GET /files/download/:type`

## 📱 Mobile app (TestverQA Mobile)

The Android practice app in `E:\TestverQAMobile` shops in this same store — same
accounts, products, coupons and orders — through a JSON API under `/api/mobile`
(`routes/mobile.js`): `login` (+ `login/2fa` for admin), `logout`, `me`,
`categories`, `products[/:id]`, `cart` + `cart/add|update|remove|coupon|shipping`,
`checkout`, `orders[/:number]`. Sign in returns a token; send it as
`Authorization: Bearer <token>`. Orders placed in the app open on the web at
`/shop/order/<ORD-…>`, and `POST /api/reset` signs every app user out. From the
Android emulator the site is `http://10.0.2.2:<port>`. See that project's README.

## ⌨️ Conventions for automation

- Every interactive element has `data-testid="..."`
- Every page has `<h1 data-testid="page-title">`
- `<body data-page="...">` identifies the route
- Loading states use `data-loading="true"` (where applicable)
- All API endpoints return JSON

## 🎨 Look & feel

- Modern Inter + Plus Jakarta Sans typography
- Gradient brand color (`#6366f1` → `#ec4899`)
- Light + dark theme (toggle via header ☀️/🌙 button — saved to `localStorage`)
- Bootstrap-free (custom CSS for full control of the test surface)

## 🔄 Reset state

Three ways to reset:

1. Click the ↻ icon in the header
2. `POST /api/reset` with optional body `{ "size": "small" | "medium" | "large" }`
3. Visit `/debug/state` and click **Reset & reseed**

State is reseeded with deterministic Faker output (seed `12345`) — same data every time unless you change the size.

## 📁 Project structure

```
src/
├── server/
│   ├── index.js             # Express app + Socket.IO bootstrap
│   ├── renderHelper.js      # Layout-aware render() helper
│   ├── store/store.js       # In-memory store + seed
│   ├── routes/              # 22 route modules
│   └── sockets/index.js     # WebSocket handlers (chat, counter, ticker)
├── views/
│   ├── layout.ejs           # Main layout (sidebar + header)
│   ├── standalone.ejs       # Bare layout (used by auth pages)
│   ├── partials/            # head, header, sidebar, footer
│   └── modules/             # One folder per module
└── public/
    ├── css/theme.css        # The full design system
    ├── js/app.js            # Theme toggle, modal, toast, tabs
    └── img/, downloads/
```

## 📝 License

MIT — use freely. See [LICENSE](LICENSE). Made by Venomva, the company behind Testver.
