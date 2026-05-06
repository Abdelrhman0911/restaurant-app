import React, { useState, useEffect, useCallback } from 'react';
import { driverAPI } from '../../services/api';
import { formatDate, formatPrice, timeAgo } from '../../utils/helpers';
import StatusBadge from '../../components/common/StatusBadge';
import OrderTimeline from '../../components/common/OrderTimeline';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useSocket } from '../../hooks/useSocket';
import { useAuth } from '../../context/AuthContext';
import { playNotification, unlockAudio } from '../../utils/sound';
import toast from 'react-hot-toast';

const ACTION_LABEL = {
  assigned:  { label: 'تم التعيين', color: 'text-blue-600',   icon: '📋' },
  accepted:  { label: 'استلمت',     color: 'text-purple-600', icon: '📦' },
  rejected:  { label: 'رفضت',       color: 'text-red-600',    icon: '🚫' },
  timeout:   { label: 'انتهت المدة', color: 'text-orange-600',icon: '⏰' },
  delivered: { label: 'سلّمت',      color: 'text-green-600',  icon: '🎉' },
};

// ── تبويب الإحصائيات ──────────────────────────────────────────────────────────
const StatsTab = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('daily');

  useEffect(() => {
    driverAPI.getMyStats()
      .then(r => setData(r.data))
      .catch(() => toast.error('خطأ في جلب الإحصائيات'))
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line

  if (loading) return <LoadingSpinner text="جاري التحميل..." />;
  if (!data) return null;

  const periods = {
    daily:   { label: 'اليوم',    ...data.stats.daily },
    weekly:  { label: 'الأسبوع', ...data.stats.weekly },
    monthly: { label: 'الشهر',   ...data.stats.monthly },
    yearly:  { label: 'السنة',   ...data.stats.yearly },
  };
  const cur = periods[period];

  return (
    <div className="space-y-5">
      {/* Period selector */}
      <div className="flex gap-2">
        {Object.entries(periods).map(([key, val]) => (
          <button key={key} onClick={() => setPeriod(key)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
              period === key ? 'bg-orange-500 text-white shadow-md' : 'bg-white text-gray-600 border border-gray-200'
            }`}
          >{val.label}</button>
        ))}
      </div>

      {/* Main stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-green-50 rounded-2xl p-4 text-center border border-green-100">
          <div className="text-2xl font-bold text-green-600">{formatPrice(cur.revenue || 0)}</div>
          <div className="text-xs text-gray-500 mt-1">إيراد التوصيل</div>
          <div className="text-xs text-gray-400">{cur.label}</div>
        </div>
        <div className="bg-blue-50 rounded-2xl p-4 text-center border border-blue-100">
          <div className="text-2xl font-bold text-blue-600">{cur.count || 0}</div>
          <div className="text-xs text-gray-500 mt-1">طلبات سُلِّمت</div>
          <div className="text-xs text-gray-400">{cur.label}</div>
        </div>
        <div className="bg-red-50 rounded-2xl p-4 text-center border border-red-100">
          <div className="text-2xl font-bold text-red-500">{data.stats.todayRejects || 0}</div>
          <div className="text-xs text-gray-500 mt-1">رُفضت اليوم</div>
        </div>
        <div className="bg-orange-50 rounded-2xl p-4 text-center border border-orange-100">
          <div className="text-2xl font-bold text-orange-500">{data.stats.todayTimeouts || 0}</div>
          <div className="text-xs text-gray-500 mt-1">انتهت مدتها اليوم</div>
        </div>
      </div>

      {/* Revenue table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-bold text-gray-800 mb-4">📊 ملخص الإيرادات (سعر التوصيل)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-500 border-b border-gray-100">
                <th className="text-right pb-2 font-medium">الفترة</th>
                <th className="text-right pb-2 font-medium">طلبات مسلّمة</th>
                <th className="text-right pb-2 font-medium">إيراد التوصيل</th>
                <th className="text-right pb-2 font-medium">متوسط/طلب</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {[
                { label: 'اليوم',    ...data.stats.daily },
                { label: 'الأسبوع', ...data.stats.weekly },
                { label: 'الشهر',   ...data.stats.monthly },
                { label: 'السنة',   ...data.stats.yearly },
              ].map(row => (
                <tr key={row.label} className="hover:bg-gray-50">
                  <td className="py-2.5 font-medium text-gray-800">{row.label}</td>
                  <td className="py-2.5 text-gray-600">{row.count || 0} طلب</td>
                  <td className="py-2.5 font-bold text-green-600">{formatPrice(row.revenue || 0)}</td>
                  <td className="py-2.5 text-gray-400">
                    {row.count ? formatPrice((row.revenue || 0) / row.count) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Active orders */}
      {data.activeOrders?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-bold text-gray-800 mb-3">🔄 طلباتي النشطة ({data.activeOrders.length})</h3>
          <div className="space-y-2">
            {data.activeOrders.map(o => (
              <div key={o._id} className="flex items-center justify-between bg-blue-50 rounded-xl p-3 text-sm">
                <div>
                  <div className="font-semibold">{o.orderNumber}</div>
                  <div className="text-xs text-gray-400">{o.address?.substring(0,35)}...</div>
                </div>
                <StatusBadge status={o.status} />
                <div className="font-bold text-orange-600">{formatPrice(o.totalPrice)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent log */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-bold text-gray-800 mb-3">📋 سجل الأحداث الأخيرة</h3>
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {data.recentLogs?.length === 0
            ? <div className="text-center py-6 text-gray-400 text-sm">لا يوجد سجل</div>
            : data.recentLogs?.map((log, i) => {
              const info = ACTION_LABEL[log.action] || { label: log.action, icon: '•', color: 'text-gray-500' };
              return (
                <div key={i} className="flex items-center gap-3 border border-gray-100 rounded-xl p-3 text-sm">
                  <span className="text-lg flex-shrink-0">{info.icon}</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-800">
                        {log.order?.orderNumber || '—'}
                      </span>
                      <span className={`font-medium ${info.color}`}>{info.label}</span>
                      {log.action === 'delivered' && (
                        <span className="text-green-600 font-bold">+{formatPrice(log.deliveryFee)}</span>
                      )}
                    </div>
                    <div className="text-xs text-gray-400 mt-0.5">{formatDate(log.createdAt)}</div>
                    {log.note && <div className="text-xs text-orange-500 mt-0.5">{log.note}</div>}
                  </div>
                </div>
              );
            })
          }
        </div>
      </div>
    </div>
  );
};

// ── لوحة التوصيلات الرئيسية ──────────────────────────────────────────────────
const DeliveriesTab = ({ user }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useSocket({
    newDelivery: ({ order }) => {
      if (String(order.driver?._id) !== String(user?._id) &&
          String(order.driver) !== String(user?._id)) return;
      setOrders(prev => {
        const exists = prev.find(o => o._id === order._id);
        return exists ? prev.map(o => o._id === order._id ? {...o,...order} : o) : [order, ...prev];
      });
      playNotification('newOrder');
      toast.success(`🛵 توصيلة جديدة: ${order.orderNumber}`, {
        duration: 8000,
        style: { background: '#1D4ED8', color: 'white', fontWeight: '600' },
      });
    },
    orderUpdated: ({ order }) => {
      setOrders(prev => prev.map(o => o._id === order._id ? {...o,...order} : o));
      if (selected?._id === order._id) setSelected(prev => ({...prev,...order}));
    },
    driverTimeout: ({ order, message }) => {
      setOrders(prev => prev.filter(o => o._id !== order._id));
      if (selected?._id === order._id) setSelected(null);
      playNotification('alert');
      toast(message, { icon: '⏰', duration: 5000 });
    }
  });

  useEffect(() => {
    driverAPI.getOrders()
      .then(r => setOrders(r.data.orders))
      .catch(() => toast.error('خطأ'))
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line

  const doAction = useCallback(async (fn, msg, sound = 'success') => {
    if (!selected) return;
    setActionLoading(true);
    try {
      const { data } = await fn(selected._id);
      setOrders(prev => prev.map(o => o._id === selected._id ? {...o,...data.order} : o));
      setSelected(prev => ({...prev,...data.order}));
      playNotification(sound);
      toast.success(msg);
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطأ');
    } finally { setActionLoading(false); }
  }, [selected]);

  const doReject = useCallback(async () => {
    if (!selected) return;
    setActionLoading(true);
    try {
      await driverAPI.rejectDelivery(selected._id);
      setOrders(prev => prev.filter(o => o._id !== selected._id));
      setSelected(null);
      toast.success('🚫 تم رفض التوصيلة — ستذهب لطيار آخر');
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطأ');
    } finally { setActionLoading(false); }
  }, [selected]);

  const active = orders.filter(o => !['delivered','rejected'].includes(o.status));
  const done   = orders.filter(o =>  o.status === 'delivered');

  if (loading) return <LoadingSpinner />;

  return (
    <div className="grid lg:grid-cols-5 gap-6">
      {/* قائمة */}
      <div className="lg:col-span-2 space-y-3">
        <div className="flex gap-2 text-sm font-medium text-gray-500 mb-1">
          <span className="text-blue-600">{active.length} نشطة</span> •
          <span className="text-green-600">{done.length} منجزة</span>
        </div>
        {orders.length === 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 text-center py-16 text-gray-400">
            <div className="text-5xl mb-3">🛵</div><div>لا توجد توصيلات</div>
          </div>
        )}
        {orders.map(order => (
          <div key={order._id}
            onClick={() => setSelected(order)}
            className={`bg-white rounded-xl border-2 p-4 cursor-pointer transition-all hover:shadow-md ${
              selected?._id === order._id ? 'border-blue-400 shadow-md' : 'border-gray-100'
            } ${order.status === 'accepted' ? 'border-yellow-300 animate-pulse' : ''}`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-bold text-gray-800">{order.orderNumber}</span>
              <StatusBadge status={order.status} />
            </div>
            <div className="text-sm text-gray-600 mb-1">👤 {order.client?.name}</div>
            <div className="text-xs text-gray-400 truncate mb-2">📍 {order.address}</div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-400">{timeAgo(order.createdAt)}</span>
              <span className="font-bold text-orange-600">{formatPrice(order.totalPrice)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* التفاصيل */}
      <div className="lg:col-span-3">
        {!selected ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex items-center justify-center h-64 text-gray-400">
            <div className="text-center"><div className="text-4xl mb-2">📋</div><div>اختر توصيلة</div></div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-800">{selected.orderNumber}</h2>
                <p className="text-sm text-gray-400">{formatDate(selected.createdAt)}</p>
              </div>
              <StatusBadge status={selected.status} size="lg" />
            </div>

            <OrderTimeline order={selected} />

            {/* بيانات العميل */}
            <div className="bg-blue-50 rounded-xl p-4 space-y-1.5">
              <div className="font-semibold text-blue-800 mb-1">👤 العميل</div>
              <div className="text-sm font-medium">{selected.client?.name}</div>
              {selected.client?.phone && (
                <a href={`tel:${selected.client.phone}`} className="text-blue-600 text-sm font-semibold">
                  📞 {selected.client.phone}
                </a>
              )}
            </div>

            {/* الموقع */}
            <div className="border border-blue-200 rounded-xl overflow-hidden">
              <div className="bg-blue-50 px-4 py-2 flex items-center justify-between">
                <span className="font-semibold text-blue-800 text-sm">📍 العنوان</span>
                {selected.location && (
                  <button
                    onClick={() => window.open(`https://maps.google.com/?q=${selected.location.lat},${selected.location.lng}`, '_blank')}
                    className="text-xs bg-blue-600 text-white px-3 py-1 rounded-lg"
                  >🗺️ Google Maps</button>
                )}
              </div>
              <div className="p-3 text-sm text-gray-700">{selected.address}</div>
            </div>

            {/* الوجبات */}
            <div>
              {selected.items?.map((item, i) => (
                <div key={i} className="flex items-center gap-3 bg-gray-50 rounded-xl p-2.5 mb-2">
                  {item.image && <img src={item.image} alt="" className="w-9 h-9 rounded-lg object-cover" />}
                  <div className="flex-1 text-sm">
                    <div className="font-medium">{item.name} × {item.quantity}</div>
                  </div>
                  <div className="text-orange-600 font-bold text-sm">{formatPrice(item.price * item.quantity)}</div>
                </div>
              ))}
              <div className="flex justify-between font-bold text-base pt-2 border-t">
                <span>الإجمالي</span><span className="text-orange-600">{formatPrice(selected.totalPrice)}</span>
              </div>
            </div>

            {/* أزرار الطيار */}
            <div className="space-y-2 pt-1">
              {/* طلب معيّن ولم يُستلم بعد */}
              {selected.status === 'accepted' && (
                <>
                  <button onClick={() => doAction(driverAPI.pick, '📦 تم الاستلام من المطعم', 'success')}
                    disabled={actionLoading}
                    className="w-full bg-purple-500 text-white rounded-xl py-3.5 font-bold hover:bg-purple-600 disabled:opacity-60"
                  >📦 استلمت الطلب من المطعم</button>
                  <button onClick={doReject} disabled={actionLoading}
                    className="w-full bg-red-100 text-red-600 rounded-xl py-2.5 font-medium hover:bg-red-200 disabled:opacity-60 text-sm"
                  >🚫 لا أستطيع التوصيل — رفض وتحويل لطيار آخر</button>
                </>
              )}
              {selected.status === 'picked' && (
                <button onClick={() => doAction(driverAPI.startDelivering, '🛵 في الطريق!', 'default')}
                  disabled={actionLoading}
                  className="w-full bg-indigo-500 text-white rounded-xl py-3.5 font-bold hover:bg-indigo-600 disabled:opacity-60"
                >🛵 خرجت — في الطريق للعميل</button>
              )}
              {selected.status === 'delivering' && (
                <button onClick={() => doAction(driverAPI.deliver, '🎉 تم التوصيل بنجاح!', 'success')}
                  disabled={actionLoading}
                  className="w-full bg-green-500 text-white rounded-xl py-3.5 font-bold text-lg hover:bg-green-600 disabled:opacity-60"
                >🎉 سلّمت الطلب للعميل</button>
              )}
              {selected.status === 'delivered' && (
                <div className="text-center bg-green-50 border border-green-200 rounded-xl py-4 font-bold text-green-700 text-lg">
                  🎉 تم التوصيل بنجاح!
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ── الصفحة الرئيسية ───────────────────────────────────────────────────────────
const DriverDashboard = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState('orders');

  useEffect(() => {
    const h = () => unlockAudio();
    document.addEventListener('click', h, { once: true });
    return () => document.removeEventListener('click', h);
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">🛵 لوحة الطيار</h1>
          <p className="text-gray-500 text-sm">مرحباً، {user?.name}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-gray-100 pb-0">
        {[
          { key: 'orders', label: '📦 التوصيلات' },
          { key: 'stats',  label: '📊 إحصائياتي' },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-5 py-2.5 text-sm font-semibold border-b-2 transition-all ${
              tab === t.key
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >{t.label}</button>
        ))}
      </div>

      {tab === 'orders' ? <DeliveriesTab user={user} /> : <StatsTab />}
    </div>
  );
};

export default DriverDashboard;
