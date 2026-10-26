const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const { execFile } = require('child_process');
const { promisify } = require('util');

const run = promisify(execFile);
const DB_PREFIX = process.env.DB_PREFIX || 'inprinto_';

// cPanel (shared hosting) ma navo DB banavva mate UAPI vaparo
async function cpanelCreateDb(dbName) {
  const uapi = process.env.UAPI_PATH || 'uapi';
  const call = async (args) => {
    const res = await run(uapi, ['--output=json', 'Mysql', ...args]);
    const stdout = typeof res === 'string' ? res : (res && res.stdout);
    if (!stdout) throw new Error('uapi returned no output');
    const out = JSON.parse(String(stdout));
    const r = out.result || out;
    if (r.status !== 1) {
      throw new Error((r.errors || []).join('; ') || 'cPanel API error');
    }
  };
  await call(['create_database', `name=${dbName}`]);
  await call([
    'set_privileges_on_database',
    `user=${process.env.DB_USER}`,
    `database=${dbName}`,
    'privileges=ALL PRIVILEGES'
  ]);
}

const TENANT_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS categories (
    id INT(11) NOT NULL AUTO_INCREMENT,
    name VARCHAR(60) NOT NULL,
    PRIMARY KEY (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`,

  `CREATE TABLE IF NOT EXISTS tables_master (
    id INT(11) NOT NULL AUTO_INCREMENT,
    table_no VARCHAR(10) NOT NULL,
    status VARCHAR(20) DEFAULT 'free',
    PRIMARY KEY (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`,

  `CREATE TABLE IF NOT EXISTS restaurant_tables (
    id INT(11) NOT NULL AUTO_INCREMENT,
    table_no VARCHAR(20) NOT NULL,
    status ENUM('Free','Occupied') DEFAULT 'Free',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY table_no (table_no)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`,

  `CREATE TABLE IF NOT EXISTS users (
    id INT(11) NOT NULL AUTO_INCREMENT,
    username VARCHAR(60) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'cashier',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    email VARCHAR(100) DEFAULT NULL,
    reset_otp VARCHAR(6) DEFAULT NULL,
    reset_otp_expiry DATETIME DEFAULT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY username (username)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`,

  `CREATE TABLE IF NOT EXISTS products (
    id INT(11) NOT NULL AUTO_INCREMENT,
    category_id INT(11) DEFAULT NULL,
    name VARCHAR(120) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    gst_percent DECIMAL(5,2) DEFAULT 0.00,
    image VARCHAR(10) DEFAULT NULL,
    is_available TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_favorite TINYINT(1) DEFAULT 0,
    stock_qty INT DEFAULT 0,
    low_stock_threshold INT DEFAULT 5,
    PRIMARY KEY (id),
    KEY category_id (category_id),
    CONSTRAINT products_ibfk_1 FOREIGN KEY (category_id) REFERENCES categories (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`,

  `CREATE TABLE IF NOT EXISTS orders (
    id INT(11) NOT NULL AUTO_INCREMENT,
    order_no VARCHAR(20) NOT NULL,
    order_type VARCHAR(20) DEFAULT 'Dine-in',
    table_id INT(11) DEFAULT NULL,
    room_no VARCHAR(10) DEFAULT NULL,
    cashier_id INT(11) DEFAULT NULL,
    customer_name VARCHAR(100) DEFAULT NULL,
    customer_phone VARCHAR(20) DEFAULT NULL,
    subtotal DECIMAL(10,2) DEFAULT 0.00,
    discount DECIMAL(10,2) DEFAULT 0.00,
    tax DECIMAL(10,2) DEFAULT 0.00,
    total DECIMAL(10,2) DEFAULT 0.00,
    status VARCHAR(20) DEFAULT 'Paid',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY table_id (table_id),
    KEY cashier_id (cashier_id),
    CONSTRAINT orders_ibfk_1 FOREIGN KEY (table_id) REFERENCES tables_master (id),
    CONSTRAINT orders_ibfk_2 FOREIGN KEY (cashier_id) REFERENCES users (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`,

  `CREATE TABLE IF NOT EXISTS order_items (
    id INT(11) NOT NULL AUTO_INCREMENT,
    order_id INT(11) DEFAULT NULL,
    product_id INT(11) DEFAULT NULL,
    product_name VARCHAR(120) DEFAULT NULL,
    price DECIMAL(10,2) DEFAULT NULL,
    gst_percent DECIMAL(5,2) DEFAULT NULL,
    qty INT(11) DEFAULT NULL,
    note TEXT DEFAULT NULL,
    PRIMARY KEY (id),
    KEY order_id (order_id),
    KEY product_id (product_id),
    CONSTRAINT order_items_ibfk_1 FOREIGN KEY (order_id) REFERENCES orders (id),
    CONSTRAINT order_items_ibfk_2 FOREIGN KEY (product_id) REFERENCES products (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`,

  `CREATE TABLE IF NOT EXISTS payments (
    id INT(11) NOT NULL AUTO_INCREMENT,
    order_id INT(11) DEFAULT NULL,
    method VARCHAR(20) DEFAULT NULL,
    amount DECIMAL(10,2) DEFAULT NULL,
    paid_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY order_id (order_id),
    CONSTRAINT payments_ibfk_1 FOREIGN KEY (order_id) REFERENCES orders (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`
];

async function provisionRestaurant(requestedDb, restaurantCode) {
  let dbName = requestedDb;

  // Security: db name ma fakt letters/numbers/underscore j allow karo
  if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
    throw new Error('Invalid database name');
  }

  const rootConn = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
  });

  try {
    try {
      await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    } catch (e) {
      if (e.code !== 'ER_DBACCESS_DENIED_ERROR') throw e;

      // cPanel: prefix lagavo, pachi DB cPanel API thi banavo
      if (!dbName.startsWith(DB_PREFIX)) dbName = DB_PREFIX + dbName;

      try {
        await rootConn.query(`USE \`${dbName}\``);
      } catch (e2) {
        try {
          await cpanelCreateDb(dbName);
        } catch (apiErr) {
          throw new Error('Could not create database: ' + apiErr.message);
        }
      }
    }

    await rootConn.query(`USE \`${dbName}\``);

    for (const sql of TENANT_SCHEMA) {
      await rootConn.query(sql);
    }

    const defaultPassword = 'admin123';
    const hash = await bcrypt.hash(defaultPassword, 10);
    const adminUsername = `admin_${restaurantCode}`;

    await rootConn.query(
      `INSERT IGNORE INTO users (username, password_hash, role) VALUES (?, ?, 'admin')`,
      [adminUsername, hash]
    );

    return { adminUsername, defaultPassword, dbName };
  } finally {
    await rootConn.end();
  }
}

module.exports = { provisionRestaurant };