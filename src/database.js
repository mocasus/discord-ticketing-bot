const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '..', '..', 'data', 'bot.sqlite'));

db.pragma('journal_mode = WAL');

// --- Schema ---

db.exec(`
  CREATE TABLE IF NOT EXISTS stores (
    guild_id      TEXT PRIMARY KEY,
    name          TEXT NOT NULL DEFAULT 'My Store',
    bank_name     TEXT,
    bank_account  TEXT,
    bank_holder   TEXT,
    qris_image    TEXT,
    currency      TEXT NOT NULL DEFAULT 'IDR',
    admin_role    TEXT,
    log_channel   TEXT,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id      TEXT NOT NULL,
    name          TEXT NOT NULL,
    description   TEXT NOT NULL DEFAULT '',
    price         INTEGER NOT NULL,
    stock         INTEGER NOT NULL DEFAULT -1,
    category      TEXT NOT NULL DEFAULT 'General',
    image_url     TEXT,
    is_active     INTEGER NOT NULL DEFAULT 1,
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (guild_id) REFERENCES stores(guild_id)
  );

  CREATE TABLE IF NOT EXISTS orders (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id      TEXT NOT NULL,
    order_code    TEXT NOT NULL UNIQUE,
    buyer_id      TEXT NOT NULL,
    buyer_name    TEXT NOT NULL,
    product_id    INTEGER NOT NULL,
    product_name  TEXT NOT NULL,
    price         INTEGER NOT NULL,
    status        TEXT NOT NULL DEFAULT 'pending',
    thread_id    TEXT,
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    closed_at     TEXT,
    FOREIGN KEY (guild_id) REFERENCES stores(guild_id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS tickets (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id      TEXT NOT NULL,
    thread_id     TEXT NOT NULL UNIQUE,
    order_id      INTEGER NOT NULL,
    buyer_id      TEXT NOT NULL,
    seller_id     TEXT NOT NULL,
    status        TEXT NOT NULL DEFAULT 'open',
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    closed_at     TEXT,
    FOREIGN KEY (order_id) REFERENCES orders(id)
  );
`);

// --- Store ---

const storeQueries = {
  get: db.prepare('SELECT * FROM stores WHERE guild_id = ?'),
  upsert: db.prepare(`
    INSERT INTO stores (guild_id, name, bank_name, bank_account, bank_holder, qris_image, currency, admin_role, log_channel)
    VALUES (@guild_id, @name, @bank_name, @bank_account, @bank_holder, @qris_image, @currency, @admin_role, @log_channel)
    ON CONFLICT(guild_id) DO UPDATE SET
      name = @name, bank_name = @bank_name, bank_account = @bank_account,
      bank_holder = @bank_holder, qris_image = @qris_image, currency = @currency,
      admin_role = @admin_role, log_channel = @log_channel
  `),
};

// --- Product ---

const productQueries = {
  add: db.prepare(`
    INSERT INTO products (guild_id, name, description, price, stock, category, image_url)
    VALUES (@guild_id, @name, @description, @price, @stock, @category, @image_url)
  `),
  getByGuild: db.prepare('SELECT * FROM products WHERE guild_id = ? AND is_active = 1 ORDER BY category, price'),
  getById: db.prepare('SELECT * FROM products WHERE id = ?'),
  decrementStock: db.prepare('UPDATE products SET stock = stock - 1 WHERE id = ? AND stock > 0'),
  setActive: db.prepare('UPDATE products SET is_active = ? WHERE id = ?'),
  delete: db.prepare('DELETE FROM products WHERE id = ?'),
};

// --- Order ---

const orderQueries = {
  create: db.prepare(`
    INSERT INTO orders (guild_id, order_code, buyer_id, buyer_name, product_id, product_name, price, thread_id)
    VALUES (@guild_id, @order_code, @buyer_id, @buyer_name, @product_id, @product_name, @price, @thread_id)
  `),
  getById: db.prepare('SELECT * FROM orders WHERE id = ?'),
  getByCode: db.prepare('SELECT * FROM orders WHERE order_code = ?'),
  getByThread: db.prepare('SELECT * FROM orders WHERE thread_id = ?'),
  getByGuild: db.prepare('SELECT * FROM orders WHERE guild_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?'),
  countPending: db.prepare('SELECT COUNT(*) as count FROM orders WHERE guild_id = ? AND status = ?'),
  updateStatus: db.prepare('UPDATE orders SET status = ?, closed_at = datetime(\'now\') WHERE id = ?'),
  getPending: db.prepare('SELECT * FROM orders WHERE guild_id = ? AND status = ? ORDER BY created_at DESC'),
};

// --- Ticket ---

const ticketQueries = {
  create: db.prepare(`
    INSERT INTO tickets (guild_id, thread_id, order_id, buyer_id, seller_id)
    VALUES (@guild_id, @thread_id, @order_id, @buyer_id, @seller_id)
  `),
  getByThread: db.prepare('SELECT * FROM tickets WHERE thread_id = ?'),
  updateStatus: db.prepare('UPDATE tickets SET status = ?, closed_at = datetime(\'now\') WHERE thread_id = ?'),
};

module.exports = { db, storeQueries, productQueries, orderQueries, ticketQueries };
