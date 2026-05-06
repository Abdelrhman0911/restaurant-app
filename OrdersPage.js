import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ordersAPI } from '../../services/api';
import { formatDate, formatPrice, timeAgo } from '../../utils/helpers';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useSocket } from '../../hooks/useSocket';
import toast from 'react-hot-toast';
import { playNotification } from '../../utils/sound';

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Real-time order updates
  useSocket({
    orderUpdated: ({ order }) => {
      setOrders(prev => prev.map(o => o._id === order._id ? { ...o, ...order } : o));
      const statusMsg = { accepted: '✅ تم قبول طلبك!', rejected: '❌ تم رفض طلبك', delivering: '🛵 الطيار في الطريق!', delivered: '🎉 وصل طلبك!' };
    if (statusMsg[order.status]) playNotification(order.status === 'delivered' ? 'success' : 'default');
      if (statusMsg[order.status]) toast.success(statusMsg[order.status], { duration: 4000 });
    }
  });

  useEffect(() => { loadOrders(); }, []);

  const loadOrders = async () => {
    try {
      const { data } = await ordersAPI.getMyOrders();
      setOrders(data.orders);
    } catch { toast.error('خطأ في تحميل الطلبات'); }
    finally { setLoading(false); }
  };

  if (loading) return <LoadingSpinner text="جاري تحميل طلباتك..." />;

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">📦 طلباتي</h1>

      {orders.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">📭</div>
          <h2 className="text-xl font-bold text-gray-600 mb-2">لا توجد طلبات</h2>
          <p className="text-gray-400 mb-6">ابدأ بطلب وجبتك المفضلة!</p>
          <Link to="/menu" className="bg-orange-500 text-white px-8 py-3 rounded-xl font-bold hover:bg-orange-600 transition-colors">
            🍽️ تصفح القائمة
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <Link key={order._id} to={`/orders/${order._id}`}
              className="block bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all p-5 group"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="font-bold text-gray-800 group-hover:text-orange-600 transition-colors">
                    {order.orderNumber}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">{formatDate(order.createdAt)}</div>
                </div>
                <StatusBadge status={order.status} />
              </div>

              <div className="text-sm text-gray-500 mb-3 line-clamp-1">
                {order.items?.map(i => `${i.name} × ${i.quantity}`).join(' | ')}
              </div>

              <div className="flex items-center justify-between">
                <span className="font-bold text-orange-600 text-lg">{formatPrice(order.totalPrice)}</span>
                <span className="text-xs text-gray-400">{timeAgo(order.createdAt)}</span>
              </div>

              {order.driver && (
                <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2 text-sm text-gray-600">
                  <span>🛵</span>
                  <span>الطيار: {order.driver.name}</span>
                  {order.driver.phone && <span className="text-blue-500">• {order.driver.phone}</span>}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrdersPage;
