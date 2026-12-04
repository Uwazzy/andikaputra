import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { formatPriceRange, isPlaceOpenNow } from '../utils/format';

export interface MapBarbershopPoint {
  id: number;
  name: string;
  address: string;
  district_name: string;
  category_name: string;
  latitude: number;
  longitude: number;
  opening_hours: string;
  open_hour_num: number;
  close_hour_num: number;
  price_min: number;
  price_max: number;
  is_recommended: number;
  is_verified_location?: number;
  cover_image: string | null;
  avg_rating?: number | null;
  review_count?: number;
}

interface BarbershopMapProps {
  barbershops: MapBarbershopPoint[];
  selectedShopId?: number | null;
  userLocation?: { lat: number; lng: number } | null;
  heightClass?: string;
  onSelectShop?: (id: number) => void;
  onOpenDetail?: (id: number) => void;
  pickerMode?: boolean;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickCoordinate?: (lat: number, lng: number) => void;
}

const PANGKALPINANG_CENTER: [number, number] = [-2.1291, 106.1138];

function buildPinIcon(color: string, size: number, innerLabel?: string) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${Math.round(size * 1.25)}" viewBox="0 0 32 40">
      <path d="M16 1C8.268 1 2 7.268 2 15c0 9.6 12.1 22.3 13.3 23.5a1 1 0 0 0 1.4 0C17.9 37.3 30 24.6 30 15 30 7.268 23.732 1 16 1z" fill="${color}" stroke="#ffffff" stroke-width="2.2"/>
      <circle cx="16" cy="14.5" r="5.5" fill="#ffffff"/>
      ${innerLabel ? `<text x="16" y="17.5" text-anchor="middle" font-size="9" font-weight="700" fill="${color}">${innerLabel}</text>` : ''}
    </svg>
  `;
  return L.divIcon({
    html: svg,
    className: 'bg-transparent border-0',
    iconSize: [size, Math.round(size * 1.25)],
    iconAnchor: [size / 2, Math.round(size * 1.25)],
    popupAnchor: [0, -Math.round(size * 1.1)],
  });
}

function createSafePopupElement(
  shop: MapBarbershopPoint,
  onOpenDetail?: (id: number) => void
): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.className = 'bg-white text-slate-900 overflow-hidden';

  if (shop.cover_image) {
    const img = document.createElement('img');
    img.src = shop.cover_image;
    img.alt = shop.name;
    img.referrerPolicy = 'no-referrer';
    img.className = 'w-full h-28 object-cover block bg-slate-100';
    wrapper.appendChild(img);
  }

  const body = document.createElement('div');
  body.className = 'p-3.5';

  const meta = document.createElement('div');
  meta.className = 'text-[11px] font-medium text-amber-700 mb-1';
  const openStatus = isPlaceOpenNow(shop.open_hour_num, shop.close_hour_num)
    ? 'Buka'
    : 'Tutup';
  meta.textContent = `${shop.category_name} · Kec. ${shop.district_name} · ${openStatus}`;
  body.appendChild(meta);

  const title = document.createElement('div');
  title.className = 'font-bold text-sm text-[#0B1E36] leading-snug';
  title.textContent = shop.name;
  body.appendChild(title);

  const addr = document.createElement('div');
  addr.className = 'text-xs text-slate-600 mt-1 line-clamp-2';
  addr.textContent = shop.address;
  body.appendChild(addr);

  const price = document.createElement('div');
  price.className = 'text-xs font-semibold text-[#0B1E36] mt-2 tabular-nums';
  price.textContent = `Tarif: ${formatPriceRange(shop.price_min, shop.price_max)}`;
  body.appendChild(price);

  if (onOpenDetail) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className =
      'mt-3 w-full py-2 px-3 rounded-lg bg-[#0B1E36] hover:bg-[#132D4F] text-white text-xs font-semibold cursor-pointer transition-colors';
    btn.textContent = 'Lihat Detail & Layanan';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onOpenDetail(shop.id);
    });
    body.appendChild(btn);
  }

  wrapper.appendChild(body);
  return wrapper;
}

export function BarbershopMap({
  barbershops,
  selectedShopId = null,
  userLocation = null,
  heightClass = 'h-[480px]',
  onSelectShop,
  onOpenDetail,
  pickerMode = false,
  pickedCoords = null,
  onPickCoordinate,
}: BarbershopMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const pickerMarkerRef = useRef<L.Marker | null>(null);
  const markerByIdRef = useRef<Map<number, L.Marker>>(new Map());

  // Initialize Leaflet map instance
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] = pickedCoords
      ? [pickedCoords.lat, pickedCoords.lng]
      : PANGKALPINANG_CENTER;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: pickerMode ? 14 : 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      userLayerRef.current = null;
      pickerMarkerRef.current = null;
      markerByIdRef.current.clear();
    };
  }, []);

  // Handle interactive picker click
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickerMode || !onPickCoordinate) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      onPickCoordinate(lat, lng);
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickerMode, onPickCoordinate]);

  // Render picked marker in admin picker mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickerMode) return;

    if (pickerMarkerRef.current) {
      pickerMarkerRef.current.remove();
      pickerMarkerRef.current = null;
    }

    if (pickedCoords && Number.isFinite(pickedCoords.lat) && Number.isFinite(pickedCoords.lng)) {
      const marker = L.marker([pickedCoords.lat, pickedCoords.lng], {
        icon: buildPinIcon('#D97706', 36),
        draggable: true,
      }).addTo(map);

      marker.on('dragend', () => {
        if (!onPickCoordinate) return;
        const pos = marker.getLatLng();
        onPickCoordinate(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });

      pickerMarkerRef.current = marker;
      map.panTo([pickedCoords.lat, pickedCoords.lng]);
    }
  }, [pickerMode, pickedCoords, onPickCoordinate]);

  // Render barbershop markers
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer || pickerMode) return;

    layer.clearLayers();
    markerByIdRef.current.clear();

    for (const shop of barbershops) {
      if (!Number.isFinite(shop.latitude) || !Number.isFinite(shop.longitude)) continue;

      const isSelected = selectedShopId === shop.id;
      const color = isSelected
        ? '#DC2626'
        : shop.is_recommended
        ? '#D97706'
        : '#0B1E36';
      const size = isSelected ? 36 : 30;

      const marker = L.marker([shop.latitude, shop.longitude], {
        icon: buildPinIcon(color, size),
      });

      const popupEl = createSafePopupElement(shop, onOpenDetail);
      marker.bindPopup(popupEl, {
        className: 'barber-map-popup',
        maxWidth: 280,
      });

      marker.on('click', () => {
        if (onSelectShop) {
          onSelectShop(shop.id);
        }
      });

      marker.addTo(layer);
      markerByIdRef.current.set(shop.id, marker);
    }
  }, [barbershops, selectedShopId, pickerMode, onSelectShop, onOpenDetail]);

  // Fly to selected marker and open its popup
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedShopId || pickerMode) return;

    const marker = markerByIdRef.current.get(selectedShopId);
    if (marker) {
      map.flyTo(marker.getLatLng(), 15, { duration: 0.6 });
      marker.openPopup();
    }
  }, [selectedShopId, pickerMode]);

  // Render user's real GPS location marker when provided
  useEffect(() => {
    const layer = userLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    layer.clearLayers();
    if (userLocation) {
      L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 9,
        fillColor: '#2563EB',
        color: '#FFFFFF',
        weight: 3,
        opacity: 1,
        fillOpacity: 1,
      })
        .bindPopup('Lokasi Anda Saat Ini')
        .addTo(layer);

      L.circle([userLocation.lat, userLocation.lng], {
        radius: 350,
        fillColor: '#3B82F6',
        color: '#2563EB',
        weight: 1,
        opacity: 0.35,
        fillOpacity: 0.1,
      }).addTo(layer);
    }
  }, [userLocation]);

  return (
    <div
      className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200 bg-slate-100`}
    >
      <div ref={containerRef} className="w-full h-full" />
      {pickerMode ? (
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-[400] bg-white/95 backdrop-blur border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-medium text-[#0B1E36] shadow-sm">
          Klik pada peta atau geser pin emas untuk mengatur titik lokasi barbershop
        </div>
      ) : (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] bg-white/95 backdrop-blur border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-700 shadow-sm flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] inline-block" />
            Rekomendasi
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0B1E36] inline-block" />
            Barbershop Aktif
          </span>
          {userLocation && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
              Posisi Anda
            </span>
          )}
        </div>
      )}
    </div>
  );
}
