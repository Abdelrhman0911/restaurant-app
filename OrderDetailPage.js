import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ordersAPI } from '../../services/api';
import { formatDate, formatPrice } from '../../utils/helpers';
import StatusBadge from '../../components/common/StatusBadge';
import OrderTimeline from '../../components/common/OrderTimeline';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useSocket } from '../../hooks/useSocket';
import { playNotification } from '../../utils/sound';
import toast from 'react-hot-toast';

const STATUS_MESSAGES = {
  accepted:   { text: '✅ تم قبول طلبك! جاري التحضير', sound: 'default' },
  preparing:  { text: '👨‍🍳 جاري تحضير طلبك في المطبخ', sound: 'default' },
  picked:     { text: '📦 الطيار استلم طلبك من المطعم', sound: 'default' },
  delivering: { text: '🛵 الطيار في الطريق إليك الآن!', sound: 'default' },
  delivered:  { text: '🎉 وصل طلبك! استمتع بوجبتك 😋', sound: 'success' },
  rejected:   { text: '❌ تم رفض طلبك', sound: 'alert' },
};

const OrderDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  // Unlock audio on first interaction
  useEffect(() => {
    const h = () => { try { new (window.AudioContext || window.webkitAudioContext)(); } catch {} };
    document.addEventListener('click', h, { once: true });
    return () => document.removeEventListener('click', h);
  }, []);

  useSocket({
    orderUpdated: ({ order: updated }) => {
      if (updated._id !== id) return;
      setOrder(prev => ({ ...prev, ...updated }));
      const info = STATUS_MESSAGES[updated.status];
      if (info) {
        playNotification(info.sound);
        toast.success(info.text, {
          duration: 6000,
          style: { fontWeight: '600' }
        });
      }
    }
  });

  useEffect(() => { loadOrder(); }, [id]); // eslint-disable-line

  const loadOrder = async () => {
    try {
      const { data } = await ordersAPI.getOne(id);
      setOrder(data.order);
    } catch {
      toast.error('الطلب غير موجود');
      navigate('/orders');
    } finally { setLoading(false); }
  };

  if (loading) return <LoadingSpinner />;
  if (!order) return null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <button onClick={() => navigate('/orders')}
        className="flex items-center gap-2 text-gray-500 hover:text-gray-800 mb-6 text-sm"
      >← عودة للطلبات</button>

      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-gray-800">{order.orderNumber}</h1>
            <p className="text-sm text-gray-400">{formatDate(order.createdAt)}</p>
          </div>
          <StatusBadge status={order.status} size="lg" />
        </div>

        {/* Live status banner */}
        {STATUS_MESSAGES[order.status] && (
          <div className={`rounded-xl px-4 py-3 text-sm font-medium mb-4 ${
            order.status === 'delivered' ? 'bg-green-50 text-green-700 border border-green-200' :
            order.status === 'rejected'  ? 'bg-red-50 text-red-700 border border-red-200' :
            order.status === 'delivering'? 'bg-blue-50 text-blue-700 border border-blue-200' :
            'bg-orange-50 text-orange-700 border border-orange-200'
          }`}>
            {STATUS_MESSAGES[order.status].text}
            {order.status === 'rejected' && order.rejectionReason && (
              <div className="text-xs mt-1 opacity-80">السبب: {order.rejectionReason}</div>
            )}
          </div>
        )}

        <OrderTimeline order={order} />
      </div>

      {/* Items */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-4">
        <h2 className="font-bold text-gray-800 mb-4">🧾 تفاصيل الطلب</h2>
        <div className="space-y-3">
          {order.items?.map((item, idx) => (
            <div key={idx} className="flex items-center gap-3">
              {item.image && <img src={item.image} alt={item.name} className="w-12 h-12 rounded-xl object-cover" />}
              <div className="flex-1">
                <div className="font-medium text-gray-800">{item.name}</div>
                <div className="text-sm text-gray-400">{formatPrice(item.price)} × {item.quantity}</div>
              </div>
              <div className="font-bold text-orange-600">{formatPrice(item.price * item.quantity)}</div>
            </div>
          ))}
        </div>
        <div className="border-t pt-3 mt-3 space-y-1">
          <div className="flex justify-between text-sm text-gray-500">
            <span>المجموع الجزئي</span>
            <span>{formatPrice(order.subtotal || order.totalPrice)}</span>
          </div>
          {order.deliveryFee > 0 && (
            <div className="flex justify-between text-sm text-gray-500">
              <span>🛵 رسوم التوصيل</span>
              <span>{formatPrice(order.deliveryFee)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-lg pt-1 border-t">
            <span>الإجمالي</span>
            <span className="text-orange-600">{formatPrice(order.totalPrice)}</span>
          </div>
        </div>
      </div>

      {/* Delivery & Driver */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h2 className="font-bold text-gray-800 mb-3">📍 معلومات التوصيل</h2>
        <div className="text-sm text-gray-600 space-y-2">
          <div className="flex gap-2"><span>🏠</span><span>{order.address}</span></div>
          {order.location && (
            <div className="flex gap-2 items-center">
              <span>📡</span>
              <span className="text-blue-500">{order.location.lat?.toFixed(5)}, {order.location.lng?.toFixed(5)}</span>
              <button
                onClick={() => window.open(`https://maps.google.com/?q=${order.location.lat},${order.location.lng}`, '_blank')}
                className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-lg hover:bg-blue-100"
              >🗺️ فتح الخريطة</button>
            </div>
          )}
          {order.notes && <div className="flex gap-2"><span>📝</span><span>{order.notes}</span></div>}
        </div>

        {/* Driver card — shows when assigned */}
        {order.driver && (
          <div className="mt-4 pt-4 border-t">
            <div className="font-medium text-gray-700 mb-2">🛵 طيار التوصيل</div>
            <div className="bg-blue-50 rounded-xl p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center font-bold text-blue-600 text-lg flex-shrink-0">
                {order.driver.name?.charAt(0)}
              </div>
              <div className="flex-1">
                <div className="font-bold text-gray-800 text-lg">{order.driver.name}</div>
                {order.driver.phone && (
                  <a href={`tel:${order.driver.phone}`}
                    className="text-blue-600 font-medium text-sm flex items-center gap-1 mt-0.5"
                  >📞 {order.driver.phone}</a>
                )}
              </div>
              {order.driver.phone && (
                <a href={`tel:${order.driver.phone}`}
                  className="bg-blue-500 text-white rounded-xl px-4 py-2.5 text-sm font-bold hover:bg-blue-600"
                >اتصل</a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderDetailPage;
