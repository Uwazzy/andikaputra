import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { db } from '../db/database.ts';
import { type AuthenticatedRequest, optionalAdmin } from '../middleware/auth.ts';
import { collectProjectFiles, createZipBuffer } from '../utils/zipBuilder.ts';
import { generatePhpMyAdminSqlDump } from '../utils/mysqlDump.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRootDir = path.resolve(__dirname, '..', '..');

const router = Router();

interface BarbershopRow {
  id: number;
  category_id: number;
  district_id: number;
  name: string;
  owner_name: string;
  description: string;
  address: string;
  subdistrict: string;
  latitude: number;
  longitude: number;
  opening_hours: string;
  open_hour_num: number;
  close_hour_num: number;
  phone_whatsapp: string;
  instagram: string;
  haircut_styles: string;
  price_min: number;
  price_max: number;
  is_active: number;
  is_recommended: number;
  is_verified_location: number;
  data_source_note: string;
  created_at: string;
  updated_at: string;
  category_name: string;
  category_slug: string;
  district_name: string;
  cover_image: string | null;
  service_count: number;
  review_count: number;
  avg_rating: number | null;
  facilities: string;
  facility_ids: string;
}

const BASE_SHOP_SELECT = `
  SELECT
    b.*,
    c.name AS category_name,
    c.slug AS category_slug,
    d.name AS district_name,
    (
      SELECT ph.image_url FROM photos ph
      WHERE ph.barbershop_id = b.id
      ORDER BY ph.is_cover DESC, ph.id ASC
      LIMIT 1
    ) AS cover_image,
    (SELECT COUNT(*) FROM services s WHERE s.barbershop_id = b.id) AS service_count,
    (SELECT COUNT(*) FROM reviews r WHERE r.barbershop_id = b.id) AS review_count,
    (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.barbershop_id = b.id) AS avg_rating,
    COALESCE((
      SELECT GROUP_CONCAT(f.name, ', ')
      FROM barbershop_facilities bf
      JOIN facilities f ON f.id = bf.facility_id
      WHERE bf.barbershop_id = b.id
    ), '') AS facilities,
    COALESCE((
      SELECT GROUP_CONCAT(bf.facility_id, ',')
      FROM barbershop_facilities bf
      WHERE bf.barbershop_id = b.id
    ), '') AS facility_ids
  FROM barbershops b
  JOIN categories c ON c.id = b.category_id
  JOIN districts d ON d.id = b.district_id
`;

// Public stats summary for homepage & navigation
router.get('/stats', (_req, res) => {
  try {
    const barbershopsTotal = (
      db.prepare('SELECT COUNT(*) as total FROM barbershops WHERE is_active = 1').get() as {
        total: number;
      }
    ).total;
    const servicesTotal = (
      db
        .prepare(
          'SELECT COUNT(*) as total FROM services s JOIN barbershops b ON b.id = s.barbershop_id WHERE b.is_active = 1'
        )
        .get() as { total: number }
    ).total;
    const districtsCovered = (
      db
        .prepare(
          'SELECT COUNT(DISTINCT district_id) as total FROM barbershops WHERE is_active = 1'
        )
        .get() as { total: number }
    ).total;
    const reviewsTotal = (
      db
        .prepare(
          'SELECT COUNT(*) as total FROM reviews r JOIN barbershops b ON b.id = r.barbershop_id WHERE b.is_active = 1'
        )
        .get() as { total: number }
    ).total;

    res.json({
      barbershopsTotal,
      servicesTotal,
      districtsCovered,
      reviewsTotal,
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Gagal memuat ringkasan statistik.' });
  }
});

// List categories with active barbershop counts
router.get('/categories', (_req, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT c.*, COUNT(b.id) as shop_count
         FROM categories c
         LEFT JOIN barbershops b ON b.category_id = c.id AND b.is_active = 1
         GROUP BY c.id
         ORDER BY c.name ASC`
      )
      .all();
    res.json(rows);
  } catch (error) {
    console.error('Categories error:', error);
    res.status(500).json({ error: 'Gagal memuat kategori barbershop.' });
  }
});

// List 7 Pangkalpinang districts with center coords & barbershop counts
router.get('/districts', (_req, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT d.*, COUNT(b.id) as shop_count
         FROM districts d
         LEFT JOIN barbershops b ON b.district_id = d.id AND b.is_active = 1
         GROUP BY d.id
         ORDER BY d.name ASC`
      )
      .all();
    res.json(rows);
  } catch (error) {
    console.error('Districts error:', error);
    res.status(500).json({ error: 'Gagal memuat data kecamatan Pangkalpinang.' });
  }
});

// List normalized facilities with barbershop counts
router.get('/facilities', (_req, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT f.*, COUNT(bf.barbershop_id) as shop_count
         FROM facilities f
         LEFT JOIN barbershop_facilities bf ON bf.facility_id = f.id
         GROUP BY f.id
         ORDER BY f.name ASC`
      )
      .all();
    res.json(rows);
  } catch (error) {
    console.error('Facilities error:', error);
    res.status(500).json({ error: 'Gagal memuat daftar fasilitas barbershop.' });
  }
});

// Public services catalog across all active barbershops
router.get('/services', (req, res) => {
  try {
    const search = String(req.query.search || '').trim();
    const serviceCategory = String(req.query.serviceCategory || '').trim();
    const barbershopId = req.query.barbershopId ? Number(req.query.barbershopId) : null;

    const conditions: string[] = ['b.is_active = 1', 's.is_available = 1'];
    const params: Array<string | number> = [];

    if (search) {
      conditions.push(
        '(lower(s.name) LIKE lower(?) OR lower(s.description) LIKE lower(?) OR lower(b.name) LIKE lower(?))'
      );
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern);
    }

    if (serviceCategory && serviceCategory !== 'all') {
      conditions.push('s.service_category = ?');
      params.push(serviceCategory);
    }

    if (barbershopId && Number.isFinite(barbershopId)) {
      conditions.push('s.barbershop_id = ?');
      params.push(barbershopId);
    }

    const rows = db
      .prepare(
        `SELECT
           s.*,
           b.name AS barbershop_name,
           b.address AS barbershop_address,
           d.name AS district_name
         FROM services s
         JOIN barbershops b ON b.id = s.barbershop_id
         JOIN districts d ON d.id = b.district_id
         WHERE ${conditions.join(' AND ')}
         ORDER BY s.is_signature DESC, s.price ASC, s.name ASC`
      )
      .all(...params);

    res.json(rows);
  } catch (error) {
    console.error('Public services error:', error);
    res.status(500).json({ error: 'Gagal memuat daftar layanan pangkas rambut.' });
  }
});

// Get all barbershops with optional search & filters
router.get('/barbershops', optionalAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const search = String(req.query.search || '').trim();
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
    const districtId = req.query.districtId ? Number(req.query.districtId) : null;
    const facilityId = req.query.facilityId ? Number(req.query.facilityId) : null;
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const recommended = req.query.recommended === 'true' || req.query.recommended === '1';
    const includeInactive = Boolean(req.admin) && req.query.includeInactive === 'true';
    const sort = String(req.query.sort || 'recommended');

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (!includeInactive) {
      conditions.push('b.is_active = 1');
    }

    if (search) {
      conditions.push(
        '(lower(b.name) LIKE lower(?) OR lower(b.address) LIKE lower(?) OR lower(b.subdistrict) LIKE lower(?) OR lower(d.name) LIKE lower(?) OR lower(c.name) LIKE lower(?) OR lower(b.haircut_styles) LIKE lower(?))'
      );
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern, pattern, pattern, pattern);
    }

    if (categoryId && Number.isFinite(categoryId)) {
      conditions.push('b.category_id = ?');
      params.push(categoryId);
    }

    if (districtId && Number.isFinite(districtId)) {
      conditions.push('b.district_id = ?');
      params.push(districtId);
    }

    if (facilityId && Number.isFinite(facilityId)) {
      conditions.push(
        'EXISTS (SELECT 1 FROM barbershop_facilities bf WHERE bf.barbershop_id = b.id AND bf.facility_id = ?)'
      );
      params.push(facilityId);
    }

    if (minPrice !== null && Number.isFinite(minPrice)) {
      conditions.push('b.price_max >= ?');
      params.push(minPrice);
    }

    if (maxPrice !== null && Number.isFinite(maxPrice)) {
      conditions.push('b.price_min <= ?');
      params.push(maxPrice);
    }

    if (recommended) {
      conditions.push('b.is_recommended = 1');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderClause = 'ORDER BY b.is_recommended DESC, avg_rating DESC, b.name ASC';
    if (sort === 'price_asc') {
      orderClause = 'ORDER BY b.price_min ASC, b.name ASC';
    } else if (sort === 'rating') {
      orderClause = 'ORDER BY avg_rating DESC, review_count DESC, b.name ASC';
    } else if (sort === 'newest') {
      orderClause = 'ORDER BY b.id DESC';
    }

    const rows = db
      .prepare(`${BASE_SHOP_SELECT} ${whereClause} ${orderClause}`)
      .all(...params) as unknown as BarbershopRow[];

    res.json(rows);
  } catch (error) {
    console.error('Barbershops list error:', error);
    res.status(500).json({ error: 'Gagal memuat daftar barbershop.' });
  }
});

// Lightweight endpoint for interactive map coordinates (verified active locations)
router.get('/barbershops/map', (_req, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT
          b.id,
          b.name,
          b.category_id,
          b.district_id,
          b.address,
          b.subdistrict,
          b.latitude,
          b.longitude,
          b.opening_hours,
          b.open_hour_num,
          b.close_hour_num,
          b.price_min,
          b.price_max,
          b.is_recommended,
          b.is_verified_location,
          c.name AS category_name,
          d.name AS district_name,
          (
            SELECT ph.image_url FROM photos ph
            WHERE ph.barbershop_id = b.id
            ORDER BY ph.is_cover DESC, ph.id ASC
            LIMIT 1
          ) AS cover_image,
          (SELECT COUNT(*) FROM reviews r WHERE r.barbershop_id = b.id) AS review_count,
          (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.barbershop_id = b.id) AS avg_rating
        FROM barbershops b
        JOIN categories c ON c.id = b.category_id
        JOIN districts d ON d.id = b.district_id
        WHERE b.is_active = 1 AND b.is_verified_location = 1
        ORDER BY b.is_recommended DESC, b.name ASC`
      )
      .all();
    res.json(rows);
  } catch (error) {
    console.error('Map barbershops error:', error);
    res.status(500).json({ error: 'Gagal memuat koordinat peta barbershop.' });
  }
});

// Detail barbershop by ID (including services, normalized facilities, photos, reviews)
router.get('/barbershops/:id', optionalAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID barbershop tidak valid.' });
      return;
    }

    const activeFilter = req.admin ? '' : 'AND b.is_active = 1';
    const shop = db
      .prepare(`${BASE_SHOP_SELECT} WHERE b.id = ? ${activeFilter}`)
      .get(id) as BarbershopRow | undefined;

    if (!shop) {
      res.status(404).json({ error: 'Barbershop tidak ditemukan.' });
      return;
    }

    const services = db
      .prepare(
        'SELECT * FROM services WHERE barbershop_id = ? ORDER BY is_signature DESC, price ASC, name ASC'
      )
      .all(id);

    const facilityItems = db
      .prepare(
        `SELECT f.*
         FROM facilities f
         JOIN barbershop_facilities bf ON bf.facility_id = f.id
         WHERE bf.barbershop_id = ?
         ORDER BY f.name ASC`
      )
      .all(id);

    const photos = db
      .prepare('SELECT * FROM photos WHERE barbershop_id = ? ORDER BY is_cover DESC, id DESC')
      .all(id);

    const reviews = db
      .prepare('SELECT * FROM reviews WHERE barbershop_id = ? ORDER BY id DESC')
      .all(id);

    res.json({
      ...shop,
      services,
      facility_items: facilityItems,
      photos,
      reviews,
    });
  } catch (error) {
    console.error('Barbershop detail error:', error);
    res.status(500).json({ error: 'Gagal memuat detail barbershop.' });
  }
});

// Public review submission by visitors (no login required)
router.post('/barbershops/:id/reviews', (req, res) => {
  try {
    const barbershopId = Number(req.params.id);
    if (!Number.isInteger(barbershopId) || barbershopId <= 0) {
      res.status(400).json({ error: 'ID barbershop tidak valid.' });
      return;
    }

    const shopExists = db
      .prepare('SELECT id FROM barbershops WHERE id = ? AND is_active = 1')
      .get(barbershopId);
    if (!shopExists) {
      res.status(404).json({ error: 'Barbershop tidak ditemukan.' });
      return;
    }

    const reviewerName = String(req.body?.reviewerName || '').trim();
    const rating = Number(req.body?.rating);
    const serviceQualityRating = Number(req.body?.serviceQualityRating || 5);
    const favoriteService = String(req.body?.favoriteService || '').trim();
    const comment = String(req.body?.comment || '').trim();

    if (reviewerName.length < 2 || reviewerName.length > 80) {
      res.status(400).json({ error: 'Nama pengulas harus 2–80 karakter.' });
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating harus berupa angka 1 sampai 5.' });
      return;
    }
    if (
      !Number.isInteger(serviceQualityRating) ||
      serviceQualityRating < 1 ||
      serviceQualityRating > 5
    ) {
      res.status(400).json({ error: 'Penilaian kerapian potongan harus 1 sampai 5.' });
      return;
    }
    if (comment.length < 5 || comment.length > 600) {
      res.status(400).json({ error: 'Ulasan minimal 5 karakter dan maksimal 600 karakter.' });
      return;
    }

    const result = db
      .prepare(
        `INSERT INTO reviews (barbershop_id, reviewer_name, rating, service_quality_rating, favorite_service, comment)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        barbershopId,
        reviewerName,
        rating,
        serviceQualityRating,
        favoriteService.slice(0, 120),
        comment
      );

    const created = db
      .prepare('SELECT * FROM reviews WHERE id = ?')
      .get(Number(result.lastInsertRowid));

    const summary = db
      .prepare(
        'SELECT COUNT(*) as review_count, ROUND(AVG(rating), 1) as avg_rating FROM reviews WHERE barbershop_id = ?'
      )
      .get(barbershopId);

    res.status(201).json({
      review: created,
      summary,
    });
  } catch (error) {
    console.error('Submit review error:', error);
    res.status(500).json({ error: 'Gagal menyimpan ulasan Anda.' });
  }
});

// Direct download: clean project source ZIP (separate frontend/ and backend/ folders)
router.get('/download/source.zip', (_req, res) => {
  try {
    const entries = collectProjectFiles(projectRootDir);
    const zipBuffer = createZipBuffer(entries);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="barbershop-pangkalpinang-source.zip"'
    );
    res.send(zipBuffer);
  } catch (error) {
    console.error('Public source download error:', error);
    res.status(500).json({ error: 'Gagal menyiapkan file codingan.' });
  }
});

// Direct download: phpMyAdmin-ready MySQL .sql dump (excludes admin credentials)
router.get('/download/phpmyadmin.sql', (_req, res) => {
  try {
    const sqlText = generatePhpMyAdminSqlDump();
    res.setHeader('Content-Type', 'application/sql; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="db_barbershop_pangkalpinang.sql"'
    );
    res.send(sqlText);
  } catch (error) {
    console.error('Public SQL download error:', error);
    res.status(500).json({ error: 'Gagal menyiapkan file phpMyAdmin (.sql).' });
  }
});

export default router;
