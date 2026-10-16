const Category = require('../models/categoryModel');

exports.list = async (req, res, next) => {
  try { res.json(await Category.getAll(req.pool)); }
  catch (e) { next(e); }
};
exports.create = async (req, res, next) => {
  try { const id = await Category.create(req.pool, req.body.name); res.json({ id }); }
  catch (e) { next(e); }
};
exports.update = async (req, res, next) => {
  try { await Category.update(req.pool, req.params.id, req.body.name); res.json({ ok: true }); }
  catch (e) { next(e); }
};
exports.remove = async (req, res, next) => {
  try { await Category.remove(req.pool, req.params.id); res.json({ ok: true }); }
  catch (e) {
    res.status(400).json({ error: 'આ category માં products છે, પહેલા એ delete/move કરો' });
  }
};