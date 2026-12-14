const config = require("./config");
const { createApp } = require("./app");
const { ensureDatabase } = require("./schema");

async function start() {
  // Create the database and its tables if needed, and apply any new migrations
  await ensureDatabase(console.log);
  console.log(`Database "${config.db.database}" is ready`);

  createApp().listen(config.port, () => {
    console.log(`CertiChain API on http://localhost:${config.port}`);
    // Continue any bulk uploads interrupted by a restart
    require("./services/bulk").resumeInterrupted().catch((e) => console.error("Could not resume batches:", e.message));
  });
}

start().catch((err) => {
  console.error(`Could not start: ${err.message}`);
  if (/ECONNREFUSED/.test(err.message) || err.code === "ECONNREFUSED")
    console.error("Is MySQL running? See section 8 (Troubleshooting) of the README.");
  process.exit(1);
});
