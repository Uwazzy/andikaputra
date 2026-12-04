import { useEffect, useState } from 'react';
import { Database, Download, FileCode2, Table } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface TablePreviewResponse {
  tables: Array<{ name: string; count: number }>;
  selectedTable: string;
  columns: string[];
  rows: Array<Record<string, unknown>>;
}

export function AdminDatabaseView() {
  const { authFetch } = useAuth();
  const [selectedTable, setSelectedTable] = useState('barbershops');
  const [data, setData] = useState<TablePreviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingSql, setDownloadingSql] = useState(false);
  const [downloadingMig, setDownloadingMig] = useState(false);
  const [error, setError] = useState('');

  const loadTable = async (tableName: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch(`/api/admin/db-tables?table=${encodeURIComponent(tableName)}`);
      if (!res.ok) throw new Error('Gagal memuat data tabel database.');
      const json: TablePreviewResponse = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat tabel.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTable(selectedTable);
  }, [selectedTable]);

  const handleDownloadSql = async () => {
    setDownloadingSql(true);
    setError('');
    try {
      const res = await authFetch('/api/admin/export-sql');
      if (!res.ok) throw new Error('Gagal mengekspor file .sql.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'db_barbershop_pangkalpinang.sql';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengekspor file SQL.');
    } finally {
      setDownloadingSql(false);
    }
  };

  const handleDownloadMigration = async () => {
    setDownloadingMig(true);
    setError('');
    try {
      const res = await authFetch('/api/admin/export-migration');
      if (!res.ok) throw new Error('Gagal mengunduh file migrasi SQL.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'migration_v2_facilities.sql';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunduh migrasi.');
    } finally {
      setDownloadingMig(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1E36]">
            Database, Migrasi SQL &amp; phpMyAdmin (.sql)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Periksa isi seluruh tabel database barbershop atau unduh file{' '}
            <code>db_barbershop_pangkalpinang.sql</code> siap import ke phpMyAdmin (XAMPP /
            Laragon).
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            disabled={downloadingMig}
            onClick={handleDownloadMigration}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0B1E36] bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <FileCode2 className="w-4 h-4 text-amber-600" aria-hidden="true" />
            <span>{downloadingMig ? 'Mengunduh...' : 'Unduh SQL Migrasi'}</span>
          </button>

          <button
            type="button"
            disabled={downloadingSql}
            onClick={handleDownloadSql}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-500 disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{downloadingSql ? 'Membuat .sql...' : 'Unduh File .sql (phpMyAdmin)'}</span>
          </button>
        </div>
      </div>

      {/* Ringkasan Pemeriksaan & Penyempurnaan Struktur Database */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0B1E36]">
          <Database className="w-4 h-4 text-amber-600" aria-hidden="true" />
          <h2>Struktur Relasional &amp; Cara Import ke phpMyAdmin</h2>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Skema database telah disesuaikan dan dinormalisasi untuk kebutuhan{' '}
          <strong>Sistem Informasi Barbershop Kota Pangkalpinang</strong>: mencakup tabel{' '}
          <code>admins</code>, <code>districts</code> (7 kecamatan Pangkalpinang),{' '}
          <code>categories</code>, <code>barbershops</code> (dengan <code>is_verified_location</code>{' '}
          &amp; <code>haircut_styles</code>), <code>services</code> (<code>service_category</code> &amp;{' '}
          <code>duration_minutes</code>), <code>facilities</code>, tabel relasi{' '}
          <code>barbershop_facilities</code>, <code>photos</code> (dengan <code>hairstyle_name</code>),
          serta <code>reviews</code> dengan foreign key <code>ON DELETE CASCADE</code>.
        </p>
        <ol className="list-decimal list-inside text-sm text-slate-700 space-y-1.5">
          <li>
            Klik <strong>Unduh File .sql (phpMyAdmin)</strong> untuk menyimpan{' '}
            <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs font-mono">
              db_barbershop_pangkalpinang.sql
            </code>
            .
          </li>
          <li>
            Jalankan <strong>Apache</strong> &amp; <strong>MySQL</strong> di XAMPP/Laragon, lalu
            buka{' '}
            <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs font-mono">
              http://localhost/phpmyadmin
            </code>
            .
          </li>
          <li>
            Pilih tab <strong>Import</strong>, unggah file{' '}
            <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs font-mono">
              db_barbershop_pangkalpinang.sql
            </code>
            , lalu klik <strong>Go / Kirim</strong>. Jika memperbarui database lama tanpa menghapus
            data, gunakan file{' '}
            <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs font-mono">
              migration_v2_facilities.sql
            </code>
            .
          </li>
        </ol>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Table Selector & Live Inspector */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 mr-2">
            <Table className="w-4 h-4 text-[#0B1E36]" aria-hidden="true" />
            Pilih Tabel:
          </span>
          {(data?.tables || [
            { name: 'barbershops', count: 0 },
            { name: 'services', count: 0 },
            { name: 'facilities', count: 0 },
            { name: 'barbershop_facilities', count: 0 },
            { name: 'categories', count: 0 },
            { name: 'districts', count: 0 },
            { name: 'photos', count: 0 },
            { name: 'reviews', count: 0 },
          ]).map((t) => (
            <button
              key={t.name}
              type="button"
              onClick={() => setSelectedTable(t.name)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer tabular-nums ${
                selectedTable === t.name
                  ? 'bg-[#0B1E36] text-white border-[#0B1E36]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              {t.name} ({t.count})
            </button>
          ))}
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat isi tabel...</div>
        ) : !data || data.rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Tabel <strong>{selectedTable}</strong> belum memiliki data.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                  {data.columns.map((col) => (
                    <th key={col} className="py-2.5 px-3 font-mono whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    {data.columns.map((col) => {
                      const val = row[col];
                      const display =
                        val === null || val === undefined
                          ? 'NULL'
                          : String(val).length > 80
                          ? `${String(val).slice(0, 80)}…`
                          : String(val);
                      return (
                        <td
                          key={col}
                          className="py-2.5 px-3 text-slate-700 whitespace-nowrap max-w-[260px] truncate tabular-nums"
                          title={val !== null && val !== undefined ? String(val) : 'NULL'}
                        >
                          {display}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
