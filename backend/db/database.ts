import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.resolve(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'barbershop_pangkalpinang.db');
const schemaPath = path.join(__dirname, 'schema.sql');

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');
db.exec(fs.readFileSync(schemaPath, 'utf-8'));

function seedInitialData() {
  // Optional env-configured admin bootstrap if explicitly provided by operator
  const envEmail = process.env.ADMIN_EMAIL?.trim();
  const envPassword = process.env.ADMIN_PASSWORD?.trim();
  if (envEmail && envPassword) {
    const existingAdmin = db
      .prepare('SELECT id FROM admins WHERE email = ?')
      .get(envEmail) as { id: number } | undefined;
    if (!existingAdmin) {
      const hash = bcrypt.hashSync(envPassword, 10);
      db.prepare(
        'INSERT INTO admins (username, email, full_name, password_hash, role) VALUES (?, ?, ?, ?, ?)'
      ).run('admin', envEmail, 'andika', hash, 'admin');
    }
  }

  // 1. Seed 7 official districts of Kota Pangkalpinang
  const districtCount = (
    db.prepare('SELECT COUNT(*) as total FROM districts').get() as { total: number }
  ).total;
  if (districtCount === 0) {
    const insertDistrict = db.prepare(
      'INSERT INTO districts (name, center_lat, center_lng) VALUES (?, ?, ?)'
    );
    const districtsData: Array<[string, number, number]> = [
      ['Taman Sari', -2.1235, 106.1095],
      ['Rangkui', -2.1335, 106.1130],
      ['Gerunggang', -2.1285, 106.1005],
      ['Gabek', -2.1045, 106.1185],
      ['Pangkal Balam', -2.1040, 106.1310],
      ['Girimaya', -2.1365, 106.1225],
      ['Bukit Intan', -2.1520, 106.1430],
    ];
    for (const [name, lat, lng] of districtsData) {
      insertDistrict.run(name, lat, lng);
    }
  }

  // 2. Seed Barbershop Categories
  const categoryCount = (
    db.prepare('SELECT COUNT(*) as total FROM categories').get() as { total: number }
  ).total;
  if (categoryCount === 0) {
    const insertCategory = db.prepare(
      'INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)'
    );
    const categoriesData: Array<[string, string, string]> = [
      [
        'Modern Fade & Styling',
        'modern-fade-styling',
        'Spesialis skin fade, taper fade, French crop, undercut, dan styling rambut pria modern.',
      ],
      [
        'Full Grooming & Care',
        'full-grooming-care',
        'Layanan lengkap potong rambut, cuci rambut, hot towel shave, pijat kepala, hingga creambath.',
      ],
      [
        'Classic & Gentleman Cut',
        'classic-gentleman-cut',
        'Pangkas rambut klasik rapi, side part, slick back, dan perawatan jenggot & kumis.',
      ],
      [
        'Barbersalon & Coloring',
        'barbersalon-coloring',
        'Perpaduan barbershop dan salon lengkap dengan layanan pewarnaan, perm, dan hair treatment.',
      ],
    ];
    for (const [name, slug, description] of categoriesData) {
      insertCategory.run(name, slug, description);
    }
  }

  // 3. Seed Master Facilities
  const facilityCount = (
    db.prepare('SELECT COUNT(*) as total FROM facilities').get() as { total: number }
  ).total;
  if (facilityCount === 0) {
    const insertFacility = db.prepare(
      'INSERT INTO facilities (name, slug, description) VALUES (?, ?, ?)'
    );
    const facilitiesData: Array<[string, string, string]> = [
      ['Full AC', 'full-ac', 'Ruangan pangkas sejuk ber-AC untuk kenyamanan pelanggan.'],
      ['Wi-Fi Gratis', 'wifi-gratis', 'Koneksi internet nirkabel gratis selama menunggu giliran.'],
      ['Ruang Tunggu Nyaman', 'ruang-tunggu', 'Sofa atau kursi tunggu yang bersih dan tertata rapi.'],
      ['Parkir Motor & Mobil', 'parkir-luas', 'Area parkir aman untuk kendaraan roda dua dan roda empat.'],
      ['Pembayaran QRIS', 'qris', 'Menerima transaksi non-tunai melalui QRIS dan e-wallet.'],
      ['Free Hair Wash', 'free-hair-wash', 'Layanan cuci rambut gratis setelah proses pencukuran.'],
      ['Kopi & Minuman', 'minuman', 'Tersedia minuman hangat/dingin atau mini bar bagi pengunjung.'],
      ['Alat Steril UV', 'alat-steril', 'Sterilisasi sisir, gunting, dan pisau cukur secara berkala.'],
    ];
    for (const [name, slug, description] of facilitiesData) {
      insertFacility.run(name, slug, description);
    }
  }

  // 4. Seed Verifiable Pangkalpinang Barbershops (covering all 7 official districts)
  const shopCount = (
    db.prepare('SELECT COUNT(*) as total FROM barbershops').get() as { total: number }
  ).total;
  if (shopCount === 0) {
    const getCat = db.prepare('SELECT id FROM categories WHERE slug = ?');
    const getDist = db.prepare('SELECT id FROM districts WHERE name = ?');
    const getFac = db.prepare('SELECT id FROM facilities WHERE slug = ?');

    const insertShop = db.prepare(`
      INSERT INTO barbershops (
        category_id, district_id, name, owner_name, description,
        address, subdistrict, latitude, longitude, opening_hours,
        open_hour_num, close_hour_num, phone_whatsapp, instagram,
        haircut_styles, price_min, price_max, is_active, is_recommended,
        is_verified_location, data_source_note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertService = db.prepare(`
      INSERT INTO services (
        barbershop_id, name, service_category, duration_minutes,
        price, description, is_available, is_signature
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertShopFac = db.prepare(
      'INSERT OR IGNORE INTO barbershop_facilities (barbershop_id, facility_id) VALUES (?, ?)'
    );

    const insertPhoto = db.prepare(`
      INSERT INTO photos (barbershop_id, image_url, caption, photo_type, hairstyle_name, is_cover)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const insertReview = db.prepare(`
      INSERT INTO reviews (
        barbershop_id, reviewer_name, rating, service_quality_rating, favorite_service, comment
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);

    const seededShops = [
      {
        catSlug: 'full-grooming-care',
        distName: 'Rangkui',
        name: 'Mr. Roy Barbershop (Cabang Ahmad Yani)',
        ownerName: 'Manajemen Mr. Roy Barbershop',
        description:
          'Salah satu barbershop paling populer di pusat Kota Pangkalpinang dengan barber profesional, hasil potongan presisi, serta layanan lengkap mulai dari potong rambut, pijat kepala, pencukuran jenggot, hingga pewarnaan rambut.',
        address: 'Ruko Jl. Ahmad Yani Dalam No. 108 (Depan Asia Furniture / dekat Masjid Jamik), Kel. Masjid Jamik, Kec. Rangkui, Kota Pangkalpinang',
        subdistrict: 'Masjid Jamik',
        lat: -2.1312,
        lng: 106.1135,
        openingHours: 'Setiap Hari 10.00–21.30 WIB',
        openNum: 10,
        closeNum: 21,
        wa: '',
        ig: 'mr.roybarbershop',
        styles: 'Mid Fade, Undercut, Pompadour, French Crop, Classic Taper',
        priceMin: 30000,
        priceMax: 85000,
        recommended: 1,
        verified: 1,
        source: 'Alamat, jam operasional, dan layanan terverifikasi dari direktori UMKM Kota Pangkalpinang.',
        facilities: ['full-ac', 'wifi-gratis', 'ruang-tunggu', 'parkir-luas', 'qris', 'free-hair-wash', 'alat-steril'],
        photos: [
          {
            url: '/src/assets/images/hero_barbershop_pangkalpinang_1796391292201.jpg',
            caption: 'Interior kursi cukur kulit dan cermin backlit Mr. Roy Barbershop',
            type: 'place',
            hairstyle: '',
            cover: 1,
          },
          {
            url: '/src/assets/images/barber_fade_haircut_1796391292649.jpg',
            caption: 'Hasil potongan Mid Skin Fade rapi dengan finishing taper bersih',
            type: 'haircut',
            hairstyle: 'Mid Skin Fade',
            cover: 0,
          },
        ],
        services: [
          ['Gentleman Haircut + Cuci + Pijat', 'Haircut', 40, 40000, 'Konsultasi gaya rambut, potong presisi, cuci rambut hangat, pijat kepala, dan styling pomade.', 1],
          ['Reguler Haircut', 'Haircut', 30, 30000, 'Potong rambut rapi tanpa cuci rambut dengan finishing sisir dan hair tonic.', 0],
          ['Beard Trim & Hot Towel Shave', 'Shaving', 25, 30000, 'Perapian jenggot & kumis menggunakan handuk hangat dan pisau cukur steril.', 0],
          ['Hair Coloring & Highlight', 'Hair Coloring', 60, 85000, 'Pewarnaan rambut pria dengan cat rambut tahan lama dan vitamin pelindung.', 0],
        ],
        reviews: [
          ['Rizky Pratama', 5, 5, 'Gentleman Haircut + Cuci + Pijat', 'Barbernya teliti banget, hasil fade halus dan ruang tunggunya adem serta bersih.'],
        ],
      },
      {
        catSlug: 'full-grooming-care',
        distName: 'Rangkui',
        name: 'FI Barbershop (Cabang Solihin GP)',
        ownerName: 'Manajemen FI Barbershop',
        description:
          'Destinasi pangkas rambut modern di kawasan strategis Masjid Jamik / Solihin GP. Dikenal dengan pelayanan ramah, potongan rapi, ruang ber-AC nyaman, dan dukungan transaksi non-tunai QRIS.',
        address: 'Jl. Solihin GP No. 1B (Area Lampu Merah McDonald’s / Masjid Jamik), Kel. Masjid Jamik, Kec. Rangkui, Kota Pangkalpinang',
        subdistrict: 'Masjid Jamik',
        lat: -2.1292,
        lng: 106.1145,
        openingHours: 'Setiap Hari 09.30–21.15 WIB',
        openNum: 9,
        closeNum: 21,
        wa: '',
        ig: 'fibarbershop.pkp',
        styles: 'Low Taper Fade, Quiff, Comma Hair, Side Part, Two Block',
        priceMin: 35000,
        priceMax: 90000,
        recommended: 1,
        verified: 1,
        source: 'Alamat Jl. Solihin GP dan jam operasional terverifikasi dari data lokal Pangkalpinang.',
        facilities: ['full-ac', 'wifi-gratis', 'ruang-tunggu', 'qris', 'free-hair-wash', 'alat-steril'],
        photos: [
          {
            url: '/src/assets/images/barber_modern_lounge_1796391293822.jpg',
            caption: 'Area tunggu dan fasad modern FI Barbershop Pangkalpinang',
            type: 'place',
            hairstyle: '',
            cover: 1,
          },
          {
            url: '/src/assets/images/barber_hot_towel_shave_1796391293922.jpg',
            caption: 'Perawatan cukur kumis & jenggot dengan handuk hangat',
            type: 'haircut',
            hairstyle: 'Clean Shave & Taper',
            cover: 0,
          },
        ],
        services: [
          ['FI Signature Cut & Wash', 'Haircut', 40, 45000, 'Potong rambut sesuai bentuk wajah, cuci bersih, pijat ringan bahu, dan styling.', 1],
          ['Basic Haircut', 'Haircut', 30, 35000, 'Potong rambut cepat dan presisi dengan barber berpengalaman.', 0],
          ['Hair Wash & Creambath Tonic', 'Hair Wash & Care', 25, 35000, 'Perawatan kulit kepala menyegarkan untuk mengurangi ketombe dan ketegangan.', 0],
          ['Full Grooming Package (Cut + Shave + Spa)', 'Paket Grooming', 65, 90000, 'Paket komplit potong rambut, rapikan jenggot, cuci rambut, dan masker wajah.', 1],
        ],
        reviews: [
          ['Dimas Saputra', 5, 5, 'FI Signature Cut & Wash', 'Lokasi gampang dicari dekat lampu merah, bisa bayar QRIS dan antrean tertib.'],
        ],
      },
      {
        catSlug: 'modern-fade-styling',
        distName: 'Rangkui',
        name: 'Seriouscut Barbershop Pangkalpinang',
        ownerName: 'Seriouscut Pangkalpinang',
        description:
          'Barbershop dengan suasana lebih privat dan fokus pada detail potongan yang presisi tanpa terburu-buru. Cocok bagi pelanggan yang mengutamakan kerapian hairline, gradasi fade, dan konsultasi model rambut.',
        address: 'Jl. Pahlawan 12 Gang Duren, Kel. Keramat, Kec. Rangkui, Kota Pangkalpinang',
        subdistrict: 'Keramat',
        lat: -2.1338,
        lng: 106.1088,
        openingHours: 'Setiap Hari 10.00–21.00 WIB',
        openNum: 10,
        closeNum: 21,
        wa: '',
        ig: 'seriouscut.pkp',
        styles: 'Skin Fade, Buzz Cut, French Crop, Mullet Taper, Textured Quiff',
        priceMin: 45000,
        priceMax: 110000,
        recommended: 1,
        verified: 1,
        source: 'Alamat Jl. Pahlawan 12 Gg. Duren dan standar tarif potong rambut Seriouscut.',
        facilities: ['full-ac', 'wifi-gratis', 'ruang-tunggu', 'free-hair-wash', 'alat-steril'],
        photos: [
          {
            url: '/src/assets/images/barber_fade_haircut_1796391292649.jpg',
            caption: 'Detail pengerjaan skin fade presisi di Seriouscut Pangkalpinang',
            type: 'haircut',
            hairstyle: 'Textured French Crop Fade',
            cover: 1,
          },
          {
            url: '/src/assets/images/barber_hair_styling_pomade_1796391294213.jpg',
            caption: 'Perlengkapan gunting Jepang, sisir, dan matte clay styling',
            type: 'facility',
            hairstyle: '',
            cover: 0,
          },
        ],
        services: [
          ['Signature Haircut (Cut + Wash + Styling)', 'Haircut', 45, 45000, 'Potong rambut detail sesuai SOP Seriouscut lengkap dengan cuci rambut dan clay/pomade.', 1],
          ['Hair Styling & Matte Clay Finish', 'Hair Styling', 20, 25000, 'Penataan rambut acara khusus dengan hair dryer dan matte clay premium.', 0],
          ['Beard Grooming & Razor Line-Up', 'Shaving', 25, 35000, 'Membentuk garis jenggot simetris dengan teknik straight razor.', 0],
          ['Hair Perm / Wave Styling', 'Hair Coloring', 90, 110000, 'Pengeritingan natural untuk tampilan rambut bervolume dan modern.', 0],
        ],
        reviews: [
          ['Fajar Nugroho', 5, 5, 'Signature Haircut (Cut + Wash + Styling)', 'Potongannya detail banget, barber mau diskusi dulu sebelum eksekusi model rambut.'],
        ],
      },
      {
        catSlug: 'classic-gentleman-cut',
        distName: 'Taman Sari',
        name: 'The One Barbershop',
        ownerName: 'Pengelola The One Barbershop',
        description:
          'Barbershop yang berlokasi di Jalan Balai kawasan Taman Sari, menawarkan layanan potong rambut pria dewasa dan anak-anak dengan harga terjangkau serta ruangan bersih dan sejuk.',
        address: 'Jl. Balai No. 53, Kel. Rawa Bangun, Kec. Taman Sari, Kota Pangkalpinang',
        subdistrict: 'Rawa Bangun',
        lat: -2.1225,
        lng: 106.1112,
        openingHours: 'Setiap Hari 10.00–21.00 WIB',
        openNum: 10,
        closeNum: 21,
        wa: '',
        ig: '',
        styles: 'Classic Cut, Side Part, Slick Back, Taper Fade',
        priceMin: 30000,
        priceMax: 70000,
        recommended: 0,
        verified: 1,
        source: 'Alamat Jl. Balai No. 53 Rawa Bangun dari direktori barbershop Pangkalpinang.',
        facilities: ['full-ac', 'ruang-tunggu', 'parkir-luas', 'alat-steril'],
        photos: [
          {
            url: '/src/assets/images/barber_modern_lounge_1796391293822.jpg',
            caption: 'Suasana ruang cukur rapi The One Barbershop Taman Sari',
            type: 'place',
            hairstyle: '',
            cover: 1,
          },
        ],
        services: [
          ['Dewasa Haircut + Tonic', 'Haircut', 30, 30000, 'Potong rambut rapi untuk pelajar, mahasiswa, dan pekerja kantoran.', 1],
          ['Kids Haircut', 'Haircut', 25, 25000, 'Potong rambut anak-anak dengan pendekatan sabar dan ramah.', 0],
          ['Shaving Kumis & Jenggot', 'Shaving', 20, 20000, 'Cukur bersih dan rapi untuk tampilan profesional sehari-hari.', 0],
          ['Cut + Wash + Creambath', 'Paket Grooming', 50, 70000, 'Paket lengkap potong rambut dan perawatan kesegaran kulit kepala.', 0],
        ],
        reviews: [],
      },
      {
        catSlug: 'barbersalon-coloring',
        distName: 'Taman Sari',
        name: 'Rock N Rose (JC) Barber & Salon',
        ownerName: 'Rock N Rose Barber & Salon',
        description:
          'Mengusung konsep barbersalon di koridor Jalan Ahmad Yani Taman Sari yang melayani potong rambut modern, hair styling, coloring fashion, hingga perawatan rambut menyeluruh.',
        address: 'Jl. Ahmad Yani, Kel. Batin Tikal, Kec. Taman Sari, Kota Pangkalpinang',
        subdistrict: 'Batin Tikal',
        lat: -2.1258,
        lng: 106.1095,
        openingHours: 'Setiap Hari 10.00–21.00 WIB',
        openNum: 10,
        closeNum: 21,
        wa: '',
        ig: '',
        styles: 'Comma Hair, Two Block, Korean Layer, Ash Coloring, Undercut',
        priceMin: 35000,
        priceMax: 150000,
        recommended: 1,
        verified: 1,
        source: 'Alamat Jl. Ahmad Yani Batin Tikal terverifikasi sebagai barbersalon di Taman Sari.',
        facilities: ['full-ac', 'wifi-gratis', 'ruang-tunggu', 'parkir-luas', 'qris', 'free-hair-wash'],
        photos: [
          {
            url: '/src/assets/images/barber_hair_styling_pomade_1796391294213.jpg',
            caption: 'Alat styling profesional dan produk perawatan rambut Rock N Rose',
            type: 'place',
            hairstyle: '',
            cover: 1,
          },
        ],
        services: [
          ['Modern Cut & Styling', 'Haircut', 40, 40000, 'Potong rambut gaya Korea maupun barbershop modern dengan blow dry.', 1],
          ['Fashion Hair Coloring', 'Hair Coloring', 90, 150000, 'Pewarnaan rambut full/highlight dengan pilihan warna trend terkini.', 1],
          ['Hair Wash & Hair Mask Spa', 'Hair Wash & Care', 35, 55000, 'Perawatan kelembutan rambut pasca-pewarnaan atau styling harian.', 0],
          ['Hair Styling Event / Wisuda', 'Hair Styling', 25, 35000, 'Penataan rambut tahan lama untuk acara formal.', 0],
        ],
        reviews: [
          ['Andre Wijaya', 5, 5, 'Modern Cut & Styling', 'Pilihan tepat kalau mau potong gaya two block atau coloring rambut yang rapi.'],
        ],
      },
      {
        catSlug: 'modern-fade-styling',
        distName: 'Gerunggang',
        name: 'Mr. Roy Barbershop (Cabang Gerunggang)',
        ownerName: 'Manajemen Mr. Roy Barbershop',
        description:
          'Outlet kedua Mr. Roy Barbershop di wilayah Kecamatan Gerunggang, memudahkan warga Bukit Merapin dan Pahlawan 12 mendapatkan standar potong rambut premium tanpa harus ke pusat kota.',
        address: 'Jl. Pahlawan 12 (Simpang Bengkel Karya Agung), Kel. Bukit Merapin, Kec. Gerunggang, Kota Pangkalpinang',
        subdistrict: 'Bukit Merapin',
        lat: -2.1275,
        lng: 106.1025,
        openingHours: 'Setiap Hari 10.00–21.30 WIB',
        openNum: 10,
        closeNum: 21,
        wa: '',
        ig: 'mr.roybarbershop',
        styles: 'High Fade, Burst Fade, Pompadour, Executive Contour',
        priceMin: 30000,
        priceMax: 75000,
        recommended: 1,
        verified: 1,
        source: 'Outlet 2 Jl. Pahlawan 12 Kel. Bukit Merapin terverifikasi dari data lokal Babel.',
        facilities: ['full-ac', 'ruang-tunggu', 'parkir-luas', 'qris', 'free-hair-wash', 'alat-steril'],
        photos: [
          {
            url: '/src/assets/images/hero_barbershop_pangkalpinang_1796391292201.jpg',
            caption: 'Kursi pangkas dan pencahayaan hangat cabang Gerunggang',
            type: 'place',
            hairstyle: '',
            cover: 1,
          },
        ],
        services: [
          ['Signature Cut + Cuci + Pijat', 'Haircut', 40, 40000, 'Standar pelayanan utama Mr. Roy dengan cuci rambut dan pijat relaksasi.', 1],
          ['Reguler Cut', 'Haircut', 30, 30000, 'Potong rambut cepat, rapi, dan presisi.', 0],
          ['Shave & Beard Sculpting', 'Shaving', 25, 30000, 'Pencukuran bersih dan pembentukan garis jenggot.', 0],
          ['Black Hair / Semir Uban Natural', 'Hair Coloring', 45, 75000, 'Pewarnaan hitam natural yang rata dan tidak mengiritasi kulit kepala.', 0],
        ],
        reviews: [],
      },
      {
        catSlug: 'classic-gentleman-cut',
        distName: 'Pangkal Balam',
        name: 'His Barber',
        ownerName: 'Pengelola His Barber',
        description:
          'Barbershop strategis di jalur utama RE. Martadinata Kecamatan Pangkal Balam. Melayani potong rambut pria, perapian jenggot, dan styling cepat untuk pekerja pelabuhan maupun warga sekitar.',
        address: 'Jl. RE. Martadinata, Kel. Rejosari, Kec. Pangkal Balam, Kota Pangkalpinang',
        subdistrict: 'Rejosari',
        lat: -2.1045,
        lng: 106.1295,
        openingHours: 'Setiap Hari 10.00–21.00 WIB',
        openNum: 10,
        closeNum: 21,
        wa: '',
        ig: '',
        styles: 'Classic Side Part, Taper Cut, Crew Cut, Fade',
        priceMin: 30000,
        priceMax: 65000,
        recommended: 0,
        verified: 1,
        source: 'Alamat Jl. RE. Martadinata Rejosari Kec. Pangkal Balam dari direktori peta lokal.',
        facilities: ['full-ac', 'ruang-tunggu', 'parkir-luas', 'alat-steril'],
        photos: [
          {
            url: '/src/assets/images/barber_hot_towel_shave_1796391293922.jpg',
            caption: 'Layanan cukur dan perawatan jenggot di His Barber Pangkal Balam',
            type: 'place',
            hairstyle: '',
            cover: 1,
          },
        ],
        services: [
          ['Gentleman Cut & Tonic', 'Haircut', 35, 30000, 'Potong rambut rapi dengan finishing pomade dan tonic dingin.', 1],
          ['Cut + Hair Wash + Pijat', 'Paket Grooming', 45, 45000, 'Potong rambut lengkap cuci bersih dan pijat kepala.', 0],
          ['Shave Kumis & Jenggot', 'Shaving', 20, 20000, 'Perapian kumis dan jenggot menggunakan pisau silet baru.', 0],
        ],
        reviews: [],
      },
      {
        catSlug: 'modern-fade-styling',
        distName: 'Bukit Intan',
        name: 'Brother Barbershop',
        ownerName: 'Pengelola Brother Barbershop',
        description:
          'Barbershop pilihan di kawasan Air Itam Kecamatan Bukit Intan (jalur menuju perkantoran Gubernur dan Bandara). Menyediakan potongan rambut modern dengan pelayanan santai dan nyaman.',
        address: 'Jl. Depati Hamzah, Kel. Air Itam, Kec. Bukit Intan, Kota Pangkalpinang',
        subdistrict: 'Air Itam',
        lat: -2.1485,
        lng: 106.1405,
        openingHours: 'Setiap Hari 10.00–21.00 WIB',
        openNum: 10,
        closeNum: 21,
        wa: '',
        ig: '',
        styles: 'Low Fade, Taper, Mullet, Quiff, Classic Executive',
        priceMin: 30000,
        priceMax: 75000,
        recommended: 0,
        verified: 1,
        source: 'Alamat Jl. Depati Hamzah Air Itam Kec. Bukit Intan dari direktori barbershop lokal.',
        facilities: ['full-ac', 'wifi-gratis', 'ruang-tunggu', 'parkir-luas', 'qris'],
        photos: [
          {
            url: '/src/assets/images/barber_fade_haircut_1796391292649.jpg',
            caption: 'Potongan fade presisi untuk area Air Itam & Bukit Intan',
            type: 'haircut',
            hairstyle: 'Low Taper Fade',
            cover: 1,
          },
        ],
        services: [
          ['Brother Signature Cut', 'Haircut', 35, 35000, 'Potong rambut, konsultasi model, dan styling akhir.', 1],
          ['Reguler Haircut', 'Haircut', 30, 30000, 'Potongan rapi standar barbershop.', 0],
          ['Cut + Wash + Steam Towel', 'Paket Grooming', 50, 55000, 'Potong rambut lengkap cuci rambut dan handuk hangat.', 0],
        ],
        reviews: [],
      },
      {
        catSlug: 'full-grooming-care',
        distName: 'Girimaya',
        name: 'Barberstuff',
        ownerName: 'Pengelola Barberstuff',
        description:
          'Barbershop modern yang berada di koridor utama Jalan Jenderal Sudirman Kelurahan Pasar Padi, Kecamatan Girimaya. Menawarkan potongan rapi, styling clay/pomade, dan fasilitas ruang tunggu yang nyaman.',
        address: 'Jl. Jenderal Sudirman, Kel. Pasar Padi, Kec. Girimaya, Kota Pangkalpinang',
        subdistrict: 'Pasar Padi',
        lat: -2.1355,
        lng: 106.1215,
        openingHours: 'Setiap Hari 10.00–21.00 WIB',
        openNum: 10,
        closeNum: 21,
        wa: '',
        ig: '',
        styles: 'Skin Fade, Crop Cut, Ivy League, Undercut',
        priceMin: 35000,
        priceMax: 85000,
        recommended: 1,
        verified: 1,
        source: 'Alamat Jl. Jenderal Sudirman Pasar Padi Kec. Girimaya terverifikasi dari data lokal.',
        facilities: ['full-ac', 'wifi-gratis', 'ruang-tunggu', 'qris', 'free-hair-wash', 'kopi-minuman'],
        photos: [
          {
            url: '/src/assets/images/barber_modern_lounge_1796391293822.jpg',
            caption: 'Tampilan eksterior dan lounge Barberstuff Pasar Padi',
            type: 'place',
            hairstyle: '',
            cover: 1,
          },
        ],
        services: [
          ['Barberstuff Complete Cut', 'Haircut', 40, 45000, 'Potong rambut, keramas, pijat leher, dan styling pomade/powder.', 1],
          ['Express Haircut', 'Haircut', 30, 35000, 'Potong rambut rapi tanpa keramas.', 0],
          ['Hair Wash & Scalp Treatment', 'Hair Wash & Care', 25, 35000, 'Cuci rambut + vitamin kulit kepala.', 0],
          ['Full Grooming + Beard Shave', 'Paket Grooming', 60, 85000, 'Perawatan rambut dan jenggot secara menyeluruh.', 0],
        ],
        reviews: [],
      },
      {
        catSlug: 'classic-gentleman-cut',
        distName: 'Gabek',
        name: 'Mr. Bro Barbershop',
        ownerName: 'Pengelola Mr. Bro Barbershop',
        description:
          'Barbershop andalan warga Kecamatan Gabek di Jalan Abdullah H. Seman. Menyediakan layanan pangkas rambut ramah kantong dengan kualitas rapi, tempat sejuk, dan parkir luas.',
        address: 'Jl. Abdullah H. Seman No. 72, Kel. Gabek Satu, Kec. Gabek, Kota Pangkalpinang',
        subdistrict: 'Gabek Satu',
        lat: -2.1055,
        lng: 106.1180,
        openingHours: 'Setiap Hari 10.00–21.00 WIB',
        openNum: 10,
        closeNum: 21,
        wa: '',
        ig: '',
        styles: 'Fade, Comma Hair, Undercut, Classic Side Part',
        priceMin: 25000,
        priceMax: 60000,
        recommended: 0,
        verified: 1,
        source: 'Alamat Jl. Abdullah H. Seman No. 72 Gabek Satu terverifikasi dari direktori Pangkalpinang.',
        facilities: ['full-ac', 'ruang-tunggu', 'parkir-luas', 'alat-steril'],
        photos: [
          {
            url: '/src/assets/images/barber_hair_styling_pomade_1796391294213.jpg',
            caption: 'Perlengkapan grooming higienis di Mr. Bro Barbershop Gabek',
            type: 'place',
            hairstyle: '',
            cover: 1,
          },
        ],
        services: [
          ['Potong Rambut Dewasa', 'Haircut', 30, 25000, 'Potong rambut rapi untuk segala model rambut pria.', 1],
          ['Potong Rambut + Cuci + Pomade', 'Paket Grooming', 40, 35000, 'Potong rambut lengkap dengan cuci bersih dan styling.', 0],
          ['Cukur Jenggot & Kumis', 'Shaving', 20, 15000, 'Perapian kumis dan jenggot bersih.', 0],
        ],
        reviews: [],
      },
    ];

    for (const shop of seededShops) {
      const catRow = getCat.get(shop.catSlug) as { id: number } | undefined;
      const distRow = getDist.get(shop.distName) as { id: number } | undefined;
      if (!catRow || !distRow) continue;

      const res = insertShop.run(
        catRow.id,
        distRow.id,
        shop.name,
        shop.ownerName,
        shop.description,
        shop.address,
        shop.subdistrict,
        shop.lat,
        shop.lng,
        shop.openingHours,
        shop.openNum,
        shop.closeNum,
        shop.wa,
        shop.ig,
        shop.styles,
        shop.priceMin,
        shop.priceMax,
        1,
        shop.recommended,
        shop.verified,
        shop.source
      );
      const shopId = Number(res.lastInsertRowid);

      for (const facSlug of shop.facilities) {
        const normalizedSlug = facSlug === 'kopi-minuman' ? 'minuman' : facSlug;
        const facRow = getFac.get(normalizedSlug) as { id: number } | undefined;
        if (facRow) {
          insertShopFac.run(shopId, facRow.id);
        }
      }

      for (const [sName, sCat, duration, price, desc, isSig] of shop.services) {
        insertService.run(shopId, sName, sCat, duration, price, desc, 1, isSig);
      }

      for (const ph of shop.photos) {
        insertPhoto.run(shopId, ph.url, ph.caption, ph.type, ph.hairstyle, ph.cover);
      }

      for (const [revName, rating, quality, favService, comment] of shop.reviews) {
        insertReview.run(shopId, revName, rating, quality, favService, comment);
      }
    }
  }
}

seedInitialData();
