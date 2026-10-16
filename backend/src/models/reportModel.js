exports.salesSummary = async (pool, from, to) => {
  const [rows] = await pool.query(
    `SELECT COUNT(*) as order_count,
            COALESCE(SUM(subtotal),0) as subtotal,
            COALESCE(SUM(discount),0) as discount,
            COALESCE(SUM(tax),0) as tax,
            COALESCE(SUM(total),0) as total
     FROM orders
     WHERE status != 'Cancelled' AND DATE(created_at) BETWEEN ? AND ?`,
    [from, to]
  );
  return rows[0];
};

exports.dailyBreakdown = async (pool, from, to) => {
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') as date, COUNT(*) as order_count, SUM(total) as total
     FROM orders
     WHERE status != 'Cancelled' AND DATE(created_at) BETWEEN ? AND ?
     GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
     ORDER BY date`,
    [from, to]
  );
  return rows;
};

exports.topItems = async (pool, from, to, limit) => {
  const [rows] = await pool.query(
    `SELECT oi.product_name, SUM(oi.qty) as qty_sold, SUM(oi.price * oi.qty) as revenue
     FROM order_items oi
     JOIN orders o ON oi.order_id = o.id
     WHERE o.status != 'Cancelled' AND DATE(o.created_at) BETWEEN ? AND ?
     GROUP BY oi.product_name
     ORDER BY qty_sold DESC
     LIMIT ?`,
    [from, to, limit]
  );
  return rows;
};

exports.gstReport = async (pool, from, to) => {
  const [rows] = await pool.query(
    `SELECT oi.gst_percent,
            SUM(oi.price * oi.qty) as taxable_amount,
            SUM(oi.price * oi.qty * oi.gst_percent / 100) as gst_amount
     FROM order_items oi
     JOIN orders o ON oi.order_id = o.id
     WHERE o.status != 'Cancelled' AND DATE(o.created_at) BETWEEN ? AND ?
     GROUP BY oi.gst_percent
     ORDER BY oi.gst_percent`,
    [from, to]
  );
  return rows;
};