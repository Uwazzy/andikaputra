import { useEffect, useMemo, useState } from 'react';
import { GitCompare, Navigation, Plus, Search, X } from 'lucide-react';
import type { Barbershop, Category, District, Facility } from '../types';
import type { AppRoute } from '../components/Navbar';
import { BarbershopCard } from '../components/BarbershopCard';
import { calculateDistanceKm, isPlaceOpenNow } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';

interface PlacesListPageProps {
  navigate: (next: AppRoute) => void;
}

type PriceRangeFilter = 'all' | 'under35' | '35to60' | 'over60';

export function PlacesListPage({ navigate }: PlacesListPageProps) {
  const { isAuthenticated } = useAuth();
  const { compareList, clearCompare } = useCompare();
  const [barbershops, setBarbershops] = useState<Barbershop[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search & filters
  const [search, setSearch] = useState(() => {
    const saved = sessionStorage.getItem('pb_quick_search') || '';
    if (saved) sessionStorage.removeItem('pb_quick_search');
    return saved;
  });
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedFacility, setSelectedFacility] = useState<string>('all');
  const [priceRange, setPriceRange] = useState<PriceRangeFilter>('all');
  const [onlyOpenNow, setOnlyOpenNow] = useState(false);
  const [sortBy, setSortBy] = useState<'recommended' | 'rating' | 'price_asc' | 'nearest'>(
    'recommended'
  );

  // Geolocation state
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState('');

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const [shopsRes, catRes, distRes, facRes] = await Promise.all([
          fetch('/api/barbershops'),
          fetch('/api/categories'),
          fetch('/api/districts'),
          fetch('/api/facilities'),
        ]);
        if (!shopsRes.ok || !catRes.ok || !distRes.ok || !facRes.ok) {
          throw new Error('Gagal memuat direktori barbershop.');
        }
        const [shopsData, catData, distData, facData] = await Promise.all([
          shopsRes.json(),
          catRes.json(),
          distRes.json(),
          facRes.json(),
        ]);
        if (!active) return;
        setBarbershops(shopsData);
        setCategories(catData);
        setDistricts(distData);
        setFacilities(facData);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, []);

  const handleRequestLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Browser tidak mendukung geolokasi.');
      return;
    }
    setGeoStatus('Mengambil titik lokasi Anda...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSortBy('nearest');
        setGeoStatus('Diurutkan berdasarkan jarak terdekat dari lokasi Anda.');
      },
      () => {
        setGeoStatus('Izin lokasi ditolak atau tidak tersedia.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const filteredShops = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = barbershops
      .map((shop) => ({
        shop,
        distanceKm: userLocation
          ? calculateDistanceKm(userLocation.lat, userLocation.lng, shop.latitude, shop.longitude)
          : null,
      }))
      .filter(({ shop }) => {
        if (q) {
          const haystack =
            `${shop.name} ${shop.address} ${shop.subdistrict} ${shop.district_name} ${shop.category_name} ${shop.haircut_styles} ${shop.facilities}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        if (selectedCategory !== 'all' && String(shop.category_id) !== selectedCategory) {
          return false;
        }
        if (selectedDistrict !== 'all' && String(shop.district_id) !== selectedDistrict) {
          return false;
        }
        if (selectedFacility !== 'all') {
          const facIds = (shop.facility_ids || '')
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean);
          if (!facIds.includes(selectedFacility)) return false;
        }
        if (priceRange === 'under35' && shop.price_min > 35000) return false;
        if (priceRange === '35to60' && (shop.price_max < 35000 || shop.price_min > 60000)) {
          return false;
        }
        if (priceRange === 'over60' && shop.price_max < 60000) return false;
        if (onlyOpenNow && !isPlaceOpenNow(shop.open_hour_num, shop.close_hour_num)) {
          return false;
        }
        return true;
      });

    list.sort((a, b) => {
      if (sortBy === 'nearest' && a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      if (sortBy === 'price_asc') {
        return a.shop.price_min - b.shop.price_min;
      }
      if (sortBy === 'rating') {
        return (b.shop.avg_rating || 0) - (a.shop.avg_rating || 0);
      }
      return b.shop.is_recommended - a.shop.is_recommended;
    });

    return list;
  }, [
    barbershops,
    search,
    selectedCategory,
    selectedDistrict,
    selectedFacility,
    priceRange,
    onlyOpenNow,
    sortBy,
    userLocation,
  ]);

  const resetFilters = () => {
    setSearch('');
    setSelectedCategory('all');
    setSelectedDistrict('all');
    setSelectedFacility('all');
    setPriceRange('all');
    setOnlyOpenNow(false);
    setSortBy('recommended');
  };

  const hasActiveFilter =
    search !== '' ||
    selectedCategory !== 'all' ||
    selectedDistrict !== 'all' ||
    selectedFacility !== 'all' ||
    priceRange !== 'all' ||
    onlyOpenNow;

  return (
    <div>
      {/* Dark Navy Directory Header Band */}
      <section className="bg-[#09182D] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-11 flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-400 mb-1.5">
              Direktori UMKM Jasa Pangkas Rambut
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight">
              Daftar Barbershop Kota Pangkalpinang
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-2xl">
              Telusuri barbershop berdasarkan kecamatan, spesialisasi layanan, fasilitas AC/Wi-Fi,
              serta rentang tarif potong rambut.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleRequestLocation}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/20 rounded transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Navigation className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span>Terdekat dari Saya</span>
            </button>

            <button
              type="button"
              onClick={() =>
                navigate(
                  isAuthenticated
                    ? { page: 'admin', tab: 'barbershops' }
                    : { page: 'admin-login' }
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Tambah / Edit Barbershop</span>
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {geoStatus && (
          <p className="mb-5 text-sm text-[#09182D] font-medium bg-amber-50 border border-amber-200 px-4 py-2.5 rounded">
            {geoStatus}
          </p>
        )}

        {/* Left-Rail Filter Sidebar + 2-Column Directory Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-lg p-5 space-y-5 lg:sticky lg:top-20">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="font-display text-base font-bold uppercase tracking-wide text-[#09182D]">
                Filter Direktori
              </h2>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-800 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kata Kunci
              </label>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Nama, jalan, gaya rambut..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">Kategori Layanan</p>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`w-full text-left px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-[#09182D] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Semua Kategori
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(String(cat.id))}
                    className={`w-full text-left px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                      selectedCategory === String(cat.id)
                        ? 'bg-[#09182D] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Wilayah Kecamatan
              </label>
              <select
                aria-label="Filter Wilayah Kecamatan"
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="all">Semua Kecamatan</option>
                {districts.map((dist) => (
                  <option key={dist.id} value={dist.id}>
                    Kec. {dist.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Fasilitas Tersedia
              </label>
              <select
                aria-label="Filter Fasilitas"
                value={selectedFacility}
                onChange={(e) => setSelectedFacility(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="all">Semua Fasilitas</option>
                {facilities.map((fac) => (
                  <option key={fac.id} value={fac.id}>
                    {fac.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">Rentang Tarif</p>
              <div className="grid grid-cols-1 gap-1.5">
                {[
                  { key: 'all', label: 'Semua Tarif' },
                  { key: 'under35', label: 'Mulai <= Rp 35.000' },
                  { key: '35to60', label: 'Rp 35.000 - Rp 60.000' },
                  { key: 'over60', label: 'Hingga >= Rp 60.000' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setPriceRange(opt.key as PriceRangeFilter)}
                    className={`w-full text-left px-3 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer ${
                      priceRange === opt.key
                        ? 'bg-amber-50 border-amber-500 text-amber-900 font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#09182D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyOpenNow}
                  onChange={(e) => setOnlyOpenNow(e.target.checked)}
                  className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <span>Hanya yang Buka Sekarang (WIB)</span>
              </label>
            </div>
          </aside>

          {/* Main Results Column */}
          <div className="lg:col-span-9">
            <div className="mb-5 pb-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-600 tabular-nums">
                Menampilkan <strong className="text-[#09182D]">{filteredShops.length}</strong>{' '}
                barbershop di Kota Pangkalpinang
              </p>

              <div className="flex items-center gap-2 text-sm">
                <span className="text-slate-500 text-xs">Urutkan:</span>
                <select
                  aria-label="Urutkan Daftar"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded"
                >
                  <option value="recommended">Rekomendasi Utama</option>
                  <option value="rating">Rating Tertinggi</option>
                  <option value="price_asc">Tarif Termurah</option>
                  {userLocation && <option value="nearest">Jarak Terdekat</option>}
                </select>
              </div>
            </div>

            {error && (
              <div className="p-4 rounded-lg border border-red-200 bg-red-50 text-sm text-red-700 mb-6">
                {error}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-96 rounded-lg border border-slate-200 bg-white animate-pulse"
                  />
                ))}
              </div>
            ) : filteredShops.length === 0 ? (
              <div className="p-12 rounded-lg border border-slate-200 bg-white text-center">
                <h2 className="font-display text-xl font-bold text-[#09182D]">
                  Tidak ada barbershop yang cocok
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Coba ubah kata kunci pencarian atau setel ulang filter di panel kiri.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 px-5 py-2.5 text-sm font-semibold text-white bg-[#09182D] rounded cursor-pointer"
                >
                  Tampilkan Semua Barbershop
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredShops.map(({ shop, distanceKm }) => (
                  <BarbershopCard
                    key={shop.id}
                    shop={shop}
                    distanceKm={distanceKm}
                    onOpenDetail={(id) => navigate({ page: 'detail', id })}
                  />
                ))}
              </div>
            )}

            {compareList.length > 0 && (
              <div className="mt-8 p-4 rounded-lg bg-[#09182D] text-white flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <GitCompare className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
                  <p className="text-sm">
                    <strong className="tabular-nums">{compareList.length}</strong> barbershop dipilih
                    untuk dibandingkan:{' '}
                    <span className="text-slate-300">
                      {compareList.map((p) => p.name).join(' · ')}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={clearCompare}
                    className="px-3 py-2 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
                  >
                    Bersihkan
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'compare' })}
                    className="px-4 py-2 text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white rounded cursor-pointer"
                  >
                    Buka Perbandingan
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
