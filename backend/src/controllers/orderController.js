const Order = require('../models/orderModel');

exports.list = async (req, res, next) => {
  try { res.json(await Order.getAll(req.pool)); }
  catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  try {
    const order_no = await Order.getNextOrderNo(req.pool);
    const id = await Order.create(req.pool, req.user.id, { ...req.body, order_no });
    res.json({ id, order_no });
  } catch (e) { next(e); }
};

exports.cancel = async (req, res, next) => {
  try {
    await Order.cancel(req.pool, req.params.id);
    res.json({ ok: true });
  } catch (e) { next(e); }
};

exports.cashierSummary = async (req, res, next) => {
  try { res.json(await Order.cashierSummary(req.pool)); }
  catch (e) { next(e); }
};
exports.getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.getByCashier(req.pool, req.user.id);
    res.json(orders);
  } catch (e) { next(e); }
};