const router = require('express').Router();
const { verifyToken } = require('../middleware/auth');
const upload = require('../middleware/upload');
const c = require('../controllers/productController');
router.use(verifyToken);
router.get('/', c.list);
router.post('/', c.create);
router.put('/:id', c.update);
router.delete('/:id', c.remove);
router.patch('/:id/favorite', c.toggleFavorite);
router.patch('/:id/stock', c.addStock);
router.post('/stock-bulk', c.addStockMany);

router.post('/upload-image', (req, res, next) => {
  upload.single('image')(req, res, function (err) {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Image file 5MB thi vadhu moti ન હોવી જોઈએ' });
      }
      return res.status(400).json({ error: err.message || 'Image upload ni bhul' });
    }
    next();
  });
}, c.uploadImage);

module.exports = router;