import { Download } from 'lucide-react';
import type { AppRoute } from './Navbar';

interface FooterProps {
  navigate: (next: AppRoute) => void;
}

export function Footer({ navigate }: FooterProps) {
  return (
    <footer className="bg-[#060F1D] text-slate-300 border-t-2 border-amber-500/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/10">
          <div className="md:col-span-5">
            <h2 className="font-display text-2xl font-bold uppercase tracking-wider text-white mb-3">
              Pangkal<span className="text-amber-400">Barber</span>
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed max-w-md">
              Sistem Informasi Geografis &amp; Direktori Barbershop Kota Pangkalpinang, Provinsi
              Kepulauan Bangka Belitung. Menyajikan persebaran lokasi UMKM pangkas rambut, tarif
              layanan, jam buka, fasilitas studio, dan ulasan pelanggan terverifikasi.
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-3.5">
              Navigasi
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'home' })}
                  className="hover:text-amber-400 transition-colors cursor-pointer"
                >
                  Beranda
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'list' })}
                  className="hover:text-amber-400 transition-colors cursor-pointer"
                >
                  Daftar Barbershop
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'services' })}
                  className="hover:text-amber-400 transition-colors cursor-pointer"
                >
                  Katalog Layanan &amp; Harga
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'map' })}
                  className="hover:text-amber-400 transition-colors cursor-pointer"
                >
                  Peta Interaktif
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'compare' })}
                  className="hover:text-amber-400 transition-colors cursor-pointer"
                >
                  Simulasi &amp; Perbandingan
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-3.5">
              Kode Sumber &amp; Database
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed mb-4">
              Unduh struktur folder terpisah (<code className="text-amber-300">frontend/</code> &amp;{' '}
              <code className="text-amber-300">backend/</code>) serta berkas SQL siap impor ke
              phpMyAdmin.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <a
                href="/api/download/source.zip"
                download="barbershop-pangkalpinang-source.zip"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Unduh Source (.zip)</span>
              </a>
              <a
                href="/api/download/phpmyadmin.sql"
                download="db_barbershop_pangkalpinang.sql"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#09182D] bg-white hover:bg-slate-100 rounded transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>File phpMyAdmin (.sql)</span>
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} Sistem Informasi Barbershop Kota Pangkalpinang, Kepulauan
            Bangka Belitung.
          </p>
          <p>Leaflet · OpenStreetMap · PangkalBarber Directory</p>
        </div>
      </div>
    </footer>
  );
}
