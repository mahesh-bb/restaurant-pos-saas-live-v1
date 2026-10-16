const Report = require('../models/reportModel');

function getRange(req) {
  const today = new Date().toISOString().slice(0, 10);
  const from = req.query.from || today;
  const to = req.query.to || today;
  return { from, to };
}

exports.sales = async (req, res, next) => {
  try {
    const { from, to } = getRange(req);
    const summary = await Report.salesSummary(req.pool, from, to);
    const daily = await Report.dailyBreakdown(req.pool, from, to);
    res.json({ from, to, summary, daily });
  } catch (e) { next(e); }
};

exports.topItems = async (req, res, next) => {
  try {
    const { from, to } = getRange(req);
    const limit = Number(req.query.limit) || 10;
    const rows = await Report.topItems(req.pool, from, to, limit);
    res.json(rows);
  } catch (e) { next(e); }
};

exports.gst = async (req, res, next) => {
  try {
    const { from, to } = getRange(req);
    const rows = await Report.gstReport(req.pool, from, to);
    res.json(rows);
  } catch (e) { next(e); }
};