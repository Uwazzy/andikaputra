import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  Copy,
  Edit2,
  ExternalLink,
  Instagram,
  MapPin,
  Minus,
  Phone,
  Plus,
  Scissors,
  Star,
  User,
} from 'lucide-react';
import type { BarbershopDetail, PhotoItem } from '../types';
import type { AppRoute } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { SafeImage } from '../components/SafeImage';
import { BarbershopMap } from '../components/BarbershopMap';
import {
  formatDuration,
  formatPriceRange,
  formatRupiah,
  formatWhatsappLink,
  isPlaceOpenNow,
} from '../utils/format';

interface PlaceDetailPageProps {
  shopId: number;
  navigate: (next: AppRoute) => void;
}

export function PlaceDetailPage({ shopId, navigate }: PlaceDetailPageProps) {
  const { isAuthenticated } = useAuth();
  const [shop, setShop] = useState<BarbershopDetail | null>(null);
  const [activePhoto, setActivePhoto] = useState<PhotoItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedCoords, setCopiedCoords] = useState(false);

  // Interactive Grooming Package Estimator
  const [cartQty, setCartQty] = useState<Record<number, number>>({});

  // Public Review Form
  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState(5);
  const [serviceQualityRating, setServiceQualityRating] = useState(5);
  const [favoriteService, setFavoriteService] = useState('');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewNotice, setReviewNotice] = useState('');
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDetail() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`/api/barbershops/${shopId}`);
        if (!res.ok) {
          throw new Error('Data barbershop tidak ditemukan.');
        }
        const data: BarbershopDetail = await res.json();
        if (!active) return;
        setShop(data);
        setActivePhoto(data.photos?.[0] || null);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Gagal memuat detail.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDetail();
    return () => {
      active = false;
    };
  }, [shopId]);

  const handleCopyCoords = () => {
    if (!shop) return;
    navigator.clipboard?.writeText(`${shop.latitude}, ${shop.longitude}`);
    setCopiedCoords(true);
    setTimeout(() => setCopiedCoords(false), 2000);
  };

  const adjustQty = (serviceId: number, delta: number) => {
    setCartQty((prev) => {
      const nextVal = Math.max(0, (prev[serviceId] || 0) + delta);
      const copy = { ...prev };
      if (nextVal === 0) {
        delete copy[serviceId];
      } else {
        copy[serviceId] = nextVal;
      }
      return copy;
    });
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!shop) return;
    setSubmittingReview(true);
    setReviewError('');
    setReviewNotice('');

    try {
      const res = await fetch(`/api/barbershops/${shop.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewerName,
          rating,
          serviceQualityRating,
          favoriteService,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengirim ulasan.');
      }

      setShop((prev) =>
        prev
          ? {
              ...prev,
              reviews: [data.review, ...prev.reviews],
              review_count: data.summary.review_count,
              avg_rating: data.summary.avg_rating,
            }
          : prev
      );
      setReviewerName('');
      setFavoriteService('');
      setComment('');
      setRating(5);
      setServiceQualityRating(5);
      setReviewNotice('Terima kasih! Ulasan pelanggan Anda berhasil ditambahkan.');
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Gagal menyimpan ulasan.');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-96 rounded-lg bg-slate-100 animate-pulse" />
      </div>
    );
  }

  if (error || !shop) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#09182D]">
          {error || 'Data tidak ditemukan'}
        </h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'list' })}
          className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#09182D] rounded cursor-pointer"
        >
          Kembali ke Daftar Barbershop
        </button>
      </div>
    );
  }

  const openNow = isPlaceOpenNow(shop.open_hour_num, shop.close_hour_num);
  const waLink = formatWhatsappLink(shop.phone_whatsapp, shop.name);
  const facilitiesNames =
    shop.facility_items && shop.facility_items.length > 0
      ? shop.facility_items.map((f) => f.name)
      : shop.facilities
          .split(',')
          .map((f) => f.trim())
          .filter(Boolean);

  const estimatedTotal = shop.services.reduce(
    (sum, item) => sum + item.price * (cartQty[item.id] || 0),
    0
  );
  const estimatedDuration = shop.services.reduce(
    (sum, item) => sum + item.duration_minutes * (cartQty[item.id] || 0),
    0
  );
  const estimatedCount = Object.values(cartQty).reduce((s, q) => s + q, 0);

  return (
    <div>
      {/* Dark Navy Architectural Hero Header */}
      <section className="bg-[#09182D] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <button
              type="button"
              onClick={() => navigate({ page: 'list' })}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Kembali ke Daftar Barbershop</span>
            </button>

            {isAuthenticated && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    navigate({ page: 'admin', tab: 'barbershops', editShopId: shop.id })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit Lokasi &amp; Data</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    navigate({ page: 'admin', tab: 'photos', uploadShopId: shop.id })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/20 rounded cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  <span>Tambah Foto / Hairstyle</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400 mb-2">
                <span>{shop.category_name}</span>
                <span aria-hidden="true">/</span>
                <span>Kec. {shop.district_name}</span>
                <span aria-hidden="true">/</span>
                <span className={openNow ? 'text-emerald-300' : 'text-slate-300'}>
                  {openNow ? 'Sedang Buka (WIB)' : 'Sedang Tutup'}
                </span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold uppercase tracking-tight">
                {shop.name}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-300">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white tabular-nums">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" aria-hidden="true" />
                  {shop.avg_rating ? shop.avg_rating.toFixed(1) : 'Baru'} ({shop.review_count} ulasan)
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  |
                </span>
                <span className="font-bold text-amber-400 tabular-nums">
                  {formatPriceRange(shop.price_min, shop.price_max)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {waLink && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded transition-colors"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>Hubungi WhatsApp</span>
                </a>
              )}
              {shop.instagram && (
                <a
                  href={`https://instagram.com/${shop.instagram.replace(/^@/, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/20 rounded transition-colors"
                >
                  <Instagram className="w-4 h-4" aria-hidden="true" />
                  <span>@{shop.instagram.replace(/^@/, '')}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Top Split: Gallery + Studio Specification */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-3">
            <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
              <SafeImage
                src={activePhoto?.image_url || shop.cover_image}
                alt={activePhoto?.caption || shop.name}
                fallbackTitle={shop.name}
                className="w-full h-full object-cover"
              />
              {activePhoto && (activePhoto.hairstyle_name || activePhoto.caption) && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#060F1D]/90 via-[#060F1D]/45 to-transparent px-4 py-3 text-white">
                  {activePhoto.hairstyle_name && (
                    <p className="text-xs font-semibold text-amber-400">
                      Hasil Potongan: {activePhoto.hairstyle_name}
                    </p>
                  )}
                  {activePhoto.caption && (
                    <p className="text-xs sm:text-sm text-slate-100 mt-0.5">{activePhoto.caption}</p>
                  )}
                </div>
              )}
            </div>

            {shop.photos.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                {shop.photos.map((photo) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setActivePhoto(photo)}
                    title={photo.hairstyle_name || photo.caption || shop.name}
                    className={`aspect-[4/3] rounded overflow-hidden border-2 transition-all cursor-pointer ${
                      activePhoto?.id === photo.id
                        ? 'border-amber-600'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={photo.image_url}
                      alt={photo.caption || shop.name}
                      fallbackTitle={shop.name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 border-t-2 border-t-[#09182D] rounded-lg p-6 sm:p-7 space-y-5">
            <h2 className="font-display text-xl font-bold uppercase text-[#09182D]">
              Profil &amp; Fasilitas Studio
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {shop.description || 'UMKM jasa pangkas rambut dan barbershop di Kota Pangkalpinang.'}
            </p>

            <div className="space-y-3 pt-4 border-t border-slate-200 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-amber-600 shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#09182D]">Alamat Lengkap</p>
                  <p className="text-slate-600">
                    {shop.address}
                    {shop.subdistrict ? ` (${shop.subdistrict})` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#09182D]">Jam Operasional</p>
                  <p className="text-slate-600">{shop.opening_hours || 'Belum dicantumkan'}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Scissors className="w-4 h-4 text-amber-600 shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#09182D]">Model Hairstyle Unggulan</p>
                  <p className="text-slate-600">{shop.haircut_styles}</p>
                </div>
              </div>

              {shop.owner_name && (
                <div className="flex items-start gap-3">
                  <User className="w-4 h-4 text-amber-600 shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-[#09182D]">Pemilik / Head Barber</p>
                    <p className="text-slate-600">{shop.owner_name}</p>
                  </div>
                </div>
              )}
            </div>

            {facilitiesNames.length > 0 && (
              <div className="pt-4 border-t border-slate-200">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#09182D] mb-2.5">
                  Fasilitas Barbershop
                </p>
                <div className="grid grid-cols-2 gap-y-2 gap-x-3 text-sm text-slate-600">
                  {facilitiesNames.map((fac) => (
                    <span key={fac} className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                      <span>{fac}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {!waLink && (
              <p className="pt-3 border-t border-slate-200 text-xs text-slate-500">
                Kontak WhatsApp belum ditambahkan pengelola.
              </p>
            )}
          </div>
        </div>

        {/* Daftar Layanan & Harga + Estimasi Paket Grooming */}
        <section className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8">
            <h2 className="font-display text-2xl font-bold uppercase text-[#09182D] mb-1.5">
              Daftar Layanan &amp; Tarif Potong Rambut
            </h2>
            <p className="text-sm text-slate-600 mb-5">
              Pilih layanan yang diinginkan untuk menghitung perkiraan biaya dan total durasi di
              studio.
            </p>

            {shop.services.length === 0 ? (
              <div className="p-8 rounded-lg border border-slate-200 bg-white text-center text-sm text-slate-600">
                Belum ada daftar layanan yang diinput untuk barbershop ini.
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
                {shop.services.map((srv) => {
                  const qty = cartQty[srv.id] || 0;
                  return (
                    <div
                      key={srv.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                          <span className="text-amber-700 font-semibold">{srv.service_category}</span>
                          <span aria-hidden="true">/</span>
                          <span className="tabular-nums">{formatDuration(srv.duration_minutes)}</span>
                          {srv.is_signature === 1 && (
                            <>
                              <span aria-hidden="true">/</span>
                              <span className="font-semibold text-[#09182D]">Andalan</span>
                            </>
                          )}
                          {srv.is_available === 0 && (
                            <>
                              <span aria-hidden="true">/</span>
                              <span className="text-red-600 font-medium">Tidak Tersedia</span>
                            </>
                          )}
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#09182D]">
                          {srv.name}
                        </h3>
                        {srv.description && (
                          <p className="mt-1 text-sm text-slate-600">{srv.description}</p>
                        )}
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <p className="font-display text-lg font-bold text-[#09182D] tabular-nums">
                          {formatRupiah(srv.price)}
                        </p>

                        {srv.is_available === 1 && (
                          <div className="inline-flex items-center border border-slate-300 rounded bg-slate-50">
                            <button
                              type="button"
                              onClick={() => adjustQty(srv.id, -1)}
                              aria-label={`Kurangi ${srv.name}`}
                              className="p-2 text-slate-600 hover:text-[#09182D] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-sm font-semibold tabular-nums text-[#09182D]">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => adjustQty(srv.id, 1)}
                              aria-label={`Tambah ${srv.name}`}
                              className="p-2 text-slate-600 hover:text-amber-600 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 bg-[#09182D] text-white rounded-lg p-6 lg:sticky lg:top-24 border-t-2 border-t-amber-500">
            <h3 className="font-display text-lg font-bold uppercase">Estimasi Paket Grooming</h3>
            <p className="text-xs text-slate-300 mt-1">
              Kalkulasi biaya dan waktu berdasarkan tarif resmi {shop.name}.
            </p>

            <div className="mt-5 pt-4 border-t border-white/15 space-y-2.5 text-sm">
              {estimatedCount === 0 ? (
                <p className="text-slate-300">Belum ada layanan dipilih.</p>
              ) : (
                shop.services
                  .filter((m) => (cartQty[m.id] || 0) > 0)
                  .map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-2">
                      <span className="text-slate-200 truncate">
                        {cartQty[m.id]}× {m.name}
                      </span>
                      <span className="font-semibold tabular-nums shrink-0">
                        {formatRupiah(m.price * (cartQty[m.id] || 0))}
                      </span>
                    </div>
                  ))
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-white/15 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Perkiraan Durasi</span>
                <span className="font-semibold text-white tabular-nums">
                  {estimatedDuration > 0 ? formatDuration(estimatedDuration) : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-300">Total Biaya</span>
                <span className="font-display text-2xl font-bold text-amber-400 tabular-nums">
                  {formatRupiah(estimatedTotal)}
                </span>
              </div>
            </div>

            {estimatedCount > 0 && (
              <button
                type="button"
                onClick={() => setCartQty({})}
                className="mt-4 w-full py-2 text-xs font-semibold text-slate-200 bg-white/10 hover:bg-white/15 rounded cursor-pointer"
              >
                Reset Estimasi
              </button>
            )}
          </aside>
        </section>

        {/* Lokasi & Koordinat Geografis */}
        <section className="mt-12 pt-10 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold uppercase text-[#09182D]">
                Lokasi &amp; Petunjuk Arah
              </h2>
              <p className="mt-1 text-sm text-slate-600 font-mono tabular-nums">
                Koordinat: {shop.latitude.toFixed(6)}, {shop.longitude.toFixed(6)}
                {shop.is_verified_location ? ' · Terverifikasi' : ' · Menunggu Verifikasi'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCopyCoords}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#09182D] bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copiedCoords ? 'Koordinat Disalin!' : 'Salin Koordinat'}</span>
              </button>

              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${shop.latitude},${shop.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded"
              >
                <span>Buka Rute Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <BarbershopMap
            barbershops={[shop]}
            selectedShopId={shop.id}
            heightClass="h-[360px]"
          />
        </section>

        {/* Ulasan & Rating Pelanggan */}
        <section className="mt-12 pt-10 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-bold uppercase text-[#09182D] mb-1.5">
              Ulasan Pelanggan ({shop.reviews.length})
            </h2>
            <p className="text-sm text-slate-600 mb-6">
              Penilaian kerapian potongan rambut, kenyamanan tempat, dan keramahan kapster.
            </p>

            {shop.reviews.length === 0 ? (
              <div className="p-8 rounded-lg border border-slate-200 bg-white text-center text-sm text-slate-600">
                Belum ada ulasan untuk barbershop ini. Bagikan pengalaman potong rambut Anda!
              </div>
            ) : (
              <div className="space-y-4">
                {shop.reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="p-5 rounded-lg border border-slate-200 bg-white space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-[#09182D]">{rev.reviewer_name}</h3>
                      <div className="flex items-center gap-3 text-xs font-semibold tabular-nums">
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          {rev.rating}/5
                        </span>
                        <span className="text-slate-600">
                          Kerapian {rev.service_quality_rating}/5
                        </span>
                      </div>
                    </div>
                    {rev.favorite_service && (
                      <p className="text-xs text-slate-500">
                        Layanan favorit:{' '}
                        <span className="font-medium text-slate-700">{rev.favorite_service}</span>
                      </p>
                    )}
                    <p className="text-sm text-slate-700 leading-relaxed">{rev.comment}</p>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6">
            <h3 className="font-display text-lg font-bold uppercase text-[#09182D] mb-1">
              Tulis Ulasan Pelanggan
            </h3>
            <p className="text-xs text-slate-600 mb-4">
              Tidak perlu login. Bagikan pengalaman Anda pangkas rambut di {shop.name}.
            </p>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Anda
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="Mis. Aldi Pangkalpinang"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Rating Keseluruhan (1–5)
                  </label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded"
                  >
                    <option value={5}>5 — Sangat Puas</option>
                    <option value={4}>4 — Puas</option>
                    <option value={3}>3 — Cukup</option>
                    <option value={2}>2 — Kurang</option>
                    <option value={1}>1 — Perlu Perbaikan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kerapian Potongan (1–5)
                  </label>
                  <select
                    value={serviceQualityRating}
                    onChange={(e) => setServiceQualityRating(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded"
                  >
                    <option value={5}>5 — Sangat Rapi</option>
                    <option value={4}>4 — Rapi</option>
                    <option value={3}>3 — Cukup Rapi</option>
                    <option value={2}>2 — Kurang Rapi</option>
                    <option value={1}>1 — Tidak Rapi</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Layanan / Model Potongan (opsional)
                </label>
                <input
                  type="text"
                  value={favoriteService}
                  onChange={(e) => setFavoriteService(e.target.value)}
                  placeholder="Mis. Skin Fade / Gentleman Cut & Wash"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ulasan Anda
                </label>
                <textarea
                  required
                  minLength={5}
                  maxLength={600}
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Ceritakan kerapian potongan, pelayanan barber, kenyamanan AC/ruang tunggu..."
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {reviewError && <p className="text-xs font-medium text-red-600">{reviewError}</p>}
              {reviewNotice && (
                <p className="text-xs font-medium text-emerald-700">{reviewNotice}</p>
              )}

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#09182D] hover:bg-[#132D4F] disabled:opacity-60 rounded transition-colors cursor-pointer"
              >
                {submittingReview ? 'Mengirim Ulasan...' : 'Kirim Ulasan'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
