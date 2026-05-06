import React, { useState, useEffect } from 'react';
import { productsAPI } from '../../services/api';
import { formatPrice } from '../../utils/helpers';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const AdminProductStatsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('daily');

  useEffect(() => {
    productsAPI.getStats()
      .then(r => setData(r.data))
      .catch(() => toast.error('خطأ في جلب الإحصائيات'))
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line

  if (loading) return <LoadingSpinner text="جاري تحميل إحصائيات المنتجات..." />;
  if (!data) return null;

  const periods = {
    daily:   { label: 'اليوم',    items: data.daily   || [] },
    weekly:  { label: 'الأسبوع', items: data.weekly  || [] },
    monthly: { label: 'الشهر',   items: data.monthly || [] },
    yearly:  { label: 'السنة',   items: data.yearly  || [] },
  };
  const current = periods[period];

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-2">📊 إحصائيات المنتجات</h1>
      <p className="text-gray-500 text-sm mb-6">أكثر المنتجات مبيعاً في كل فترة</p>

      {/* Period selector */}
      <div className="flex gap-2 mb-6">
        {Object.entries(periods).map(([key, val]) => (
          <button key={key} onClick={() => setPeriod(key)}
            className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${
              period === key ? 'bg-orange-500 text-white shadow-md' : 'bg-white text-gray-600 border border-gray-200'
            }`}
          >{val.label}</button>
        ))}
      </div>

      {current.items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm text-center py-20 text-gray-400">
          <div className="text-5xl mb-3">📭</div>
          <div>لا توجد مبيعات في {current.label}</div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gray-50">
            <div className="grid grid-cols-3 text-xs font-semibold text-gray-500 uppercase">
              <span>المنتج</span>
              <span className="text-center">الكمية المباعة</span>
              <span className="text-right">الإيراد</span>
            </div>
          </div>
          <div className="divide-y divide-gray-50">
            {current.items.map((item, idx) => (
              <div key={item._id || idx} className="flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${
                  idx === 0 ? 'bg-yellow-100 text-yellow-700' :
                  idx === 1 ? 'bg-gray-100 text-gray-600' :
                  idx === 2 ? 'bg-orange-100 text-orange-600' : 'bg-blue-50 text-blue-500'
                }`}>{idx + 1}</div>
                <div className="flex-1">
                  <div className="font-semibold text-gray-800">{item.name}</div>
                </div>
                <div className="text-center min-w-[80px]">
                  <div className="font-bold text-blue-600">{item.totalQty}</div>
                  <div className="text-xs text-gray-400">وجبة</div>
                </div>
                <div className="text-right min-w-[90px]">
                  <div className="font-bold text-orange-600">{formatPrice(item.totalRev)}</div>
                </div>
              </div>
            ))}
          </div>
          {/* Summary */}
          <div className="p-4 bg-orange-50 border-t border-orange-100 flex justify-between items-center">
            <span className="font-semibold text-gray-700">إجمالي {current.label}</span>
            <span className="font-bold text-orange-600 text-lg">
              {formatPrice(current.items.reduce((s, i) => s + (i.totalRev || 0), 0))}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProductStatsPage;
