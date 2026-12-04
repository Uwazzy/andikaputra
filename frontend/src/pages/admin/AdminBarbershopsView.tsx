import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Crosshair, Edit2, MapPin, Navigation, Plus, Search, Trash2, X } from 'lucide-react';
import type { Barbershop, Category, District, Facility } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { formatPriceRange } from '../../utils/format';
import { BarbershopMap } from '../../components/BarbershopMap';

interface BarbershopFormState {
  id: number | null;
  categoryId: number;
  districtId: number;
  name: string;
  ownerName: string;
  description: string;
  address: string;
  subdistrict: string;
  latitude: number;
  longitude: number;
  openingHours: string;
  openHourNum: number;
  closeHourNum: number;
  phoneWhatsapp: string;
  instagram: string;
  haircutStyles: string;
  priceMin: number;
  priceMax: number;
  isActive: boolean;
  isRecommended: boolean;
  isVerifiedLocation: boolean;
  dataSourceNote: string;
  facilityIds: number[];
}

const DEFAULT_FORM: BarbershopFormState = {
  id: null,
  categoryId: 1,
  districtId: 1,
  name: '',
  ownerName: '',
  description: '',
  address: '',
  subdistrict: '',
  latitude: -2.1291,
  longitude: 106.1138,
  openingHours: 'Setiap Hari 10.00–21.00 WIB',
  openHourNum: 10,
  closeHourNum: 21,
  phoneWhatsapp: '',
  instagram: '',
  haircutStyles: 'Fade, Undercut, Pompadour, Two Block, Classic Cut',
  priceMin: 30000,
  priceMax: 85000,
  isActive: true,
  isRecommended: false,
  isVerifiedLocation: true,
  dataSourceNote: 'Diinput manual oleh Admin Sistem',
  facilityIds: [1, 2, 3, 4],
};

interface AdminBarbershopsViewProps {
  initialEditId?: number;
}

export function AdminBarbershopsView({ initialEditId }: AdminBarbershopsViewProps) {
  const { authFetch, admin } = useAuth();
  const isAdmin = admin?.role === 'admin';
  const [barbershops, setBarbershops] = useState<Barbershop[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<BarbershopFormState>(DEFAULT_FORM);
  const [coordPaste, setCoordPaste] = useState('');
  const [geoHelperMsg, setGeoHelperMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Quick Add Category state
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingCat, setAddingCat] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [sRes, cRes, dRes, fRes] = await Promise.all([
        authFetch(isAdmin ? '/api/barbershops?includeInactive=true' : '/api/barbershops'),
        fetch('/api/categories'),
        fetch('/api/districts'),
        fetch('/api/facilities'),
      ]);
      const [sData, cData, dData, fData] = await Promise.all([
        sRes.json(),
        cRes.json(),
        dRes.json(),
        fRes.json(),
      ]);
      setBarbershops(sData);
      setCategories(cData);
      setDistricts(dData);
      setFacilities(fData);
      return sData as Barbershop[];
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll().then((loaded) => {
      if (initialEditId && loaded) {
        const target = loaded.find((p) => p.id === initialEditId);
        if (target) {
          openEdit(target);
        }
      }
    });
  }, [initialEditId]);

  const filteredShops = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return barbershops;
    return barbershops.filter((p) =>
      `${p.name} ${p.address} ${p.district_name} ${p.subdistrict} ${p.category_name}`
        .toLowerCase()
        .includes(q)
    );
  }, [barbershops, searchTerm]);

  const openCreate = () => {
    setError('');
    setCoordPaste('');
    setGeoHelperMsg('');
    const firstDist = districts[0];
    setForm({
      ...DEFAULT_FORM,
      categoryId: categories[0]?.id || 1,
      districtId: firstDist?.id || 1,
      latitude: firstDist?.center_lat || -2.1291,
      longitude: firstDist?.center_lng || 106.1138,
      facilityIds: facilities.slice(0, 4).map((f) => f.id),
    });
    setModalOpen(true);
  };

  const openEdit = (shop: Barbershop) => {
    setError('');
    setCoordPaste('');
    setGeoHelperMsg('');
    const facIds = (shop.facility_ids || '')
      .split(',')
      .map((n) => Number(n.trim()))
      .filter((n) => Number.isInteger(n) && n > 0);

    setForm({
      id: shop.id,
      categoryId: shop.category_id,
      districtId: shop.district_id,
      name: shop.name,
      ownerName: shop.owner_name,
      description: shop.description,
      address: shop.address,
      subdistrict: shop.subdistrict,
      latitude: shop.latitude,
      longitude: shop.longitude,
      openingHours: shop.opening_hours,
      openHourNum: shop.open_hour_num,
      closeHourNum: shop.close_hour_num,
      phoneWhatsapp: shop.phone_whatsapp,
      instagram: shop.instagram,
      haircutStyles: shop.haircut_styles,
      priceMin: shop.price_min,
      priceMax: shop.price_max,
      isActive: shop.is_active === 1,
      isRecommended: shop.is_recommended === 1,
      isVerifiedLocation: shop.is_verified_location === 1,
      dataSourceNote: shop.data_source_note,
      facilityIds: facIds,
    });
    setModalOpen(true);
  };

  const toggleFacilityId = (fid: number) => {
    setForm((prev) => {
      const exists = prev.facilityIds.includes(fid);
      return {
        ...prev,
        facilityIds: exists
          ? prev.facilityIds.filter((id) => id !== fid)
          : [...prev.facilityIds, fid],
      };
    });
  };

  const handlePasteCoordinates = (value: string) => {
    setCoordPaste(value);
    const match = value.match(/(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)/);
    if (match) {
      const lat = Number(match[1]);
      const lng = Number(match[2]);
      if (
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180
      ) {
        setForm((prev) => ({
          ...prev,
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lng.toFixed(6)),
        }));
        setGeoHelperMsg('Koordinat berhasil diterapkan ke peta.');
      }
    }
  };

  const handleUseDeviceGps = () => {
    if (!navigator.geolocation) {
      setGeoHelperMsg('Browser tidak mendukung geolokasi.');
      return;
    }
    setGeoHelperMsg('Mengambil titik GPS perangkat...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        }));
        setGeoHelperMsg('Titik lokasi GPS Anda berhasil diterapkan.');
      },
      () => {
        setGeoHelperMsg('Gagal mengakses GPS perangkat.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleCenterOnDistrict = () => {
    const dist = districts.find((d) => d.id === form.districtId);
    if (!dist) return;
    setForm((prev) => ({
      ...prev,
      latitude: dist.center_lat,
      longitude: dist.center_lng,
    }));
    setGeoHelperMsg(`Titik diarahkan ke pusat Kec. ${dist.name}. Geser pin bila perlu.`);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const url = form.id
        ? `/api/admin/barbershops/${form.id}`
        : '/api/admin/barbershops';
      const method = form.id ? 'PUT' : 'POST';
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan data barbershop.');
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (
    shop: Barbershop,
    field: 'isActive' | 'isRecommended' | 'isVerifiedLocation'
  ) => {
    const payload =
      field === 'isActive'
        ? { isActive: shop.is_active !== 1 }
        : field === 'isRecommended'
        ? { isRecommended: shop.is_recommended !== 1 }
        : { isVerifiedLocation: shop.is_verified_location !== 1 };

    const res = await authFetch(`/api/admin/barbershops/${shop.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      loadAll();
    }
  };

  const handleDelete = async (shop: Barbershop) => {
    const res = await authFetch(`/api/admin/barbershops/${shop.id}`, { method: 'DELETE' });
    if (res.ok) {
      loadAll();
    }
  };

  const handleAddCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (trimmed.length < 2) return;
    setAddingCat(true);
    try {
      const res = await authFetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed, description: '' }),
      });
      if (res.ok) {
        const created: Category = await res.json();
        setCategories((prev) => [...prev, created]);
        setForm((prev) => ({ ...prev, categoryId: created.id }));
        setNewCategoryName('');
      }
    } finally {
      setAddingCat(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1E36]">
            Kelola Data Barbershop Pangkalpinang
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tambah barbershop baru, perbarui informasi pemilik, tarif, jam operasional, fasilitas,
            serta titik koordinat lokasi di peta.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Barbershop</span>
        </button>
      </div>

      {/* Search bar in Admin Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari barbershop berdasarkan nama, alamat, atau kecamatan..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
        <span className="text-xs font-medium text-slate-500 tabular-nums shrink-0">
          {filteredShops.length} barbershop ditampilkan
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat data barbershop...</div>
        ) : filteredShops.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Tidak ada barbershop yang sesuai pencarian.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Barbershop &amp; Alamat</th>
                  <th className="py-3 px-4">Kecamatan &amp; Kategori</th>
                  <th className="py-3 px-4">Kisaran Tarif</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredShops.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="font-semibold text-[#0B1E36]">{p.name}</p>
                      <p className="text-xs text-slate-500 line-clamp-1">{p.address}</p>
                      <p className="text-[11px] font-mono text-slate-400 tabular-nums mt-0.5">
                        {p.latitude.toFixed(5)}, {p.longitude.toFixed(5)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-xs font-medium text-amber-700">{p.category_name}</p>
                      <p className="text-xs text-slate-600">Kec. {p.district_name}</p>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#0B1E36] tabular-nums whitespace-nowrap">
                      {formatPriceRange(p.price_min, p.price_max)}
                    </td>
                    <td className="py-3.5 px-4 space-y-1.5">
                      {isAdmin ? (
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(p, 'isActive')}
                            className={`px-2.5 py-1 text-xs font-semibold rounded border cursor-pointer ${
                              p.is_active
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : 'bg-slate-100 border-slate-200 text-slate-600'
                            }`}
                          >
                            {p.is_active ? 'Aktif' : 'Nonaktif'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(p, 'isRecommended')}
                            className={`px-2.5 py-1 text-xs font-semibold rounded border cursor-pointer ${
                              p.is_recommended
                                ? 'bg-amber-50 border-amber-200 text-amber-800'
                                : 'bg-white border-slate-200 text-slate-500'
                            }`}
                          >
                            {p.is_recommended ? 'Rekomendasi' : 'Standar'}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-emerald-700">
                          {p.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1E36] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit Data</span>
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          title="Hapus barbershop"
                          className="p-2 text-slate-500 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer ml-1.5 align-middle"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Barbershop Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 z-10 bg-white px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0B1E36]">
                {form.id ? `Edit Data Barbershop: ${form.name}` : 'Tambah Barbershop Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Barbershop *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Mis. Gentleman Cut Barbershop"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Pemilik / Head Barber
                  </label>
                  <input
                    type="text"
                    value={form.ownerName}
                    onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                    placeholder="Nama pemilik usaha"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kategori Barbershop *
                  </label>
                  <select
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {isAdmin && (
                    <div className="mt-2 flex gap-2">
                      <input
                        type="text"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="Kategori baru (opsional)"
                        className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                      />
                      <button
                        type="button"
                        disabled={addingCat || !newCategoryName.trim()}
                        onClick={handleAddCategory}
                        className="px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-[#0B1E36] rounded-lg cursor-pointer"
                      >
                        + Kategori
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kecamatan (Kota Pangkalpinang) *
                  </label>
                  <select
                    value={form.districtId}
                    onChange={(e) => {
                      const distId = Number(e.target.value);
                      const dist = districts.find((d) => d.id === distId);
                      setForm((prev) => ({
                        ...prev,
                        districtId: distId,
                        latitude: prev.id ? prev.latitude : dist?.center_lat || prev.latitude,
                        longitude: prev.id ? prev.longitude : dist?.center_lng || prev.longitude,
                      }));
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        Kec. {d.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={form.subdistrict}
                    onChange={(e) => setForm({ ...form, subdistrict: e.target.value })}
                    placeholder="Kelurahan (mis. Batin Tikal)"
                    className="mt-2 w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alamat Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Nama jalan, nomor ruko, patokan lokasi, Kota Pangkalpinang"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Deskripsi Usaha Barbershop
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {/* Manual + Interactive Map Coordinate Picker */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-amber-600" aria-hidden="true" />
                    <p className="text-xs font-bold text-[#0B1E36]">
                      Atur Titik Koordinat Lokasi (Manual / Tempel / Klik &amp; Geser Peta)
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCenterOnDistrict}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 text-[#0B1E36] rounded-lg cursor-pointer"
                    >
                      <Crosshair className="w-3.5 h-3.5" />
                      <span>Pusat Kecamatan</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleUseDeviceGps}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 text-[#0B1E36] rounded-lg cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5 text-amber-600" />
                      <span>Gunakan GPS Saya</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Latitude *
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      required
                      value={form.latitude}
                      onChange={(e) => setForm({ ...form, latitude: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Longitude *
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      required
                      value={form.longitude}
                      onChange={(e) => setForm({ ...form, longitude: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Tempel dari Google Maps
                    </label>
                    <input
                      type="text"
                      value={coordPaste}
                      onChange={(e) => handlePasteCoordinates(e.target.value)}
                      placeholder="-2.129100, 106.113800"
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                {geoHelperMsg && (
                  <p className="text-xs font-medium text-emerald-700">{geoHelperMsg}</p>
                )}

                <BarbershopMap
                  barbershops={[]}
                  pickerMode
                  pickedCoords={{ lat: form.latitude, lng: form.longitude }}
                  onPickCoordinate={(lat, lng) =>
                    setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
                  }
                  heightClass="h-[240px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jam Operasional (Teks)
                  </label>
                  <input
                    type="text"
                    value={form.openingHours}
                    onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jam Buka (WIB, 0–23)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={form.openHourNum}
                    onChange={(e) => setForm({ ...form, openHourNum: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jam Tutup (WIB, 0–23)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={form.closeHourNum}
                    onChange={(e) => setForm({ ...form, closeHourNum: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. Telepon / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={form.phoneWhatsapp}
                    onChange={(e) => setForm({ ...form, phoneWhatsapp: e.target.value })}
                    placeholder="0812xxxxxxxx"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Username Instagram
                  </label>
                  <input
                    type="text"
                    value={form.instagram}
                    onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                    placeholder="contoh: mrroybarbershop.pgk"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Model Potongan Rambut / Hairstyle Unggulan
                </label>
                <input
                  type="text"
                  value={form.haircutStyles}
                  onChange={(e) => setForm({ ...form, haircutStyles: e.target.value })}
                  placeholder="Skin Fade, French Crop, Two Block, Pompadour"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {/* Facilities Checkboxes */}
              {facilities.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Fasilitas Barbershop
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    {facilities.map((fac) => (
                      <label
                        key={fac.id}
                        className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={form.facilityIds.includes(fac.id)}
                          onChange={() => toggleFacilityId(fac.id)}
                        />
                        <span>{fac.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tarif Minimum (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.priceMin}
                    onChange={(e) => setForm({ ...form, priceMin: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tarif Maksimum (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.priceMax}
                    onChange={(e) => setForm({ ...form, priceMax: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              {isAdmin && (
                <div className="flex flex-wrap items-center gap-6 pt-2">
                  <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="rounded border-slate-300"
                    />
                    <span>Status Aktif</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isRecommended}
                      onChange={(e) => setForm({ ...form, isRecommended: e.target.checked })}
                      className="rounded border-slate-300"
                    />
                    <span>Tandai Rekomendasi</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isVerifiedLocation}
                      onChange={(e) =>
                        setForm({ ...form, isVerifiedLocation: e.target.checked })
                      }
                      className="rounded border-slate-300"
                    />
                    <span>Lokasi Terverifikasi</span>
                  </label>
                </div>
              )}

              {error && <p className="text-xs font-medium text-red-600">{error}</p>}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#0B1E36] hover:bg-[#132D4F] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : form.id ? 'Simpan Perubahan' : 'Simpan Barbershop'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
