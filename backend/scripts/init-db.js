// Creates the tables and applies pending migrations. Safe to re-run.
// Usage: npm run db:init
const mysql = require("mysql2/promise");
const config = require("../src/config");
const { applySchema } = require("../src/schema");

async function main() {
  const conn = await mysql.createConnection({ ...config.db, multipleStatements: true });
  await applySchema(conn, console.log);
  await conn.end();
  console.log(`Database "${config.db.database}" is up to date`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
