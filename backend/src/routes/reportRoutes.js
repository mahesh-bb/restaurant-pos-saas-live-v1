const router = require('express').Router();
const { verifyToken } = require('../middleware/auth');
const c = require('../controllers/reportController');

router.use(verifyToken);
router.get('/sales', c.sales);
router.get('/top-items', c.topItems);
router.get('/gst', c.gst);

module.exports = router;