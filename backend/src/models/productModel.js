exports.getAll = async (pool) => {
  const [rows] = await pool.query(
    `SELECT p.*, c.name as category_name FROM products p
     LEFT JOIN categories c ON p.category_id = c.id`
  );
  return rows;
};

const toInt = (v, d) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : d;
};

exports.create = async (pool, p) => {
  const [r] = await pool.query(
    `INSERT INTO products (category_id, name, price, gst_percent, image, is_available, stock_qty, low_stock_threshold)
     VALUES (?,?,?,?,?,?,?,?)`,
    [
      p.category_id, p.name, p.price, p.gst_percent, p.image, p.is_available ?? true,
      Math.max(0, toInt(p.stock_qty, 0)),
      Math.max(0, toInt(p.low_stock_threshold, 5)),
    ]
  );
  return r.insertId;
};

// stock fields are updated only when the request sends them,
// so older screens and bulk edits never reset stock to 0
exports.update = async (pool, id, p) => {
  const sets = ['name=?', 'price=?', 'gst_percent=?', 'image=?', 'is_available=?', 'category_id=?'];
  const vals = [p.name, p.price, p.gst_percent, p.image, p.is_available, p.category_id];
  if (p.stock_qty !== undefined && p.stock_qty !== null && p.stock_qty !== '') {
    sets.push('stock_qty=?');
    vals.push(Math.max(0, toInt(p.stock_qty, 0)));
  }
  if (p.low_stock_threshold !== undefined && p.low_stock_threshold !== null && p.low_stock_threshold !== '') {
    sets.push('low_stock_threshold=?');
    vals.push(Math.max(0, toInt(p.low_stock_threshold, 5)));
  }
  vals.push(id);
  await pool.query('UPDATE products SET ' + sets.join(', ') + ' WHERE id=?', vals);
};

// add (or remove, with a negative number) stock for one product
exports.addStock = async (pool, id, qty) => {
  const n = toInt(qty, 0);
  await pool.query('UPDATE products SET stock_qty = GREATEST(0, COALESCE(stock_qty,0) + ?) WHERE id=?', [n, id]);
  const [rows] = await pool.query('SELECT id, stock_qty FROM products WHERE id=?', [id]);
  return rows[0];
};

// add the same stock to many products at once
exports.addStockMany = async (pool, ids, qty) => {
  const n = toInt(qty, 0);
  if (!Array.isArray(ids) || ids.length === 0) return 0;
  const [r] = await pool.query(
    'UPDATE products SET stock_qty = GREATEST(0, COALESCE(stock_qty,0) + ?) WHERE id IN (?)',
    [n, ids]
  );
  return r.affectedRows;
};

exports.remove = async (pool, id) => {
  await pool.query('DELETE FROM products WHERE id=?', [id]);
};

exports.toggleFavorite = async (pool, id, is_favorite) => {
  await pool.query('UPDATE products SET is_favorite=? WHERE id=?', [is_favorite ? 1 : 0, id]);
};