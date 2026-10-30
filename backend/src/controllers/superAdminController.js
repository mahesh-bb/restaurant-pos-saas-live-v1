const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { provisionRestaurant } = require('../utils/provisionRestaurant');
const { masterPool } = require('../config/db');
const { getRestaurantPool } = require('../config/db');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DB_PREFIX = process.env.DB_PREFIX || 'inprinto_';

// Validates owner fields. required=true for new restaurants (email + phone needed).
function cleanOwner(b, required) {
  const owner_name = String(b.owner_name || '').trim().slice(0, 100) || null;
  const owner_email = String(b.owner_email || '').trim().toLowerCase();
  let digits = String(b.owner_phone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);

  if (required && !owner_email) return { error: 'Enter the owner email.' };
  if (required && !digits) return { error: 'Enter the owner phone number.' };
  if (owner_email && (owner_email.length > 150 || !EMAIL_RE.test(owner_email))) {
    return { error: 'Enter a valid owner email.' };
  }
  if (digits && !/^[6-9]\d{9}$/.test(digits)) {
    return { error: 'Enter a valid 10 digit mobile number.' };
  }
  return { owner_name, owner_email: owner_email || null, owner_phone: digits || null };
}

// Owner email / mobile must be unique, because they can be used to log in.
async function contactTaken(o, code, excludeId) {
  if (o.owner_email) {
    const [r] = await masterPool.query(
      'SELECT id FROM restaurants WHERE LOWER(owner_email) = ? AND id <> ?', [o.owner_email, excludeId || 0]);
    if (r.length) return 'This email is already registered for another restaurant.';
  }
  if (o.owner_phone) {
    const [r] = await masterPool.query(
      'SELECT id FROM restaurants WHERE owner_phone = ? AND id <> ?', [o.owner_phone, excludeId || 0]);
    if (r.length) return 'This mobile number is already registered for another restaurant.';
  }
  if (code) {
    const [s] = await masterPool.query(
      'SELECT id FROM super_admins WHERE username IN (?, ?)', [code, 'admin_' + code]);
    if (s.length) return 'This restaurant code is not available.';
  }
  return '';
}

exports.login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const [rows] = await masterPool.query('SELECT * FROM super_admins WHERE username = ?', [username]);
    if (rows.length === 0) return res.status(401).json({ error: 'Incorrect username or password.' });

    const admin = rows[0];
    const match = await bcrypt.compare(password, admin.password_hash);
    if (!match) return res.status(401).json({ error: 'Incorrect username or password.' });

    const token = jwt.sign({ id: admin.id, username: admin.username, isSuperAdmin: true }, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, user: { username: admin.username, role: 'superadmin' } });
  } catch (e) { next(e); }
};

exports.listRestaurants = async (req, res, next) => {
  try {
    const [rows] = await masterPool.query(
      `SELECT id, code, name, db_name, uses_tables, subscription_status, subscription_expiry,
              owner_name, owner_email, owner_phone
       FROM restaurants ORDER BY name`
    );
    res.json(rows);
  } catch (e) { next(e); }
};

exports.updateSubscription = async (req, res, next) => {
  try {
    const { subscription_status, subscription_expiry } = req.body;
    if (!['active', 'expired', 'blocked'].includes(subscription_status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }
    const expiry = /^\d{4}-\d{2}-\d{2}$/.test(String(subscription_expiry || '')) ? subscription_expiry : null;
    const o = cleanOwner(req.body, false);
    if (o.error) return res.status(400).json({ error: o.error });

     const taken = await contactTaken(o, null, Number(req.params.id));
    if (taken) return res.status(400).json({ error: taken });

    await masterPool.query(
      `UPDATE restaurants
       SET subscription_status = ?, subscription_expiry = ?,
           owner_name = ?, owner_email = ?, owner_phone = ?
       WHERE id = ?`,
      [subscription_status, expiry, o.owner_name, o.owner_email, o.owner_phone, req.params.id]
    );
    res.json({ message: 'Restaurant updated successfully.' });
  } catch (e) { next(e); }
};

exports.createRestaurant = async (req, res, next) => {
  try {
    const code = String(req.body.code || '').trim().toLowerCase();
    const name = String(req.body.name || '').trim();
    let db_name = String(req.body.db_name || '').trim();
    const uses_tables = req.body.uses_tables;

    if (!code || !name) return res.status(400).json({ error: 'Please enter the Code and Restaurant name.' });
    if (!/^[a-z0-9_]{1,20}$/.test(code)) {
      return res.status(400).json({ error: 'Code can have only letters, numbers and _ (max 20).' });
    }

    // Database name is optional: build one from the code
    if (!db_name) db_name = 'pos_restaurant_' + code;
    if (!/^[a-zA-Z0-9_]+$/.test(db_name)) {
      return res.status(400).json({ error: 'Database name can have only letters, numbers and _.' });
    }

    const o = cleanOwner(req.body, true);
    if (o.error) return res.status(400).json({ error: o.error });

    const taken = await contactTaken(o, code, 0);
    if (taken) return res.status(400).json({ error: taken });

    const [existing] = await masterPool.query(
      'SELECT id FROM restaurants WHERE code = ? OR db_name IN (?, ?)',
      [code, db_name, DB_PREFIX + db_name]
    );
    if (existing.length > 0) {
      return res.status(400).json({ error: 'The Code or Database Name is already in use.' });
    }

    const expiryIn = /^\d{4}-\d{2}-\d{2}$/.test(String(req.body.subscription_expiry || ''))
      ? req.body.subscription_expiry : null;

    const { adminUsername, defaultPassword, dbName: finalDb } = await provisionRestaurant(db_name, code);

    await masterPool.query(
      `INSERT INTO restaurants
         (code, name, db_name, uses_tables, subscription_status, subscription_expiry,
          owner_name, owner_email, owner_phone)
       VALUES (?, ?, ?, ?, 'active', COALESCE(?, DATE_ADD(NOW(), INTERVAL 30 DAY)), ?, ?, ?)`,
      [code, name, finalDb, uses_tables ? 1 : 0, expiryIn, o.owner_name, o.owner_email, o.owner_phone]
    );

    res.json({
      message: 'Restaurant created successfully.',
      admin_username: adminUsername,
      admin_password: defaultPassword
    });
  } catch (e) { next(e); }
};

exports.restaurantOrders = async (req, res, next) => {
  try {
    const [rests] = await masterPool.query('SELECT * FROM restaurants WHERE id = ?', [req.params.id]);
    if (rests.length === 0) return res.status(404).json({ error: 'Restaurant not found.' });

    const pool = getRestaurantPool(rests[0].db_name);
    const [rows] = await pool.query(
      `SELECT o.*, u.username as cashier_username, u.role as cashier_role
       FROM orders o
       LEFT JOIN users u ON o.cashier_id = u.id
       ORDER BY o.created_at DESC
       LIMIT 200`
    );
    res.json(rows);
  } catch (e) { next(e); }
};