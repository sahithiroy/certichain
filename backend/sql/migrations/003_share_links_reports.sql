-- Phase 4: share links, verification reports, analytics lookups.

-- The share-link token is looked up by its SHA-256 (token_hash). A copy encrypted with the
-- server's file key lets the student see and copy their link again later; the plain token
-- is never stored.
ALTER TABLE share_links
  ADD COLUMN token_enc VARBINARY(128) NULL AFTER token_hash;

-- Each verification gets an unguessable report token (stored as its SHA-256) so the employer can
-- download a verification report for that check. share_link_id records which share link was used.
ALTER TABLE verification_logs
  ADD COLUMN share_link_id INT UNSIGNED NULL AFTER certificate_id,
  ADD COLUMN pdf_checked TINYINT(1) NOT NULL DEFAULT 0 AFTER result,
  ADD COLUMN report_token_hash CHAR(64) NULL AFTER pdf_checked,
  ADD UNIQUE KEY uq_vl_report (report_token_hash),
  ADD INDEX idx_vl_result (result),
  ADD CONSTRAINT fk_vl_share FOREIGN KEY (share_link_id) REFERENCES share_links(id);

-- Dashboard summaries group certificates by issue and submission time
CREATE INDEX idx_cert_issued_at ON certificates (issued_at);
CREATE INDEX idx_cert_submitted_at ON certificates (submitted_at);
