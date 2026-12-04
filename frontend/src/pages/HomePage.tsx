import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Compass,
  GitCompare,
  MapPin,
  Scissors,
  Search,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import type { Barbershop, Category, District, PublicStats } from '../types';
import type { AppRoute } from '../components/Navbar';
import { BarbershopCard } from '../components/BarbershopCard';
import { BarbershopMap, type MapBarbershopPoint } from '../components/BarbershopMap';
import { SafeImage } from '../components/SafeImage';
import { formatPriceRange, isPlaceOpenNow } from '../utils/format';

interface HomePageProps {
  navigate: (next: AppRoute) => void;
}

export function HomePage({ navigate }: HomePageProps) {
  const [stats, setStats] = useState<PublicStats>({
    barbershopsTotal: 0,
    servicesTotal: 0,
    districtsCovered: 0,
    reviewsTotal: 0,
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [recommended, setRecommended] = useState<Barbershop[]>([]);
  const [mapShops, setMapShops] = useState<MapBarbershopPoint[]>([]);
  const [quickQuery, setQuickQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadHome() {
      try {
        const [statsRes, catRes, distRes, recRes, mapRes] = await Promise.all([
          fetch('/api/stats'),
          fetch('/api/categories'),
          fetch('/api/districts'),
          fetch('/api/barbershops?recommended=true'),
          fetch('/api/barbershops/map'),
        ]);
        if (!statsRes.ok || !catRes.ok || !distRes.ok || !recRes.ok || !mapRes.ok) {
          throw new Error('Gagal memuat data halaman utama.');
        }
        const [statsData, catData, distData, recData, mapData] = await Promise.all([
          statsRes.json(),
          catRes.json(),
          distRes.json(),
          recRes.json(),
          mapRes.json(),
        ]);
        if (!active) return;
        setStats(statsData);
        setCategories(catData);
        setDistricts(distData);
        setRecommended(recData.slice(0, 3));
        setMapShops(mapData);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat data.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHome();
    return () => {
      active = false;
    };
  }, []);

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault();
    if (quickQuery.trim()) {
      sessionStorage.setItem('pb_quick_search', quickQuery.trim());
    } else {
      sessionStorage.removeItem('pb_quick_search');
    }
    navigate({ page: 'list' });
  };

  const leadShop = recommended[0] || null;
  const secondaryShops = recommended.slice(1);

  return (
    <div>
      {/* Hero Section: Architectural Dual-Visual Composition + Quick Search */}
      <section className="bg-[#09182D] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-400 mb-3">
                Kota Pangkalpinang · Kepulauan Bangka Belitung
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.25rem] font-bold uppercase tracking-tight leading-[1.05] text-balance">
                Sistem Informasi Barbershop Kota Pangkalpinang
              </h1>
              <p className="mt-5 text-base text-slate-300 leading-relaxed max-w-xl">
                Direktori resmi persebaran UMKM jasa pangkas rambut dan barbershop modern di 7
                kecamatan Pangkalpinang. Bandingkan tarif haircut, fasilitas studio, jam buka, serta
                navigasi titik koordinat langsung.
              </p>

              {/* Quick Barbershop Search Bar */}
              <form
                onSubmit={handleQuickSearch}
                className="mt-7 flex flex-col sm:flex-row gap-2.5 max-w-xl"
              >
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={quickQuery}
                    onChange={(e) => setQuickQuery(e.target.value)}
                    placeholder="Cari nama barbershop, jalan, atau model rambut..."
                    className="w-full pl-10 pr-4 py-3 text-sm bg-white text-slate-900 rounded focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Cari Barber</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-4 text-sm">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'map' })}
                  className="inline-flex items-center gap-2 font-semibold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
                >
                  <Compass className="w-4 h-4" aria-hidden="true" />
                  <span>Buka Peta Persebaran</span>
                </button>
                <span className="text-slate-600" aria-hidden="true">
                  |
                </span>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'services' })}
                  className="inline-flex items-center gap-2 font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer"
                >
                  <Scissors className="w-4 h-4" aria-hidden="true" />
                  <span>Lihat Daftar Layanan &amp; Tarif</span>
                </button>
              </div>
            </div>

            {/* Dual-frame Barbershop Studio Collage */}
            <div className="lg:col-span-6">
              <div className="grid grid-cols-12 gap-3.5 items-end">
                <div className="col-span-8">
                  <div className="aspect-[4/3] rounded-lg overflow-hidden border border-white/15">
                    <SafeImage
                      src="/src/assets/images/hero_barbershop_pangkalpinang_1796391292201.jpg"
                      alt="Interior studio barbershop modern di Kota Pangkalpinang"
                      fallbackTitle="PangkalBarber Studio"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="col-span-4 space-y-3.5">
                  <div className="aspect-[3/4] rounded-lg overflow-hidden border border-amber-400/50">
                    <SafeImage
                      src="/src/assets/images/barber_fade_haircut_1796391292649.jpg"
                      alt="Hasil potongan fade presisi barber Pangkalpinang"
                      fallbackTitle="Skin Fade Precision"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Hairline-divided Studio Metrics Strip */}
        <div className="bg-[#060F1D] border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
              <div className="py-5 pr-6">
                <p className="text-xs uppercase tracking-wider text-slate-400">Barbershop Aktif</p>
                <p className="mt-1 font-display text-3xl font-bold text-white tabular-nums">
                  {loading ? '—' : stats.barbershopsTotal}
                </p>
              </div>
              <div className="py-5 sm:px-6">
                <p className="text-xs uppercase tracking-wider text-slate-400">Wilayah Terjangkau</p>
                <p className="mt-1 font-display text-3xl font-bold text-white tabular-nums">
                  {loading ? '—' : `${stats.districtsCovered} / 7 Kec.`}
                </p>
              </div>
              <div className="py-5 sm:px-6">
                <p className="text-xs uppercase tracking-wider text-slate-400">Layanan Terdata</p>
                <p className="mt-1 font-display text-3xl font-bold text-white tabular-nums">
                  {loading ? '—' : stats.servicesTotal}
                </p>
              </div>
              <div className="py-5 sm:pl-6">
                <p className="text-xs uppercase tracking-wider text-slate-400">Ulasan Pelanggan</p>
                <p className="mt-1 font-display text-3xl font-bold text-amber-400 tabular-nums">
                  {loading ? '—' : stats.reviewsTotal}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Editorial Craft & Specialization Index (Asymmetric 5/7 Split) */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-lg overflow-hidden border border-slate-200 bg-[#09182D]">
                <div className="aspect-[4/3] overflow-hidden">
                  <SafeImage
                    src="/src/assets/images/barber_hot_towel_shave_1796391293922.jpg"
                    alt="Layanan hot towel shave dan grooming pria Pangkalpinang"
                    fallbackTitle="Grooming Service"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 text-white flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-amber-400 font-semibold">
                      Standar Jasa Pangkas
                    </p>
                    <p className="font-display text-lg font-bold mt-0.5">
                      Haircut · Styling · Coloring · Shaving
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'services' })}
                    className="px-3.5 py-2 text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white rounded shrink-0 cursor-pointer"
                  >
                    Cek Tarif
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-amber-700 mb-1">
                    Spesialisasi Usaha
                  </p>
                  <h2 className="font-display text-3xl font-bold uppercase text-[#09182D]">
                    Kategori Layanan Barbershop
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'services' })}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#09182D] hover:text-amber-700 transition-colors cursor-pointer"
                >
                  <span>Buka Katalog Tarif</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="divide-y divide-slate-200 border-y border-slate-200">
                {categories.map((cat, idx) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => navigate({ page: 'list' })}
                    className="w-full py-4 flex items-start justify-between gap-4 text-left group cursor-pointer hover:bg-slate-50/80 px-2 transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      <span className="font-display text-xl font-bold text-amber-600 tabular-nums w-7 shrink-0">
                        0{idx + 1}
                      </span>
                      <div>
                        <h3 className="font-display text-lg font-bold text-[#09182D] group-hover:text-amber-700 transition-colors">
                          {cat.name}
                        </h3>
                        <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">
                          {cat.description}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#09182D] whitespace-nowrap shrink-0 tabular-nums pt-1">
                      {cat.shop_count || 0} tempat →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section 3: Asymmetric Featured Barbershop Showcase */}
      <section className="bg-slate-100/70 border-y border-slate-200 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-700 mb-1">
                Pilihan Unggulan Kota Pangkalpinang
              </p>
              <h2 className="font-display text-3xl font-bold uppercase text-[#09182D]">
                Rekomendasi Barbershop Terverifikasi
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'list' })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#09182D] hover:text-amber-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Lihat Seluruh Barbershop</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {error && (
            <div className="p-4 rounded-lg border border-red-200 bg-red-50 text-sm text-red-700 mb-6">
              {error}
            </div>
          )}

          {loading ? (
            <div className="h-80 rounded-lg border border-slate-200 bg-white animate-pulse" />
          ) : !leadShop ? (
            <div className="p-8 rounded-lg border border-slate-200 bg-white text-center text-slate-600">
              Belum ada barbershop rekomendasi yang ditampilkan.
            </div>
          ) : (
            <div className="space-y-6">
              {/* Spotlight Lead Horizontal Card */}
              <article className="bg-white border border-slate-200 border-t-2 border-t-amber-500 rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'detail', id: leadShop.id })}
                  className="lg:col-span-6 relative aspect-[4/3] lg:aspect-auto lg:min-h-[320px] bg-slate-100 overflow-hidden cursor-pointer text-left"
                >
                  <SafeImage
                    src={leadShop.cover_image}
                    alt={leadShop.name}
                    fallbackTitle={leadShop.name}
                    className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#060F1D]/85 to-transparent p-4 flex items-center justify-between text-xs font-semibold text-white">
                    <span className="text-amber-400 uppercase tracking-wider">
                      Sorotan Utama · Kec. {leadShop.district_name}
                    </span>
                    <span className="tabular-nums">
                      {isPlaceOpenNow(leadShop.open_hour_num, leadShop.close_hour_num)
                        ? 'Buka Sekarang (WIB)'
                        : 'Tutup'}
                    </span>
                  </div>
                </button>

                <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-700 mb-2">
                      <span>{leadShop.category_name}</span>
                      <span aria-hidden="true">/</span>
                      <span className="inline-flex items-center gap-1 text-[#09182D] tabular-nums">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        {leadShop.avg_rating ? leadShop.avg_rating.toFixed(1) : 'Baru'} (
                        {leadShop.review_count} ulasan)
                      </span>
                    </div>

                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#09182D]">
                      {leadShop.name}
                    </h3>

                    <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed line-clamp-3">
                      {leadShop.description}
                    </p>

                    <div className="mt-4 space-y-1.5 text-sm text-slate-600">
                      <p className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>{leadShop.address}</span>
                      </p>
                      {leadShop.facilities && (
                        <p className="text-xs text-slate-500">
                          Fasilitas: <span className="text-slate-700">{leadShop.facilities}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-slate-500">
                        Kisaran Tarif Layanan
                      </p>
                      <p className="font-display text-xl font-bold text-[#09182D] tabular-nums">
                        {formatPriceRange(leadShop.price_min, leadShop.price_max)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'detail', id: leadShop.id })}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#09182D] hover:bg-[#132D4F] rounded transition-colors cursor-pointer"
                    >
                      <span>Buka Profil &amp; Tarif</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>

              {/* Secondary Recommended Cards (2 columns) */}
              {secondaryShops.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {secondaryShops.map((shop) => (
                    <BarbershopCard
                      key={shop.id}
                      shop={shop}
                      onOpenDetail={(id) => navigate({ page: 'detail', id })}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Section 4: Interactive Map (8 Cols) + 7-Kecamatan Index (4 Cols) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-700 mb-1">
              Sebaran Geografis OpenStreetMap
            </p>
            <h2 className="font-display text-3xl font-bold uppercase text-[#09182D]">
              Peta Barbershop &amp; Wilayah Kecamatan
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'map' })}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#09182D] hover:bg-[#132D4F] rounded transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <MapPin className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <span>Buka Peta Layar Penuh</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8">
            <BarbershopMap
              barbershops={mapShops}
              heightClass="h-[420px] lg:h-[460px]"
              onOpenDetail={(id) => navigate({ page: 'detail', id })}
            />
          </div>

          <aside className="lg:col-span-4 bg-[#09182D] text-white rounded-lg p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-amber-400 font-semibold">
                Cakupan 7 Kecamatan
              </p>
              <h3 className="font-display text-xl font-bold mt-1 mb-4">
                Sebaran Wilayah Pangkalpinang
              </h3>

              <div className="divide-y divide-white/10 border-y border-white/10">
                {districts.map((dist) => {
                  const count = mapShops.filter((s) => s.district_name === dist.name).length;
                  return (
                    <button
                      key={dist.id}
                      type="button"
                      onClick={() => navigate({ page: 'map' })}
                      className="w-full py-2.5 flex items-center justify-between text-sm hover:text-amber-300 transition-colors cursor-pointer"
                    >
                      <span>Kec. {dist.name}</span>
                      <span className="font-mono text-xs text-amber-400 tabular-nums">
                        {count} lokasi
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => navigate({ page: 'compare' })}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-amber-600 hover:bg-amber-500 text-white rounded transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>Simulasi Paket Grooming</span>
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'compare' })}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-white/10 hover:bg-white/15 text-white rounded transition-colors cursor-pointer"
              >
                <GitCompare className="w-4 h-4" aria-hidden="true" />
                <span>Bandingkan 3 Barbershop</span>
              </button>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
