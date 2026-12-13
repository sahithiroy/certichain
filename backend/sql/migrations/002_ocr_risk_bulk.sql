-- Phase 3: OCR signals, bulk-upload item data, risk lookups.

-- Format signals found by OCR (institution name present, page count, text layer...) used by the risk check
ALTER TABLE ocr_results
  ADD COLUMN signals JSON NULL AFTER corrected_fields,
  ADD COLUMN mean_confidence DECIMAL(5,2) NULL AFTER engine;

-- Each bulk item keeps its own encrypted file and fields until it becomes a submission, so a
-- failed item can be retried with corrected details.
ALTER TABLE batch_items
  ADD COLUMN fields JSON NULL AFTER file_name,
  ADD COLUMN storage_key VARCHAR(100) NULL AFTER fields,
  ADD COLUMN mime_type VARCHAR(60) NULL AFTER storage_key,
  ADD UNIQUE KEY uq_batch_row (batch_id, row_no);

ALTER TABLE batches
  ADD COLUMN manifest_name VARCHAR(255) NULL AFTER faculty_id;

-- Duplicate checks look up certificates by student + course + year, and source files by hash
CREATE INDEX idx_cert_dup ON certificates (student_id, course, academic_year);
CREATE INDEX idx_file_sha ON certificate_files (sha256);

-- Drafts (uploaded, OCR done, not yet reviewed) exist before the student is known
ALTER TABLE certificates MODIFY student_ref INT UNSIGNED NULL;
