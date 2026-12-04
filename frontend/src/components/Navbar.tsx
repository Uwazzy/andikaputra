import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type AdminTab =
  | 'dashboard'
  | 'barbershops'
  | 'services'
  | 'facilities'
  | 'photos'
  | 'locations'
  | 'database'
  | 'accounts';

export type AppRoute =
  | { page: 'home' }
  | { page: 'list' }
  | { page: 'services' }
  | { page: 'map' }
  | { page: 'detail'; id: number }
  | { page: 'compare' }
  | { page: 'admin-login' }
  | {
      page: 'admin';
      tab: AdminTab;
      editShopId?: number;
      uploadShopId?: number;
    };

interface NavbarProps {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
}

export function Navbar({ route, navigate }: NavbarProps) {
  const { isAuthenticated, admin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdminUser = isAuthenticated && admin?.role === 'admin';
  const authTarget: AppRoute = isAuthenticated
    ? { page: 'admin', tab: isAdminUser ? 'dashboard' : 'barbershops' }
    : { page: 'admin-login' };
  const authLabel = isAdminUser
    ? 'Dashboard Admin'
    : isAuthenticated && admin
      ? 'Kelola Lokasi & Foto'
      : 'Masuk / Daftar';

  const linkClass = (active: boolean) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 ${
      active
        ? 'text-white border-amber-400'
        : 'text-slate-300 border-transparent hover:text-white hover:border-white/30'
    }`;

  const go = (next: AppRoute) => {
    setMobileOpen(false);
    navigate(next);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#09182D] text-white border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Crisp Wordmark */}
        <button
          type="button"
          onClick={() => go({ page: 'home' })}
          className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wider text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
        >
          Pangkal<span className="text-amber-400">Barber</span>
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8" aria-label="Navigasi Utama">
          <button
            type="button"
            onClick={() => go({ page: 'home' })}
            className={`${linkClass(route.page === 'home')} cursor-pointer`}
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'list' })}
            className={`${linkClass(route.page === 'list' || route.page === 'detail')} cursor-pointer`}
          >
            Daftar Barber
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'services' })}
            className={`${linkClass(route.page === 'services')} cursor-pointer`}
          >
            Layanan
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'map' })}
            className={`${linkClass(route.page === 'map')} cursor-pointer`}
          >
            Peta
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'compare' })}
            className={`${linkClass(route.page === 'compare')} cursor-pointer`}
          >
            Bandingkan
          </button>
        </nav>

        {/* Zone 3: Single primary gold CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => go(authTarget)}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {authLabel}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded text-slate-200 hover:bg-white/10 cursor-pointer"
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#0B1E36] px-4 py-4 space-y-1.5">
          <button
            type="button"
            onClick={() => go({ page: 'home' })}
            className="block w-full text-left px-3 py-2.5 rounded text-base font-medium text-slate-100 hover:bg-white/10"
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'list' })}
            className="block w-full text-left px-3 py-2.5 rounded text-base font-medium text-slate-100 hover:bg-white/10"
          >
            Daftar Barbershop
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'services' })}
            className="block w-full text-left px-3 py-2.5 rounded text-base font-medium text-slate-100 hover:bg-white/10"
          >
            Daftar Layanan &amp; Harga
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'map' })}
            className="block w-full text-left px-3 py-2.5 rounded text-base font-medium text-slate-100 hover:bg-white/10"
          >
            Peta Barbershop
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'compare' })}
            className="block w-full text-left px-3 py-2.5 rounded text-base font-medium text-slate-100 hover:bg-white/10"
          >
            Bandingkan &amp; Simulasi Paket
          </button>
          <div className="pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => go(authTarget)}
              className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded"
            >
              {authLabel}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
