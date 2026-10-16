const jwt = require('jsonwebtoken');
const { masterPool, getRestaurantPool } = require('../config/db');

async function verifyToken(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'Token જરૂરી છે' });
  try {
    const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);

    const [rests] = await masterPool.query('SELECT * FROM restaurants WHERE code = ?', [decoded.restaurant]);
    const rest = rests[0];

    if (!rest) {
      return res.status(403).json({ error: 'Restaurant ન મળ્યું' });
    }
    if (rest.subscription_status !== 'active') {
      return res.status(403).json({ error: 'Subscription સમાપ્ત થયું છે, કૃપા કરી renew કરો' });
    }
    if (rest.subscription_expiry && new Date(rest.subscription_expiry) < new Date()) {
      return res.status(403).json({ error: 'Subscription ની મુદત પૂરી થઈ ગઈ છે' });
    }

    req.user = decoded;
    req.pool = getRestaurantPool(decoded.db_name);
    next();
  } catch (e) {
    res.status(401).json({ error: 'Invalid token' });
  }
}

module.exports = { verifyToken };