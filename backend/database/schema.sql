CREATE DATABASE IF NOT EXISTS pos_db;
USE pos_db;

CREATE TABLE businesses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  type VARCHAR(20) DEFAULT 'restaurant',
  address TEXT,
  gstin VARCHAR(20),
  subscription_status VARCHAR(20) DEFAULT 'active',
  subscription_expiry DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  business_id INT,
  username VARCHAR(60) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'cashier',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_biz_user (business_id, username),
  FOREIGN KEY (business_id) REFERENCES businesses(id)
);

CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  business_id INT,
  name VARCHAR(60) NOT NULL,
  FOREIGN KEY (business_id) REFERENCES businesses(id)
);

CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  business_id INT,
  category_id INT,
  name VARCHAR(120) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  gst_percent DECIMAL(5,2) DEFAULT 0,
  image VARCHAR(10),
  is_available BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (business_id) REFERENCES businesses(id),
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE tables_master (
  id INT AUTO_INCREMENT PRIMARY KEY,
  business_id INT,
  table_no VARCHAR(10) NOT NULL,
  status VARCHAR(20) DEFAULT 'free',
  FOREIGN KEY (business_id) REFERENCES businesses(id)
);

CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  business_id INT,
  order_no VARCHAR(20) NOT NULL,
  order_type VARCHAR(20) DEFAULT 'Dine-in',
  table_id INT,
  room_no VARCHAR(10),
  cashier_id INT,
  customer_name VARCHAR(100),
  customer_phone VARCHAR(20),
  subtotal DECIMAL(10,2) DEFAULT 0,
  discount DECIMAL(10,2) DEFAULT 0,
  tax DECIMAL(10,2) DEFAULT 0,
  total DECIMAL(10,2) DEFAULT 0,
  status VARCHAR(20) DEFAULT 'Paid',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (business_id) REFERENCES businesses(id),
  FOREIGN KEY (table_id) REFERENCES tables_master(id),
  FOREIGN KEY (cashier_id) REFERENCES users(id)
);

CREATE TABLE order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT,
  product_id INT,
  product_name VARCHAR(120),
  price DECIMAL(10,2),
  gst_percent DECIMAL(5,2),
  qty INT,
  note TEXT,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT,
  method VARCHAR(20),
  amount DECIMAL(10,2),
  paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id)
);

CREATE INDEX idx_orders_business ON orders(business_id);
CREATE INDEX idx_products_business ON products(business_id);