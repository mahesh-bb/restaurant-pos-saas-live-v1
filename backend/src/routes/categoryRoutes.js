const router = require('express').Router();
const { verifyToken } = require('../middleware/auth');
const c = require('../controllers/categoryController');
router.use(verifyToken);
router.get('/', c.list);
router.post('/', c.create);
router.put('/:id', c.update);
router.delete('/:id', c.remove);
module.exports = router;