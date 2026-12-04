import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../components/Navbar';
import { SafeImage } from '../components/SafeImage';

interface AdminLoginPageProps {
  navigate: (next: AppRoute) => void;
}

export function AdminLoginPage({ navigate }: AdminLoginPageProps) {
  const { isAuthenticated, admin, loginSuccess, logout } = useAuth();
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [hasAdmin, setHasAdmin] = useState(true);
  const [mode, setMode] = useState<'login' | 'register' | 'setup'>('login');
  const [showPassword, setShowPassword] = useState(false);

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Setup / Register fields (defaulted to andika for first-run admin)
  const [username, setUsername] = useState('andika');
  const [fullName, setFullName] = useState('andika');
  const [email, setEmail] = useState('');
  const [accountPassword, setAccountPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated && admin?.role === 'admin') {
      navigate({ page: 'admin', tab: 'dashboard' });
      return;
    }
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((data) => {
        const exists = Boolean(data.hasAdmin);
        setHasAdmin(exists);
        if (!exists) {
          setMode('setup');
          setUsername('andika');
          setFullName('andika');
        } else {
          setMode('login');
        }
      })
      .catch(() => {
        setHasAdmin(true);
        setMode('login');
      })
      .finally(() => setCheckingStatus(false));
  }, [isAuthenticated, admin, navigate]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login gagal.');
      }
      loginSuccess(data.token, data.admin);
      if (data.admin.role === 'admin') {
        navigate({ page: 'admin', tab: 'dashboard' });
      } else {
        navigate({ page: 'admin', tab: 'barbershops' });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetupAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          fullName,
          email,
          password: accountPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal membuat akun admin.');
      }
      loginSuccess(data.token, data.admin);
      navigate({ page: 'admin', tab: 'dashboard' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat akun admin.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterUser = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          fullName,
          email,
          password: accountPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal membuat akun baru.');
      }
      loginSuccess(data.token, data.admin);
      navigate({ page: 'admin', tab: 'barbershops' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mendaftarkan akun.');
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingStatus) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center text-sm text-slate-500">
        Memeriksa status autentikasi akun...
      </div>
    );
  }

  if (isAuthenticated && admin) {
    return (
      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <div className="bg-white border border-slate-200 border-t-2 border-t-amber-500 rounded-lg p-7 shadow-sm space-y-4">
          <h1 className="font-display text-2xl font-bold uppercase text-[#09182D]">
            Akun Terhubung: {admin.fullName}
          </h1>
          <p className="text-sm text-slate-600">
            Username: <strong className="text-[#09182D]">{admin.username}</strong> · Email:{' '}
            {admin.email} · Peran: <strong className="text-amber-700">{admin.role}</strong>
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate({ page: 'admin', tab: 'barbershops' })}
              className="flex-1 py-2.5 px-4 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded cursor-pointer"
            >
              Kelola Lokasi &amp; Foto
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="py-2.5 px-4 text-sm font-semibold text-[#09182D] bg-slate-100 rounded cursor-pointer"
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={logout}
              className="py-2.5 px-4 text-sm font-semibold text-red-700 bg-red-50 rounded cursor-pointer"
            >
              Keluar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-lg overflow-hidden border border-slate-200 bg-white shadow-sm">
        {/* Left Studio Info Column */}
        <div className="lg:col-span-5 bg-[#09182D] text-white p-7 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-400 mb-2">
              Portal Pengelola &amp; Kontributor
            </p>
            <h2 className="font-display text-3xl font-bold uppercase leading-tight">
              Pangkal<span className="text-amber-400">Barber</span> Studio Console
            </h2>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Kelola data barbershop Pangkalpinang secara terstruktur langsung ke database aplikasi
              dan ekspor SQL phpMyAdmin.
            </p>

            <div className="mt-5 aspect-[4/3] rounded overflow-hidden border border-white/15">
              <SafeImage
                src="/src/assets/images/barber_modern_lounge_1796391293822.jpg"
                alt="Lounge modern barbershop Kota Pangkalpinang"
                fallbackTitle="PangkalBarber Studio"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <ul className="mt-6 space-y-2.5 text-xs text-slate-300 border-t border-white/10 pt-5">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Admin Utama (andika) dapat mengelola tempat, tarif layanan, fasilitas, &amp; database SQL.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Akun Pengguna Baru dapat langsung memperbarui titik peta barbershop &amp; mengunggah foto.</span>
            </li>
          </ul>
        </div>

        {/* Right Form Column */}
        <div className="lg:col-span-7 p-7 sm:p-9">
          {/* Mode Switcher */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded mb-6">
            {!hasAdmin && (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode('setup');
                }}
                className={`flex-1 py-2 px-3 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  mode === 'setup'
                    ? 'bg-[#09182D] text-white'
                    : 'text-slate-600 hover:text-[#09182D]'
                }`}
              >
                Admin Pertama
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setError('');
                setMode('login');
              }}
              className={`flex-1 py-2 px-3 text-xs font-semibold rounded transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#09182D] text-white'
                  : 'text-slate-600 hover:text-[#09182D]'
              }`}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                setUsername('');
                setFullName('');
                setMode('register');
              }}
              className={`flex-1 py-2 px-3 text-xs font-semibold rounded transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#09182D] text-white'
                  : 'text-slate-600 hover:text-[#09182D]'
              }`}
            >
              Buat Akun
            </button>
          </div>

          <div className="w-11 h-11 rounded bg-[#09182D] text-white flex items-center justify-center mb-4">
            {mode === 'login' ? (
              <Lock className="w-5 h-5 text-amber-400" aria-hidden="true" />
            ) : (
              <UserPlus className="w-5 h-5 text-amber-400" aria-hidden="true" />
            )}
          </div>

          {mode === 'login' && (
            <>
              <h1 className="font-display text-2xl font-bold uppercase text-[#09182D]">
                Masuk Akun
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Masuk sebagai admin PangkalBarber untuk kontrol penuh, atau akun pengguna untuk
                memperbarui lokasi &amp; foto barbershop.
              </p>

              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Username atau Email
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="andika atau email@contoh.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan password"
                      className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-[#09182D] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="p-3 rounded bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#09182D] hover:bg-[#132D4F] disabled:opacity-60 rounded transition-colors cursor-pointer"
                >
                  {submitting ? 'Memverifikasi...' : 'Masuk Sekarang'}
                </button>
              </form>
            </>
          )}

          {mode === 'setup' && !hasAdmin && (
            <>
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 mb-1">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Konfigurasi Awal Pengelola</span>
              </div>
              <h1 className="font-display text-2xl font-bold uppercase text-[#09182D]">
                Buat Akun Admin (andika)
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Tetapkan password untuk akun admin utama agar Anda dapat masuk ke Dashboard dan
                mengelola Sistem Informasi Barbershop Pangkalpinang.
              </p>

              <form onSubmit={handleSetupAdmin} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nama Lengkap Pengelola
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="andika"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="andika@contoh.com"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password (minimal 6 karakter)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={accountPassword}
                      onChange={(e) => setAccountPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-[#09182D] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="p-3 rounded bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-500 disabled:opacity-60 rounded transition-colors cursor-pointer"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan & Masuk Dashboard Admin'}
                </button>
              </form>
            </>
          )}

          {mode === 'register' && (
            <>
              <h1 className="font-display text-2xl font-bold uppercase text-[#09182D]">
                Buat Akun Pengguna
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Daftarkan akun baru untuk ikut memperbarui lokasi barbershop terbaru dan mengunggah
                foto dokumentasi di PangkalBarber.
              </p>

              <form onSubmit={handleRegisterUser} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="username"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@contoh.com"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password (minimal 6 karakter)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={accountPassword}
                      onChange={(e) => setAccountPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-[#09182D] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="p-3 rounded bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-500 disabled:opacity-60 rounded transition-colors cursor-pointer"
                >
                  {submitting ? 'Mendaftarkan...' : 'Daftar Akun'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
