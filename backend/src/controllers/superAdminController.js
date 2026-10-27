const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { provisionRestaurant } = require('../utils/provisionRestaurant');
const { masterPool } = require('../config/db');
const { getRestaurantPool } = require('../config/db');

exports.login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const [rows] = await masterPool.query('SELECT * FROM super_admins WHERE username = ?', [username]);
    if (rows.length === 0) return res.status(401).json({ error: 'fgj' });

    const admin = rows[0];
    const match = await bcrypt.compare(password, admin.password_hash);
    if (!match) return res.status(401).json({ error: 'Incorrect username or password.' });

    const token = jwt.sign({ id: admin.id, username: admin.username, isSuperAdmin: true }, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, user: { username: admin.username, role: 'superadmin' } });
  } catch (e) { next(e); }
};

exports.listRestaurants = async (req, res, next) => {
  try {
    const [rows] = await masterPool.query('SELECT id, code, name, db_name, uses_tables, subscription_status, subscription_expiry FROM restaurants ORDER BY name');
    res.json(rows);
  } catch (e) { next(e); }
};

exports.updateSubscription = async (req, res, next) => {
  try {
    const { subscription_status, subscription_expiry } = req.body;
    await masterPool.query(
      'UPDATE restaurants SET subscription_status = ?, subscription_expiry = ? WHERE id = ?',
      [subscription_status, subscription_expiry, req.params.id]
    );
    res.json({ message: 'Subscription updated successfully.' });
  } catch (e) { next(e); }
};
exports.createRestaurant = async (req, res, next) => {
  try {
    const { code, name, db_name, uses_tables } = req.body;
    if (!code || !name || !db_name) {
      return res.status(400).json({ error: 'Please fill in all fields.' });
    }

    const [existing] = await masterPool.query(
      'SELECT id FROM restaurants WHERE code = ? OR db_name = ?', [code, db_name]
    );
    if (existing.length > 0) {
      return res.status(400).json({ error: 'The Code or Database Name is already in use.' });
    }

    const { adminUsername, defaultPassword, dbName: finalDb } = await provisionRestaurant(db_name, code);

    await masterPool.query(
      `INSERT INTO restaurants (code, name, db_name, uses_tables, subscription_status, subscription_expiry)
       VALUES (?, ?, ?, ?, 'active', DATE_ADD(NOW(), INTERVAL 30 DAY))`,
       [code, name, finalDb, uses_tables ? 1 : 0]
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