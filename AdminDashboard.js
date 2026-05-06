import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ordersAPI, usersAPI, settingsAPI } from '../../services/api';
import { formatDate, formatPrice, timeAgo } from '../../utils/helpers';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useSocket } from '../../hooks/useSocket';
import { playNotification, unlockAudio } from '../../utils/sound';
import OnlineUsers from '../../components/common/OnlineUsers';
import toast from 'react-hot-toast';

const StatCard = ({ icon, label, value, sub, color, to }) => {
  const inner = (
    <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4 hover:shadow-md transition-shadow`}>
      <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-2xl ${color}`}>{icon}</div>
      <div>
        <div className="text-2xl font-bold text-gray-800">{value}</div>
        <div className="text-sm text-gray-500">{label}</div>
        {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
      </div>
    </div>
  );
  return to ? <Link to={to}>{inner}</Link> : inner;
};

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [loading, setLoading] = useState(true);

  useSocket({
    newOrder: ({ order }) => {
      setRecentOrders(prev => [order, ...prev.slice(0, 9)]);
      setStats(prev => prev ? { ...prev, pendingOrders: prev.pendingOrders + 1, totalOrders: prev.totalOrders + 1 } : prev);
      playNotification('newOrder');
      toast.success(`🔔 طلب جديد: ${order.orderNumber}`, { duration: 5000 });
    },
    driverTimeout: ({ message }) => {
      playNotification('alert');
      toast(message, { icon: '⏰', duration: 7000, style: { background: '#FEF3C7', color: '#92400E' } });
    },
    driverRejected: ({ message }) => {
      playNotification('alert');
      toast(message, { icon: '🚫', duration: 6000, style: { background: '#FEE2E2', color: '#991B1B' } });
    },
    driverAssigned: ({ order, driver }) => {
      toast.success(`✅ تم تعيين ${driver.name} للطلب ${order.orderNumber}`, { duration: 4000 });
    },
    noDriverAvailable: ({ message }) => {
      playNotification('alert');
      toast.error(message, { duration: 8000 });
    },
    driverEscalated: ({ message }) => {
      playNotification('alert');
      toast(message, { icon: '🔄', duration: 6000, style: { background: '#FEF3C7', color: '#92400E' } });
    },
    orderUpdated: ({ order }) => {
      setRecentOrders(prev => prev.map(o => o._id === order._id ? { ...o, ...order } : o));
    },
    settingUpdated: ({ key, value }) => {
      if (key === 'delivery_fee') setDeliveryFee(value);
    }
  });

  useEffect(() => { loadData(); }, []); // eslint-disable-line

  // Unlock audio on first click
  useEffect(() => {
    const h = () => unlockAudio();
    document.addEventListener('click', h, { once: true });
    return () => document.removeEventListener('click', h);
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, ordersRes, driversRes, settingsRes] = await Promise.all([
        ordersAPI.getStats(),
        ordersAPI.getAll({ limit: 10 }),
        usersAPI.getAll({ role: 'driver' }),
        settingsAPI.getPublic(),
      ]);
      setStats(statsRes.data);
      setRecentOrders(ordersRes.data.orders);
      setDrivers(driversRes.data.users);
      setDeliveryFee(settingsRes.data.settings.delivery_fee || 0);
    } catch { toast.error('خطأ في التحميل'); }
    finally { setLoading(false); }
  };

  if (loading) return <LoadingSpinner text="جاري تحميل لوحة التحكم..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-9 rounded-xl overflow-hidden border-2 border-yellow-400 shadow-sm">
            <img src="/logo.jpg" alt="الخديوي" className="w-full h-full object-cover" style={{objectPosition:'50% 35%'}} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">الخديوي</h1>
            <p className="text-xs text-yellow-600 font-medium">أصل الدليفري — لوحة التحكم</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-orange-50 border border-orange-100 rounded-xl px-4 py-2 text-sm">
            <span className="text-gray-500">سعر التوصيل: </span>
            <span className="font-bold text-orange-600">{formatPrice(deliveryFee)}</span>
            <Link to="/admin/settings" className="mr-2 text-xs text-orange-500 hover:underline">تعديل</Link>
          </div>
          <OnlineUsers />
          <div className="text-xs text-gray-400">{new Date().toLocaleString('ar-EG')}</div>
        </div>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon="📋" label="إجمالي الطلبات" value={stats?.totalOrders || 0} color="bg-blue-50" to="/admin/orders" />
        <StatCard icon="⏳" label="في الانتظار" value={stats?.pendingOrders || 0} color="bg-yellow-50" to="/admin/orders?status=pending" />
        <StatCard icon="🎉" label="مُنجزة اليوم" value={stats?.revenue?.dailyCount || 0} sub={formatPrice(stats?.revenue?.daily || 0)} color="bg-green-50" />
        <StatCard icon="💰" label="إيراد الشهر" value={formatPrice(stats?.revenue?.monthly || 0)} sub={`${stats?.revenue?.monthlyCount || 0} طلب`} color="bg-orange-50" />
      </div>

      {/* Revenue breakdown */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'إيراد الأسبوع', val: stats?.revenue?.weekly || 0, count: stats?.revenue?.weeklyCount || 0 },
          { label: 'إيراد الشهر', val: stats?.revenue?.monthly || 0, count: stats?.revenue?.monthlyCount || 0 },
          { label: 'إيراد السنة', val: stats?.revenue?.yearly || 0, count: stats?.revenue?.yearlyCount || 0 },
        ].map(r => (
          <div key={r.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 text-center">
            <div className="text-xl font-bold text-orange-600">{formatPrice(r.val)}</div>
            <div className="text-sm text-gray-500 mt-0.5">{r.label}</div>
            <div className="text-xs text-gray-400">{r.count} طلب</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-gray-100">
            <h2 className="font-bold text-gray-800">📋 آخر الطلبات</h2>
            <Link to="/admin/orders" className="text-orange-500 text-sm font-medium hover:text-orange-600">عرض الكل</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {recentOrders.length === 0
              ? <div className="text-center py-12 text-gray-400">لا توجد طلبات</div>
              : recentOrders.map(order => (
                <Link key={order._id} to={`/admin/orders`}
                  className="flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors group"
                >
                  <div className="flex-1">
                    <div className="font-semibold text-gray-800 group-hover:text-orange-600">{order.orderNumber}</div>
                    <div className="text-xs text-gray-400">{order.client?.name} • {timeAgo(order.createdAt)}</div>
                    <div className="text-xs text-gray-400">{formatDate(order.createdAt)}</div>
                  </div>
                  <StatusBadge status={order.status} />
                  <div className="font-bold text-orange-600 min-w-[80px] text-right">{formatPrice(order.totalPrice)}</div>
                </Link>
              ))
            }
          </div>
        </div>

        {/* Drivers Status */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-gray-100">
            <h2 className="font-bold text-gray-800">🛵 الطيارين</h2>
            <Link to="/admin/users?role=driver" className="text-blue-500 text-sm font-medium">عرض الكل</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {drivers.length === 0
              ? <div className="text-center py-8 text-gray-400 text-sm">لا يوجد طيارين</div>
              : drivers.map(driver => (
                <div key={driver._id} className="flex items-center gap-3 p-4">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${driver.isActive ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-400'}`}>
                    {driver.name?.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-800 text-sm truncate">{driver.name}</div>
                    <div className="text-xs text-gray-400">{driver.phone || '—'}</div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${driver.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {driver.isActive ? 'نشط' : 'معطّل'}
                  </span>
                </div>
              ))
            }
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-6">
        {[
          { to: '/admin/orders', label: 'الطلبات', icon: '📋', color: 'bg-blue-500' },
          { to: '/admin/products', label: 'المنتجات', icon: '🍔', color: 'bg-orange-500' },
          { to: '/admin/users', label: 'المستخدمون', icon: '👥', color: 'bg-purple-500' },
          { to: '/admin/users?role=driver', label: 'الطيارين', icon: '🛵', color: 'bg-indigo-500' },
          { to: '/admin/settings', label: 'الإعدادات', icon: '⚙️', color: 'bg-gray-600' },
        ].map(link => (
          <Link key={link.to} to={link.to}
            className={`${link.color} text-white rounded-xl p-3 flex items-center gap-2 hover:opacity-90 transition-opacity shadow-md text-sm font-medium`}
          >
            <span>{link.icon}</span><span>{link.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
