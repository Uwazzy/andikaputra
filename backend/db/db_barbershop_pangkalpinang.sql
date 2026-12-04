-- Export SQL Siap Import ke phpMyAdmin / MySQL
-- Sistem Informasi Barbershop Kota Pangkalpinang (PangkalBarber)
-- Dihasilkan pada: 2026-12-04T13:37:53.759Z

SET FOREIGN_KEY_CHECKS = 0;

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


-- Data tabel `categories` (4 baris)
INSERT INTO `categories` (`id`, `name`, `slug`, `description`) VALUES (1, 'Modern Fade & Styling', 'modern-fade-styling', 'Spesialis skin fade, taper fade, French crop, undercut, dan styling rambut pria modern.');
INSERT INTO `categories` (`id`, `name`, `slug`, `description`) VALUES (2, 'Full Grooming & Care', 'full-grooming-care', 'Layanan lengkap potong rambut, cuci rambut, hot towel shave, pijat kepala, hingga creambath.');
INSERT INTO `categories` (`id`, `name`, `slug`, `description`) VALUES (3, 'Classic & Gentleman Cut', 'classic-gentleman-cut', 'Pangkas rambut klasik rapi, side part, slick back, dan perawatan jenggot & kumis.');
INSERT INTO `categories` (`id`, `name`, `slug`, `description`) VALUES (4, 'Barbersalon & Coloring', 'barbersalon-coloring', 'Perpaduan barbershop dan salon lengkap dengan layanan pewarnaan, perm, dan hair treatment.');

-- Data tabel `districts` (7 baris)
INSERT INTO `districts` (`id`, `name`, `center_lat`, `center_lng`) VALUES (1, 'Taman Sari', -2.1235, 106.1095);
INSERT INTO `districts` (`id`, `name`, `center_lat`, `center_lng`) VALUES (2, 'Rangkui', -2.1335, 106.113);
INSERT INTO `districts` (`id`, `name`, `center_lat`, `center_lng`) VALUES (3, 'Gerunggang', -2.1285, 106.1005);
INSERT INTO `districts` (`id`, `name`, `center_lat`, `center_lng`) VALUES (4, 'Gabek', -2.1045, 106.1185);
INSERT INTO `districts` (`id`, `name`, `center_lat`, `center_lng`) VALUES (5, 'Pangkal Balam', -2.104, 106.131);
INSERT INTO `districts` (`id`, `name`, `center_lat`, `center_lng`) VALUES (6, 'Girimaya', -2.1365, 106.1225);
INSERT INTO `districts` (`id`, `name`, `center_lat`, `center_lng`) VALUES (7, 'Bukit Intan', -2.152, 106.143);

-- Data tabel `facilities` (8 baris)
INSERT INTO `facilities` (`id`, `name`, `slug`, `description`) VALUES (1, 'Full AC', 'full-ac', 'Ruangan pangkas sejuk ber-AC untuk kenyamanan pelanggan.');
INSERT INTO `facilities` (`id`, `name`, `slug`, `description`) VALUES (2, 'Wi-Fi Gratis', 'wifi-gratis', 'Koneksi internet nirkabel gratis selama menunggu giliran.');
INSERT INTO `facilities` (`id`, `name`, `slug`, `description`) VALUES (3, 'Ruang Tunggu Nyaman', 'ruang-tunggu', 'Sofa atau kursi tunggu yang bersih dan tertata rapi.');
INSERT INTO `facilities` (`id`, `name`, `slug`, `description`) VALUES (4, 'Parkir Motor & Mobil', 'parkir-luas', 'Area parkir aman untuk kendaraan roda dua dan roda empat.');
INSERT INTO `facilities` (`id`, `name`, `slug`, `description`) VALUES (5, 'Pembayaran QRIS', 'qris', 'Menerima transaksi non-tunai melalui QRIS dan e-wallet.');
INSERT INTO `facilities` (`id`, `name`, `slug`, `description`) VALUES (6, 'Free Hair Wash', 'free-hair-wash', 'Layanan cuci rambut gratis setelah proses pencukuran.');
INSERT INTO `facilities` (`id`, `name`, `slug`, `description`) VALUES (7, 'Kopi & Minuman', 'minuman', 'Tersedia minuman hangat/dingin atau mini bar bagi pengunjung.');
INSERT INTO `facilities` (`id`, `name`, `slug`, `description`) VALUES (8, 'Alat Steril UV', 'alat-steril', 'Sterilisasi sisir, gunting, dan pisau cukur secara berkala.');

-- Data tabel `barbershops` (10 baris)
INSERT INTO `barbershops` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `haircut_styles`, `price_min`, `price_max`, `is_active`, `is_recommended`, `is_verified_location`, `data_source_note`, `created_at`, `updated_at`) VALUES (1, 2, 2, 'Mr. Roy Barbershop (Cabang Ahmad Yani)', 'Manajemen Mr. Roy Barbershop', 'Salah satu barbershop paling populer di pusat Kota Pangkalpinang dengan barber profesional, hasil potongan presisi, serta layanan lengkap mulai dari potong rambut, pijat kepala, pencukuran jenggot, hingga pewarnaan rambut.', 'Ruko Jl. Ahmad Yani Dalam No. 108 (Depan Asia Furniture / dekat Masjid Jamik), Kel. Masjid Jamik, Kec. Rangkui, Kota Pangkalpinang', 'Masjid Jamik', -2.1312, 106.1135, 'Setiap Hari 10.00–21.30 WIB', 10, 21, '', 'mr.roybarbershop', 'Mid Fade, Undercut, Pompadour, French Crop, Classic Taper', 30000, 85000, 1, 1, 1, 'Alamat, jam operasional, dan layanan terverifikasi dari direktori UMKM Kota Pangkalpinang.', '2026-12-04 13:37:53', '2026-12-04 13:37:53');
INSERT INTO `barbershops` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `haircut_styles`, `price_min`, `price_max`, `is_active`, `is_recommended`, `is_verified_location`, `data_source_note`, `created_at`, `updated_at`) VALUES (2, 2, 2, 'FI Barbershop (Cabang Solihin GP)', 'Manajemen FI Barbershop', 'Destinasi pangkas rambut modern di kawasan strategis Masjid Jamik / Solihin GP. Dikenal dengan pelayanan ramah, potongan rapi, ruang ber-AC nyaman, dan dukungan transaksi non-tunai QRIS.', 'Jl. Solihin GP No. 1B (Area Lampu Merah McDonald’s / Masjid Jamik), Kel. Masjid Jamik, Kec. Rangkui, Kota Pangkalpinang', 'Masjid Jamik', -2.1292, 106.1145, 'Setiap Hari 09.30–21.15 WIB', 9, 21, '', 'fibarbershop.pkp', 'Low Taper Fade, Quiff, Comma Hair, Side Part, Two Block', 35000, 90000, 1, 1, 1, 'Alamat Jl. Solihin GP dan jam operasional terverifikasi dari data lokal Pangkalpinang.', '2026-12-04 13:37:53', '2026-12-04 13:37:53');
INSERT INTO `barbershops` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `haircut_styles`, `price_min`, `price_max`, `is_active`, `is_recommended`, `is_verified_location`, `data_source_note`, `created_at`, `updated_at`) VALUES (3, 1, 2, 'Seriouscut Barbershop Pangkalpinang', 'Seriouscut Pangkalpinang', 'Barbershop dengan suasana lebih privat dan fokus pada detail potongan yang presisi tanpa terburu-buru. Cocok bagi pelanggan yang mengutamakan kerapian hairline, gradasi fade, dan konsultasi model rambut.', 'Jl. Pahlawan 12 Gang Duren, Kel. Keramat, Kec. Rangkui, Kota Pangkalpinang', 'Keramat', -2.1338, 106.1088, 'Setiap Hari 10.00–21.00 WIB', 10, 21, '', 'seriouscut.pkp', 'Skin Fade, Buzz Cut, French Crop, Mullet Taper, Textured Quiff', 45000, 110000, 1, 1, 1, 'Alamat Jl. Pahlawan 12 Gg. Duren dan standar tarif potong rambut Seriouscut.', '2026-12-04 13:37:53', '2026-12-04 13:37:53');
INSERT INTO `barbershops` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `haircut_styles`, `price_min`, `price_max`, `is_active`, `is_recommended`, `is_verified_location`, `data_source_note`, `created_at`, `updated_at`) VALUES (4, 3, 1, 'The One Barbershop', 'Pengelola The One Barbershop', 'Barbershop yang berlokasi di Jalan Balai kawasan Taman Sari, menawarkan layanan potong rambut pria dewasa dan anak-anak dengan harga terjangkau serta ruangan bersih dan sejuk.', 'Jl. Balai No. 53, Kel. Rawa Bangun, Kec. Taman Sari, Kota Pangkalpinang', 'Rawa Bangun', -2.1225, 106.1112, 'Setiap Hari 10.00–21.00 WIB', 10, 21, '', '', 'Classic Cut, Side Part, Slick Back, Taper Fade', 30000, 70000, 1, 0, 1, 'Alamat Jl. Balai No. 53 Rawa Bangun dari direktori barbershop Pangkalpinang.', '2026-12-04 13:37:53', '2026-12-04 13:37:53');
INSERT INTO `barbershops` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `haircut_styles`, `price_min`, `price_max`, `is_active`, `is_recommended`, `is_verified_location`, `data_source_note`, `created_at`, `updated_at`) VALUES (5, 4, 1, 'Rock N Rose (JC) Barber & Salon', 'Rock N Rose Barber & Salon', 'Mengusung konsep barbersalon di koridor Jalan Ahmad Yani Taman Sari yang melayani potong rambut modern, hair styling, coloring fashion, hingga perawatan rambut menyeluruh.', 'Jl. Ahmad Yani, Kel. Batin Tikal, Kec. Taman Sari, Kota Pangkalpinang', 'Batin Tikal', -2.1258, 106.1095, 'Setiap Hari 10.00–21.00 WIB', 10, 21, '', '', 'Comma Hair, Two Block, Korean Layer, Ash Coloring, Undercut', 35000, 150000, 1, 1, 1, 'Alamat Jl. Ahmad Yani Batin Tikal terverifikasi sebagai barbersalon di Taman Sari.', '2026-12-04 13:37:53', '2026-12-04 13:37:53');
INSERT INTO `barbershops` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `haircut_styles`, `price_min`, `price_max`, `is_active`, `is_recommended`, `is_verified_location`, `data_source_note`, `created_at`, `updated_at`) VALUES (6, 1, 3, 'Mr. Roy Barbershop (Cabang Gerunggang)', 'Manajemen Mr. Roy Barbershop', 'Outlet kedua Mr. Roy Barbershop di wilayah Kecamatan Gerunggang, memudahkan warga Bukit Merapin dan Pahlawan 12 mendapatkan standar potong rambut premium tanpa harus ke pusat kota.', 'Jl. Pahlawan 12 (Simpang Bengkel Karya Agung), Kel. Bukit Merapin, Kec. Gerunggang, Kota Pangkalpinang', 'Bukit Merapin', -2.1275, 106.1025, 'Setiap Hari 10.00–21.30 WIB', 10, 21, '', 'mr.roybarbershop', 'High Fade, Burst Fade, Pompadour, Executive Contour', 30000, 75000, 1, 1, 1, 'Outlet 2 Jl. Pahlawan 12 Kel. Bukit Merapin terverifikasi dari data lokal Babel.', '2026-12-04 13:37:53', '2026-12-04 13:37:53');
INSERT INTO `barbershops` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `haircut_styles`, `price_min`, `price_max`, `is_active`, `is_recommended`, `is_verified_location`, `data_source_note`, `created_at`, `updated_at`) VALUES (7, 3, 5, 'His Barber', 'Pengelola His Barber', 'Barbershop strategis di jalur utama RE. Martadinata Kecamatan Pangkal Balam. Melayani potong rambut pria, perapian jenggot, dan styling cepat untuk pekerja pelabuhan maupun warga sekitar.', 'Jl. RE. Martadinata, Kel. Rejosari, Kec. Pangkal Balam, Kota Pangkalpinang', 'Rejosari', -2.1045, 106.1295, 'Setiap Hari 10.00–21.00 WIB', 10, 21, '', '', 'Classic Side Part, Taper Cut, Crew Cut, Fade', 30000, 65000, 1, 0, 1, 'Alamat Jl. RE. Martadinata Rejosari Kec. Pangkal Balam dari direktori peta lokal.', '2026-12-04 13:37:53', '2026-12-04 13:37:53');
INSERT INTO `barbershops` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `haircut_styles`, `price_min`, `price_max`, `is_active`, `is_recommended`, `is_verified_location`, `data_source_note`, `created_at`, `updated_at`) VALUES (8, 1, 7, 'Brother Barbershop', 'Pengelola Brother Barbershop', 'Barbershop pilihan di kawasan Air Itam Kecamatan Bukit Intan (jalur menuju perkantoran Gubernur dan Bandara). Menyediakan potongan rambut modern dengan pelayanan santai dan nyaman.', 'Jl. Depati Hamzah, Kel. Air Itam, Kec. Bukit Intan, Kota Pangkalpinang', 'Air Itam', -2.1485, 106.1405, 'Setiap Hari 10.00–21.00 WIB', 10, 21, '', '', 'Low Fade, Taper, Mullet, Quiff, Classic Executive', 30000, 75000, 1, 0, 1, 'Alamat Jl. Depati Hamzah Air Itam Kec. Bukit Intan dari direktori barbershop lokal.', '2026-12-04 13:37:53', '2026-12-04 13:37:53');
INSERT INTO `barbershops` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `haircut_styles`, `price_min`, `price_max`, `is_active`, `is_recommended`, `is_verified_location`, `data_source_note`, `created_at`, `updated_at`) VALUES (9, 2, 6, 'Barberstuff', 'Pengelola Barberstuff', 'Barbershop modern yang berada di koridor utama Jalan Jenderal Sudirman Kelurahan Pasar Padi, Kecamatan Girimaya. Menawarkan potongan rapi, styling clay/pomade, dan fasilitas ruang tunggu yang nyaman.', 'Jl. Jenderal Sudirman, Kel. Pasar Padi, Kec. Girimaya, Kota Pangkalpinang', 'Pasar Padi', -2.1355, 106.1215, 'Setiap Hari 10.00–21.00 WIB', 10, 21, '', '', 'Skin Fade, Crop Cut, Ivy League, Undercut', 35000, 85000, 1, 1, 1, 'Alamat Jl. Jenderal Sudirman Pasar Padi Kec. Girimaya terverifikasi dari data lokal.', '2026-12-04 13:37:53', '2026-12-04 13:37:53');
INSERT INTO `barbershops` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `haircut_styles`, `price_min`, `price_max`, `is_active`, `is_recommended`, `is_verified_location`, `data_source_note`, `created_at`, `updated_at`) VALUES (10, 3, 4, 'Mr. Bro Barbershop', 'Pengelola Mr. Bro Barbershop', 'Barbershop andalan warga Kecamatan Gabek di Jalan Abdullah H. Seman. Menyediakan layanan pangkas rambut ramah kantong dengan kualitas rapi, tempat sejuk, dan parkir luas.', 'Jl. Abdullah H. Seman No. 72, Kel. Gabek Satu, Kec. Gabek, Kota Pangkalpinang', 'Gabek Satu', -2.1055, 106.118, 'Setiap Hari 10.00–21.00 WIB', 10, 21, '', '', 'Fade, Comma Hair, Undercut, Classic Side Part', 25000, 60000, 1, 0, 1, 'Alamat Jl. Abdullah H. Seman No. 72 Gabek Satu terverifikasi dari direktori Pangkalpinang.', '2026-12-04 13:37:53', '2026-12-04 13:37:53');

-- Data tabel `barbershop_facilities` (53 baris)
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (1, 1, 1);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (2, 1, 2);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (3, 1, 3);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (4, 1, 4);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (5, 1, 5);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (6, 1, 6);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (7, 1, 8);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (8, 2, 1);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (9, 2, 2);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (10, 2, 3);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (11, 2, 5);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (12, 2, 6);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (13, 2, 8);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (14, 3, 1);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (15, 3, 2);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (16, 3, 3);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (17, 3, 6);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (18, 3, 8);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (19, 4, 1);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (20, 4, 3);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (21, 4, 4);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (22, 4, 8);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (23, 5, 1);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (24, 5, 2);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (25, 5, 3);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (26, 5, 4);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (27, 5, 5);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (28, 5, 6);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (29, 6, 1);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (30, 6, 3);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (31, 6, 4);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (32, 6, 5);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (33, 6, 6);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (34, 6, 8);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (35, 7, 1);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (36, 7, 3);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (37, 7, 4);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (38, 7, 8);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (39, 8, 1);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (40, 8, 2);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (41, 8, 3);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (42, 8, 4);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (43, 8, 5);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (44, 9, 1);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (45, 9, 2);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (46, 9, 3);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (47, 9, 5);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (48, 9, 6);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (49, 9, 7);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (50, 10, 1);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (51, 10, 3);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (52, 10, 4);
INSERT INTO `barbershop_facilities` (`id`, `barbershop_id`, `facility_id`) VALUES (53, 10, 8);

-- Data tabel `services` (37 baris)
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (1, 1, 'Gentleman Haircut + Cuci + Pijat', 'Haircut', 40, 40000, 'Konsultasi gaya rambut, potong presisi, cuci rambut hangat, pijat kepala, dan styling pomade.', 1, 1, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (2, 1, 'Reguler Haircut', 'Haircut', 30, 30000, 'Potong rambut rapi tanpa cuci rambut dengan finishing sisir dan hair tonic.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (3, 1, 'Beard Trim & Hot Towel Shave', 'Shaving', 25, 30000, 'Perapian jenggot & kumis menggunakan handuk hangat dan pisau cukur steril.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (4, 1, 'Hair Coloring & Highlight', 'Hair Coloring', 60, 85000, 'Pewarnaan rambut pria dengan cat rambut tahan lama dan vitamin pelindung.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (5, 2, 'FI Signature Cut & Wash', 'Haircut', 40, 45000, 'Potong rambut sesuai bentuk wajah, cuci bersih, pijat ringan bahu, dan styling.', 1, 1, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (6, 2, 'Basic Haircut', 'Haircut', 30, 35000, 'Potong rambut cepat dan presisi dengan barber berpengalaman.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (7, 2, 'Hair Wash & Creambath Tonic', 'Hair Wash & Care', 25, 35000, 'Perawatan kulit kepala menyegarkan untuk mengurangi ketombe dan ketegangan.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (8, 2, 'Full Grooming Package (Cut + Shave + Spa)', 'Paket Grooming', 65, 90000, 'Paket komplit potong rambut, rapikan jenggot, cuci rambut, dan masker wajah.', 1, 1, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (9, 3, 'Signature Haircut (Cut + Wash + Styling)', 'Haircut', 45, 45000, 'Potong rambut detail sesuai SOP Seriouscut lengkap dengan cuci rambut dan clay/pomade.', 1, 1, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (10, 3, 'Hair Styling & Matte Clay Finish', 'Hair Styling', 20, 25000, 'Penataan rambut acara khusus dengan hair dryer dan matte clay premium.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (11, 3, 'Beard Grooming & Razor Line-Up', 'Shaving', 25, 35000, 'Membentuk garis jenggot simetris dengan teknik straight razor.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (12, 3, 'Hair Perm / Wave Styling', 'Hair Coloring', 90, 110000, 'Pengeritingan natural untuk tampilan rambut bervolume dan modern.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (13, 4, 'Dewasa Haircut + Tonic', 'Haircut', 30, 30000, 'Potong rambut rapi untuk pelajar, mahasiswa, dan pekerja kantoran.', 1, 1, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (14, 4, 'Kids Haircut', 'Haircut', 25, 25000, 'Potong rambut anak-anak dengan pendekatan sabar dan ramah.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (15, 4, 'Shaving Kumis & Jenggot', 'Shaving', 20, 20000, 'Cukur bersih dan rapi untuk tampilan profesional sehari-hari.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (16, 4, 'Cut + Wash + Creambath', 'Paket Grooming', 50, 70000, 'Paket lengkap potong rambut dan perawatan kesegaran kulit kepala.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (17, 5, 'Modern Cut & Styling', 'Haircut', 40, 40000, 'Potong rambut gaya Korea maupun barbershop modern dengan blow dry.', 1, 1, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (18, 5, 'Fashion Hair Coloring', 'Hair Coloring', 90, 150000, 'Pewarnaan rambut full/highlight dengan pilihan warna trend terkini.', 1, 1, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (19, 5, 'Hair Wash & Hair Mask Spa', 'Hair Wash & Care', 35, 55000, 'Perawatan kelembutan rambut pasca-pewarnaan atau styling harian.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (20, 5, 'Hair Styling Event / Wisuda', 'Hair Styling', 25, 35000, 'Penataan rambut tahan lama untuk acara formal.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (21, 6, 'Signature Cut + Cuci + Pijat', 'Haircut', 40, 40000, 'Standar pelayanan utama Mr. Roy dengan cuci rambut dan pijat relaksasi.', 1, 1, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (22, 6, 'Reguler Cut', 'Haircut', 30, 30000, 'Potong rambut cepat, rapi, dan presisi.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (23, 6, 'Shave & Beard Sculpting', 'Shaving', 25, 30000, 'Pencukuran bersih dan pembentukan garis jenggot.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (24, 6, 'Black Hair / Semir Uban Natural', 'Hair Coloring', 45, 75000, 'Pewarnaan hitam natural yang rata dan tidak mengiritasi kulit kepala.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (25, 7, 'Gentleman Cut & Tonic', 'Haircut', 35, 30000, 'Potong rambut rapi dengan finishing pomade dan tonic dingin.', 1, 1, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (26, 7, 'Cut + Hair Wash + Pijat', 'Paket Grooming', 45, 45000, 'Potong rambut lengkap cuci bersih dan pijat kepala.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (27, 7, 'Shave Kumis & Jenggot', 'Shaving', 20, 20000, 'Perapian kumis dan jenggot menggunakan pisau silet baru.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (28, 8, 'Brother Signature Cut', 'Haircut', 35, 35000, 'Potong rambut, konsultasi model, dan styling akhir.', 1, 1, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (29, 8, 'Reguler Haircut', 'Haircut', 30, 30000, 'Potongan rapi standar barbershop.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (30, 8, 'Cut + Wash + Steam Towel', 'Paket Grooming', 50, 55000, 'Potong rambut lengkap cuci rambut dan handuk hangat.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (31, 9, 'Barberstuff Complete Cut', 'Haircut', 40, 45000, 'Potong rambut, keramas, pijat leher, dan styling pomade/powder.', 1, 1, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (32, 9, 'Express Haircut', 'Haircut', 30, 35000, 'Potong rambut rapi tanpa keramas.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (33, 9, 'Hair Wash & Scalp Treatment', 'Hair Wash & Care', 25, 35000, 'Cuci rambut + vitamin kulit kepala.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (34, 9, 'Full Grooming + Beard Shave', 'Paket Grooming', 60, 85000, 'Perawatan rambut dan jenggot secara menyeluruh.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (35, 10, 'Potong Rambut Dewasa', 'Haircut', 30, 25000, 'Potong rambut rapi untuk segala model rambut pria.', 1, 1, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (36, 10, 'Potong Rambut + Cuci + Pomade', 'Paket Grooming', 40, 35000, 'Potong rambut lengkap dengan cuci bersih dan styling.', 1, 0, '2026-12-04 13:37:53');
INSERT INTO `services` (`id`, `barbershop_id`, `name`, `service_category`, `duration_minutes`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (37, 10, 'Cukur Jenggot & Kumis', 'Shaving', 20, 15000, 'Perapian kumis dan jenggot bersih.', 1, 0, '2026-12-04 13:37:53');

-- Data tabel `photos` (13 baris)
INSERT INTO `photos` (`id`, `barbershop_id`, `image_url`, `caption`, `photo_type`, `hairstyle_name`, `is_cover`, `created_at`) VALUES (1, 1, '/src/assets/images/hero_barbershop_pangkalpinang_1796391292201.jpg', 'Interior kursi cukur kulit dan cermin backlit Mr. Roy Barbershop', 'place', '', 1, '2026-12-04 13:37:53');
INSERT INTO `photos` (`id`, `barbershop_id`, `image_url`, `caption`, `photo_type`, `hairstyle_name`, `is_cover`, `created_at`) VALUES (2, 1, '/src/assets/images/barber_fade_haircut_1796391292649.jpg', 'Hasil potongan Mid Skin Fade rapi dengan finishing taper bersih', 'haircut', 'Mid Skin Fade', 0, '2026-12-04 13:37:53');
INSERT INTO `photos` (`id`, `barbershop_id`, `image_url`, `caption`, `photo_type`, `hairstyle_name`, `is_cover`, `created_at`) VALUES (3, 2, '/src/assets/images/barber_modern_lounge_1796391293822.jpg', 'Area tunggu dan fasad modern FI Barbershop Pangkalpinang', 'place', '', 1, '2026-12-04 13:37:53');
INSERT INTO `photos` (`id`, `barbershop_id`, `image_url`, `caption`, `photo_type`, `hairstyle_name`, `is_cover`, `created_at`) VALUES (4, 2, '/src/assets/images/barber_hot_towel_shave_1796391293922.jpg', 'Perawatan cukur kumis & jenggot dengan handuk hangat', 'haircut', 'Clean Shave & Taper', 0, '2026-12-04 13:37:53');
INSERT INTO `photos` (`id`, `barbershop_id`, `image_url`, `caption`, `photo_type`, `hairstyle_name`, `is_cover`, `created_at`) VALUES (5, 3, '/src/assets/images/barber_fade_haircut_1796391292649.jpg', 'Detail pengerjaan skin fade presisi di Seriouscut Pangkalpinang', 'haircut', 'Textured French Crop Fade', 1, '2026-12-04 13:37:53');
INSERT INTO `photos` (`id`, `barbershop_id`, `image_url`, `caption`, `photo_type`, `hairstyle_name`, `is_cover`, `created_at`) VALUES (6, 3, '/src/assets/images/barber_hair_styling_pomade_1796391294213.jpg', 'Perlengkapan gunting Jepang, sisir, dan matte clay styling', 'facility', '', 0, '2026-12-04 13:37:53');
INSERT INTO `photos` (`id`, `barbershop_id`, `image_url`, `caption`, `photo_type`, `hairstyle_name`, `is_cover`, `created_at`) VALUES (7, 4, '/src/assets/images/barber_modern_lounge_1796391293822.jpg', 'Suasana ruang cukur rapi The One Barbershop Taman Sari', 'place', '', 1, '2026-12-04 13:37:53');
INSERT INTO `photos` (`id`, `barbershop_id`, `image_url`, `caption`, `photo_type`, `hairstyle_name`, `is_cover`, `created_at`) VALUES (8, 5, '/src/assets/images/barber_hair_styling_pomade_1796391294213.jpg', 'Alat styling profesional dan produk perawatan rambut Rock N Rose', 'place', '', 1, '2026-12-04 13:37:53');
INSERT INTO `photos` (`id`, `barbershop_id`, `image_url`, `caption`, `photo_type`, `hairstyle_name`, `is_cover`, `created_at`) VALUES (9, 6, '/src/assets/images/hero_barbershop_pangkalpinang_1796391292201.jpg', 'Kursi pangkas dan pencahayaan hangat cabang Gerunggang', 'place', '', 1, '2026-12-04 13:37:53');
INSERT INTO `photos` (`id`, `barbershop_id`, `image_url`, `caption`, `photo_type`, `hairstyle_name`, `is_cover`, `created_at`) VALUES (10, 7, '/src/assets/images/barber_hot_towel_shave_1796391293922.jpg', 'Layanan cukur dan perawatan jenggot di His Barber Pangkal Balam', 'place', '', 1, '2026-12-04 13:37:53');
INSERT INTO `photos` (`id`, `barbershop_id`, `image_url`, `caption`, `photo_type`, `hairstyle_name`, `is_cover`, `created_at`) VALUES (11, 8, '/src/assets/images/barber_fade_haircut_1796391292649.jpg', 'Potongan fade presisi untuk area Air Itam & Bukit Intan', 'haircut', 'Low Taper Fade', 1, '2026-12-04 13:37:53');
INSERT INTO `photos` (`id`, `barbershop_id`, `image_url`, `caption`, `photo_type`, `hairstyle_name`, `is_cover`, `created_at`) VALUES (12, 9, '/src/assets/images/barber_modern_lounge_1796391293822.jpg', 'Tampilan eksterior dan lounge Barberstuff Pasar Padi', 'place', '', 1, '2026-12-04 13:37:53');
INSERT INTO `photos` (`id`, `barbershop_id`, `image_url`, `caption`, `photo_type`, `hairstyle_name`, `is_cover`, `created_at`) VALUES (13, 10, '/src/assets/images/barber_hair_styling_pomade_1796391294213.jpg', 'Perlengkapan grooming higienis di Mr. Bro Barbershop Gabek', 'place', '', 1, '2026-12-04 13:37:53');

-- Data tabel `reviews` (4 baris)
INSERT INTO `reviews` (`id`, `barbershop_id`, `reviewer_name`, `rating`, `service_quality_rating`, `favorite_service`, `comment`, `created_at`) VALUES (1, 1, 'Rizky Pratama', 5, 5, 'Gentleman Haircut + Cuci + Pijat', 'Barbernya teliti banget, hasil fade halus dan ruang tunggunya adem serta bersih.', '2026-12-04 13:37:53');
INSERT INTO `reviews` (`id`, `barbershop_id`, `reviewer_name`, `rating`, `service_quality_rating`, `favorite_service`, `comment`, `created_at`) VALUES (2, 2, 'Dimas Saputra', 5, 5, 'FI Signature Cut & Wash', 'Lokasi gampang dicari dekat lampu merah, bisa bayar QRIS dan antrean tertib.', '2026-12-04 13:37:53');
INSERT INTO `reviews` (`id`, `barbershop_id`, `reviewer_name`, `rating`, `service_quality_rating`, `favorite_service`, `comment`, `created_at`) VALUES (3, 3, 'Fajar Nugroho', 5, 5, 'Signature Haircut (Cut + Wash + Styling)', 'Potongannya detail banget, barber mau diskusi dulu sebelum eksekusi model rambut.', '2026-12-04 13:37:53');
INSERT INTO `reviews` (`id`, `barbershop_id`, `reviewer_name`, `rating`, `service_quality_rating`, `favorite_service`, `comment`, `created_at`) VALUES (4, 5, 'Andre Wijaya', 5, 5, 'Modern Cut & Styling', 'Pilihan tepat kalau mau potong gaya two block atau coloring rambut yang rapi.', '2026-12-04 13:37:53');

SET FOREIGN_KEY_CHECKS = 1;
