-- ============================================================
-- Taal Vista Hotel — TiDB / MySQL schema
-- Run via:  node scripts/setup-tidb.mjs   (seeds data too)
-- or paste into TiDB Cloud SQL editor.
-- ============================================================

CREATE TABLE IF NOT EXISTS settings (
  skey   VARCHAR(100) PRIMARY KEY,
  svalue TEXT
) ENGINE=InnoDB;

-- binary settings (uploaded QR image etc.)
CREATE TABLE IF NOT EXISTS settings_bin (
  skey  VARCHAR(100) PRIMARY KEY,
  sdata MEDIUMBLOB,
  smime VARCHAR(80)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rooms (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  slug          VARCHAR(80) UNIQUE,
  name          VARCHAR(160),
  display_name  VARCHAR(160),
  wing          VARCHAR(120),
  description   VARCHAR(300),
  image         VARCHAR(300),
  image_data    LONGBLOB NULL,             -- admin-uploaded photo (serverless has no fs)
  image_mime    VARCHAR(80) NULL,
  image_ver     INT NULL,                  -- cache-bust token, bumped on upload
  original_rate DECIMAL(10,2) DEFAULT 0,
  promo_rate    DECIMAL(10,2) DEFAULT 0,
  is_bookable   TINYINT DEFAULT 1,
  sort          INT DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bookings (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  ref              VARCHAR(40) UNIQUE,
  first_name       VARCHAR(100),
  last_name        VARCHAR(100),
  email            VARCHAR(190),
  phone            VARCHAR(60),
  room_type        VARCHAR(80),
  room_name        VARCHAR(160),
  checkin          DATE,
  checkout         DATE,
  nights           INT,
  adults           INT,
  children         INT,
  rooms_qty        INT,
  special_requests TEXT,
  total            DECIMAL(12,2) DEFAULT 0,
  payment_method   VARCHAR(30) NULL,
  proof_file       VARCHAR(190) NULL,   -- filename shown in admin
  proof_data       MEDIUMBLOB NULL,     -- file bytes (serverless storage)
  proof_mime       VARCHAR(80) NULL,
  status           ENUM('pending','confirmed','declined','cancelled') DEFAULT 'pending',
  created_at       DATETIME,
  updated_at       DATETIME NULL,
  INDEX idx_status (status),
  INDEX idx_created (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS messages (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(120),
  email      VARCHAR(190),
  phone      VARCHAR(60),
  subject    VARCHAR(190),
  message    TEXT,
  created_at DATETIME
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admins (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(60) UNIQUE,
  password_hash VARCHAR(255),
  created_at    DATETIME
) ENGINE=InnoDB;
