// Creates the database (if allowed) and its tables, and applies pending migrations. Safe to re-run.
// The backend also does this itself every time it starts (npm start), so this script is optional.
// Usage: npm run db:init
const config = require("../src/config");
const { ensureDatabase } = require("../src/schema");

ensureDatabase(console.log)
  .then(() => console.log(`Database "${config.db.database}" is up to date`))
  .catch((e) => { console.error(e.message); process.exit(1); });
