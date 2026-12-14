const mysql = require("mysql2/promise");
const config = require("./config");

const pool = mysql.createPool({
  ...config.db,
  connectionLimit: 10,
  timezone: "Z",          // store and read DATETIME as UTC
  dateStrings: ["DATE"],  // DATE columns come back as 'YYYY-MM-DD' strings
  charset: "utf8mb4",
});

// Every session runs in UTC so CURRENT_TIMESTAMP defaults and UTC_TIMESTAMP() agree, whatever the
// MySQL server's own time zone is (otherwise times shift by the server's offset, e.g. +5:30 for IST).
pool.pool.on("connection", (conn) => conn.query("SET time_zone = '+00:00'"));

/** Run fn(conn) inside a transaction; commits on success, rolls back on error. */
async function tx(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

const query = (sql, params) => pool.query(sql, params).then(([rows]) => rows);
const one = async (sql, params) => (await query(sql, params))[0] || null;

module.exports = { pool, query, one, tx };
