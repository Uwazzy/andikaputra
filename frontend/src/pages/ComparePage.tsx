import { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  GitCompare,
  Minus,
  Plus,
  Scissors,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import type { Barbershop, BarbershopDetail, ServiceItem } from '../types';
import type { AppRoute } from '../components/Navbar';
import { useCompare } from '../context/CompareContext';
import { formatDuration, formatPriceRange, formatRupiah, isPlaceOpenNow } from '../utils/format';

interface ComparePageProps {
  navigate: (next: AppRoute) => void;
}

export function ComparePage({ navigate }: ComparePageProps) {
  const { compareList, toggleCompare, clearCompare } = useCompare();
  const [activeTab, setActiveTab] = useState<'simulator' | 'compare'>(
    compareList.length > 0 ? 'compare' : 'simulator'
  );
  const [barbershops, setBarbershops] = useState<Barbershop[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<number | null>(null);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [hairstyleChoice, setHairstyleChoice] = useState('Mid Skin Fade');
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    fetch('/api/barbershops')
      .then((r) => r.json())
      .then((data: Barbershop[]) => {
        setBarbershops(data);
        if (data.length > 0) {
          setSelectedShopId(data[0].id);
        }
      });
  }, []);

  useEffect(() => {
    if (!selectedShopId) return;
    setQuantities({});
    fetch(`/api/barbershops/${selectedShopId}`)
      .then((r) => r.json())
      .then((data: BarbershopDetail) => setServices(data.services || []));
  }, [selectedShopId]);

  const selectedShop = barbershops.find((p) => p.id === selectedShopId) || null;

  const updateQty = (id: number, delta: number) => {
    setQuantities((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      const copy = { ...prev };
      if (next === 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  };

  const chosenItems = services.filter((m) => (quantities[m.id] || 0) > 0);
  const totalCost = chosenItems.reduce(
    (sum, item) => sum + item.price * (quantities[item.id] || 0),
    0
  );
  const totalDuration = chosenItems.reduce(
    (sum, item) => sum + item.duration_minutes * (quantities[item.id] || 0),
    0
  );

  const copySummary = () => {
    if (!selectedShop) return;
    const lines = [
      `Rencana Grooming — ${selectedShop.name}`,
      `Model Potongan: ${hairstyleChoice}`,
      ...chosenItems.map(
        (item) =>
          `- ${quantities[item.id]}x ${item.name} (${formatRupiah(item.price * quantities[item.id])})`
      ),
      `Perkiraan Durasi: ${formatDuration(totalDuration)}`,
      `Estimasi Total Biaya: ${formatRupiah(totalCost)}`,
    ];
    navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  return (
    <div>
      <section className="bg-[#09182D] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-400 mb-1.5">
              Perencanaan Grooming Pelanggan
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight">
              Simulasi Paket &amp; Bandingkan Barbershop
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-slate-300">
              Hitung estimasi biaya serta durasi layanan atau bandingkan hingga 3 barbershop di
              Kota Pangkalpinang.
            </p>
          </div>

          <div className="inline-flex p-1 bg-white/10 rounded border border-white/15 self-start">
            <button
              type="button"
              onClick={() => setActiveTab('simulator')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'simulator'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span>Simulasi Paket</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('compare')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'compare'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <GitCompare className="w-4 h-4" aria-hidden="true" />
              <span>Bandingkan ({compareList.length}/3)</span>
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {activeTab === 'simulator' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="p-6 bg-white border border-slate-200 rounded-lg space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#09182D] mb-1.5">
                      1. Pilih Barbershop
                    </label>
                    <select
                      value={selectedShopId || ''}
                      onChange={(e) => setSelectedShopId(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      {barbershops.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — Kec. {p.district_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#09182D] mb-1.5">
                      2. Referensi Model Rambut
                    </label>
                    <select
                      value={hairstyleChoice}
                      onChange={(e) => setHairstyleChoice(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      <option value="Mid Skin Fade">Mid Skin Fade</option>
                      <option value="French Crop Textured">French Crop Textured</option>
                      <option value="Two Block / Comma Hair">Two Block / Comma Hair</option>
                      <option value="Classic Side Part / Pompadour">Classic Side Part / Pompadour</option>
                      <option value="Buzz Cut Taper">Buzz Cut Taper</option>
                      <option value="Mullet / Taper Fade">Mullet / Taper Fade</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold uppercase text-[#09182D]">
                    Pilih Layanan Barbershop
                  </h2>
                  <span className="text-xs text-slate-500 tabular-nums">{services.length} layanan</span>
                </div>

                <div className="divide-y divide-slate-200">
                  {services.map((m) => {
                    const qty = quantities[m.id] || 0;
                    return (
                      <div key={m.id} className="p-4 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-xs text-amber-700 font-semibold">
                            {m.service_category} · {formatDuration(m.duration_minutes)}
                          </p>
                          <p className="font-semibold text-[#09182D]">{m.name}</p>
                          <p className="text-xs text-slate-500 tabular-nums">{formatRupiah(m.price)}</p>
                        </div>

                        <div className="inline-flex items-center border border-slate-300 rounded bg-slate-50">
                          <button
                            type="button"
                            onClick={() => updateQty(m.id, -1)}
                            className="p-2 text-slate-600 hover:text-[#09182D] cursor-pointer"
                            aria-label={`Kurangi ${m.name}`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-sm font-semibold tabular-nums text-[#09182D]">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(m.id, 1)}
                            className="p-2 text-slate-600 hover:text-amber-600 cursor-pointer"
                            aria-label={`Tambah ${m.name}`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <aside className="lg:col-span-5 bg-[#09182D] text-white rounded-lg p-6 lg:sticky lg:top-24 border-t-2 border-t-amber-500">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/15">
                <div>
                  <p className="text-xs text-amber-400 font-semibold uppercase tracking-wider">
                    Ringkasan Grooming
                  </p>
                  <h2 className="font-display text-xl font-bold mt-0.5">
                    {selectedShop?.name || 'Pilih Barbershop'}
                  </h2>
                </div>
                <Scissors className="w-6 h-6 text-amber-400" aria-hidden="true" />
              </div>

              <div className="py-4 border-b border-white/15 text-sm space-y-1 text-slate-300">
                <p>
                  Model Rambut: <strong className="text-white">{hairstyleChoice}</strong>
                </p>
                <p className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  <span>
                    Perkiraan Durasi:{' '}
                    <strong className="text-white tabular-nums">
                      {totalDuration > 0 ? formatDuration(totalDuration) : '—'}
                    </strong>
                  </span>
                </p>
              </div>

              <div className="py-4 space-y-2.5 text-sm min-h-[100px]">
                {chosenItems.length === 0 ? (
                  <p className="text-slate-300">
                    Pilih minimal 1 layanan di sebelah kiri untuk melihat rincian biaya dan waktu.
                  </p>
                ) : (
                  chosenItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2">
                      <span>
                        {quantities[item.id]}× {item.name}
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatRupiah(item.price * (quantities[item.id] || 0))}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-4 border-t border-white/15 flex items-center justify-between">
                <span className="text-sm text-slate-300">Total Estimasi</span>
                <span className="font-display text-3xl font-bold text-amber-400 tabular-nums">
                  {formatRupiah(totalCost)}
                </span>
              </div>

              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={chosenItems.length === 0}
                  onClick={copySummary}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded cursor-pointer"
                >
                  {copiedSummary ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedSummary ? 'Catatan Disalin!' : 'Salin Rencana Layanan'}</span>
                </button>

                {selectedShop && (
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'detail', id: selectedShop.id })}
                    className="px-4 py-2.5 text-sm font-semibold bg-white/10 hover:bg-white/15 text-white rounded cursor-pointer"
                  >
                    Lihat Lokasi
                  </button>
                )}
              </div>
            </aside>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="p-5 bg-white border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold uppercase text-[#09182D]">
                  Pilih Hingga 3 Barbershop untuk Dibandingkan
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Klik nama barbershop di bawah ini untuk menambah atau menghapus dari tabel
                  perbandingan.
                </p>
              </div>
              {compareList.length > 0 && (
                <button
                  type="button"
                  onClick={clearCompare}
                  className="text-xs font-semibold text-amber-700 hover:text-amber-800 cursor-pointer self-start sm:self-center"
                >
                  Bersihkan Pilihan
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {barbershops.map((p) => {
                const active = compareList.some((c) => c.id === p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleCompare(p)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#09182D] text-white border-[#09182D]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {p.name}
                  </button>
                );
              })}
            </div>

            {compareList.length === 0 ? (
              <div className="p-10 rounded-lg border border-slate-200 bg-white text-center text-sm text-slate-600">
                Pilih minimal 2 barbershop di atas untuk membandingkan tarif layanan, fasilitas,
                rating, dan jam operasional.
              </div>
            ) : (
              <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#09182D] text-white border-b border-slate-200">
                      <th className="p-4 font-semibold text-slate-300 w-44">Aspek Perbandingan</th>
                      {compareList.map((p) => (
                        <th key={p.id} className="p-4 font-display text-lg font-bold text-white">
                          {p.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr>
                      <td className="p-4 font-medium text-slate-600">Kategori</td>
                      {compareList.map((p) => (
                        <td key={p.id} className="p-4 text-amber-700 font-medium">
                          {p.category_name}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-slate-600">Wilayah</td>
                      {compareList.map((p) => (
                        <td key={p.id} className="p-4">
                          Kec. {p.district_name} ({p.subdistrict || 'Pangkalpinang'})
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-slate-600">Kisaran Tarif</td>
                      {compareList.map((p) => (
                        <td key={p.id} className="p-4 font-bold text-[#09182D] tabular-nums">
                          {formatPriceRange(p.price_min, p.price_max)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-slate-600">Jam Operasional</td>
                      {compareList.map((p) => (
                        <td key={p.id} className="p-4">
                          <p>{p.opening_hours}</p>
                          <p className="text-xs font-semibold text-emerald-700 mt-1">
                            {isPlaceOpenNow(p.open_hour_num, p.close_hour_num)
                              ? 'Sedang Buka (WIB)'
                              : 'Sedang Tutup'}
                          </p>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-slate-600">Jumlah Layanan</td>
                      {compareList.map((p) => (
                        <td key={p.id} className="p-4 tabular-nums">
                          {p.service_count} jenis layanan
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-slate-600">Rating Pelanggan</td>
                      {compareList.map((p) => (
                        <td key={p.id} className="p-4 tabular-nums">
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                            {p.avg_rating
                              ? `${p.avg_rating.toFixed(1)} (${p.review_count} ulasan)`
                              : 'Belum ada ulasan'}
                          </span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-slate-600">Fasilitas</td>
                      {compareList.map((p) => (
                        <td key={p.id} className="p-4 text-slate-600">
                          {p.facilities || '-'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-slate-600">Aksi</td>
                      {compareList.map((p) => (
                        <td key={p.id} className="p-4">
                          <button
                            type="button"
                            onClick={() => navigate({ page: 'detail', id: p.id })}
                            className="px-4 py-2 text-xs font-semibold text-white bg-[#09182D] hover:bg-[#132D4F] rounded cursor-pointer"
                          >
                            Buka Detail &amp; Layanan
                          </button>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
