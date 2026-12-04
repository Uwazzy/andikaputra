import { useEffect, useState, type FormEvent } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import type { Barbershop, Facility } from '../../types';
import { useAuth } from '../../context/AuthContext';

export function AdminFacilitiesView() {
  const { authFetch } = useAuth();
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [barbershops, setBarbershops] = useState<Barbershop[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<number | null>(null);
  const [checkedFacilityIds, setCheckedFacilityIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [adding, setAdding] = useState(false);
  const [savingMapping, setSavingMapping] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [facRes, shopRes] = await Promise.all([
        fetch('/api/facilities'),
        authFetch('/api/barbershops?includeInactive=true'),
      ]);
      const [facData, shopData]: [Facility[], Barbershop[]] = await Promise.all([
        facRes.json(),
        shopRes.json(),
      ]);
      setFacilities(facData);
      setBarbershops(shopData);

      const targetId = selectedShopId || shopData[0]?.id || null;
      if (targetId) {
        setSelectedShopId(targetId);
        const target = shopData.find((s) => s.id === targetId);
        if (target) {
          const ids = (target.facility_ids || '')
            .split(',')
            .map((v) => Number(v.trim()))
            .filter((v) => Number.isInteger(v) && v > 0);
          setCheckedFacilityIds(ids);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSelectShop = (id: number) => {
    setSelectedShopId(id);
    setNotice('');
    setError('');
    const shop = barbershops.find((s) => s.id === id);
    if (shop) {
      const ids = (shop.facility_ids || '')
        .split(',')
        .map((v) => Number(v.trim()))
        .filter((v) => Number.isInteger(v) && v > 0);
      setCheckedFacilityIds(ids);
    } else {
      setCheckedFacilityIds([]);
    }
  };

  const toggleFacility = (fid: number) => {
    setCheckedFacilityIds((prev) =>
      prev.includes(fid) ? prev.filter((id) => id !== fid) : [...prev, fid]
    );
  };

  const handleSaveShopFacilities = async () => {
    if (!selectedShopId) return;
    setSavingMapping(true);
    setError('');
    setNotice('');
    try {
      const res = await authFetch(`/api/admin/barbershops/${selectedShopId}/facilities`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ facilityIds: checkedFacilityIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan fasilitas barbershop.');
      setNotice('Daftar fasilitas barbershop berhasil diperbarui.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan fasilitas.');
    } finally {
      setSavingMapping(false);
    }
  };

  const handleCreateMasterFacility = async (e: FormEvent) => {
    e.preventDefault();
    if (newName.trim().length < 2) return;
    setAdding(true);
    setError('');
    setNotice('');
    try {
      const res = await authFetch('/api/admin/facilities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim(), description: newDesc.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menambah fasilitas.');
      setNewName('');
      setNewDesc('');
      setNotice(`Fasilitas "${data.name}" berhasil ditambahkan.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah fasilitas.');
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteMasterFacility = async (id: number) => {
    const res = await authFetch(`/api/admin/facilities/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await loadAll();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0B1E36]">
          Kelola Fasilitas Barbershop
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Kelola master daftar fasilitas (Wi-Fi, AC, Ruang Tunggu, Parkir, dll) dan atur
          ketersediaannya untuk masing-masing barbershop.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Assign Facilities per Barbershop */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1E36]">
              Atur Fasilitas per Tempat Barbershop
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih barbershop lalu centang fasilitas yang tersedia di lokasi tersebut.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Pilih Barbershop
            </label>
            <select
              value={selectedShopId || ''}
              onChange={(e) => handleSelectShop(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {barbershops.map((shop) => (
                <option key={shop.id} value={shop.id}>
                  {shop.name} — Kec. {shop.district_name}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="h-32 rounded-lg bg-slate-100 animate-pulse" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {facilities.map((fac) => {
                const checked = checkedFacilityIds.includes(fac.id);
                return (
                  <label
                    key={fac.id}
                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      checked
                        ? 'bg-amber-50/70 border-amber-500'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100/70'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFacility(fac.id)}
                      className="mt-0.5"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#0B1E36]">{fac.name}</p>
                      {fac.description && (
                        <p className="text-xs text-slate-500 mt-0.5">{fac.description}</p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              disabled={savingMapping || !selectedShopId}
              onClick={handleSaveShopFacilities}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1E36] hover:bg-[#132D4F] disabled:opacity-60 rounded-lg cursor-pointer"
            >
              <Check className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span>{savingMapping ? 'Menyimpan...' : 'Simpan Fasilitas Barbershop'}</span>
            </button>
          </div>
        </div>

        {/* Right: Master Facilities CRUD */}
        <div className="lg:col-span-5 space-y-5">
          <form
            onSubmit={handleCreateMasterFacility}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#0B1E36]">
              Tambah Master Fasilitas Baru
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Fasilitas *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Mis. Free Kopi / TV Streaming"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Keterangan Singkat
              </label>
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Opsional"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <button
              type="submit"
              disabled={adding}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-500 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{adding ? 'Menambahkan...' : 'Tambah Fasilitas'}</span>
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h3 className="font-display text-sm font-bold text-[#0B1E36]">
                Daftar Master Fasilitas ({facilities.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-200 max-h-[340px] overflow-y-auto">
              {facilities.map((fac) => (
                <div
                  key={fac.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#0B1E36]">{fac.name}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Digunakan di {fac.shop_count || 0} barbershop
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteMasterFacility(fac.id)}
                    title="Hapus fasilitas"
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
