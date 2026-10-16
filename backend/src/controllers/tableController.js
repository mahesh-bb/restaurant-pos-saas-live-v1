const Table = require('../models/tableModel');

exports.list = async (req, res, next) => {
  try { res.json(await Table.getAll(req.pool)); }
  catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  try {
    const id = await Table.create(req.pool, req.body.table_no);
    res.json({ id });
  } catch (e) { next(e); }
};

exports.setStatus = async (req, res, next) => {
  try {
    await Table.setStatus(req.pool, req.params.id, req.body.status);
    res.json({ ok: true });
  } catch (e) { next(e); }
};