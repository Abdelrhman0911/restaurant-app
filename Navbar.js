import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.success('تم تسجيل الخروج');
    navigate('/login');
  };

  const roleLinks = {
    client: [
      { to: '/menu',   label: 'القائمة',  icon: '🍽️' },
      { to: '/cart',   label: 'السلة',    icon: '🛒' },
      { to: '/orders', label: 'طلباتي',   icon: '📦' },
    ],
    admin: [
      { to: '/admin',                label: 'الرئيسية',          icon: '🏠' },
      { to: '/admin/orders',         label: 'الطلبات',           icon: '📋' },
      { to: '/admin/products',       label: 'المنتجات',          icon: '🍔' },
      { to: '/admin/products/stats', label: 'إحصائيات المنتجات', icon: '📊' },
      { to: '/admin/users',          label: 'المستخدمون',        icon: '👥' },
      { to: '/admin/settings',       label: 'الإعدادات',         icon: '⚙️' },
    ],
    driver: [
      { to: '/driver', label: 'لوحتي', icon: '🛵' },
    ],
  };

  const links = roleLinks[user?.role] || [];
  const isActive = (path) =>
    location.pathname === path || (path !== '/' && location.pathname.startsWith(path + '/'));

  return (
    <nav className="bg-white shadow-sm border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">

          {/* Logo + Name */}
          <Link to="/" className="flex items-center gap-2 flex-shrink-0">
            <div className="w-9 h-9 rounded-xl overflow-hidden border-2 border-yellow-400 shadow-sm flex-shrink-0">
              <img
                src="/logo.jpg"
                alt="الخديوي"
                className="w-full h-full object-cover object-center"
                style={{ objectPosition: '50% 40%' }}
              />
            </div>
            <div className="hidden sm:block">
              <div className="font-bold text-gray-900 text-sm leading-tight">الخديوي</div>
              <div className="text-xs text-yellow-600 leading-tight font-medium">أصل الدليفري</div>
            </div>
          </Link>

          {/* Desktop Links */}
          <div className="hidden lg:flex items-center gap-0.5">
            {links.map(link => (
              <Link key={link.to} to={link.to}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive(link.to)
                    ? 'bg-yellow-50 text-yellow-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-800'
                }`}
              >
                <span>{link.icon}</span>
                <span>{link.label}</span>
              </Link>
            ))}
          </div>

          {/* User menu */}
          <div className="flex items-center gap-2">
            {user && (
              <div className="relative">
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full object-cover" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-yellow-100 flex items-center justify-center text-yellow-700 font-bold text-sm">
                      {user.name?.charAt(0)}
                    </div>
                  )}
                  <div className="hidden md:block text-right">
                    <div className="text-xs font-semibold text-gray-800 leading-tight">{user.name}</div>
                    <div className="text-xs text-gray-400">
                      {user.role === 'admin' ? '🛡️ مدير' : user.role === 'driver' ? '🛵 طيار' : '👤 عميل'}
                    </div>
                  </div>
                  <span className="text-gray-300 text-xs">▾</span>
                </button>

                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                    <div className="absolute left-0 top-12 bg-white shadow-xl rounded-2xl border border-gray-100 w-52 py-2 z-50">
                      <div className="px-4 py-2.5 border-b border-gray-100">
                        <div className="text-sm font-semibold text-gray-800">{user.name}</div>
                        <div className="text-xs text-gray-400 truncate">{user.email}</div>
                      </div>
                      {/* Mobile links */}
                      <div className="lg:hidden py-1">
                        {links.map(link => (
                          <Link key={link.to} to={link.to}
                            onClick={() => setMenuOpen(false)}
                            className={`flex items-center gap-2 px-4 py-2 text-sm ${
                              isActive(link.to) ? 'text-yellow-700 bg-yellow-50' : 'text-gray-600 hover:bg-gray-50'
                            }`}
                          >
                            <span>{link.icon}</span>{link.label}
                          </Link>
                        ))}
                        <div className="border-t border-gray-100 mt-1" />
                      </div>
                      <button
                        onClick={handleLogout}
                        className="w-full text-right px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 flex items-center gap-2 mt-1"
                      >
                        <span>🚪</span> تسجيل الخروج
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
