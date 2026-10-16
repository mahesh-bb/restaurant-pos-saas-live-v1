exports.getAll = async (pool) => {
  const [rows] = await pool.query('SELECT * FROM categories ORDER BY name');
  return rows;
};

exports.create = async (pool, name) => {
  const [r] = await pool.query('INSERT INTO categories (name) VALUES (?)', [name]);
  return r.insertId;
};

exports.update = async (pool, id, name) => {
  await pool.query('UPDATE categories SET name=? WHERE id=?', [name, id]);
};

exports.remove = async (pool, id) => {
  await pool.query('DELETE FROM categories WHERE id=?', [id]);
};