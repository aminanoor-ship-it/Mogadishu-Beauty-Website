CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role ENUM('customer','professional','admin') NOT NULL DEFAULT 'customer',
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  phone VARCHAR(20) NOT NULL UNIQUE COMMENT 'digits only',
  password_hash VARCHAR(100) NOT NULL,
  token_version INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'raised to sign out every session',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (role, full_name)
);

CREATE TABLE IF NOT EXISTS districts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(60) NOT NULL UNIQUE,
  parent VARCHAR(60) NULL COMMENT 'e.g. Madina is in Wadajir'
);

CREATE TABLE IF NOT EXISTS categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(60) NOT NULL,
  skill_label VARCHAR(60) NOT NULL COMMENT 'short name on the register form',
  description VARCHAR(160) NOT NULL,
  image VARCHAR(255) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS services (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id INT UNSIGNED NOT NULL,
  name VARCHAR(80) NOT NULL,
  price DECIMAL(8,2) NOT NULL,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS professionals (
  user_id INT UNSIGNED PRIMARY KEY,
  district_id INT UNSIGNED NOT NULL,
  photo VARCHAR(255) NULL,
  photo_tone ENUM('tan','sand') NOT NULL DEFAULT 'sand',
  listed_order INT NULL COMMENT 'position on the Professionals page; NULL = only under All professionals',
  home_order INT NULL COMMENT 'position on the Home page',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (district_id) REFERENCES districts(id)
);

CREATE TABLE IF NOT EXISTS professional_categories (
  professional_id INT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NOT NULL,
  featured_order INT NULL COMMENT 'position on the Featured services card',
  PRIMARY KEY (professional_id, category_id),
  FOREIGN KEY (professional_id) REFERENCES professionals(user_id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS professional_prices (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  professional_id INT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NOT NULL,
  name VARCHAR(80) NOT NULL,
  price DECIMAL(8,2) NOT NULL,
  FOREIGN KEY (professional_id) REFERENCES professionals(user_id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS designs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  professional_id INT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NOT NULL,
  title VARCHAR(80) NOT NULL,
  image VARCHAR(255) NOT NULL,
  price DECIMAL(8,2) NOT NULL,
  FOREIGN KEY (professional_id) REFERENCES professionals(user_id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

-- Name and price are copied in, so later price changes never alter an existing booking.
-- "active" is 1 or NULL; the unique key therefore stops two live bookings for one time slot.
CREATE TABLE IF NOT EXISTS bookings (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id INT UNSIGNED NOT NULL,
  professional_id INT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NOT NULL,
  service_name VARCHAR(80) NOT NULL,
  price DECIMAL(8,2) NOT NULL,
  appointment_at DATETIME NOT NULL COMMENT 'Mogadishu local time',
  status ENUM('pending','confirmed','declined','cancelled') NOT NULL DEFAULT 'pending',
  active TINYINT GENERATED ALWAYS AS (IF(status IN ('pending','confirmed'), 1, NULL)) VIRTUAL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY one_booking_per_slot (professional_id, appointment_at, active),
  INDEX (customer_id, status),
  FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (professional_id) REFERENCES professionals(user_id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE IF NOT EXISTS favorites (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NULL,
  professional_id INT UNSIGNED NULL,
  UNIQUE KEY (user_id, category_id),
  UNIQUE KEY (user_id, professional_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
  FOREIGN KEY (professional_id) REFERENCES professionals(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS password_resets (
  token_hash CHAR(64) PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
