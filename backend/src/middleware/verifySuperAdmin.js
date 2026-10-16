const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'Token જરૂરી છે' });

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.isSuperAdmin) return res.status(403).json({ error: 'Super-admin access જરૂરી છે' });
    req.superAdmin = decoded;
    next();
  } catch (e) {
    res.status(401).json({ error: 'Token invalid છે' });
  }
};