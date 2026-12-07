import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, ShieldAlert, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, demoMode, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setMobileOpen(false);
      navigate('/login');
    } finally {
      setLoggingOut(false);
    }
  };

  const isActive = (path: string) =>
    location.pathname === path
      ? 'text-blue-700 bg-blue-50 font-semibold'
      : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50/60';

  return (
    <header className="sticky top-0 z-30 border-b border-blue-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold leading-tight text-slate-900">
              Smart Emergency SOS
            </span>
            <span className="block text-xs text-slate-500">Alert &amp; Safety System</span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-2 md:flex">
          {demoMode && (
            <span className="mr-2 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200">
              Demo Mode Active
            </span>
          )}

          {user ? (
            <>
              <Link
                to="/dashboard"
                className={`rounded-lg px-3 py-2 text-sm transition ${isActive('/dashboard')}`}
              >
                Dashboard
              </Link>
              <Link
                to="/contacts"
                className={`rounded-lg px-3 py-2 text-sm transition ${isActive('/contacts')}`}
              >
                Contacts
              </Link>
              <Link
                to="/profile"
                className={`rounded-lg px-3 py-2 text-sm transition ${isActive('/profile')}`}
              >
                Profile
              </Link>
              <Link
                to="/alerts"
                className={`rounded-lg px-3 py-2 text-sm transition ${isActive('/alerts')}`}
              >
                Alert History
              </Link>
              <span className="px-2 text-sm text-slate-500">
                Hi, <strong className="text-slate-800">{user.full_name}</strong>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" />
                {loggingOut ? 'Signing out...' : 'Logout'}
              </button>
            </>
          ) : (
            <>
              <Link to="/" className={`rounded-lg px-3 py-2 text-sm transition ${isActive('/')}`}>
                Home
              </Link>
              <Link
                to="/login"
                className={`rounded-lg px-3 py-2 text-sm transition ${isActive('/login')}`}
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Register
              </Link>
            </>
          )}
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg p-2 text-slate-600 hover:bg-blue-50 md:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile menu panel */}
      {mobileOpen && (
        <div className="border-t border-blue-100 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-2">
            {demoMode && (
              <span className="w-fit rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200">
                Demo Mode Active
              </span>
            )}
            {user ? (
              <>
                <span className="px-2 py-1 text-sm text-slate-600">
                  Signed in as <strong>{user.full_name}</strong>
                </span>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm ${isActive('/dashboard')}`}
                >
                  Dashboard
                </Link>
                <Link
                  to="/contacts"
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm ${isActive('/contacts')}`}
                >
                  Emergency Contacts
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm ${isActive('/profile')}`}
                >
                  Profile Settings
                </Link>
                <Link
                  to="/alerts"
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm ${isActive('/alerts')}`}
                >
                  Alert History
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-semibold text-red-700"
                >
                  <LogOut className="h-4 w-4" />
                  {loggingOut ? 'Signing out...' : 'Logout'}
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm ${isActive('/')}`}
                >
                  Home
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm ${isActive('/login')}`}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
