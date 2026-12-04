import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { db } from '../db/database.ts';
import { type AuthenticatedRequest, requireAdmin, requireAuth } from '../middleware/auth.ts';
import { removeUploadedFileIfLocal, uploadPhotoMiddleware } from '../middleware/upload.ts';
import { collectProjectFiles, createZipBuffer } from '../utils/zipBuilder.ts';
import { generatePhpMyAdminSqlDump } from '../utils/mysqlDump.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRootDir = path.resolve(__dirname, '..', '..');

const router = Router();

function isValidImageUrl(url: string): boolean {
  if (url.startsWith('/uploads/') || url.startsWith('/src/assets/')) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function recalculateBarbershopPriceRange(barbershopId: number) {
  const stats = db
    .prepare(
      'SELECT MIN(price) as min_p, MAX(price) as max_p FROM services WHERE barbershop_id = ? AND is_available = 1'
    )
    .get(barbershopId) as { min_p: number | null; max_p: number | null };

  if (stats && stats.min_p !== null && stats.max_p !== null) {
    db.prepare(
      "UPDATE barbershops SET price_min = ?, price_max = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(stats.min_p, stats.max_p, barbershopId);
  }
}

function syncBarbershopFacilities(barbershopId: number, facilityIds: unknown) {
  if (!Array.isArray(facilityIds)) return;
  db.prepare('DELETE FROM barbershop_facilities WHERE barbershop_id = ?').run(barbershopId);
  const insertStmt = db.prepare(
    'INSERT OR IGNORE INTO barbershop_facilities (barbershop_id, facility_id) VALUES (?, ?)'
  );
  for (const rawId of facilityIds) {
    const fid = Number(rawId);
    if (Number.isInteger(fid) && fid > 0) {
      insertStmt.run(barbershopId, fid);
    }
  }
}

// Dashboard analytics & ringkasan jumlah barbershop
router.get('/dashboard', requireAdmin, (_req, res) => {
  try {
    const summary = db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM barbershops) AS totalBarbershops,
          (SELECT COUNT(*) FROM barbershops WHERE is_active = 1) AS activeBarbershops,
          (SELECT COUNT(*) FROM barbershops WHERE is_recommended = 1) AS recommendedBarbershops,
          (SELECT COUNT(*) FROM barbershops WHERE is_verified_location = 1) AS verifiedLocations,
          (SELECT COUNT(*) FROM services) AS totalServices,
          (SELECT COUNT(*) FROM facilities) AS totalFacilities,
          (SELECT COUNT(*) FROM photos) AS totalPhotos,
          (SELECT COUNT(*) FROM reviews) AS totalReviews,
          (SELECT ROUND(AVG(rating), 1) FROM reviews) AS avgRating`
      )
      .get();

    const byDistrict = db
      .prepare(
        `SELECT d.id, d.name, COUNT(b.id) as count
         FROM districts d
         LEFT JOIN barbershops b ON b.district_id = d.id
         GROUP BY d.id
         ORDER BY count DESC, d.name ASC`
      )
      .all();

    const byCategory = db
      .prepare(
        `SELECT c.id, c.name, COUNT(b.id) as count
         FROM categories c
         LEFT JOIN barbershops b ON b.category_id = c.id
         GROUP BY c.id
         ORDER BY count DESC, c.name ASC`
      )
      .all();

    const recentReviews = db
      .prepare(
        `SELECT r.*, b.name AS barbershop_name
         FROM reviews r
         JOIN barbershops b ON b.id = r.barbershop_id
         ORDER BY r.id DESC
         LIMIT 6`
      )
      .all();

    res.json({
      summary,
      byDistrict,
      byCategory,
      recentReviews,
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ error: 'Gagal memuat ringkasan dashboard.' });
  }
});

// Create new barbershop (available to admin & authenticated user)
router.post('/barbershops', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const {
      categoryId,
      districtId,
      name,
      ownerName = '',
      description = '',
      address,
      subdistrict = '',
      latitude,
      longitude,
      openingHours = '',
      openHourNum = 10,
      closeHourNum = 21,
      phoneWhatsapp = '',
      instagram = '',
      haircutStyles = 'Fade, Undercut, Pompadour, Classic Cut',
      priceMin = 0,
      priceMax = 0,
      isActive = true,
      isRecommended = false,
      isVerifiedLocation = true,
      dataSourceNote = 'Diinput oleh Admin Sistem',
      facilityIds,
    } = req.body || {};

    const cleanName = String(name || '').trim();
    const cleanAddress = String(address || '').trim();
    const catId = Number(categoryId);
    const distId = Number(districtId);
    const lat = Number(latitude);
    const lng = Number(longitude);

    if (cleanName.length < 2) {
      res.status(400).json({ error: 'Nama barbershop wajib diisi (min. 2 karakter).' });
      return;
    }
    if (cleanAddress.length < 5) {
      res.status(400).json({ error: 'Alamat lengkap wajib diisi.' });
      return;
    }
    if (!Number.isInteger(catId) || !Number.isInteger(distId)) {
      res.status(400).json({ error: 'Kategori layanan dan kecamatan wajib dipilih.' });
      return;
    }
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({ error: 'Koordinat latitude dan longitude harus valid.' });
      return;
    }

    const result = db
      .prepare(
        `INSERT INTO barbershops (
          category_id, district_id, name, owner_name, description, address, subdistrict,
          latitude, longitude, opening_hours, open_hour_num, close_hour_num,
          phone_whatsapp, instagram, haircut_styles, price_min, price_max,
          is_active, is_recommended, is_verified_location, data_source_note
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        catId,
        distId,
        cleanName,
        String(ownerName).trim(),
        String(description).trim(),
        cleanAddress,
        String(subdistrict).trim(),
        lat,
        lng,
        String(openingHours).trim(),
        Math.max(0, Math.min(23, Number(openHourNum) || 10)),
        Math.max(0, Math.min(23, Number(closeHourNum) || 21)),
        String(phoneWhatsapp).trim(),
        String(instagram).trim(),
        String(haircutStyles).trim() || 'Fade, Undercut, Pompadour, Classic Cut',
        Math.max(0, Number(priceMin) || 0),
        Math.max(0, Number(priceMax) || 0),
        req.admin?.role === 'admin' ? (isActive ? 1 : 0) : 1,
        req.admin?.role === 'admin' ? (isRecommended ? 1 : 0) : 0,
        req.admin?.role === 'admin' ? (isVerifiedLocation ? 1 : 0) : 1,
        req.admin?.role === 'admin'
          ? String(dataSourceNote).trim()
          : `Ditambahkan oleh ${req.admin?.fullName || 'Pengguna'}`
      );

    const createdId = Number(result.lastInsertRowid);
    if (Array.isArray(facilityIds)) {
      syncBarbershopFacilities(createdId, facilityIds);
    }

    const created = db.prepare('SELECT * FROM barbershops WHERE id = ?').get(createdId);
    res.status(201).json(created);
  } catch (error) {
    console.error('Create barbershop error:', error);
    res.status(500).json({ error: 'Gagal menambahkan data barbershop.' });
  }
});

// Update barbershop (available to admin & authenticated user)
router.put('/barbershops/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID barbershop tidak valid.' });
      return;
    }

    const existing = db.prepare('SELECT * FROM barbershops WHERE id = ?').get(id) as
      | {
          is_active: number;
          is_recommended: number;
          is_verified_location: number;
          data_source_note: string;
        }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Barbershop tidak ditemukan.' });
      return;
    }

    const {
      categoryId,
      districtId,
      name,
      ownerName = '',
      description = '',
      address,
      subdistrict = '',
      latitude,
      longitude,
      openingHours = '',
      openHourNum = 10,
      closeHourNum = 21,
      phoneWhatsapp = '',
      instagram = '',
      haircutStyles = 'Fade, Undercut, Pompadour, Classic Cut',
      priceMin = 0,
      priceMax = 0,
      isActive = true,
      isRecommended = false,
      isVerifiedLocation = true,
      dataSourceNote = '',
      facilityIds,
    } = req.body || {};

    const cleanName = String(name || '').trim();
    const cleanAddress = String(address || '').trim();
    const catId = Number(categoryId);
    const distId = Number(districtId);
    const lat = Number(latitude);
    const lng = Number(longitude);

    if (cleanName.length < 2 || cleanAddress.length < 5) {
      res.status(400).json({ error: 'Nama barbershop dan alamat wajib diisi lengkap.' });
      return;
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      res.status(400).json({ error: 'Koordinat lokasi tidak valid.' });
      return;
    }

    db.prepare(
      `UPDATE barbershops SET
        category_id = ?, district_id = ?, name = ?, owner_name = ?, description = ?,
        address = ?, subdistrict = ?, latitude = ?, longitude = ?,
        opening_hours = ?, open_hour_num = ?, close_hour_num = ?,
        phone_whatsapp = ?, instagram = ?, haircut_styles = ?,
        price_min = ?, price_max = ?, is_active = ?, is_recommended = ?,
        is_verified_location = ?, data_source_note = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      catId,
      distId,
      cleanName,
      String(ownerName).trim(),
      String(description).trim(),
      cleanAddress,
      String(subdistrict).trim(),
      lat,
      lng,
      String(openingHours).trim(),
      Math.max(0, Math.min(23, Number(openHourNum) || 10)),
      Math.max(0, Math.min(23, Number(closeHourNum) || 21)),
      String(phoneWhatsapp).trim(),
      String(instagram).trim(),
      String(haircutStyles).trim() || 'Fade, Undercut, Pompadour, Classic Cut',
      Math.max(0, Number(priceMin) || 0),
      Math.max(0, Number(priceMax) || 0),
      req.admin?.role === 'admin' ? (isActive ? 1 : 0) : existing.is_active,
      req.admin?.role === 'admin' ? (isRecommended ? 1 : 0) : existing.is_recommended,
      req.admin?.role === 'admin'
        ? isVerifiedLocation
          ? 1
          : 0
        : existing.is_verified_location,
      req.admin?.role === 'admin'
        ? String(dataSourceNote).trim()
        : `Diperbarui oleh ${req.admin?.fullName || 'Pengguna'}`,
      id
    );

    if (Array.isArray(facilityIds)) {
      syncBarbershopFacilities(id, facilityIds);
    }

    const updated = db.prepare('SELECT * FROM barbershops WHERE id = ?').get(id);
    res.json(updated);
  } catch (error) {
    console.error('Update barbershop error:', error);
    res.status(500).json({ error: 'Gagal memperbarui data barbershop.' });
  }
});

// Dedicated coordinate + verification update endpoint (for Halaman Kelola Lokasi)
router.patch('/barbershops/:id/coordinates', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const id = Number(req.params.id);
    const lat = Number(req.body?.latitude);
    const lng = Number(req.body?.longitude);
    const districtId = req.body?.districtId ? Number(req.body.districtId) : null;
    const address = req.body?.address !== undefined ? String(req.body.address).trim() : null;

    const existing = db.prepare('SELECT * FROM barbershops WHERE id = ?').get(id) as
      | { id: number; district_id: number; address: string; is_verified_location: number }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Barbershop tidak ditemukan.' });
      return;
    }

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({ error: 'Koordinat latitude dan longitude tidak valid.' });
      return;
    }

    const verified =
      req.admin?.role === 'admin' && req.body?.isVerifiedLocation !== undefined
        ? req.body.isVerifiedLocation
          ? 1
          : 0
        : existing.is_verified_location;

    db.prepare(
      `UPDATE barbershops SET
        latitude = ?, longitude = ?,
        district_id = ?, address = ?,
        is_verified_location = ?,
        updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      lat,
      lng,
      districtId && Number.isInteger(districtId) ? districtId : existing.district_id,
      address && address.length >= 5 ? address : existing.address,
      verified,
      id
    );

    const updated = db.prepare('SELECT * FROM barbershops WHERE id = ?').get(id);
    res.json(updated);
  } catch (error) {
    console.error('Update coordinates error:', error);
    res.status(500).json({ error: 'Gagal menyimpan titik koordinat barbershop.' });
  }
});

// Quick toggle status (active / recommended / verified location)
router.patch('/barbershops/:id/status', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db
      .prepare(
        'SELECT id, is_active, is_recommended, is_verified_location FROM barbershops WHERE id = ?'
      )
      .get(id) as
      | {
          id: number;
          is_active: number;
          is_recommended: number;
          is_verified_location: number;
        }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Barbershop tidak ditemukan.' });
      return;
    }

    const nextActive =
      req.body?.isActive !== undefined ? (req.body.isActive ? 1 : 0) : existing.is_active;
    const nextRecommended =
      req.body?.isRecommended !== undefined
        ? req.body.isRecommended
          ? 1
          : 0
        : existing.is_recommended;
    const nextVerified =
      req.body?.isVerifiedLocation !== undefined
        ? req.body.isVerifiedLocation
          ? 1
          : 0
        : existing.is_verified_location;

    db.prepare(
      "UPDATE barbershops SET is_active = ?, is_recommended = ?, is_verified_location = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(nextActive, nextRecommended, nextVerified, id);

    res.json({
      id,
      is_active: nextActive,
      is_recommended: nextRecommended,
      is_verified_location: nextVerified,
    });
  } catch (error) {
    console.error('Toggle status error:', error);
    res.status(500).json({ error: 'Gagal mengubah status barbershop.' });
  }
});

// Delete barbershop (and clean up uploaded photos)
router.delete('/barbershops/:id', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const photos = db
      .prepare('SELECT image_url FROM photos WHERE barbershop_id = ?')
      .all(id) as Array<{ image_url: string }>;

    const result = db.prepare('DELETE FROM barbershops WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Barbershop tidak ditemukan.' });
      return;
    }

    for (const p of photos) {
      removeUploadedFileIfLocal(p.image_url);
    }

    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Delete barbershop error:', error);
    res.status(500).json({ error: 'Gagal menghapus barbershop.' });
  }
});

// Admin service management (Kelola Layanan & Harga)
router.get('/services', requireAdmin, (req, res) => {
  try {
    const barbershopId = req.query.barbershopId ? Number(req.query.barbershopId) : null;
    if (barbershopId) {
      const rows = db
        .prepare(
          `SELECT s.*, b.name AS barbershop_name
           FROM services s JOIN barbershops b ON b.id = s.barbershop_id
           WHERE s.barbershop_id = ?
           ORDER BY s.is_signature DESC, s.price ASC`
        )
        .all(barbershopId);
      res.json(rows);
      return;
    }

    const rows = db
      .prepare(
        `SELECT s.*, b.name AS barbershop_name
         FROM services s JOIN barbershops b ON b.id = s.barbershop_id
         ORDER BY b.name ASC, s.is_signature DESC, s.price ASC`
      )
      .all();
    res.json(rows);
  } catch (error) {
    console.error('Admin services error:', error);
    res.status(500).json({ error: 'Gagal memuat data layanan.' });
  }
});

router.post('/barbershops/:barbershopId/services', requireAdmin, (req, res) => {
  try {
    const barbershopId = Number(req.params.barbershopId);
    const shop = db.prepare('SELECT id FROM barbershops WHERE id = ?').get(barbershopId);
    if (!shop) {
      res.status(404).json({ error: 'Barbershop tidak ditemukan.' });
      return;
    }

    const name = String(req.body?.name || '').trim();
    const serviceCategory = String(req.body?.serviceCategory || 'Haircut').trim();
    const durationMinutes = Math.max(5, Math.min(240, Number(req.body?.durationMinutes) || 30));
    const price = Number(req.body?.price);
    const description = String(req.body?.description || '').trim();
    const isAvailable = req.body?.isAvailable !== false ? 1 : 0;
    const isSignature = req.body?.isSignature ? 1 : 0;

    if (name.length < 2) {
      res.status(400).json({ error: 'Nama layanan wajib diisi.' });
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      res.status(400).json({ error: 'Harga layanan harus berupa angka valid (>= 0).' });
      return;
    }

    const result = db
      .prepare(
        `INSERT INTO services (barbershop_id, name, service_category, duration_minutes, price, description, is_available, is_signature)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        barbershopId,
        name,
        serviceCategory,
        Math.round(durationMinutes),
        Math.round(price),
        description,
        isAvailable,
        isSignature
      );

    recalculateBarbershopPriceRange(barbershopId);

    const created = db
      .prepare('SELECT * FROM services WHERE id = ?')
      .get(Number(result.lastInsertRowid));
    res.status(201).json(created);
  } catch (error) {
    console.error('Create service error:', error);
    res.status(500).json({ error: 'Gagal menambahkan layanan baru.' });
  }
});

router.put('/services/:id', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(id) as
      | { id: number; barbershop_id: number }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Layanan tidak ditemukan.' });
      return;
    }

    const name = String(req.body?.name || '').trim();
    const serviceCategory = String(req.body?.serviceCategory || 'Haircut').trim();
    const durationMinutes = Math.max(5, Math.min(240, Number(req.body?.durationMinutes) || 30));
    const price = Number(req.body?.price);
    const description = String(req.body?.description || '').trim();
    const isAvailable = req.body?.isAvailable !== false ? 1 : 0;
    const isSignature = req.body?.isSignature ? 1 : 0;

    if (name.length < 2 || !Number.isFinite(price) || price < 0) {
      res.status(400).json({ error: 'Nama layanan dan harga valid wajib diisi.' });
      return;
    }

    db.prepare(
      `UPDATE services SET name = ?, service_category = ?, duration_minutes = ?, price = ?, description = ?, is_available = ?, is_signature = ?
       WHERE id = ?`
    ).run(
      name,
      serviceCategory,
      Math.round(durationMinutes),
      Math.round(price),
      description,
      isAvailable,
      isSignature,
      id
    );

    recalculateBarbershopPriceRange(existing.barbershop_id);

    const updated = db.prepare('SELECT * FROM services WHERE id = ?').get(id);
    res.json(updated);
  } catch (error) {
    console.error('Update service error:', error);
    res.status(500).json({ error: 'Gagal memperbarui layanan.' });
  }
});

router.delete('/services/:id', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT barbershop_id FROM services WHERE id = ?').get(id) as
      | { barbershop_id: number }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Layanan tidak ditemukan.' });
      return;
    }

    db.prepare('DELETE FROM services WHERE id = ?').run(id);
    recalculateBarbershopPriceRange(existing.barbershop_id);
    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Delete service error:', error);
    res.status(500).json({ error: 'Gagal menghapus layanan.' });
  }
});

// Admin Facilities management (Kelola Fasilitas Master & Mapping per Barbershop)
router.post('/facilities', requireAdmin, (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const description = String(req.body?.description || '').trim();
    if (name.length < 2) {
      res.status(400).json({ error: 'Nama fasilitas wajib diisi.' });
      return;
    }
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const result = db
      .prepare('INSERT INTO facilities (name, slug, description) VALUES (?, ?, ?)')
      .run(name, slug, description);
    const created = db
      .prepare('SELECT * FROM facilities WHERE id = ?')
      .get(Number(result.lastInsertRowid));
    res.status(201).json(created);
  } catch (error) {
    console.error('Create facility error:', error);
    res.status(500).json({ error: 'Gagal menambah fasilitas (pastikan nama belum terdaftar).' });
  }
});

router.delete('/facilities/:id', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const result = db.prepare('DELETE FROM facilities WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Fasilitas tidak ditemukan.' });
      return;
    }
    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Delete facility error:', error);
    res.status(500).json({ error: 'Gagal menghapus fasilitas.' });
  }
});

router.put('/barbershops/:barbershopId/facilities', requireAdmin, (req, res) => {
  try {
    const barbershopId = Number(req.params.barbershopId);
    const shop = db.prepare('SELECT id FROM barbershops WHERE id = ?').get(barbershopId);
    if (!shop) {
      res.status(404).json({ error: 'Barbershop tidak ditemukan.' });
      return;
    }
    const facilityIds = Array.isArray(req.body?.facilityIds) ? req.body.facilityIds : [];
    syncBarbershopFacilities(barbershopId, facilityIds);
    const updated = db
      .prepare(
        `SELECT f.* FROM facilities f
         JOIN barbershop_facilities bf ON bf.facility_id = f.id
         WHERE bf.barbershop_id = ?
         ORDER BY f.name ASC`
      )
      .all(barbershopId);
    res.json({ barbershopId, facilities: updated });
  } catch (error) {
    console.error('Sync barbershop facilities error:', error);
    res.status(500).json({ error: 'Gagal menyimpan fasilitas barbershop.' });
  }
});

// Photo management (Multer upload + hairstyle gallery, available to admin & authenticated user)
router.get('/photos', requireAuth, (req, res) => {
  try {
    const barbershopId = req.query.barbershopId ? Number(req.query.barbershopId) : null;
    if (barbershopId) {
      const rows = db
        .prepare(
          `SELECT ph.*, b.name AS barbershop_name
           FROM photos ph JOIN barbershops b ON b.id = ph.barbershop_id
           WHERE ph.barbershop_id = ?
           ORDER BY ph.is_cover DESC, ph.id DESC`
        )
        .all(barbershopId);
      res.json(rows);
      return;
    }

    const rows = db
      .prepare(
        `SELECT ph.*, b.name AS barbershop_name
         FROM photos ph JOIN barbershops b ON b.id = ph.barbershop_id
         ORDER BY ph.id DESC`
      )
      .all();
    res.json(rows);
  } catch (error) {
    console.error('Admin photos error:', error);
    res.status(500).json({ error: 'Gagal memuat daftar foto.' });
  }
});

router.post(
  '/barbershops/:barbershopId/photos',
  requireAuth,
  uploadPhotoMiddleware.single('photo'),
  (req, res) => {
    try {
      const barbershopId = Number(req.params.barbershopId);
      const shop = db.prepare('SELECT id FROM barbershops WHERE id = ?').get(barbershopId);
      if (!shop) {
        if (req.file) {
          removeUploadedFileIfLocal(`/uploads/${req.file.filename}`);
        }
        res.status(404).json({ error: 'Barbershop tidak ditemukan.' });
        return;
      }

      let imageUrl = '';
      if (req.file) {
        imageUrl = `/uploads/${req.file.filename}`;
      } else if (req.body?.imageUrl) {
        const candidate = String(req.body.imageUrl).trim();
        if (!isValidImageUrl(candidate)) {
          res.status(400).json({ error: 'URL gambar tidak valid.' });
          return;
        }
        imageUrl = candidate;
      } else {
        res.status(400).json({ error: 'Silakan pilih file gambar untuk diunggah.' });
        return;
      }

      const caption = String(req.body?.caption || '').trim();
      const photoType = String(req.body?.photoType || 'place').trim();
      const hairstyleName = String(req.body?.hairstyleName || '').trim();
      const isCover =
        req.body?.isCover === 'true' ||
        req.body?.isCover === true ||
        req.body?.isCover === '1'
          ? 1
          : 0;

      if (isCover === 1) {
        db.prepare('UPDATE photos SET is_cover = 0 WHERE barbershop_id = ?').run(barbershopId);
      }

      const result = db
        .prepare(
          'INSERT INTO photos (barbershop_id, image_url, caption, photo_type, hairstyle_name, is_cover) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .run(barbershopId, imageUrl, caption, photoType, hairstyleName, isCover);

      const created = db
        .prepare('SELECT * FROM photos WHERE id = ?')
        .get(Number(result.lastInsertRowid));
      res.status(201).json(created);
    } catch (error) {
      console.error('Upload photo error:', error);
      res.status(500).json({ error: 'Gagal mengunggah foto dokumentasi.' });
    }
  }
);

router.put('/photos/:id', requireAuth, (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM photos WHERE id = ?').get(id) as
      | { id: number; barbershop_id: number }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Foto tidak ditemukan.' });
      return;
    }

    const caption = String(req.body?.caption || '').trim();
    const photoType = String(req.body?.photoType || 'place').trim();
    const hairstyleName = String(req.body?.hairstyleName || '').trim();
    const isCover = req.body?.isCover ? 1 : 0;

    if (isCover === 1) {
      db.prepare('UPDATE photos SET is_cover = 0 WHERE barbershop_id = ?').run(
        existing.barbershop_id
      );
    }

    db.prepare(
      'UPDATE photos SET caption = ?, photo_type = ?, hairstyle_name = ?, is_cover = ? WHERE id = ?'
    ).run(caption, photoType, hairstyleName, isCover, id);

    const updated = db.prepare('SELECT * FROM photos WHERE id = ?').get(id);
    res.json(updated);
  } catch (error) {
    console.error('Update photo error:', error);
    res.status(500).json({ error: 'Gagal memperbarui metadata foto.' });
  }
});

router.delete('/photos/:id', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT image_url FROM photos WHERE id = ?').get(id) as
      | { image_url: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Foto tidak ditemukan.' });
      return;
    }

    db.prepare('DELETE FROM photos WHERE id = ?').run(id);
    removeUploadedFileIfLocal(existing.image_url);
    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Delete photo error:', error);
    res.status(500).json({ error: 'Gagal menghapus foto.' });
  }
});

// Admin category management
router.post('/categories', requireAdmin, (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const description = String(req.body?.description || '').trim();
    if (name.length < 2) {
      res.status(400).json({ error: 'Nama kategori wajib diisi.' });
      return;
    }
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const result = db
      .prepare('INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)')
      .run(name, slug, description);
    const created = db
      .prepare('SELECT * FROM categories WHERE id = ?')
      .get(Number(result.lastInsertRowid));
    res.status(201).json(created);
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ error: 'Gagal menambah kategori (pastikan nama belum ada).' });
  }
});

router.delete('/categories/:id', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const used = db
      .prepare('SELECT COUNT(*) as total FROM barbershops WHERE category_id = ?')
      .get(id) as { total: number };
    if (used.total > 0) {
      res.status(409).json({
        error:
          'Kategori masih digunakan oleh tempat barbershop. Pindahkan tempat usaha terlebih dahulu.',
      });
      return;
    }
    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ error: 'Gagal menghapus kategori.' });
  }
});

// Admin review moderation
router.delete('/reviews/:id', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const result = db.prepare('DELETE FROM reviews WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Ulasan tidak ditemukan.' });
      return;
    }
    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ error: 'Gagal menghapus ulasan.' });
  }
});

// Export clean project source code ZIP for admin download
router.get('/export-source', requireAdmin, (_req, res) => {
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
    console.error('Export source error:', error);
    res.status(500).json({ error: 'Gagal mengemas file kode sumber.' });
  }
});

// Allowlisted read-only table explorer for admin (excludes admins credential hashes)
const INSPECTABLE_TABLES = [
  'barbershops',
  'services',
  'facilities',
  'barbershop_facilities',
  'categories',
  'districts',
  'photos',
  'reviews',
] as const;

router.get('/db-tables', requireAdmin, (req, res) => {
  try {
    const requested = String(req.query.table || 'barbershops');
    const selectedTable = INSPECTABLE_TABLES.includes(
      requested as (typeof INSPECTABLE_TABLES)[number]
    )
      ? requested
      : 'barbershops';

    const tables = INSPECTABLE_TABLES.map((name) => {
      const countRow = db
        .prepare(`SELECT COUNT(*) as total FROM ${name}`)
        .get() as { total: number };
      return { name, count: countRow.total };
    });

    const columnsInfo = db
      .prepare(`PRAGMA table_info(${selectedTable})`)
      .all() as Array<{ name: string }>;
    const columns = columnsInfo.map((c) => c.name);
    const rows = db
      .prepare(`SELECT * FROM ${selectedTable} ORDER BY id DESC LIMIT 100`)
      .all() as Array<Record<string, unknown>>;

    res.json({
      tables,
      selectedTable,
      columns,
      rows,
    });
  } catch (error) {
    console.error('DB tables inspect error:', error);
    res.status(500).json({ error: 'Gagal memuat struktur tabel database.' });
  }
});

// Export full phpMyAdmin-ready MySQL .sql dump
router.get('/export-sql', requireAdmin, (_req, res) => {
  try {
    const sqlText = generatePhpMyAdminSqlDump();
    res.setHeader('Content-Type', 'application/sql; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="db_barbershop_pangkalpinang.sql"'
    );
    res.send(sqlText);
  } catch (error) {
    console.error('Export SQL error:', error);
    res.status(500).json({ error: 'Gagal mengekspor file .sql untuk phpMyAdmin.' });
  }
});

// Export SQL migration file
router.get('/export-migration', requireAdmin, (_req, res) => {
  try {
    const migrationPath = path.resolve(
      projectRootDir,
      'backend',
      'db',
      'migration_v2_facilities.sql'
    );
    const sql = fs.readFileSync(migrationPath, 'utf-8');
    res.setHeader('Content-Type', 'application/sql; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="migration_v2_facilities.sql"'
    );
    res.send(sql);
  } catch (error) {
    console.error('Export migration error:', error);
    res.status(500).json({ error: 'Gagal mengekspor file migrasi SQL.' });
  }
});

// Account management (list, create new admin/user, delete)
router.get('/accounts', requireAdmin, (_req, res) => {
  try {
    const rows = db
      .prepare(
        'SELECT id, username, email, full_name, role, created_at FROM admins ORDER BY id ASC'
      )
      .all();
    res.json(rows);
  } catch (error) {
    console.error('List accounts error:', error);
    res.status(500).json({ error: 'Gagal memuat daftar akun.' });
  }
});

router.post('/accounts', requireAdmin, async (req, res) => {
  try {
    const username = String(req.body?.username || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const fullName = String(req.body?.fullName || '').trim();
    const password = String(req.body?.password || '');
    const role = req.body?.role === 'user' ? 'user' : 'admin';

    if (username.length < 3 || username.length > 40) {
      res.status(400).json({ error: 'Username harus 3–40 karakter.' });
      return;
    }
    if (!email.includes('@') || email.length < 5) {
      res.status(400).json({ error: 'Alamat email tidak valid.' });
      return;
    }
    if (fullName.length < 2) {
      res.status(400).json({ error: 'Nama lengkap minimal 2 karakter.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password minimal 6 karakter.' });
      return;
    }

    const dup = db
      .prepare('SELECT id FROM admins WHERE lower(username) = lower(?) OR lower(email) = lower(?)')
      .get(username, email);
    if (dup) {
      res.status(409).json({ error: 'Username atau email sudah digunakan.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = db
      .prepare(
        'INSERT INTO admins (username, email, full_name, password_hash, role) VALUES (?, ?, ?, ?, ?)'
      )
      .run(username, email, fullName, passwordHash, role);

    const created = db
      .prepare('SELECT id, username, email, full_name, role, created_at FROM admins WHERE id = ?')
      .get(Number(result.lastInsertRowid));
    res.status(201).json(created);
  } catch (error) {
    console.error('Create account error:', error);
    res.status(500).json({ error: 'Gagal membuat akun baru.' });
  }
});

router.delete('/accounts/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (req.admin && req.admin.adminId === id) {
      res.status(400).json({ error: 'Tidak dapat menghapus akun yang sedang login.' });
      return;
    }
    const result = db.prepare('DELETE FROM admins WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Gagal menghapus akun.' });
  }
});

export default router;
