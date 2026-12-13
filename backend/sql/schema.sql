-- CertiChain MySQL schema (MySQL 8+).
-- Covers every information group in requirement section 9. Personal data lives ONLY here,
-- never on the blockchain (requirement 6.3).

SET NAMES utf8mb4;

-- Users: name, email, login details, role, account status
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role          ENUM('student','faculty','admin') NOT NULL,
  status        ENUM('pending','active','disabled') NOT NULL DEFAULT 'pending',
  student_id    VARCHAR(40) NULL UNIQUE,          -- links a student account to its student record
  last_login_at DATETIME NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Student records: student ID, name (course / year / result are certified per certificate)
CREATE TABLE IF NOT EXISTS students (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id  VARCHAR(40) NOT NULL UNIQUE,
  name        VARCHAR(120) NOT NULL,
  email       VARCHAR(190) NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Bulk upload batches (requirement 6.11)
CREATE TABLE IF NOT EXISTS batches (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  faculty_id   INT UNSIGNED NOT NULL,
  total        INT UNSIGNED NOT NULL DEFAULT 0,
  processed    INT UNSIGNED NOT NULL DEFAULT 0,
  failed       INT UNSIGNED NOT NULL DEFAULT 0,
  status       ENUM('processing','completed','completed_with_errors') NOT NULL DEFAULT 'processing',
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (faculty_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Certificates: random certificate ID, student reference, file hash, metadata hash, issue date, status.
-- Certified details are snapshotted on the row so the metadata hash stays reproducible.
CREATE TABLE IF NOT EXISTS certificates (
  id                 INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cert_id            VARCHAR(32) NULL UNIQUE,     -- assigned only after admin approval
  student_ref        INT UNSIGNED NOT NULL,
  student_id         VARCHAR(40) NOT NULL,
  student_name       VARCHAR(120) NOT NULL,
  course             VARCHAR(160) NOT NULL,
  academic_year      VARCHAR(20) NOT NULL,
  result             VARCHAR(60) NOT NULL,
  institution        VARCHAR(160) NULL,           -- issuing institution name, fixed at issue time
  status            ENUM('draft','pending_approval','rejected','issuing','issued','revoked','superseded')
                     NOT NULL DEFAULT 'pending_approval',
  submitted_by       INT UNSIGNED NOT NULL,
  submitted_at       DATETIME NULL,
  decided_by         INT UNSIGNED NULL,
  decided_at         DATETIME NULL,
  rejection_reason   VARCHAR(500) NULL,
  pdf_hash           CHAR(64) NULL,               -- SHA-256 (hex) of the FINAL PDF, QR included
  metadata_hash      CHAR(64) NULL,               -- SHA-256 (hex) of canonical metadata
  issue_date         DATE NULL,
  issued_at          DATETIME NULL,
  chain_tx_hash      CHAR(66) NULL,
  revoked_by         INT UNSIGNED NULL,
  revoked_at         DATETIME NULL,
  revoke_reason      VARCHAR(500) NULL,
  replaces_id        INT UNSIGNED NULL,           -- this certificate corrects an older one
  replaced_by_id     INT UNSIGNED NULL,           -- set on the old certificate when superseded
  correction_reason  VARCHAR(500) NULL,
  batch_id           INT UNSIGNED NULL,
  created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_cert_status (status),
  INDEX idx_cert_student (student_id),
  INDEX idx_cert_course (course),
  INDEX idx_cert_issue_date (issue_date),
  FOREIGN KEY (student_ref)    REFERENCES students(id),
  FOREIGN KEY (submitted_by)   REFERENCES users(id),
  FOREIGN KEY (decided_by)     REFERENCES users(id),
  FOREIGN KEY (revoked_by)     REFERENCES users(id),
  FOREIGN KEY (replaces_id)    REFERENCES certificates(id),
  FOREIGN KEY (replaced_by_id) REFERENCES certificates(id),
  FOREIGN KEY (batch_id)       REFERENCES batches(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Certificate files: encrypted file location and access details
CREATE TABLE IF NOT EXISTS certificate_files (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  certificate_id  INT UNSIGNED NOT NULL,
  kind            ENUM('source','final') NOT NULL,  -- faculty upload / issued PDF with QR
  storage_key     VARCHAR(100) NOT NULL UNIQUE,     -- random file name inside STORAGE_DIR
  mime_type       VARCHAR(60) NOT NULL,
  original_name   VARCHAR(255) NULL,
  size_bytes      INT UNSIGNED NOT NULL,
  sha256          CHAR(64) NOT NULL,                -- hash of the plaintext
  encryption      VARCHAR(20) NOT NULL DEFAULT 'aes-256-gcm',
  access_policy   VARCHAR(60) NOT NULL,             -- who may read it, e.g. 'owner-student,admin'
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_cert_kind (certificate_id, kind),
  FOREIGN KEY (certificate_id) REFERENCES certificates(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Approval history: faculty submitter, admin approver, decision, reason, date/time
CREATE TABLE IF NOT EXISTS approval_history (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  certificate_id  INT UNSIGNED NOT NULL,
  action          ENUM('submitted','approved','rejected','revoked','reissue_requested','superseded') NOT NULL,
  actor_id        INT UNSIGNED NOT NULL,
  reason          VARCHAR(500) NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ah_cert (certificate_id),
  FOREIGN KEY (certificate_id) REFERENCES certificates(id),
  FOREIGN KEY (actor_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- OCR results: extracted fields and confidence (requirement 6.9)
CREATE TABLE IF NOT EXISTS ocr_results (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  certificate_id    INT UNSIGNED NOT NULL UNIQUE,
  extracted_fields  JSON NOT NULL,     -- {"studentName": {"value": "...", "confidence": 0.93}, ...}
  corrected_fields  JSON NULL,         -- fields the faculty changed
  engine            VARCHAR(40) NOT NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (certificate_id) REFERENCES certificates(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- AI risk results: risk level and reasons (requirement 6.10, advisory only)
CREATE TABLE IF NOT EXISTS risk_assessments (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  certificate_id  INT UNSIGNED NOT NULL,
  risk_level      ENUM('low','medium','high') NOT NULL,
  reasons         JSON NOT NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_risk_cert (certificate_id),
  FOREIGN KEY (certificate_id) REFERENCES certificates(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Bulk upload items: per-certificate status and errors (requirement 6.11)
CREATE TABLE IF NOT EXISTS batch_items (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  batch_id        INT UNSIGNED NOT NULL,
  row_no          INT UNSIGNED NOT NULL,
  file_name       VARCHAR(255) NULL,
  status          ENUM('queued','processing','succeeded','failed') NOT NULL DEFAULT 'queued',
  error           VARCHAR(500) NULL,
  attempts        INT UNSIGNED NOT NULL DEFAULT 0,
  certificate_id  INT UNSIGNED NULL,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (batch_id) REFERENCES batches(id),
  FOREIGN KEY (certificate_id) REFERENCES certificates(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Share links: token, certificate, visibility, expiry, view count, cancellation (requirement 6.5)
CREATE TABLE IF NOT EXISTS share_links (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  token_hash      CHAR(64) NOT NULL UNIQUE,   -- SHA-256 of the token; the raw token is never stored
  certificate_id  INT UNSIGNED NOT NULL,
  created_by      INT UNSIGNED NOT NULL,
  visible_fields  JSON NOT NULL,
  expires_at      DATETIME NULL,
  view_count      INT UNSIGNED NOT NULL DEFAULT 0,
  cancelled_at    DATETIME NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (certificate_id) REFERENCES certificates(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Verification history: certificate ID, method, result, date/time (requirement 6.13)
CREATE TABLE IF NOT EXISTS verification_logs (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cert_id         VARCHAR(64) NOT NULL,       -- as entered; may not exist
  certificate_id  INT UNSIGNED NULL,
  method          ENUM('qr','link','id','pdf_upload') NOT NULL,
  result          ENUM('valid','hash_mismatch','revoked','superseded','not_found') NOT NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_vl_cert (cert_id),
  INDEX idx_vl_time (created_at),
  FOREIGN KEY (certificate_id) REFERENCES certificates(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Audit history: user, action, affected record, date/time (requirement 6.13)
CREATE TABLE IF NOT EXISTS audit_logs (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id      INT UNSIGNED NULL,
  action       VARCHAR(60) NOT NULL,
  entity_type  VARCHAR(40) NOT NULL,
  entity_id    VARCHAR(64) NULL,
  details      JSON NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_time (created_at),
  INDEX idx_audit_entity (entity_type, entity_id),
  FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Notifications to students: issued / revoked / reissued (requirement 6.14)
CREATE TABLE IF NOT EXISTS notifications (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id      VARCHAR(40) NOT NULL,         -- seen once the student has an account
  type            ENUM('issued','revoked','reissued') NOT NULL,
  message         VARCHAR(500) NOT NULL,
  certificate_id  INT UNSIGNED NULL,
  read_at         DATETIME NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_notif_student (student_id),
  FOREIGN KEY (certificate_id) REFERENCES certificates(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
