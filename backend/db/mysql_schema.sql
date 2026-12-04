-- Skema MySQL (Siap Impor ke phpMyAdmin)
-- Sistem Informasi Barbershop Kota Pangkalpinang (PangkalBarber)

CREATE DATABASE IF NOT EXISTS db_barbershop_pangkalpinang
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE db_barbershop_pangkalpinang;

CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(60) NOT NULL UNIQUE,
  email VARCHAR(120) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'admin',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(100) NOT NULL UNIQUE,
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS districts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  center_lat DECIMAL(10, 6) NOT NULL,
  center_lng DECIMAL(10, 6) NOT NULL
);

CREATE TABLE IF NOT EXISTS barbershops (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  district_id INT NOT NULL,
  name VARCHAR(160) NOT NULL,
  owner_name VARCHAR(120) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  address TEXT NOT NULL,
  subdistrict VARCHAR(100) NOT NULL DEFAULT '',
  latitude DECIMAL(10, 6) NOT NULL,
  longitude DECIMAL(10, 6) NOT NULL,
  opening_hours VARCHAR(120) NOT NULL DEFAULT '',
  open_hour_num TINYINT NOT NULL DEFAULT 10,
  close_hour_num TINYINT NOT NULL DEFAULT 21,
  phone_whatsapp VARCHAR(40) NOT NULL DEFAULT '',
  instagram VARCHAR(80) NOT NULL DEFAULT '',
  haircut_styles VARCHAR(255) NOT NULL DEFAULT 'Fade, Undercut, Pompadour, Classic Cut',
  price_min INT NOT NULL DEFAULT 0,
  price_max INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  is_recommended TINYINT(1) NOT NULL DEFAULT 0,
  is_verified_location TINYINT(1) NOT NULL DEFAULT 1,
  data_source_note VARCHAR(255) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_barbershops_category FOREIGN KEY (category_id) REFERENCES categories(id),
  CONSTRAINT fk_barbershops_district FOREIGN KEY (district_id) REFERENCES districts(id)
);

CREATE TABLE IF NOT EXISTS services (
  id INT AUTO_INCREMENT PRIMARY KEY,
  barbershop_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  service_category VARCHAR(60) NOT NULL DEFAULT 'Haircut',
  duration_minutes INT NOT NULL DEFAULT 30,
  price INT NOT NULL,
  description TEXT NOT NULL,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  is_signature TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_services_barbershop FOREIGN KEY (barbershop_id) REFERENCES barbershops(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS facilities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(100) NOT NULL UNIQUE,
  description VARCHAR(255) NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS barbershop_facilities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  barbershop_id INT NOT NULL,
  facility_id INT NOT NULL,
  UNIQUE KEY uq_barbershop_facility (barbershop_id, facility_id),
  CONSTRAINT fk_bf_barbershop FOREIGN KEY (barbershop_id) REFERENCES barbershops(id) ON DELETE CASCADE,
  CONSTRAINT fk_bf_facility FOREIGN KEY (facility_id) REFERENCES facilities(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS photos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  barbershop_id INT NOT NULL,
  image_url VARCHAR(255) NOT NULL,
  caption VARCHAR(200) NOT NULL DEFAULT '',
  photo_type VARCHAR(40) NOT NULL DEFAULT 'place',
  hairstyle_name VARCHAR(120) NOT NULL DEFAULT '',
  is_cover TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_photos_barbershop FOREIGN KEY (barbershop_id) REFERENCES barbershops(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  barbershop_id INT NOT NULL,
  reviewer_name VARCHAR(100) NOT NULL,
  rating TINYINT NOT NULL,
  service_quality_rating TINYINT NOT NULL DEFAULT 5,
  favorite_service VARCHAR(120) NOT NULL DEFAULT '',
  comment TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reviews_barbershop FOREIGN KEY (barbershop_id) REFERENCES barbershops(id) ON DELETE CASCADE
);
