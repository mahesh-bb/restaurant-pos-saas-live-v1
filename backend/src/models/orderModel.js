exports.create = async (pool, cashierId, order) => {
  const [r] = await pool.query(
    `INSERT INTO orders (order_no, order_type, table_id, room_no, cashier_id, customer_name, customer_phone, subtotal, discount, tax, total, status)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    [order.order_no, order.order_type, order.table_id || null, order.room_no || null,
     cashierId, order.customer_name || '', order.customer_phone || '',
     order.subtotal, order.discount, order.tax, order.total, 'Paid']
  );
  const orderId = r.insertId;
  for (const item of order.items) {
    await pool.query(
      `INSERT INTO order_items (order_id, product_id, product_name, price, gst_percent, qty, note)
       VALUES (?,?,?,?,?,?,?)`,
      [orderId, item.product_id, item.name, item.price, item.gst_percent, item.qty, item.note || '']
    );
  }
  await pool.query(
    `INSERT INTO payments (order_id, method, amount) VALUES (?,?,?)`,
    [orderId, order.pay_method, order.total]
  );
  return orderId;
};

exports.getAll = async (pool) => {
  const [orders] = await pool.query(
    `SELECT o.*, u.username as cashier_username, u.role as cashier_role
     FROM orders o
     LEFT JOIN users u ON o.cashier_id = u.id
     ORDER BY o.created_at DESC LIMIT 1000`
  );
  return orders;
};

exports.getNextOrderNo = async (pool) => {
  const [rows] = await pool.query('SELECT COUNT(*) as c FROM orders');
  return 'INV-' + String(rows[0].c + 1).padStart(5, '0');
};

exports.cancel = async (pool, id) => {
  await pool.query('UPDATE orders SET status=? WHERE id=?', ['Cancelled', id]);
};

exports.cashierSummary = async (pool) => {
  const [rows] = await pool.query(
    `SELECT u.username as cashier, COUNT(o.id) as order_count, SUM(o.total) as total_sales
     FROM orders o
     JOIN users u ON o.cashier_id = u.id
     WHERE o.status != 'Cancelled'
     GROUP BY u.username
     ORDER BY total_sales DESC`
  );
  return rows;
};

exports.getByCashier = async (pool, cashierId) => {
  const [rows] = await pool.query(
    `SELECT o.*, u.username as cashier_username
     FROM orders o
     LEFT JOIN users u ON o.cashier_id = u.id
     WHERE o.cashier_id = ?
     ORDER BY o.created_at DESC`,
    [cashierId]
  );
  return rows;
};