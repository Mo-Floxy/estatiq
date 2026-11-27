-- ESTATIQ database schema (MySQL 8.0 recommended; MySQL 5.7+ works for JSON columns).
-- Create the database first: CREATE DATABASE estatiq CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- Then: mysql -u root -p estatiq < sql/schema.sql

SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS property_categories (
  id          VARCHAR(50) NOT NULL,
  slug        VARCHAR(50) NOT NULL,
  name        VARCHAR(100) NOT NULL,
  icon        VARCHAR(50) NOT NULL DEFAULT '',
  image       VARCHAR(1000) NULL,
  description TEXT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_property_categories_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id            VARCHAR(36) NOT NULL,
  name          VARCHAR(80) NOT NULL,
  email         VARCHAR(191) NOT NULL,
  password_hash VARCHAR(255) NULL,
  role          ENUM('user', 'agent', 'admin') NOT NULL DEFAULT 'user',
  phone         VARCHAR(30) NOT NULL DEFAULT '',
  avatar        VARCHAR(1000) NULL,
  is_demo       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agents (
  id         VARCHAR(36) NOT NULL,
  user_id    VARCHAR(36) NULL,
  name       VARCHAR(80) NOT NULL,
  title      VARCHAR(100) NOT NULL DEFAULT 'Property Advisor',
  location   VARCHAR(120) NOT NULL DEFAULT '',
  experience INT UNSIGNED NOT NULL DEFAULT 0,
  phone      VARCHAR(30) NOT NULL DEFAULT '',
  email      VARCHAR(191) NULL,
  image      VARCHAR(1000) NULL,
  bio        TEXT NULL,
  is_demo    BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_agents_user_id (user_id),
  KEY idx_agents_email (email),
  CONSTRAINT fk_agents_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS properties (
  id              VARCHAR(36) NOT NULL,
  title           VARCHAR(160) NOT NULL,
  description     TEXT NOT NULL,
  price           DECIMAL(14, 2) NOT NULL,
  currency        CHAR(3) NOT NULL DEFAULT 'USD',
  listing_type    ENUM('buy', 'rent') NOT NULL,
  category_id     VARCHAR(50) NOT NULL,
  property_type   VARCHAR(100) NOT NULL DEFAULT '',
  address         VARCHAR(255) NOT NULL,
  city            VARCHAR(100) NOT NULL DEFAULT '',
  country         VARCHAR(100) NOT NULL DEFAULT '',
  state           VARCHAR(100) NOT NULL DEFAULT '',
  bedrooms        INT UNSIGNED NOT NULL DEFAULT 0,
  bathrooms       INT UNSIGNED NOT NULL DEFAULT 0,
  size            DECIMAL(10, 2) NOT NULL DEFAULT 0,
  latitude        DECIMAL(10, 7) NULL,
  longitude       DECIMAL(10, 7) NULL,
  features        JSON NULL,
  panoramas       JSON NULL,
  agent_id        VARCHAR(36) NULL,
  status          ENUM('pending_approval', 'published', 'rejected', 'archived') NOT NULL DEFAULT 'pending_approval',
  approval_status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  rejection_reason VARCHAR(500) NULL,
  featured        BOOLEAN NOT NULL DEFAULT FALSE,
  -- approval_status controls publication; verified means a real-world review happened.
  verified        BOOLEAN NOT NULL DEFAULT FALSE,
  -- demo rows are clearly-labelled sample data (seed script sets this to TRUE).
  demo            BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_properties_location (city, country),
  KEY idx_properties_listing_type (listing_type),
  KEY idx_properties_category_id (category_id),
  KEY idx_properties_price (price),
  KEY idx_properties_status (status),
  KEY idx_properties_featured (featured),
  KEY idx_properties_agent_id (agent_id),
  KEY idx_properties_created_at (created_at),
  CONSTRAINT fk_properties_category FOREIGN KEY (category_id) REFERENCES property_categories (id) ON DELETE RESTRICT,
  CONSTRAINT fk_properties_agent FOREIGN KEY (agent_id) REFERENCES agents (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS property_images (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  property_id VARCHAR(36) NOT NULL,
  url         VARCHAR(1000) NOT NULL,
  alt_text    VARCHAR(255) NOT NULL DEFAULT '',
  is_primary  BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order  INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_property_images_property_id (property_id),
  CONSTRAINT fk_property_images_property FOREIGN KEY (property_id) REFERENCES properties (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS property_amenities (
  property_id VARCHAR(36) NOT NULL,
  amenity     VARCHAR(100) NOT NULL,
  PRIMARY KEY (property_id, amenity),
  CONSTRAINT fk_property_amenities_property FOREIGN KEY (property_id) REFERENCES properties (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS favorites (
  user_id     VARCHAR(36) NOT NULL,
  property_id VARCHAR(36) NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, property_id),
  KEY idx_favorites_user_id (user_id),
  KEY idx_favorites_property_id (property_id),
  CONSTRAINT fk_favorites_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_favorites_property FOREIGN KEY (property_id) REFERENCES properties (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS property_comparisons (
  user_id     VARCHAR(36) NOT NULL,
  property_id VARCHAR(36) NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, property_id),
  KEY idx_comparisons_user_id (user_id),
  KEY idx_comparisons_property_id (property_id),
  CONSTRAINT fk_comparisons_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_comparisons_property FOREIGN KEY (property_id) REFERENCES properties (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inquiries (
  id           VARCHAR(36) NOT NULL,
  property_id  VARCHAR(36) NULL,
  agent_id     VARCHAR(36) NULL,
  user_id      VARCHAR(36) NULL,
  name         VARCHAR(80) NOT NULL,
  email        VARCHAR(191) NOT NULL,
  subject      VARCHAR(160) NOT NULL DEFAULT '',
  message      TEXT NOT NULL,
  status       ENUM('pending', 'contacted', 'resolved', 'closed') NOT NULL DEFAULT 'pending',
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_inquiries_status (status),
  KEY idx_inquiries_email (email),
  KEY idx_inquiries_property_id (property_id),
  CONSTRAINT fk_inquiries_property FOREIGN KEY (property_id) REFERENCES properties (id) ON DELETE SET NULL,
  CONSTRAINT fk_inquiries_agent FOREIGN KEY (agent_id) REFERENCES agents (id) ON DELETE SET NULL,
  CONSTRAINT fk_inquiries_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS viewing_appointments (
  id           VARCHAR(36) NOT NULL,
  property_id  VARCHAR(36) NULL,
  agent_id     VARCHAR(36) NULL,
  user_id      VARCHAR(36) NULL,
  name         VARCHAR(80) NOT NULL,
  email        VARCHAR(191) NOT NULL,
  phone        VARCHAR(30) NOT NULL DEFAULT '',
  date         DATE NOT NULL,
  time         TIME NOT NULL,
  message      TEXT NULL,
  status       ENUM('pending', 'confirmed', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_appointments_date (date),
  KEY idx_appointments_status (status),
  KEY idx_appointments_email (email),
  CONSTRAINT fk_appointments_property FOREIGN KEY (property_id) REFERENCES properties (id) ON DELETE SET NULL,
  CONSTRAINT fk_appointments_agent FOREIGN KEY (agent_id) REFERENCES agents (id) ON DELETE SET NULL,
  CONSTRAINT fk_appointments_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
