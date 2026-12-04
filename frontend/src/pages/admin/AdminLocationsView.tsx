import { useEffect, useState, type FormEvent } from 'react';
import { Check, Crosshair, MapPin, Navigation, ShieldCheck } from 'lucide-react';
import type { Barbershop, District } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { BarbershopMap } from '../../components/BarbershopMap';

export function AdminLocationsView() {
  const { authFetch, admin } = useAuth();
  const isAdmin = admin?.role === 'admin';
  const [barbershops, setBarbershops] = useState<Barbershop[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const [latitude, setLatitude] = useState<number>(-2.1291);
  const [longitude, setLongitude] = useState<number>(106.1138);
  const [districtId, setDistrictId] = useState<number>(1);
  const [address, setAddress] = useState<string>('');
  const [isVerifiedLocation, setIsVerifiedLocation] = useState<boolean>(true);
  const [coordPaste, setCoordPaste] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const selectShop = (shop: Barbershop) => {
    setSelectedId(shop.id);
    setLatitude(shop.latitude);
    setLongitude(shop.longitude);
    setDistrictId(shop.district_id);
    setAddress(shop.address);
    setIsVerifiedLocation(shop.is_verified_location === 1);
    setCoordPaste('');
    setNotice('');
    setError('');
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [sRes, dRes] = await Promise.all([
        authFetch(isAdmin ? '/api/barbershops?includeInactive=true' : '/api/barbershops'),
        fetch('/api/districts'),
      ]);
      const [sData, dData]: [Barbershop[], District[]] = await Promise.all([
        sRes.json(),
        dRes.json(),
      ]);
      setBarbershops(sData);
      setDistricts(dData);
      if (sData.length > 0 && !selectedId) {
        selectShop(sData[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handlePaste = (val: string) => {
    setCoordPaste(val);
    const match = val.match(/(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)/);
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
        setLatitude(Number(lat.toFixed(6)));
        setLongitude(Number(lng.toFixed(6)));
      }
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setError('Browser tidak mendukung geolokasi.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
      },
      () => {
        setError('Gagal mengambil titik GPS perangkat.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleCenterDistrict = () => {
    const dist = districts.find((d) => d.id === districtId);
    if (!dist) return;
    setLatitude(dist.center_lat);
    setLongitude(dist.center_lng);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await authFetch(`/api/admin/barbershops/${selectedId}/coordinates`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude,
          longitude,
          districtId,
          address,
          isVerifiedLocation,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan koordinat.');
      setNotice('Titik koordinat dan status verifikasi lokasi berhasil diperbarui.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan lokasi.');
    } finally {
      setSaving(false);
    }
  };

  const selectedShop = barbershops.find((s) => s.id === selectedId) || null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0B1E36]">
          Kelola Lokasi &amp; Titik Koordinat Barbershop
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Atur titik latitude &amp; longitude secara akurat melalui klik/geser marker peta, tempel
          dari Google Maps, atau gunakan GPS. Hanya lokasi terverifikasi yang ditampilkan di peta
          publik.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Shop Selector List */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200 bg-slate-50">
            <p className="text-xs font-bold text-[#0B1E36] uppercase tracking-wide">
              Pilih Barbershop ({barbershops.length})
            </p>
          </div>
          {loading ? (
            <div className="p-6 text-center text-sm text-slate-500">Memuat daftar...</div>
          ) : (
            <div className="divide-y divide-slate-200 max-h-[540px] overflow-y-auto">
              {barbershops.map((shop) => {
                const active = shop.id === selectedId;
                return (
                  <button
                    key={shop.id}
                    type="button"
                    onClick={() => selectShop(shop)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      active ? 'bg-amber-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-amber-700">Kec. {shop.district_name}</span>
                      <span
                        className={
                          shop.is_verified_location
                            ? 'text-emerald-700 font-semibold'
                            : 'text-slate-500'
                        }
                      >
                        {shop.is_verified_location ? 'Terverifikasi' : 'Belum Verifikasi'}
                      </span>
                    </div>
                    <p className="font-display text-sm font-bold text-[#0B1E36] mt-0.5">
                      {shop.name}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 tabular-nums mt-1">
                      {shop.latitude.toFixed(6)}, {shop.longitude.toFixed(6)}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Interactive Map & Coordinate Editor */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-amber-700 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Editor Koordinat Lokasi</span>
              </p>
              <h2 className="font-display text-xl font-bold text-[#0B1E36] mt-0.5">
                {selectedShop ? selectedShop.name : 'Pilih Barbershop'}
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCenterDistrict}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-[#0B1E36] rounded-lg cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>Pusat Kecamatan</span>
              </button>
              <button
                type="button"
                onClick={handleUseGps}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-[#0B1E36] rounded-lg cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5 text-amber-600" />
                <span>GPS Perangkat</span>
              </button>
            </div>
          </div>

          <BarbershopMap
            barbershops={[]}
            pickerMode
            pickedCoords={{ lat: latitude, lng: longitude }}
            onPickCoordinate={(lat, lng) => {
              setLatitude(lat);
              setLongitude(lng);
            }}
            heightClass="h-[300px]"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude *</label>
              <input
                type="number"
                step="0.000001"
                required
                value={latitude}
                onChange={(e) => setLatitude(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Longitude *
              </label>
              <input
                type="number"
                step="0.000001"
                required
                value={longitude}
                onChange={(e) => setLongitude(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tempel Koordinat Google Maps
              </label>
              <input
                type="text"
                value={coordPaste}
                onChange={(e) => handlePaste(e.target.value)}
                placeholder="-2.129100, 106.113800"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Wilayah Kecamatan
              </label>
              <select
                value={districtId}
                onChange={(e) => setDistrictId(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    Kec. {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat Lengkap
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {isAdmin && (
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isVerifiedLocation}
                onChange={(e) => setIsVerifiedLocation(e.target.checked)}
              />
              <ShieldCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              <span>Lokasi Terverifikasi (tampilkan marker di peta publik)</span>
            </label>
          )}

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
          {notice && <p className="text-xs font-medium text-emerald-700">{notice}</p>}

          <div className="pt-3 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={saving || !selectedId}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1E36] hover:bg-[#132D4F] disabled:opacity-60 rounded-lg cursor-pointer"
            >
              <Check className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Titik Koordinat'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
