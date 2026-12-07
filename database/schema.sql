-- Smart Emergency SOS & Alert System
-- Phase 1: Initial MySQL Database Schema

CREATE DATABASE IF NOT EXISTS smart_emergency_sos
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE smart_emergency_sos;

-- 1. Users table: stores registered accounts and optional emergency profile details
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(191) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  blood_group VARCHAR(10) NULL,
  medical_notes TEXT NULL,
  address VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

-- 2. Emergency contacts table: each user manages their own trusted contacts
CREATE TABLE IF NOT EXISTS emergency_contacts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  relationship VARCHAR(60) NOT NULL,
  email VARCHAR(191) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_contacts_user_id (user_id),
  CONSTRAINT fk_contacts_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Alerts table: stores SOS triggers, status, and one-time location (never background tracking)
--    If location permission is denied or unavailable, SOS is still saved with NULL coordinates.
CREATE TABLE IF NOT EXISTS alerts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  status ENUM('ACTIVE', 'RESOLVED', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE',
  location_status ENUM('AVAILABLE', 'PERMISSION_DENIED', 'UNAVAILABLE') NOT NULL DEFAULT 'UNAVAILABLE',
  latitude DECIMAL(10, 8) NULL,
  longitude DECIMAL(11, 8) NULL,
  accuracy_meters DECIMAL(10, 2) NULL,
  maps_link VARCHAR(255) NULL,
  message TEXT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  triggered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP NULL,
  PRIMARY KEY (id),
  KEY idx_alerts_user_id (user_id),
  KEY idx_alerts_status (status),
  CONSTRAINT fk_alerts_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. Alert notifications table: tracks email dispatch attempts accurately
--    ACCEPTED_BY_SMTP means the mail server accepted the message for relay,
--    NOT a guarantee that the contact opened or read it.
CREATE TABLE IF NOT EXISTS alert_notifications (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  alert_id INT UNSIGNED NOT NULL,
  contact_id INT UNSIGNED NULL,
  contact_name VARCHAR(120) NOT NULL,
  contact_email VARCHAR(191) NOT NULL,
  delivery_status ENUM('ACCEPTED_BY_SMTP', 'SIMULATED', 'FAILED') NOT NULL,
  smtp_response VARCHAR(255) NULL,
  error_message TEXT NULL,
  sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notifications_alert_id (alert_id),
  CONSTRAINT fk_notifications_alert
    FOREIGN KEY (alert_id) REFERENCES alerts (id)
    ON DELETE CASCADE,
  CONSTRAINT fk_notifications_contact
    FOREIGN KEY (contact_id) REFERENCES emergency_contacts (id)
    ON DELETE SET NULL
) ENGINE=InnoDB;
