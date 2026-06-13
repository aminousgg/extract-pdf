import { Link, Outlet, useLocation } from 'react-router-dom';

const NAV = [
  { path: '/', label: 'Dashboard' },
  { path: '/kredit', label: 'Summary Kredit' },
  { path: '/dpk', label: 'DPK' },
  { path: '/upload', label: 'Upload' },
  { path: '/riwayat', label: 'Riwayat' },
];

export default function Layout() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="bg-primary-700 text-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
              <span className="text-primary-700 font-bold text-sm">BJ</span>
            </div>
            <h1 className="text-lg font-medium">Dashboard Pertumbuhan Keuangan</h1>
          </Link>
          <nav className="flex gap-1">
            {NAV.map((item) => {
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                    active
                      ? 'bg-primary-600 text-white'
                      : 'text-primary-100 hover:bg-primary-600 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
