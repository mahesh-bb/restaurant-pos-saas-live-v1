const mysql = require('mysql2/promise');

const masterPool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.MASTER_DB_NAME || 'inprinto_pos_master',
  timezone: '+05:30',
  waitForConnections: true,
  connectionLimit: 10
});

const restaurantPools = {};

function getRestaurantPool(dbName) {
  if (!restaurantPools[dbName]) {
    restaurantPools[dbName] = mysql.createPool({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: dbName,
      timezone: '+05:30',
      waitForConnections: true,
      connectionLimit: 10
    });
  }
  return restaurantPools[dbName];
}

module.exports = { masterPool, getRestaurantPool };