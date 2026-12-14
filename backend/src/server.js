const config = require("./config");
const { createApp } = require("./app");

createApp().listen(config.port, () => {
  console.log(`CertiChain API on http://localhost:${config.port}`);
  // Continue any bulk uploads interrupted by a restart
  require("./services/bulk").resumeInterrupted().catch((e) => console.error("Could not resume batches:", e.message));
});
