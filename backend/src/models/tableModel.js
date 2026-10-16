exports.getAll = async (pool) => {
  const [rows] = await pool.query('SELECT * FROM tables_master ORDER BY table_no');
  return rows;
};

exports.create = async (pool, table_no) => {
  const [r] = await pool.query('INSERT INTO tables_master (table_no) VALUES (?)', [table_no]);
  return r.insertId;
};

exports.setStatus = async (pool, id, status) => {
  await pool.query('UPDATE tables_master SET status=? WHERE id=?', [status, id]);
};