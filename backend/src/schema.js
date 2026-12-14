// Applies sql/schema.sql (base tables) and then every sql/migrations/NNN_*.sql not yet applied.
// Applied migrations are recorded in schema_migrations, so running this again is safe.
const fs = require("fs");
const path = require("path");

const SQL_DIR = path.join(__dirname, "..", "sql");

/** @param conn a mysql2/promise connection created with multipleStatements: true */
async function applySchema(conn, log = () => {}) {
  await conn.query(fs.readFileSync(path.join(SQL_DIR, "schema.sql"), "utf8"));
  await conn.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name VARCHAR(100) PRIMARY KEY, applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB`);
  const [done] = await conn.query("SELECT name FROM schema_migrations");
  const applied = new Set(done.map((r) => r.name));
  const files = fs.readdirSync(path.join(SQL_DIR, "migrations")).filter((f) => /^\d+_.*\.sql$/.test(f)).sort();
  for (const f of files) {
    if (applied.has(f)) continue;
    await conn.query(fs.readFileSync(path.join(SQL_DIR, "migrations", f), "utf8"));
    await conn.query("INSERT INTO schema_migrations (name) VALUES (?)", [f]);
    log(`Applied migration ${f}`);
  }
}

/**
 * Creates the configured database if it does not exist yet, then creates or upgrades its tables.
 * Runs every time the backend starts, so nobody has to set up tables by hand.
 * If the MySQL user may not create databases, the database must already exist (e.g. made by Docker).
 */
async function ensureDatabase(log = () => {}) {
  const mysql = require("mysql2/promise");
  const { database, ...server } = require("./config").db;
  if (!/^[A-Za-z0-9_$]+$/.test(database)) throw new Error(`Invalid DB_NAME "${database}"`);
  const conn = await mysql.createConnection({ ...server, multipleStatements: true });
  try {
    try {
      const [r] = await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4`);
      if (r.warningStatus === 0) log(`Created database "${database}"`);
    } catch (err) {
      // No permission to create databases: fine if it already exists, which USE below checks.
      if (!["ER_DBACCESS_DENIED_ERROR", "ER_SPECIFIC_ACCESS_DENIED_ERROR"].includes(err.code)) throw err;
    }
    await conn.query(`USE \`${database}\``);
    await applySchema(conn, log);
  } finally {
    await conn.end();
  }
}

module.exports = { applySchema, ensureDatabase };
