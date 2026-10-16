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
exports.remove = async (req, res, next) => {
  try { await Product.remove(req.pool, req.params.id); res.json({ ok: true }); }
  catch (e) { next(e); }
};
exports.toggleFavorite = async (req, res, next) => {
  try {
    await Product.toggleFavorite(req.pool, req.params.id, req.body.is_favorite);
    res.json({ ok: true });
  } catch (e) { next(e); }
};
exports.uploadImage = (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Image file જરૂરી છે' });
  const url = `/uploads/products/${req.file.filename}`;
  res.json({ url });
};