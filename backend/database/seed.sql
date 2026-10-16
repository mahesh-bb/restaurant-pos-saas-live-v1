USE pos_db;

INSERT INTO businesses (name, type, address) VALUES ('Demo Restaurant', 'restaurant', 'Jetpur, Gujarat');

-- password hash નીચે 'admin123' માટે bcrypt થી બનાવેલો છે
INSERT INTO users (business_id, username, password_hash, role)
VALUES (1, 'admin', '$2b$10$LtLsUe3duHwhpDHlMCBevePnBhSrRqO/c78v51PX/WoODJNeE8hr.', 'admin');

INSERT INTO categories (business_id, name) VALUES (1,'Food'),(1,'Beverage'),(1,'Snacks');

INSERT INTO products (business_id, category_id, name, price, gst_percent, image, is_available)
VALUES (1,1,'Masala Dosa',90,5,'🥞',1),(1,2,'Masala Chai',20,5,'☕',1);