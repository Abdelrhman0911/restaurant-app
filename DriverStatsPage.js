import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { usersAPI, ordersAPI } from '../../services/api';
import { formatDate, formatPrice, timeAgo } from '../../utils/helpers';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const DriverStatsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('daily');

  useEffect(() => { loadStats(); }, [id]); // eslint-disable-line

  const loadStats = async () => {
    try {
      const { data: res } = await usersAPI.getStats(id);
      setData(res);
    } catch {
      toast.error('خطأ في جلب البيانات');
      navigate('/admin/users');
    } finally { setLoading(false); }
  };

  if (loading) return <LoadingSpinner />;
  if (!data) return null;

  const { user, stats } = data;
  const periodData = {
    daily:   { label: 'اليوم',    ...stats.daily },
    weekly:  { label: 'الأسبوع', ...stats.weekly },
    monthly: { label: 'الشهر',   ...stats.monthly },
    yearly:  { label: 'السنة',   ...stats.yearly },
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* Back */}
      <button onClick={() => navigate('/admin/users')}
        className="flex items-center gap-2 text-gray-500 hover:text-gray-800 mb-6 text-sm"
      >← عودة للمستخدمين</button>

      {/* Profile */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-6 flex items-center gap-5">
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-2xl ${user.role === 'driver' ? 'bg-blue-100 text-blue-600' : 'bg-green-100 text-green-600'}`}>
          {user.name?.charAt(0)}
        </div>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-800">{user.name}</h1>
          <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
            <span>{user.email}</span>
            {user.phone && <span>📞 {user.phone}</span>}
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${user.role === 'driver' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
              {user.role === 'driver' ? '🛵 طيار' : '👤 عميل'}
            </span>
          </div>
        </div>
        <div className={`px-3 py-1.5 rounded-xl text-sm font-medium ${user.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {user.isActive ? '✅ نشط' : '⛔ معطّل'}
        </div>
      </div>

      {/* Period selector */}
      <div className="flex gap-2 mb-6">
        {Object.entries(periodData).map(([key, val]) => (
          <button key={key} onClick={() => setPeriod(key)}
            className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${period === key ? 'bg-orange-500 text-white shadow-md' : 'bg-white text-gray-600 border border-gray-200 hover:border-orange-300'}`}
          >{val.label}</button>
        ))}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 text-center">
          <div className="text-3xl font-bold text-orange-600">{periodData[period].count || 0}</div>
          <div className="text-sm text-gray-500 mt-1">طلب في {periodData[period].label}</div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 text-center">
          <div className="text-3xl font-bold text-green-600">{formatPrice(periodData[period].revenue || 0)}</div>
          <div className="text-sm text-gray-500 mt-1">إيراد {periodData[period].label}</div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 text-center">
          <div className="text-3xl font-bold text-blue-600">{stats.todayOrders?.length || 0}</div>
          <div className="text-sm text-gray-500 mt-1">طلبات اليوم</div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 text-center">
          <div className="text-3xl font-bold text-purple-600">{formatPrice(stats.yearly?.revenue || 0)}</div>
          <div className="text-sm text-gray-500 mt-1">إجمالي السنة</div>
        </div>
      </div>

      {/* All periods summary */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-6">
        <h2 className="font-bold text-gray-800 mb-4">📊 ملخص الإيرادات</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-500 text-right">
                <th className="pb-3 font-medium">الفترة</th>
                <th className="pb-3 font-medium">عدد الطلبات</th>
                <th className="pb-3 font-medium">الإيراد</th>
                <th className="pb-3 font-medium">متوسط الطلب</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {[
                { label: 'اليوم',    ...stats.daily },
                { label: 'الأسبوع', ...stats.weekly },
                { label: 'الشهر',   ...stats.monthly },
                { label: 'السنة',   ...stats.yearly },
              ].map(row => (
                <tr key={row.label} className="hover:bg-gray-50">
                  <td className="py-3 font-medium text-gray-800">{row.label}</td>
                  <td className="py-3 text-gray-600">{row.count || 0} طلب</td>
                  <td className="py-3 font-bold text-orange-600">{formatPrice(row.revenue || 0)}</td>
                  <td className="py-3 text-gray-500">{row.count ? formatPrice((row.revenue || 0) / row.count) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Today's orders */}
      {stats.todayOrders?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-6">
          <h2 className="font-bold text-gray-800 mb-4">📋 طلبات اليوم ({stats.todayOrders.length})</h2>
          <div className="space-y-3">
            {stats.todayOrders.map(order => (
              <div key={order._id} className="flex items-center gap-4 bg-gray-50 rounded-xl p-3">
                <div className="flex-1">
                  <div className="font-semibold text-gray-800">{order.orderNumber}</div>
                  <div className="text-xs text-gray-400">{formatDate(order.createdAt)}</div>
                  <div className="text-xs text-gray-500 mt-0.5 truncate max-w-[200px]">{order.address}</div>
                </div>
                <StatusBadge status={order.status} />
                <div className="font-bold text-orange-600">{formatPrice(order.totalPrice)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent orders history */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h2 className="font-bold text-gray-800 mb-4">🕐 آخر 50 طلب</h2>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {stats.recentOrders?.length === 0
            ? <div className="text-center py-8 text-gray-400">لا توجد طلبات</div>
            : stats.recentOrders?.map(order => (
              <div key={order._id} className="flex items-center gap-3 border border-gray-100 rounded-xl p-3 hover:bg-gray-50 transition-colors">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-800">{order.orderNumber}</span>
                    <StatusBadge status={order.status} />
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">{formatDate(order.createdAt)} • {timeAgo(order.createdAt)}</div>
                </div>
                <div className="font-bold text-orange-600">{formatPrice(order.totalPrice)}</div>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  );
};

export default DriverStatsPage;
