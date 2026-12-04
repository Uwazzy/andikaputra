import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Clock, Search, Sparkles } from 'lucide-react';
import type { ServiceItem } from '../types';
import type { AppRoute } from '../components/Navbar';
import { formatDuration, formatRupiah } from '../utils/format';

interface ServicesListPageProps {
  navigate: (next: AppRoute) => void;
}

const SERVICE_TYPES = [
  'all',
  'Haircut',
  'Hair Styling',
  'Hair Coloring',
  'Shaving',
  'Hair Wash & Care',
  'Paket Grooming',
];

export function ServicesListPage({ navigate }: ServicesListPageProps) {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'default' | 'price_asc' | 'price_desc'>('default');

  useEffect(() => {
    let active = true;
    async function loadServices() {
      setLoading(true);
      try {
        const res = await fetch('/api/services');
        if (!res.ok) throw new Error('Gagal memuat daftar layanan pangkas rambut.');
        const data: ServiceItem[] = await res.json();
        if (active) setServices(data);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadServices();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = services.filter((s) => {
      if (selectedType !== 'all' && s.service_category !== selectedType) return false;
      if (q) {
        const hay =
          `${s.name} ${s.description} ${s.service_category} ${s.barbershop_name || ''} ${s.district_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortOrder === 'price_asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortOrder === 'price_desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [services, search, selectedType, sortOrder]);

  return (
    <div>
      <section className="bg-[#09182D] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-11 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-400 mb-1.5">
              Katalog Layanan &amp; Tarif
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight">
              Daftar Layanan Pangkas Rambut Pangkalpinang
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-2xl">
              Bandingkan tarif resmi haircut, hair styling, coloring, hot towel shave, hingga paket
              grooming lengkap dari setiap barbershop terdaftar.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate({ page: 'compare' })}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Simulasi Paket Grooming</span>
          </button>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Controls */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 mb-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6 relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama layanan (Skin Fade, Coloring, Shaving) atau nama barbershop..."
                className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter Jenis Layanan"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {SERVICE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type === 'all' ? 'Semua Jenis Layanan' : type}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Urutkan Harga Layanan"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="default">Layanan Andalan Teratas</option>
                <option value="price_asc">Harga Termurah</option>
                <option value="price_desc">Harga Tertinggi</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-200">
            {SERVICE_TYPES.map((type) => {
              const active = selectedType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedType(type)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#09182D] text-white border-[#09182D]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {type === 'all' ? 'Semua Layanan' : type}
                </button>
              );
            })}
          </div>
        </div>

        <p className="mb-4 text-sm text-slate-600 tabular-nums">
          Menampilkan <strong className="text-[#09182D]">{filtered.length}</strong> layanan aktif
        </p>

        {error && (
          <div className="p-4 rounded-lg border border-red-200 bg-red-50 text-sm text-red-700 mb-6">
            {error}
          </div>
        )}

        {/* Tabular Barbershop Rate Board */}
        {loading ? (
          <div className="h-72 rounded-lg border border-slate-200 bg-white animate-pulse" />
        ) : filtered.length === 0 ? (
          <div className="p-12 rounded-lg border border-slate-200 bg-white text-center text-sm text-slate-600">
            Tidak ada layanan pangkas rambut yang sesuai pencarian Anda.
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#09182D] text-white text-xs uppercase tracking-wider">
                    <th className="py-3.5 px-5">Layanan &amp; Deskripsi</th>
                    <th className="py-3.5 px-4">Kategori</th>
                    <th className="py-3.5 px-4">Barbershop &amp; Wilayah</th>
                    <th className="py-3.5 px-4">Durasi</th>
                    <th className="py-3.5 px-4">Tarif</th>
                    <th className="py-3.5 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filtered.map((srv) => (
                    <tr key={srv.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-5 max-w-md">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-base font-bold text-[#09182D]">
                            {srv.name}
                          </span>
                          {srv.is_signature === 1 && (
                            <span className="text-[11px] font-semibold text-amber-700">
                              · Andalan
                            </span>
                          )}
                        </div>
                        {srv.description && (
                          <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                            {srv.description}
                          </p>
                        )}
                      </td>
                      <td className="py-4 px-4 text-xs font-semibold text-amber-700 whitespace-nowrap">
                        {srv.service_category}
                      </td>
                      <td className="py-4 px-4">
                        <p className="font-semibold text-[#09182D]">{srv.barbershop_name}</p>
                        <p className="text-xs text-slate-500">Kec. {srv.district_name}</p>
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          {formatDuration(srv.duration_minutes)}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-display text-base font-bold text-[#09182D] tabular-nums whitespace-nowrap">
                        {formatRupiah(srv.price)}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate({ page: 'detail', id: srv.barbershop_id })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#09182D] hover:bg-[#132D4F] rounded cursor-pointer"
                        >
                          <span>Detail</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
