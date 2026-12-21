import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { products, ramOptions, hddOptions } from '../src/data/products.js';
import { componentItems, peripheralItems, crypto as payments } from '../src/data/parts.js';
import { configCategories } from '../src/data/configurator.js';

const FILE = new URL('./db.json', import.meta.url);
const db = fs.existsSync(FILE)
  ? JSON.parse(fs.readFileSync(FILE, 'utf8'))
  : { users: [], tokens: {}, accounts: {} };
const save = () => fs.writeFileSync(FILE, JSON.stringify(db, null, 2));
// користувачам, створеним до появи createdAt, ставимо дату першого запуску
let migrated = false;
db.users.forEach((u) => {
  if (!u.createdAt) {
    u.createdAt = new Date().toISOString();
    migrated = true;
  }
});
if (migrated) save();
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const err = (res, code, message) => res.status(code).json({ message });
const pub = ({ id, name, email, createdAt }) => ({ id, name, email, createdAt });
const account = (uid) =>
  (db.accounts[uid] ??= { orders: [], favorites: [], delivery: { carrier: 'Нова пошта' } });

// ціна товару береться на сервері
const prices = new Map(
  [...componentItems, ...peripheralItems, ...configCategories.flatMap((c) => c.options)].map(
    (i) => [i.id, i.price],
  ),
);
function priceOf(id) {
  if (prices.has(id)) return prices.get(id);
  const m = /^(.+)-r(\d+)-h(\d+)$/.exec(id);
  const p = m && products.find((x) => x.id === m[1]);
  if (p && ramOptions[m[2]] && hddOptions[m[3]]) {
    return p.price + ramOptions[m[2]].price + hddOptions[m[3]].price;
  }
  return null;
}

// middleware: дістає користувача за токеном
function auth(req, res, next) {
  req.token = (req.headers.authorization ?? '').replace('Bearer ', '');
  req.user = db.users.find((u) => u.id === db.tokens[req.token]);
  req.user ? next() : err(res, 401, 'Потрібна авторизація');
}

const app = express();
app.use(cors(), express.json());

// каталог
app.get('/api/products', (req, res) => res.json(products));
app.get('/api/products/:id', (req, res) => {
  const p = products.find((x) => x.id === req.params.id);
  p
    ? res.json({ ...p, options: { ram: ramOptions, hdd: hddOptions } })
    : err(res, 404, 'Не знайдено');
});
app.get('/api/components', (req, res) => res.json(componentItems));
app.get('/api/peripherals', (req, res) => res.json(peripheralItems));
app.get('/api/payment-methods', (req, res) => res.json(payments));

// авторизація
function login(res, user, code = 200) {
  const token = crypto.randomUUID();
  db.tokens[token] = user.id;
  save();
  res.status(code).json({ user: pub(user), token });
}
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || (password ?? '').length < 8)
    return err(res, 422, 'Перевірте дані (пароль від 8 символів)');
  if (db.users.some((u) => u.email === email))
    return err(res, 409, 'Акаунт з таким email уже існує');
  const user = {
    id: crypto.randomUUID(),
    name,
    email,
    hash: sha(password),
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  login(res, user, 201);
});
app.post('/api/auth/login', (req, res) => {
  const user = db.users.find((u) => u.email === req.body.email);
  user && user.hash === sha(req.body.password ?? '')
    ? login(res, user)
    : err(res, 401, 'Невірний email або пароль');
});
app.get('/api/auth/me', auth, (req, res) => res.json({ user: pub(req.user) }));
app.post('/api/auth/logout', auth, (req, res) => {
  delete db.tokens[req.token];
  save();
  res.json({ ok: true });
});

// кабінет
app.get('/api/account', auth, (req, res) => res.json(account(req.user.id)));
app.put('/api/account/delivery', auth, (req, res) => {
  const { name, phone, city, address } = req.body;
  if (!name || !phone || !city || !address) return err(res, 422, 'Заповніть усі поля доставки');
  account(req.user.id).delivery = req.body;
  save();
  res.json(req.body);
});
app.post('/api/account/favorites', auth, (req, res) => {
  const a = account(req.user.id);
  const price = priceOf(req.body.id) ?? products.find((p) => p.id === req.body.id)?.price;
  if (price == null) return err(res, 422, 'Невідомий товар');
  if (!a.favorites.some((f) => f.id === req.body.id)) a.favorites.unshift({ ...req.body, price });
  save();
  res.json(a.favorites);
});
app.delete('/api/account/favorites/:id', auth, (req, res) => {
  const a = account(req.user.id);
  a.favorites = a.favorites.filter((f) => f.id !== req.params.id);
  save();
  res.json(a.favorites);
});

// замовлення
app.get('/api/orders', auth, (req, res) => res.json(account(req.user.id).orders));
app.post('/api/orders', auth, (req, res) => {
  const a = account(req.user.id);
  const raw = req.body.items;
  if (!Array.isArray(raw) || !raw.length) return err(res, 422, 'Кошик порожній');
  if (!a.delivery.city) return err(res, 422, 'Спершу вкажіть дані доставки');
  const items = raw.map((i) => ({ ...i, price: priceOf(i.id), qty: Number(i.qty) }));
  if (items.some((i) => i.price === null || !(i.qty >= 1)))
    return err(res, 422, 'Некоректний товар');
  const order = {
    id: 'MG-' + String(Date.now()).slice(-6),
    createdAt: new Date().toISOString(),
    status: 'Очікує підтвердження оплати',
    items,
    total: items.reduce((n, i) => n + i.price * i.qty, 0),
    delivery: a.delivery,
  };
  a.orders.unshift(order);
  save();
  res.status(201).json(order);
});

const PORT = process.env.PORT ?? 3001;
app.listen(PORT, () => console.log(`API: http://localhost:${PORT}/api`));
