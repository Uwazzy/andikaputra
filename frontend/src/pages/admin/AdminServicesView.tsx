import { useEffect, useState, type FormEvent } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import type { Barbershop, ServiceItem } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { formatDuration, formatRupiah } from '../../utils/format';

interface ServiceFormState {
  id: number | null;
  barbershopId: number;
  name: string;
  serviceCategory: string;
  durationMinutes: number;
  price: number;
  description: string;
  isAvailable: boolean;
  isSignature: boolean;
}

const SERVICE_CATEGORIES = [
  'Haircut',
  'Hair Styling',
  'Hair Coloring',
  'Shaving',
  'Hair Wash & Care',
  'Paket Grooming',
];

export function AdminServicesView() {
  const { authFetch } = useAuth();
  const [barbershops, setBarbershops] = useState<Barbershop[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [filterShopId, setFilterShopId] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState<ServiceFormState>({
    id: null,
    barbershopId: 1,
    name: '',
    serviceCategory: 'Haircut',
    durationMinutes: 35,
    price: 40000,
    description: '',
    isAvailable: true,
    isSignature: false,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const srvUrl =
        filterShopId === 'all'
          ? '/api/admin/services'
          : `/api/admin/services?barbershopId=${filterShopId}`;
      const [sRes, srvRes] = await Promise.all([
        authFetch('/api/barbershops?includeInactive=true'),
        authFetch(srvUrl),
      ]);
      const [sData, srvData] = await Promise.all([sRes.json(), srvRes.json()]);
      setBarbershops(sData);
      setServices(srvData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterShopId]);

  const openCreate = () => {
    setError('');
    setForm({
      id: null,
      barbershopId: filterShopId !== 'all' ? Number(filterShopId) : barbershops[0]?.id || 1,
      name: '',
      serviceCategory: 'Haircut',
      durationMinutes: 35,
      price: 40000,
      description: '',
      isAvailable: true,
      isSignature: false,
    });
    setModalOpen(true);
  };

  const openEdit = (item: ServiceItem) => {
    setError('');
    setForm({
      id: item.id,
      barbershopId: item.barbershop_id,
      name: item.name,
      serviceCategory: item.service_category,
      durationMinutes: item.duration_minutes || 30,
      price: item.price,
      description: item.description,
      isAvailable: item.is_available === 1,
      isSignature: item.is_signature === 1,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const url = form.id
        ? `/api/admin/services/${form.id}`
        : `/api/admin/barbershops/${form.barbershopId}/services`;
      const method = form.id ? 'PUT' : 'POST';

      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan layanan.');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan layanan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const res = await authFetch(`/api/admin/services/${id}`, { method: 'DELETE' });
    if (res.ok) loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1E36]">
            Kelola Layanan &amp; Harga Barbershop
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tambah, ubah tarif, atur durasi estimasi, dan kelola layanan haircut, styling, coloring,
            serta shaving tiap barbershop.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded-lg cursor-pointer whitespace-nowrap shrink-0 self-start"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Layanan</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <label className="text-xs font-semibold text-slate-600">
          Saring Berdasarkan Barbershop:
        </label>
        <select
          value={filterShopId}
          onChange={(e) => setFilterShopId(e.target.value)}
          className="sm:w-80 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="all">Semua Barbershop</option>
          {barbershops.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat daftar layanan...</div>
        ) : services.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada layanan yang tercatat untuk filter ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Nama Layanan</th>
                  <th className="py-3 px-4">Barbershop</th>
                  <th className="py-3 px-4">Kategori &amp; Durasi</th>
                  <th className="py-3 px-4">Tarif</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {services.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#0B1E36]">{m.name}</p>
                      {m.description && (
                        <p className="text-xs text-slate-500 line-clamp-1">{m.description}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{m.barbershop_name}</td>
                    <td className="py-3 px-4 text-xs">
                      <span className="font-medium text-amber-700">{m.service_category}</span>
                      <span className="text-slate-400"> · </span>
                      <span className="text-slate-600 tabular-nums">
                        {formatDuration(m.duration_minutes)}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-[#0B1E36] tabular-nums whitespace-nowrap">
                      {formatRupiah(m.price)}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span
                        className={
                          m.is_available
                            ? 'text-emerald-700 font-semibold'
                            : 'text-red-600 font-semibold'
                        }
                      >
                        {m.is_available ? 'Tersedia' : 'Nonaktif'}
                      </span>
                      {m.is_signature === 1 && <span className="text-slate-500"> · Andalan</span>}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(m)}
                        className="p-2 text-slate-600 hover:text-[#0B1E36] rounded-lg hover:bg-slate-100 cursor-pointer"
                        title="Edit layanan"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(m.id)}
                        className="p-2 text-slate-500 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer ml-1"
                        title="Hapus layanan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-lg shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0B1E36]">
                {form.id ? 'Edit Layanan' : 'Tambah Layanan Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {!form.id && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Barbershop *
                  </label>
                  <select
                    value={form.barbershopId}
                    onChange={(e) => setForm({ ...form, barbershopId: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {barbershops.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Layanan *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Mis. Gentleman Haircut & Wash"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenis Layanan
                  </label>
                  <select
                    value={form.serviceCategory}
                    onChange={(e) => setForm({ ...form, serviceCategory: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {SERVICE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Durasi (Menit)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={240}
                    value={form.durationMinutes}
                    onChange={(e) =>
                      setForm({ ...form, durationMinutes: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tarif (Rp) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan Singkat
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex flex-wrap gap-6">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isAvailable}
                    onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                  />
                  <span>Tersedia</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isSignature}
                    onChange={(e) => setForm({ ...form, isSignature: e.target.checked })}
                  />
                  <span>Layanan Andalan</span>
                </label>
              </div>

              {error && <p className="text-xs font-medium text-red-600">{error}</p>}

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#0B1E36] rounded-lg cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Layanan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
