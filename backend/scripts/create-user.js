// Creates an ACTIVE account from the command line (use it for the first admin accounts).
// Usage: npm run create-user -- --role admin --name "Admin One" --email admin1@college.edu --password "S3cure-pass"
//        add --student-id 21CS045 for student accounts
const bcrypt = require("bcryptjs");
const { pool } = require("../src/db");

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const role = arg("role"), name = arg("name"), email = arg("email"), password = arg("password");
  const studentId = arg("student-id") || null;
  if (!["admin", "faculty", "student"].includes(role) || !name || !email || !password || password.length < 8)
    throw new Error('Usage: npm run create-user -- --role admin|faculty|student --name "Name" --email you@x.edu --password "8+ chars" [--student-id ID]');
  if (role === "student" && !studentId) throw new Error("--student-id is required for students");
  await pool.query(
    "INSERT INTO users (name, email, password_hash, role, status, student_id) VALUES (?, ?, ?, ?, 'active', ?)",
    [name, email.toLowerCase(), await bcrypt.hash(password, 10), role, role === "student" ? studentId : null]);
  console.log(`Created active ${role} account ${email}`);
  await pool.end();
}
main().catch(async (e) => { console.error(e.message); await pool.end(); process.exit(1); });
