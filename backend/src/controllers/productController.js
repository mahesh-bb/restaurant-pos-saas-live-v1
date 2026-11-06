const Product = require('../models/productModel');

exports.list = async (req, res, next) => {
  try { res.json(await Product.getAll(req.pool)); }
  catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  try { const id = await Product.create(req.pool, req.body); res.json({ id }); }
  catch (e) { next(e); }
};

exports.update = async (req, res, next) => {
  try { await Product.update(req.pool, req.params.id, req.body); res.json({ ok: true }); }
  catch (e) { next(e); }
};

// DELETE /products/:id           -> normal delete (fails if the product has orders)
// DELETE /products/:id?force=1   -> admin only: also removes this product from past orders
exports.remove = async (req, res, next) => {
  try {
    if (req.query.force !== '1') {
      await Product.remove(req.pool, req.params.id);
      return res.json({ ok: true });
    }

    const role = req.user && req.user.role;
    if (role && role !== 'admin') {
      return res.status(403).json({ error: 'Only admin can delete a product with orders.' });
    }

    const id = req.params.id;
    const conn = await req.pool.getConnection();
    try {
      await conn.beginTransaction();

      const [rows] = await conn.query('SELECT DISTINCT order_id FROM order_items WHERE product_id = ?', [id]);
      const orderIds = rows.map((r) => r.order_id).filter(Boolean);

      await conn.query('DELETE FROM order_items WHERE product_id = ?', [id]);

      if (orderIds.length > 0) {
        // orders that now have no items left are removed with their payments
        const [empty] = await conn.query(
          'SELECT o.id FROM orders o WHERE o.id IN (?) AND NOT EXISTS (SELECT 1 FROM order_items i WHERE i.order_id = o.id)',
          [orderIds]
        );
        const emptyIds = empty.map((r) => r.id);
        if (emptyIds.length > 0) {
          await conn.query('DELETE FROM payments WHERE order_id IN (?)', [emptyIds]);
          await conn.query('DELETE FROM orders WHERE id IN (?)', [emptyIds]);
        }
      }

      await conn.query('DELETE FROM products WHERE id = ?', [id]);
      await conn.commit();
      res.json({ ok: true, forced: true });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (e) { next(e); }
};

exports.addStock = async (req, res, next) => {
  try {
    const qty = parseInt(req.body.qty, 10);
    if (!Number.isFinite(qty) || qty === 0) return res.status(400).json({ error: 'Enter a stock quantity.' });
    const row = await Product.addStock(req.pool, req.params.id, qty);
    if (!row) return res.status(404).json({ error: 'Product not found.' });
    res.json(row);
  } catch (e) { next(e); }
};

exports.addStockMany = async (req, res, next) => {
  try {
    const qty = parseInt(req.body.qty, 10);
    const ids = (req.body.ids || []).map(Number).filter(Boolean);
    if (!Number.isFinite(qty) || qty === 0 || ids.length === 0) {
      return res.status(400).json({ error: 'Select products and enter a quantity.' });
    }
    res.json({ updated: await Product.addStockMany(req.pool, ids, qty) });
  } catch (e) { next(e); }
};

exports.toggleFavorite = async (req, res, next) => {
  try {
    await Product.toggleFavorite(req.pool, req.params.id, req.body.is_favorite);
    res.json({ ok: true });
  } catch (e) { next(e); }
};

exports.uploadImage = (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Image file is required' });
  const url = `/uploads/products/${req.file.filename}`;
  res.json({ url });
};