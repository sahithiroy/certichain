const { pool } = require("../db");

/** Records an important action (requirement 6.13). conn may be a transaction connection. */
async function audit(conn, { userId = null, action, entityType, entityId = null, details = null }) {
  await (conn || pool).query(
    "INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)",
    [userId, action, entityType, entityId == null ? null : String(entityId), details ? JSON.stringify(details) : null]
  );
}

async function notifyStudent(conn, { studentId, type, message, certificateId }) {
  await (conn || pool).query(
    "INSERT INTO notifications (student_id, type, message, certificate_id) VALUES (?, ?, ?, ?)",
    [studentId, type, message, certificateId]
  );
}

module.exports = { audit, notifyStudent };
