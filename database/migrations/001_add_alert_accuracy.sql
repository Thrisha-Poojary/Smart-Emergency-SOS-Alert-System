-- Migration 001: Add one-time GPS accuracy (in meters) to alerts table
-- Safe & idempotent for MySQL 8.x

USE smart_emergency_sos;

SET @col_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'alerts'
    AND COLUMN_NAME = 'accuracy_meters'
);

SET @migration_sql := IF(
  @col_exists = 0,
  'ALTER TABLE alerts ADD COLUMN accuracy_meters DECIMAL(10, 2) NULL AFTER longitude',
  'SELECT ''Column accuracy_meters already exists'' AS migration_status'
);

PREPARE migration_stmt FROM @migration_sql;
EXECUTE migration_stmt;
DEALLOCATE PREPARE migration_stmt;
