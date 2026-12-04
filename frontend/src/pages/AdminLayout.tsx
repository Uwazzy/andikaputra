import { useEffect, useState } from 'react';
import {
  Camera,
  CheckSquare,
  Database,
  Download,
  LayoutDashboard,
  LogOut,
  MapPin,
  Scissors,
  Store,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AdminTab, AppRoute } from '../components/Navbar';
import { AdminDashboardView } from './admin/AdminDashboardView';
import { AdminBarbershopsView } from './admin/AdminBarbershopsView';
import { AdminServicesView } from './admin/AdminServicesView';
import { AdminFacilitiesView } from './admin/AdminFacilitiesView';
import { AdminPhotosView } from './admin/AdminPhotosView';
import { AdminLocationsView } from './admin/AdminLocationsView';
import { AdminDatabaseView } from './admin/AdminDatabaseView';
import { AdminAccountsView } from './admin/AdminAccountsView';

interface AdminLayoutProps {
  tab: AdminTab;
  editShopId?: number;
  uploadShopId?: number;
  navigate: (next: AppRoute) => void;
}

export function AdminLayout({ tab, editShopId, uploadShopId, navigate }: AdminLayoutProps) {
  const { isAuthenticated, admin, logout, authFetch } = useAuth();
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const isAdmin = admin?.role === 'admin';

  useEffect(() => {
    if (!isAuthenticated) {
      navigate({ page: 'admin-login' });
      return;
    }
    if (!isAdmin && tab !== 'barbershops' && tab !== 'photos' && tab !== 'locations') {
      navigate({ page: 'admin', tab: 'barbershops' });
    }
  }, [isAuthenticated, isAdmin, tab, navigate]);

  if (!isAuthenticated) {
    return null;
  }

  const allNavItems: Array<{
    key: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    adminOnly?: boolean;
  }> = [
    { key: 'dashboard', label: 'Dashboard Admin', icon: LayoutDashboard, adminOnly: true },
    { key: 'barbershops', label: 'Kelola Barbershop', icon: Store },
    { key: 'services', label: 'Kelola Layanan & Harga', icon: Scissors, adminOnly: true },
    { key: 'facilities', label: 'Kelola Fasilitas', icon: CheckSquare, adminOnly: true },
    { key: 'photos', label: 'Kelola Foto & Hairstyle', icon: Camera },
    { key: 'locations', label: 'Kelola Lokasi & Peta', icon: MapPin },
    { key: 'database', label: 'Database & phpMyAdmin', icon: Database, adminOnly: true },
    { key: 'accounts', label: 'Kelola Akun', icon: Users, adminOnly: true },
  ];
  const navItems = allNavItems.filter((item) => isAdmin || !item.adminOnly);

  const handleLogout = () => {
    logout();
    navigate({ page: 'home' });
  };

  const handleDownloadSource = async () => {
    setDownloadingZip(true);
    setDownloadError('');
    try {
      const res = await authFetch('/api/admin/export-source');
      if (!res.ok) {
        throw new Error('Gagal mengunduh file codingan.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'barbershop-pangkalpinang-source.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Gagal mengunduh kode.');
    } finally {
      setDownloadingZip(false);
    }
  };

  return (
    <div className="bg-slate-100/70 min-h-[calc(100vh-4rem)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Dark Navy Admin Sidebar Rail */}
          <aside className="lg:col-span-3 bg-[#09182D] text-white border border-white/10 rounded-lg p-4 space-y-4 lg:sticky lg:top-20">
            <div className="pb-3.5 border-b border-white/10 px-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                {isAdmin ? 'Panel Pengelola Admin' : 'Akun Kontributor'}
              </p>
              <p className="font-display text-lg font-bold text-white mt-0.5 truncate">
                {admin?.fullName || admin?.username}
              </p>
              <p className="text-xs text-slate-400 truncate">{admin?.email}</p>
            </div>

            <nav className="space-y-1" aria-label="Menu Admin">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navigate({ page: 'admin', tab: item.key })}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-600 text-white'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-white/10 space-y-2">
              {isAdmin && (
                <>
                  <button
                    type="button"
                    disabled={downloadingZip}
                    onClick={handleDownloadSource}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-white bg-white/10 hover:bg-white/15 disabled:opacity-60 rounded transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 shrink-0 text-amber-400" aria-hidden="true" />
                    <span className="truncate">
                      {downloadingZip ? 'Menyiapkan ZIP...' : 'Unduh File Codingan (.zip)'}
                    </span>
                  </button>
                  {downloadError && (
                    <p className="text-xs text-red-400 px-2">{downloadError}</p>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-red-300 hover:bg-red-500/15 hover:text-red-200 rounded transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Keluar (Logout)</span>
              </button>
            </div>
          </aside>

          {/* Main Admin Viewport */}
          <main className="lg:col-span-9">
            {isAdmin && tab === 'dashboard' && <AdminDashboardView />}
            {tab === 'barbershops' && <AdminBarbershopsView initialEditId={editShopId} />}
            {isAdmin && tab === 'services' && <AdminServicesView />}
            {isAdmin && tab === 'facilities' && <AdminFacilitiesView />}
            {tab === 'photos' && <AdminPhotosView initialShopId={uploadShopId} />}
            {tab === 'locations' && <AdminLocationsView />}
            {isAdmin && tab === 'database' && <AdminDatabaseView />}
            {isAdmin && tab === 'accounts' && <AdminAccountsView />}
          </main>
        </div>
      </div>
    </div>
  );
}
