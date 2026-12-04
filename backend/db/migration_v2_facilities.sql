-- File Migrasi SQL Non-Destruktif (MySQL / phpMyAdmin)
-- Menambahkan normalisasi tabel fasilitas (facilities, barbershop_facilities),
-- kolom verifikasi koordinat lokasi (is_verified_location), dan nama model rambut (hairstyle_name)
-- tanpa menghapus atau merusak data barbershop yang sudah ada.

USE db_barbershop_pangkalpinang;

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

-- Tambahkan kolom verifikasi titik peta dan informasi gaya rambut apabila belum ada
ALTER TABLE barbershops
  ADD COLUMN IF NOT EXISTS is_verified_location TINYINT(1) NOT NULL DEFAULT 1 AFTER is_recommended;

ALTER TABLE photos
  ADD COLUMN IF NOT EXISTS hairstyle_name VARCHAR(120) NOT NULL DEFAULT '' AFTER photo_type;
