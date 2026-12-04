import { ArrowRight, GitCompare, MapPin, Scissors, Star } from 'lucide-react';
import type { Barbershop } from '../types';
import { formatPriceRange, isPlaceOpenNow } from '../utils/format';
import { SafeImage } from './SafeImage';
import { useCompare } from '../context/CompareContext';

interface BarbershopCardProps {
  shop: Barbershop;
  distanceKm?: number | null;
  onOpenDetail: (id: number) => void;
}

export function BarbershopCard({ shop, distanceKm, onOpenDetail }: BarbershopCardProps) {
  const { toggleCompare, isInCompare } = useCompare();
  const openNow = isPlaceOpenNow(shop.open_hour_num, shop.close_hour_num);
  const compared = isInCompare(shop.id);

  return (
    <article className="group bg-white border border-slate-200 border-t-2 border-t-[#09182D] hover:border-t-amber-500 rounded-lg overflow-hidden flex flex-col transition-all duration-200 hover:shadow-md">
      <button
        type="button"
        onClick={() => onOpenDetail(shop.id)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-600"
      >
        <SafeImage
          src={shop.cover_image}
          alt={shop.name}
          fallbackTitle={shop.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#060F1D]/90 via-[#060F1D]/45 to-transparent" />
        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-xs font-medium text-white">
          <span className="inline-flex items-center gap-1.5">
            <Scissors className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span>{shop.is_recommended ? 'Pilihan Utama' : `Kec. ${shop.district_name}`}</span>
          </span>
          <span className={`tabular-nums font-semibold ${openNow ? 'text-amber-300' : 'text-slate-300'}`}>
            {openNow ? 'Buka (WIB)' : 'Tutup'}
          </span>
        </div>
      </button>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500 mb-1.5">
          <span className="text-amber-700 font-semibold">{shop.category_name}</span>
          <span aria-hidden="true">/</span>
          <span>Kec. {shop.district_name}</span>
          {distanceKm !== undefined && distanceKm !== null && (
            <>
              <span aria-hidden="true">/</span>
              <span className="tabular-nums text-[#09182D] font-semibold">
                {distanceKm.toFixed(1)} km
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenDetail(shop.id)}
          className="text-left cursor-pointer"
        >
          <h3 className="font-display text-xl font-bold text-[#09182D] group-hover:text-amber-700 transition-colors line-clamp-1">
            {shop.name}
          </h3>
        </button>

        <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-2 flex items-start gap-1.5">
          <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{shop.address}</span>
        </p>

        {shop.haircut_styles && (
          <p className="mt-2 text-xs text-slate-500 line-clamp-1">
            Model: {shop.haircut_styles}
          </p>
        )}

        <div className="mt-auto pt-4">
          <div className="grid grid-cols-2 divide-x divide-slate-200 border-y border-slate-200 py-2.5">
            <div className="pr-3">
              <p className="text-[11px] uppercase tracking-wider text-slate-500">Kisaran Tarif</p>
              <p className="text-sm font-bold text-[#09182D] tabular-nums mt-0.5">
                {formatPriceRange(shop.price_min, shop.price_max)}
              </p>
            </div>

            <div className="pl-3 flex flex-col justify-center">
              <div className="inline-flex items-center gap-1 text-sm font-bold text-[#09182D] tabular-nums">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" aria-hidden="true" />
                <span>{shop.avg_rating ? shop.avg_rating.toFixed(1) : 'Baru'}</span>
              </div>
              <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                {shop.review_count > 0 ? `${shop.review_count} ulasan` : `${shop.service_count} layanan`}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenDetail(shop.id)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#09182D] hover:bg-[#132D4F] rounded transition-colors cursor-pointer"
            >
              <span>Profil &amp; Layanan</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => toggleCompare(shop)}
              title={compared ? 'Hapus dari perbandingan' : 'Tambahkan ke perbandingan'}
              className={`inline-flex items-center justify-center px-3 py-2.5 text-xs font-semibold rounded border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                compared
                  ? 'bg-amber-50 border-amber-500 text-amber-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <GitCompare className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
