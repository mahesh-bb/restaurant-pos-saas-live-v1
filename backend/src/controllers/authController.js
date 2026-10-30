const bcrypt = require('bcrypt');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { masterPool, getRestaurantPool } = require('../config/db');
const { sendOtpEmail } = require('../utils/mailer');

function subscriptionError(rest) {
  if (rest.subscription_status !== 'active') return 'Your subscription has expired. Please renew it.';
  if (rest.subscription_expiry && new Date(rest.subscription_expiry) < new Date()) return 'Your subscription has expired.';
  return '';
}

function restaurantSession(rest, user) {
  const token = jwt.sign(
    { id: user.id, restaurant: rest.code, db_name: rest.db_name, role: user.role },
    process.env.JWT_SECRET, { expiresIn: '12h' }
  );
  return {
    token,
    user: {
      username: user.username,
      role: user.role,
      restaurant_name: rest.name,
      restaurant_code: rest.code,
      uses_tables: !!rest.uses_tables
    }
  };
}

exports.login = async (req, res, next) => {
  try {
    const { password, restaurant_code } = req.body;
    let username = (req.body.username || '').trim();
    const wrongUser = () => res.status(401).json({ error: 'Wrong username', field: 'username' });
    const wrongPass = () => res.status(401).json({ error: 'Wrong password', field: 'password' });

    // ---- Unified /login page (no restaurant code in the URL) ----
    if (!restaurant_code && username) {
      // 1) super admin
      const [sa] = await masterPool.query('SELECT * FROM super_admins WHERE username = ?', [username]);
      if (sa[0]) {
        if (!password) return wrongPass();
        if (!(await bcrypt.compare(password, sa[0].password_hash))) return wrongPass();
        const saToken = jwt.sign(
          { id: sa[0].id, username: sa[0].username, isSuperAdmin: true },
          process.env.JWT_SECRET, { expiresIn: '8h' }
        );
        return res.json({ token: saToken, user: { username: sa[0].username, role: 'superadmin' } });
      }

      // 2) owner's registered email or mobile number -> that restaurant's admin
      const isEmail = username.includes('@');
      let phone = username.replace(/\D/g, '');
      if (phone.length === 12 && phone.startsWith('91')) phone = phone.slice(2);
      const isPhone = !isEmail && /^[6-9]\d{9}$/.test(phone);

      if (isEmail || isPhone) {
        const [rr] = isEmail
          ? await masterPool.query('SELECT * FROM restaurants WHERE LOWER(owner_email) = ?', [username.toLowerCase()])
          : await masterPool.query('SELECT * FROM restaurants WHERE owner_phone = ?', [phone]);
        const r = rr[0];
        if (!r) return wrongUser();

        const subErr = subscriptionError(r);
        if (subErr) return res.status(403).json({ error: subErr });

        const rpool = getRestaurantPool(r.db_name);
        const [admins] = await rpool.query(
          "SELECT * FROM users WHERE role = 'admin' ORDER BY (username = ?) DESC, id ASC LIMIT 1",
          ['admin_' + r.code]
        );
        const adm = admins[0];
        if (!adm) return wrongUser();
        if (!password) return wrongPass();
        if (!(await bcrypt.compare(password, adm.password_hash))) return wrongPass();
        return res.json(restaurantSession(r, adm));
      }
    }

    // ---- Username login (restaurant URL, or username like admin_a) ----
    let restaurantCode;
    if (restaurant_code) {
      restaurantCode = String(restaurant_code).trim().split('_').pop();
    } else {
      if (!username.includes('_')) return wrongUser();
      restaurantCode = username.split('_').pop();
    }

    const [restRows] = await masterPool.query('SELECT * FROM restaurants WHERE code = ?', [restaurantCode]);
    const rest = restRows[0];
    if (!rest) {
      return restaurant_code
        ? res.status(404).json({ error: 'Restaurant not found' })
        : wrongUser();
    }

    const subErr = subscriptionError(rest);
    if (subErr) return res.status(403).json({ error: subErr });

    if (restaurant_code && username && !username.endsWith('_' + rest.code)) {
      username = `${username}_${rest.code}`;
    }
    if (!username) return wrongUser();

    const pool = getRestaurantPool(rest.db_name);
    const [rows] = await pool.query('SELECT * FROM users WHERE BINARY username = ?', [username]);
    const user = rows[0];
    if (!user) return wrongUser();
    if (!password) return wrongPass();
    if (!(await bcrypt.compare(password, user.password_hash))) return wrongPass();

    res.json(restaurantSession(rest, user));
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
// ---------- Forgot password (OTP goes to the restaurant OWNER's email) ----------
const otpSentAt = new Map(); // key -> ms of last OTP
const otpTries = new Map();  // key -> wrong tries

const maskEmail = (e) => {
  const [local, domain] = String(e).split('@');
  if (!domain) return '***';
  return local.length >= 3 ? local[0] + '****' + local.slice(-1) + '@' + domain : local[0] + '***@' + domain;
};

// Finds the restaurant (master DB) and the user (restaurant DB).
// restaurant_code comes from the login URL; "admin" becomes "admin_a" like in login.
// Limit wrong lookups per restaurant (10 wrong tries -> blocked for 15 minutes)
const lookupFails = new Map();
const lookupBlocked = (code) => {
  const f = lookupFails.get(code);
  return !!f && f.n >= 10 && Date.now() < f.until;
};
const lookupFail = (code) => {
  const f = lookupFails.get(code);
  if (!f || Date.now() > f.until) lookupFails.set(code, { n: 1, until: Date.now() + 15 * 60 * 1000 });
  else f.n += 1;
};

// Finds the restaurant from the login URL code, matches the owner's mobile/email,
// and picks the admin user of that restaurant.
async function findAccount(body) {
  const code = String(body.restaurant_code || '').trim().split('_').pop();
  const contact = String(body.contact || '').trim();
  if (!code) return { status: 400, error: 'Open this from your restaurant login page.' };
  if (!contact) return { status: 400, error: 'Enter your registered mobile number or email.' };
  if (lookupBlocked(code)) return { status: 429, error: 'Too many attempts. Please try again after 15 minutes.' };

  const [rests] = await masterPool.query('SELECT * FROM restaurants WHERE code = ?', [code]);
  const rest = rests[0];
  if (!rest) return { status: 404, error: 'Restaurant not found.' };

  let digits = contact.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  const okEmail = !!rest.owner_email && String(rest.owner_email).trim().toLowerCase() === contact.toLowerCase();
  const okPhone = !!rest.owner_phone && !!digits && String(rest.owner_phone) === digits;
  if (!okEmail && !okPhone) {
    lookupFail(code);
    return { status: 404, error: 'This mobile number or email is not registered for this restaurant.' };
  }

  const pool = getRestaurantPool(rest.db_name);
  const [users] = await pool.query(
    "SELECT * FROM users WHERE role = 'admin' ORDER BY (username = ?) DESC, id ASC LIMIT 1",
    ['admin_' + rest.code]
  );
  if (!users[0]) return { status: 404, error: 'Admin user not found for this restaurant.' };
  return { rest, pool, user: users[0], username: users[0].username };
}

// Returns an error text, or '' when the OTP is correct
function checkOtp(a, otp) {
  const key = a.rest.code + ':' + a.username;
  const tries = otpTries.get(key) || 0;
  if (tries >= 5) return 'Too many wrong attempts. Please request a new OTP.';
  const u = a.user;
  if (!u.reset_otp || String(u.reset_otp) !== String(otp || '').trim()) {
    otpTries.set(key, tries + 1);
    return 'Invalid OTP.';
  }
  if (new Date(u.reset_otp_expiry) < new Date()) return 'OTP has expired. Please try again.';
  return '';
}

// Step 1: send OTP to the owner's email
exports.forgotPassword = async (req, res, next) => {
  try {
    const a = await findAccount(req.body);
    if (a.error) return res.status(a.status).json({ error: a.error });
    const { rest, pool, user, username } = a;

    const ownerEmail = String(rest.owner_email || '').trim();
    if (!ownerEmail) {
      return res.status(400).json({ error: 'Owner email is not set for this restaurant. Please contact support.' });
    }

    const key = rest.code + ':' + username;
    if (Date.now() - (otpSentAt.get(key) || 0) < 60 * 1000) {
      return res.status(429).json({ error: 'Please wait a minute before asking for another OTP.' });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const expiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await pool.query('UPDATE users SET reset_otp = ?, reset_otp_expiry = ? WHERE id = ?', [otp, expiry, user.id]);
        try {
      await sendOtpEmail(ownerEmail, otp, { username, restaurant: rest.name });
    } catch (mailErr) {
      console.error('OTP email failed:', mailErr.message);
      return res.status(502).json({ error: 'Could not send the email right now. Please try again later or contact support.' });
    }

    otpSentAt.set(key, Date.now());
    otpTries.delete(key);
    res.json({ message: 'OTP sent.', email: maskEmail(ownerEmail) });
  } catch (e) { next(e); }
};

// Step 2: check the OTP only (does not use it up)
exports.verifyOtp = async (req, res, next) => {
  try {
    const a = await findAccount(req.body);
    if (a.error) return res.status(a.status).json({ error: a.error });
    const bad = checkOtp(a, req.body.otp);
    if (bad) return res.status(400).json({ error: bad });
    res.json({ message: 'OTP verified.' });
  } catch (e) { next(e); }
};

// Step 3: set the new password
exports.resetPassword = async (req, res, next) => {
  try {
    const { otp, newPassword } = req.body;
    if (!otp || !newPassword) return res.status(400).json({ error: 'Please fill in all fields.' });
    if (String(newPassword).length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });

    const a = await findAccount(req.body);
    if (a.error) return res.status(a.status).json({ error: a.error });
    const bad = checkOtp(a, otp);
    if (bad) return res.status(400).json({ error: bad });

    const hash = await bcrypt.hash(newPassword, 10);
    await a.pool.query('UPDATE users SET password_hash = ?, reset_otp = NULL, reset_otp_expiry = NULL WHERE id = ?', [hash, a.user.id]);
    otpTries.delete(a.rest.code + ':' + a.username);

    res.json({ message: 'Password reset successfully.' });
  } catch (e) { next(e); }
};