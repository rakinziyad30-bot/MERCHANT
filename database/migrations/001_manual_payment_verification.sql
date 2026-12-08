-- Migration 001: Manual Payment Verification System
-- Safe, non-destructive migration preserving existing data in merchant_db

USE merchant_db;

-- 1. Upgrade payments table:
--    - Rename transaction_ref -> payment_reference (avoid duplicate reference columns)
--    - Support PENDING, VERIFYING, PAID, REJECTED, EXPIRED, REFUNDED
--    - Support manual payment methods while retaining legacy simulated values for existing rows
--    - Add expires_at, submitted_at, verified_at, verified_by, rejection_reason

ALTER TABLE payments
  CHANGE COLUMN transaction_ref payment_reference VARCHAR(80) NOT NULL,
  MODIFY COLUMN payment_method ENUM(
    'BANK_TRANSFER',
    'EWALLET_MANUAL',
    'VIRTUAL_ACCOUNT',
    'CARD_SIMULATED',
    'BANK_TRANSFER_SIMULATED',
    'EWALLET_SIMULATED'
  ) NOT NULL,
  MODIFY COLUMN status ENUM(
    'PENDING',
    'VERIFYING',
    'PAID',
    'SIMULATED_PAID',
    'REJECTED',
    'EXPIRED',
    'REFUNDED',
    'FAILED'
  ) NOT NULL DEFAULT 'PENDING';

UPDATE payments SET status = 'PAID' WHERE status = 'SIMULATED_PAID';
UPDATE payments SET status = 'REJECTED' WHERE status = 'FAILED';

ALTER TABLE payments
  MODIFY COLUMN status ENUM(
    'PENDING',
    'VERIFYING',
    'PAID',
    'REJECTED',
    'EXPIRED',
    'REFUNDED'
  ) NOT NULL DEFAULT 'PENDING',
  ADD COLUMN expires_at TIMESTAMP NULL AFTER payment_reference,
  ADD COLUMN submitted_at TIMESTAMP NULL AFTER expires_at,
  ADD COLUMN verified_at TIMESTAMP NULL AFTER paid_at,
  ADD COLUMN verified_by BIGINT UNSIGNED NULL AFTER verified_at,
  ADD COLUMN rejection_reason TEXT NULL AFTER verified_by,
  ADD KEY idx_payments_status (status),
  ADD KEY idx_payments_expires_at (expires_at),
  ADD CONSTRAINT fk_payments_verified_by
    FOREIGN KEY (verified_by) REFERENCES users (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE;

UPDATE payments
  SET verified_at = COALESCE(paid_at, created_at),
      expires_at = DATE_ADD(created_at, INTERVAL 24 HOUR)
  WHERE status = 'PAID' AND verified_at IS NULL;

-- Ensure orders.status defaults to PENDING (separate fulfillment from payment)
ALTER TABLE orders
  MODIFY COLUMN status ENUM(
    'PENDING',
    'PAID',
    'PROCESSING',
    'PARTIALLY_SHIPPED',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED'
  ) NOT NULL DEFAULT 'PENDING';

-- 2. Payment proof records
CREATE TABLE IF NOT EXISTS payment_proofs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  payment_id BIGINT UNSIGNED NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size INT UNSIGNED NOT NULL,
  notes VARCHAR(500) NULL,
  uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  verification_status ENUM('VERIFYING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'VERIFYING',
  rejection_reason TEXT NULL,
  verified_by BIGINT UNSIGNED NULL,
  verified_at TIMESTAMP NULL,
  PRIMARY KEY (id),
  KEY idx_payment_proofs_payment_id (payment_id),
  KEY idx_payment_proofs_status (verification_status),
  CONSTRAINT fk_payment_proofs_payment
    FOREIGN KEY (payment_id) REFERENCES payments (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_payment_proofs_verified_by
    FOREIGN KEY (verified_by) REFERENCES users (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Store-level payment verification allocations (supports single & multi-store checkout)
CREATE TABLE IF NOT EXISTS store_payment_verifications (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  payment_id BIGINT UNSIGNED NOT NULL,
  store_order_id BIGINT UNSIGNED NOT NULL,
  store_id BIGINT UNSIGNED NOT NULL,
  allocated_amount DECIMAL(12, 2) NOT NULL,
  verification_status ENUM('PENDING', 'VERIFYING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  rejection_reason TEXT NULL,
  verified_by BIGINT UNSIGNED NULL,
  verified_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_spv_store_order (store_order_id),
  KEY idx_spv_payment_id (payment_id),
  KEY idx_spv_store_id (store_id),
  KEY idx_spv_status (verification_status),
  CONSTRAINT fk_spv_payment
    FOREIGN KEY (payment_id) REFERENCES payments (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_spv_store_order
    FOREIGN KEY (store_order_id) REFERENCES store_orders (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_spv_store
    FOREIGN KEY (store_id) REFERENCES stores (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_spv_verified_by
    FOREIGN KEY (verified_by) REFERENCES users (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Backfill store_payment_verifications for any existing store_orders
INSERT INTO store_payment_verifications
  (payment_id, store_order_id, store_id, allocated_amount, verification_status, verified_at)
SELECT
  p.id,
  so.id,
  so.store_id,
  so.total_amount,
  CASE WHEN p.status = 'PAID' THEN 'APPROVED' ELSE 'PENDING' END,
  CASE WHEN p.status = 'PAID' THEN COALESCE(p.verified_at, p.created_at) ELSE NULL END
FROM store_orders so
JOIN payments p ON p.order_id = so.order_id
LEFT JOIN store_payment_verifications spv ON spv.store_order_id = so.id
WHERE spv.id IS NULL;

-- 4. Payment history timeline events
CREATE TABLE IF NOT EXISTS payment_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  payment_id BIGINT UNSIGNED NOT NULL,
  store_id BIGINT UNSIGNED NULL,
  actor_user_id BIGINT UNSIGNED NULL,
  event_type VARCHAR(60) NOT NULL,
  status VARCHAR(30) NOT NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT NULL,
  rejection_reason TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_payment_events_payment_id (payment_id),
  KEY idx_payment_events_created_at (created_at),
  CONSTRAINT fk_payment_events_payment
    FOREIGN KEY (payment_id) REFERENCES payments (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_payment_events_store
    FOREIGN KEY (store_id) REFERENCES stores (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT fk_payment_events_actor
    FOREIGN KEY (actor_user_id) REFERENCES users (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Backfill initial timeline event for existing payments
INSERT INTO payment_events (payment_id, event_type, status, title, description, created_at)
SELECT
  p.id,
  'PAYMENT_CREATED',
  p.status,
  'Payment Created',
  CONCAT('Payment reference ', p.payment_reference, ' created.'),
  p.created_at
FROM payments p
LEFT JOIN payment_events pe ON pe.payment_id = p.id
WHERE pe.id IS NULL;
