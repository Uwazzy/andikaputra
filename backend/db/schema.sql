PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS districts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  center_lat REAL NOT NULL,
  center_lng REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS barbershops (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL,
  district_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  owner_name TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL,
  subdistrict TEXT NOT NULL DEFAULT '',
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  opening_hours TEXT NOT NULL DEFAULT '',
  open_hour_num INTEGER NOT NULL DEFAULT 10,
  close_hour_num INTEGER NOT NULL DEFAULT 21,
  phone_whatsapp TEXT NOT NULL DEFAULT '',
  instagram TEXT NOT NULL DEFAULT '',
  haircut_styles TEXT NOT NULL DEFAULT 'Fade, Undercut, Pompadour, Classic Cut',
  price_min INTEGER NOT NULL DEFAULT 0,
  price_max INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  is_recommended INTEGER NOT NULL DEFAULT 0,
  is_verified_location INTEGER NOT NULL DEFAULT 1,
  data_source_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  FOREIGN KEY (district_id) REFERENCES districts(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  barbershop_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  service_category TEXT NOT NULL DEFAULT 'Haircut',
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  price INTEGER NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_available INTEGER NOT NULL DEFAULT 1,
  is_signature INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (barbershop_id) REFERENCES barbershops(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS facilities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS barbershop_facilities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  barbershop_id INTEGER NOT NULL,
  facility_id INTEGER NOT NULL,
  UNIQUE(barbershop_id, facility_id),
  FOREIGN KEY (barbershop_id) REFERENCES barbershops(id) ON DELETE CASCADE,
  FOREIGN KEY (facility_id) REFERENCES facilities(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  barbershop_id INTEGER NOT NULL,
  image_url TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  photo_type TEXT NOT NULL DEFAULT 'place',
  hairstyle_name TEXT NOT NULL DEFAULT '',
  is_cover INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (barbershop_id) REFERENCES barbershops(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  barbershop_id INTEGER NOT NULL,
  reviewer_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  service_quality_rating INTEGER NOT NULL DEFAULT 5 CHECK (service_quality_rating BETWEEN 1 AND 5),
  favorite_service TEXT NOT NULL DEFAULT '',
  comment TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (barbershop_id) REFERENCES barbershops(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_barbershops_district ON barbershops(district_id);
CREATE INDEX IF NOT EXISTS idx_barbershops_category ON barbershops(category_id);
CREATE INDEX IF NOT EXISTS idx_barbershops_active ON barbershops(is_active);
CREATE INDEX IF NOT EXISTS idx_services_shop ON services(barbershop_id);
CREATE INDEX IF NOT EXISTS idx_bf_shop ON barbershop_facilities(barbershop_id);
CREATE INDEX IF NOT EXISTS idx_photos_shop ON photos(barbershop_id);
CREATE INDEX IF NOT EXISTS idx_reviews_shop ON reviews(barbershop_id);
