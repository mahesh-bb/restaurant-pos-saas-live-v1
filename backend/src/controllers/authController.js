const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { masterPool, getRestaurantPool } = require('../config/db');
const { sendOtpEmail } = require('../utils/mailer');

exports.login = async (req, res, next) => {
  try {
    const { password, restaurant_code } = req.body;
    let username = (req.body.username || '').trim();
    const wrongUser = () => res.status(401).json({ error: 'Wrong username', field: 'username' });

    // Code kaadho: URL mathi (restaurant_a -> a) ke username mathi (admin_a -> a)
    let restaurantCode;
    if (restaurant_code) {
      restaurantCode = String(restaurant_code).trim().split('_').pop();
    } else {
      if (!username.includes('_')) return wrongUser();
      restaurantCode = username.split('_').pop();
    }

    const [restRows] = await masterPool.query(
      'SELECT * FROM restaurants WHERE code = ?', [restaurantCode]
    );
    const rest = restRows[0];

    if (!rest) {
      return restaurant_code
        ? res.status(404).json({ error: 'Restaurant not found' })
        : wrongUser();
    }

    if (rest.subscription_status !== 'active') {
      return res.status(403).json({ error: 'Your subscription has expired. Please renew it.' });
    }

    if (rest.subscription_expiry && new Date(rest.subscription_expiry) < new Date()) {
      return res.status(403).json({ error: 'Your subscription has expired.' });
    }

    // URL thi login hoy to "admin" ne "admin_a" banavo
    if (restaurant_code && username && !username.endsWith('_' + rest.code)) {
      username = `${username}_${rest.code}`;
    }
    if (!username) return wrongUser();

    const pool = getRestaurantPool(rest.db_name);
    const [rows] = await pool.query('SELECT * FROM users WHERE BINARY username = ?', [username]);
    const user = rows[0];

    if (!user) return wrongUser();
    if (!password) return res.status(401).json({ error: 'Wrong password', field: 'password' });

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(401).json({ error: 'Wrong password', field: 'password' });

    const token = jwt.sign(
      { id: user.id, restaurant: rest.code, db_name: rest.db_name, role: user.role },
      process.env.JWT_SECRET, { expiresIn: '12h' }
    );

    res.json({
      token,
      user: {
        username: user.username,
        role: user.role,
        restaurant_name: rest.name,
        uses_tables: !!rest.uses_tables
      }
    });
  } catch (e) { next(e); }
};

// Public: URL na restaurant code thi naam aapo (login page mate)
exports.restaurantInfo = async (req, res, next) => {
  try {
    const code = String(req.params.slug || '').trim().split('_').pop();
    const [rows] = await masterPool.query('SELECT code, name FROM restaurants WHERE code = ?', [code]);
    if (rows.length === 0) return res.status(404).json({ error: 'Restaurant not found' });
    res.json({ code: rows[0].code, name: rows[0].name });
  } catch (e) { next(e); }
};
// Step 1: OTP generate કરી email પર મોકલવો
exports.forgotPassword = async (req, res, next) => {
  try {
    const { username } = req.body;
    if (!username) return res.status(400).json({ error: 'Username is required.' });

    const restaurantCode = username.split('_').pop();
    const [rests] = await masterPool.query('SELECT * FROM restaurants WHERE code = ?', [restaurantCode]);
    if (rests.length === 0) return res.status(404).json({ error: 'Restaurant not found.' });
    const rest = rests[0];

    const pool = getRestaurantPool(rest.db_name);
    const [users] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    if (users.length === 0) return res.status(404).json({ error: 'User not found' });
    const user = users[0];

    if (!user.email) return res.status(400).json({ error: 'No email is set for this user. Please contact the administrator.' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 10 * 60 * 1000); // 10 મિનિટ

    await pool.query('UPDATE users SET reset_otp = ?, reset_otp_expiry = ? WHERE id = ?', [otp, expiry, user.id]);
    await sendOtpEmail(user.email, otp);

    // email partially hide કરીને મોકલો (security)
    const maskedEmail = user.email.replace(/(.{2})(.*)(@.*)/, '$1***$3');
    res.json({ message: 'OTP sent.', email: maskedEmail });
  } catch (e) { next(e); }
};

// Step 2: OTP verify કરી નવો password set કરવો
exports.resetPassword = async (req, res, next) => {
  try {
    const { username, otp, newPassword } = req.body;
    if (!username || !otp || !newPassword) return res.status(400).json({ error: 'Please fill in all fields.' });

    const restaurantCode = username.split('_').pop();
    const [rests] = await masterPool.query('SELECT * FROM restaurants WHERE code = ?', [restaurantCode]);
    if (rests.length === 0) return res.status(404).json({ error: 'Restaurant not found' });
    const rest = rests[0];

    const pool = getRestaurantPool(rest.db_name);
    const [users] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    if (users.length === 0) return res.status(404).json({ error: 'User not found' });
    const user = users[0];

    if (!user.reset_otp || user.reset_otp !== otp) return res.status(400).json({ error: 'Invalid OTP.' });
    if (new Date(user.reset_otp_expiry) < new Date()) return res.status(400).json({ error: 'OTP has expired. Please try again.' });

    const hash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password_hash = ?, reset_otp = NULL, reset_otp_expiry = NULL WHERE id = ?', [hash, user.id]);

    res.json({ message: 'Password reset successfully.' });
  } catch (e) { next(e); }
};