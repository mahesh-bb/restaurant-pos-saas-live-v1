exports.getAll = async (pool) => {
  const [rows] = await pool.query(
    `SELECT p.*, c.name as category_name FROM products p
     LEFT JOIN categories c ON p.category_id = c.id`
  );
  return rows;
};

exports.create = async (pool, p) => {
  const [r] = await pool.query(
    'INSERT INTO products (category_id, name, price, gst_percent, image, is_available) VALUES (?,?,?,?,?,?)',
    [p.category_id, p.name, p.price, p.gst_percent, p.image, p.is_available ?? true]
  );
  return r.insertId;
};

exports.update = async (pool, id, p) => {
  await pool.query(
    'UPDATE products SET name=?, price=?, gst_percent=?, image=?, is_available=?, category_id=? WHERE id=?',
    [p.name, p.price, p.gst_percent, p.image, p.is_available, p.category_id, id]
  );
};

exports.remove = async (pool, id) => {
  await pool.query('DELETE FROM products WHERE id=?', [id]);
};
exports.toggleFavorite = async (pool, id, is_favorite) => {
  await pool.query('UPDATE products SET is_favorite=? WHERE id=?', [is_favorite ? 1 : 0, id]);
};