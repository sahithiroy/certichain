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

module.exports = { applySchema };
