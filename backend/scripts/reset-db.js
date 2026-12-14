// Deletes the app database and creates it again, empty (all accounts and certificates are lost).
// Use it after restarting the local Hardhat blockchain, which starts with no certificates.
// The tables and the first-run setup page come back the next time the backend starts.
// Usage: npm run db:reset -- --yes
const mysql = require("mysql2/promise");
const config = require("../src/config");

async function main() {
  const { database, ...server } = config.db;
  if (!process.argv.includes("--yes")) {
    console.log(`This deletes every account and certificate in the database "${database}".`);
    console.log("To go ahead, run:  npm run db:reset -- --yes");
    process.exit(1);
  }
  if (!/^[A-Za-z0-9_$]+$/.test(database)) throw new Error(`Invalid DB_NAME "${database}"`);
  const conn = await mysql.createConnection(server);
  await conn.query(`DROP DATABASE IF EXISTS \`${database}\``);
  await conn.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4`);
  await conn.end();
  console.log(`Database "${database}" is now empty. Start the backend (npm start) to create the tables again.`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
