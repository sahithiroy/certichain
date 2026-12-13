// Server-side permission checks (security rule: enforce permissions on the server).
const jwt = require("jsonwebtoken");
const config = require("../config");
const { one } = require("../db");
const { HttpError, forbidden } = require("../errors");

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

/** Requires a valid token for an ACTIVE account. Re-reads the user so disabled accounts lose access at once. */
async function requireAuth(req, _res, next) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new HttpError(401, "Login required");
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new HttpError(401, "Session expired or invalid. Please log in again.");
  }
  const user = await one("SELECT id, name, email, role, status, student_id FROM users WHERE id = ?", [payload.sub]);
  if (!user || user.status !== "active") throw new HttpError(401, "Account is not active");
  req.user = user;
  next();
}

const requireRole = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user.role)) throw forbidden();
  next();
};

module.exports = { signToken, requireAuth, requireRole };
