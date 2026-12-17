import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Coins,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PlusCircle,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { resolveImageUrl } from '../api/axios';

export default function Navbar() {
  const { user, logout, unreadNotifications, unreadMessages } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const totalAlerts = unreadNotifications + unreadMessages;

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors px-3 py-2 rounded-lg ${
      isActive
        ? 'text-indigo-200 bg-indigo-400/15'
        : 'text-slate-300 hover:text-white hover:bg-white/10'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-slate-950/75 backdrop-blur-xl border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display text-lg font-extrabold tracking-tight text-white">
                Lost &amp; Found
              </span>
              <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-widest text-indigo-300 -mt-1">
                Reunite Hub
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/browse" className={navLinkClass}>
              Browse Items
            </NavLink>
            <NavLink to="/report-lost" className={navLinkClass}>
              Report Lost Item
            </NavLink>
            <NavLink to="/report-found" className={navLinkClass}>
              Report Found Item
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About Us
            </NavLink>
          </nav>

          {/* Right Auth / User Controls */}
          <div className="hidden lg:flex items-center gap-3">
            {user ? (
              <>
                <Link
                  to="/dashboard?tab=messages"
                  className="relative p-2 rounded-xl text-slate-300 hover:text-indigo-200 hover:bg-white/10 transition-colors"
                  title="Messages"
                >
                  <MessageSquare className="w-5 h-5" />
                  {unreadMessages > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadMessages}
                    </span>
                  )}
                </Link>

                <Link
                  to="/dashboard?tab=notifications"
                  className="relative p-2 rounded-xl text-slate-300 hover:text-indigo-200 hover:bg-white/10 transition-colors"
                  title="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadNotifications}
                    </span>
                  )}
                </Link>

                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Admin
                  </Link>
                )}

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full border border-white/15 hover:border-indigo-300 bg-white/10 transition-all"
                  >
                    <img
                      src={
                        resolveImageUrl(user.profileImage) ||
                        `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(user.name)}`
                      }
                      alt={user.name}
                      className="w-7 h-7 rounded-full object-cover bg-indigo-100"
                    />
                    <span className="text-sm font-semibold text-slate-800 max-w-[120px] truncate">
                      {user.name}
                    </span>
                  </button>

                  {menuOpen && (
                    <div
                      className="absolute right-0 mt-2 w-56 rounded-2xl bg-white shadow-xl border border-slate-200/90 py-2 z-50"
                      onMouseLeave={() => setMenuOpen(false)}
                    >
                      <div className="px-4 py-2 border-b border-slate-100">
                        <p className="text-sm font-bold text-slate-900 truncate">{user.name}</p>
                        <p className="text-xs text-slate-500 truncate">{user.email}</p>
                        <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                          <Coins className="w-3.5 h-3.5" /> {user.superCoins || 0} Super Coins
                        </p>
                      </div>
                      <Link
                        to="/dashboard"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <LayoutDashboard className="w-4 h-4 text-indigo-600" />
                        My Dashboard
                      </Link>
                      {user.role === 'admin' && (
                        <Link
                          to="/admin"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                        >
                          <ShieldCheck className="w-4 h-4 text-amber-600" />
                          Admin Dashboard
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50 text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-200 hover:bg-white/10 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm shadow-indigo-500/25 transition-colors"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden items-center gap-2">
            {user && totalAlerts > 0 && (
              <Link
                to="/dashboard?tab=notifications"
                className="relative p-2 rounded-lg text-indigo-600 bg-indigo-50"
              >
                <Bell className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {totalAlerts}
                </span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="p-2 rounded-xl text-slate-200 hover:bg-white/10"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-slate-950/95 px-4 py-4 space-y-2">
          <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <span className="block">Home</span>
          </NavLink>
          <NavLink to="/browse" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <span className="flex items-center gap-2">
              <Search className="w-4 h-4" /> Browse Items
            </span>
          </NavLink>
          <NavLink to="/report-lost" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <span className="flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-rose-500" /> Report Lost Item
            </span>
          </NavLink>
          <NavLink to="/report-found" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <span className="flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-emerald-500" /> Report Found Item
            </span>
          </NavLink>
          <NavLink to="/about" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <span className="block">About Us</span>
          </NavLink>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-indigo-50 text-indigo-700 font-semibold text-sm"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard ({user.name})
                </Link>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-amber-50 text-amber-800 font-semibold text-sm"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Admin Dashboard
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-rose-600 hover:bg-rose-50 font-semibold text-sm text-left"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 text-center rounded-xl border border-slate-200 font-semibold text-sm text-slate-700"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 text-center rounded-xl bg-indigo-600 text-white font-semibold text-sm"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
