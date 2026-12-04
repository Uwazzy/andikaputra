import { useEffect, useState, type FormEvent } from 'react';
import { Star, Trash2, Upload } from 'lucide-react';
import type { Barbershop, PhotoItem } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { SafeImage } from '../../components/SafeImage';

interface AdminPhotosViewProps {
  initialShopId?: number;
}

export function AdminPhotosView({ initialShopId }: AdminPhotosViewProps) {
  const { authFetch, admin } = useAuth();
  const isAdmin = admin?.role === 'admin';
  const [barbershops, setBarbershops] = useState<Barbershop[]>([]);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [filterShopId, setFilterShopId] = useState<string>(
    initialShopId ? String(initialShopId) : 'all'
  );
  const [loading, setLoading] = useState(true);

  // Upload form
  const [uploadShopId, setUploadShopId] = useState<number>(initialShopId || 1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [photoType, setPhotoType] = useState('haircut');
  const [hairstyleName, setHairstyleName] = useState('');
  const [isCover, setIsCover] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const photoUrl =
        filterShopId === 'all'
          ? '/api/admin/photos'
          : `/api/admin/photos?barbershopId=${filterShopId}`;
      const [sRes, phRes] = await Promise.all([
        authFetch(isAdmin ? '/api/barbershops?includeInactive=true' : '/api/barbershops'),
        authFetch(photoUrl),
      ]);
      const [sData, phData] = await Promise.all([sRes.json(), phRes.json()]);
      setBarbershops(sData);
      setPhotos(phData);
      if (initialShopId) {
        setUploadShopId(initialShopId);
      } else if (sData.length > 0 && uploadShopId === 1) {
        setUploadShopId(sData[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterShopId]);

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Silakan pilih file foto terlebih dahulu.');
      return;
    }
    setUploading(true);
    setError('');
    setNotice('');

    try {
      const formData = new FormData();
      formData.append('photo', selectedFile);
      formData.append('caption', caption);
      formData.append('photoType', photoType);
      formData.append('hairstyleName', hairstyleName);
      formData.append('isCover', String(isCover));

      const res = await authFetch(`/api/admin/barbershops/${uploadShopId}/photos`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah foto.');

      setSelectedFile(null);
      setCaption('');
      setHairstyleName('');
      setIsCover(false);
      setNotice('Foto dokumentasi barbershop berhasil diunggah.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah foto.');
    } finally {
      setUploading(false);
    }
  };

  const handleSetCover = async (photo: PhotoItem) => {
    const res = await authFetch(`/api/admin/photos/${photo.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        caption: photo.caption,
        photoType: photo.photo_type,
        hairstyleName: photo.hairstyle_name || '',
        isCover: true,
      }),
    });
    if (res.ok) loadData();
  };

  const handleDelete = async (id: number) => {
    const res = await authFetch(`/api/admin/photos/${id}`, { method: 'DELETE' });
    if (res.ok) loadData();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0B1E36]">
          Kelola Foto Tempat &amp; Dokumentasi Hairstyle
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Unggah foto interior barbershop, fasilitas ruang tunggu, maupun hasil potongan rambut
          (JPG, PNG, WebP maks. 5 MB) menggunakan Multer.
        </p>
      </div>

      {/* Upload Form */}
      <form
        onSubmit={handleUpload}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <h2 className="font-display text-lg font-bold text-[#0B1E36]">
          Unggah Foto Dokumentasi Baru
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Barbershop *
            </label>
            <select
              value={uploadShopId}
              onChange={(e) => setUploadShopId(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {barbershops.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pilih File Gambar *
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-[#0B1E36] hover:file:bg-slate-200 cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Jenis Dokumentasi
            </label>
            <select
              value={photoType}
              onChange={(e) => setPhotoType(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="haircut">Hasil Potongan / Hairstyle</option>
              <option value="place">Foto Tempat / Interior Barbershop</option>
              <option value="facility">Foto Fasilitas (AC / Ruang Tunggu)</option>
              <option value="cover">Foto Sampul Utama</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Model Hairstyle (opsional)
            </label>
            <input
              type="text"
              value={hairstyleName}
              onChange={(e) => setHairstyleName(e.target.value)}
              placeholder="Mis. Mid Skin Fade / French Crop"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Keterangan Foto
            </label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Mis. Hasil potongan fade rapi oleh kapster senior"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isCover}
              onChange={(e) => setIsCover(e.target.checked)}
            />
            <span>Jadikan Foto Sampul Utama barbershop ini</span>
          </label>

          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-500 disabled:opacity-60 rounded-lg cursor-pointer"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{uploading ? 'Mengunggah...' : 'Unggah Foto'}</span>
          </button>
        </div>

        {error && <p className="text-xs font-medium text-red-600">{error}</p>}
        {notice && <p className="text-xs font-medium text-emerald-700">{notice}</p>}
      </form>

      {/* Filter & Photo Grid */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[#0B1E36] tabular-nums">
          Galeri Tersimpan ({photos.length} foto)
        </p>
        <select
          value={filterShopId}
          onChange={(e) => setFilterShopId(e.target.value)}
          className="sm:w-72 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="all">Semua Barbershop</option>
          {barbershops.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="h-48 rounded-xl bg-slate-100 animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-slate-100">
                <SafeImage
                  src={photo.image_url}
                  alt={photo.caption || photo.barbershop_name || 'Foto barbershop'}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-amber-700">
                    {photo.barbershop_name} · {photo.photo_type}
                  </p>
                  {photo.hairstyle_name && (
                    <p className="text-xs font-semibold text-[#0B1E36] mt-0.5">
                      Hairstyle: {photo.hairstyle_name}
                    </p>
                  )}
                  <p className="text-sm font-medium text-slate-700 mt-0.5">
                    {photo.caption || 'Tanpa keterangan'}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  {photo.is_cover ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <Star className="w-3.5 h-3.5 fill-emerald-600" />
                      Foto Utama
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSetCover(photo)}
                      className="text-xs font-semibold text-[#0B1E36] hover:text-amber-700 cursor-pointer"
                    >
                      Jadikan Sampul
                    </button>
                  )}

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDelete(photo.id)}
                      className="p-1.5 text-slate-500 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                      title="Hapus foto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
