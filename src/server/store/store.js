/**
 * In-memory store for the entire app.
 * Seeded with Faker on boot, can be reset via POST /api/reset.
 */
const { faker } = require('@faker-js/faker');

let store = {};

function seed(size = 'medium') {
  faker.seed(12345); // deterministic by default

  const counts = {
    small:  { users: 10,  products: 50,   orders: 30,   reviews: 100,  tasks: 10,  notifications: 5 },
    medium: { users: 50,  products: 500,  orders: 200,  reviews: 1000, tasks: 25,  notifications: 15 },
    large:  { users: 200, products: 5000, orders: 2000, reviews: 8000, tasks: 60,  notifications: 40 }
  }[size] || { users: 50, products: 500, orders: 200, reviews: 1000, tasks: 25, notifications: 15 };

  // Users
  const users = [];
  // Hard-coded admin and test users for predictable automation
  users.push({
    id: 1,
    username: 'admin',
    email: 'admin@testverqa.io',
    password: 'admin123',
    role: 'admin',
    status: 'active',
    avatar: faker.image.avatarGitHub(),
    fullName: 'Admin User',
    createdAt: new Date('2024-01-01').toISOString()
  });
  users.push({
    id: 2,
    username: 'tester',
    email: 'tester@testverqa.io',
    password: 'test123',
    role: 'user',
    status: 'active',
    avatar: faker.image.avatarGitHub(),
    fullName: 'Test User',
    createdAt: new Date('2024-01-02').toISOString()
  });
  users.push({
    id: 3,
    username: 'manager',
    email: 'manager@testverqa.io',
    password: 'manager123',
    role: 'manager',
    status: 'active',
    avatar: faker.image.avatarGitHub(),
    fullName: 'Manager User',
    createdAt: new Date('2024-01-03').toISOString()
  });
  for (let i = 4; i <= counts.users; i++) {
    users.push({
      id: i,
      username: faker.internet.userName().toLowerCase(),
      email: faker.internet.email().toLowerCase(),
      password: 'password123',
      role: faker.helpers.arrayElement(['user', 'user', 'user', 'manager']),
      status: faker.helpers.arrayElement(['active', 'active', 'active', 'inactive', 'pending']),
      avatar: faker.image.avatarGitHub(),
      fullName: faker.person.fullName(),
      createdAt: faker.date.past().toISOString()
    });
  }

  // Categories
  const categories = [
    { id: 1, name: 'Electronics', parentId: null, icon: 'laptop' },
    { id: 2, name: 'Clothing', parentId: null, icon: 'shirt' },
    { id: 3, name: 'Books', parentId: null, icon: 'book' },
    { id: 4, name: 'Home & Garden', parentId: null, icon: 'home' },
    { id: 5, name: 'Sports', parentId: null, icon: 'activity' },
    { id: 6, name: 'Toys', parentId: null, icon: 'gift' },
    { id: 7, name: 'Beauty', parentId: null, icon: 'heart' },
    { id: 8, name: 'Automotive', parentId: null, icon: 'truck' }
  ];

  // Products
  const products = [];
  for (let i = 1; i <= counts.products; i++) {
    const category = faker.helpers.arrayElement(categories);
    products.push({
      id: i,
      name: faker.commerce.productName(),
      sku: `SKU-${String(i).padStart(5, '0')}`,
      price: parseFloat(faker.commerce.price({ min: 5, max: 2000 })),
      categoryId: category.id,
      categoryName: category.name,
      stock: faker.number.int({ min: 0, max: 200 }),
      description: faker.commerce.productDescription(),
      rating: parseFloat((Math.random() * 4 + 1).toFixed(1)),
      image: `https://picsum.photos/seed/product${i}/400/300`,
      createdAt: faker.date.past().toISOString(),
      featured: i <= 8
    });
  }

  // Orders
  const orders = [];
  for (let i = 1; i <= counts.orders; i++) {
    const user = faker.helpers.arrayElement(users);
    const items = [];
    const itemCount = faker.number.int({ min: 1, max: 5 });
    let total = 0;
    for (let j = 0; j < itemCount; j++) {
      const p = faker.helpers.arrayElement(products);
      const qty = faker.number.int({ min: 1, max: 3 });
      items.push({ productId: p.id, productName: p.name, quantity: qty, price: p.price });
      total += p.price * qty;
    }
    orders.push({
      id: i,
      orderNumber: `ORD-${String(i).padStart(6, '0')}`,
      userId: user.id,
      userName: user.fullName,
      status: faker.helpers.arrayElement(['pending', 'processing', 'shipped', 'delivered', 'cancelled']),
      total: parseFloat(total.toFixed(2)),
      items,
      createdAt: faker.date.past().toISOString()
    });
  }

  // Reviews
  const reviews = [];
  for (let i = 1; i <= counts.reviews; i++) {
    reviews.push({
      id: i,
      productId: faker.helpers.arrayElement(products).id,
      userId: faker.helpers.arrayElement(users).id,
      userName: faker.person.fullName(),
      rating: faker.number.int({ min: 1, max: 5 }),
      comment: faker.lorem.sentences({ min: 1, max: 3 }),
      createdAt: faker.date.past().toISOString()
    });
  }

  // Kanban tasks
  const tasks = [];
  for (let i = 1; i <= counts.tasks; i++) {
    tasks.push({
      id: i,
      title: faker.hacker.phrase().slice(0, 60),
      description: faker.lorem.sentence(),
      status: faker.helpers.arrayElement(['todo', 'in-progress', 'review', 'done']),
      priority: faker.helpers.arrayElement(['low', 'medium', 'high', 'critical']),
      assignee: faker.helpers.arrayElement(users).fullName,
      sortOrder: i
    });
  }

  // Notifications
  const notifications = [];
  for (let i = 1; i <= counts.notifications; i++) {
    notifications.push({
      id: i,
      type: faker.helpers.arrayElement(['info', 'success', 'warning', 'error']),
      title: faker.lorem.words({ min: 2, max: 5 }),
      message: faker.lorem.sentence(),
      read: faker.datatype.boolean(),
      createdAt: faker.date.recent().toISOString()
    });
  }

  store = {
    users,
    categories,
    products,
    orders,
    reviews,
    tasks,
    notifications,
    sessions: {},
    carts: {},
    addresses: [],
    coupons: [
      { code: 'SAVE10', discountPct: 10, expiresAt: '2030-01-01', usageLimit: 100, used: 0 },
      { code: 'WELCOME20', discountPct: 20, expiresAt: '2030-01-01', usageLimit: 50, used: 0 },
      { code: 'EXPIRED', discountPct: 50, expiresAt: '2020-01-01', usageLimit: 100, used: 0 },
      { code: 'MAXEDOUT', discountPct: 30, expiresAt: '2030-01-01', usageLimit: 1, used: 1 }
    ],
    chatMessages: [],
    uploads: [],
    auditLog: [],
    nextIds: {
      users: counts.users + 1,
      products: counts.products + 1,
      orders: counts.orders + 1,
      reviews: counts.reviews + 1,
      tasks: counts.tasks + 1,
      notifications: counts.notifications + 1,
      uploads: 1,
      addresses: 1
    },
    settings: {
      seedSize: size,
      seededAt: new Date().toISOString()
    }
  };

  return store;
}

function getStore() { return store; }
function setStore(s) { store = s; }
function nextId(table) {
  store.nextIds[table] = (store.nextIds[table] || 1) + 1;
  return store.nextIds[table] - 1;
}

// initial seed
seed('medium');

module.exports = { seed, getStore, setStore, nextId };
