const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const ctrl = require('../controllers/tableController');

router.get('/', verifyToken, ctrl.list);
router.post('/', verifyToken, ctrl.create);
router.patch('/:id/status', verifyToken, ctrl.setStatus);

module.exports = router;