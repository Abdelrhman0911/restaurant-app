import React, { useState, useEffect } from 'react';
import { ordersAPI, driverAPI } from '../../services/api';
import { formatDate, formatPrice, timeAgo } from '../../utils/helpers';
import StatusBadge from '../../components/common/StatusBadge';
import OrderTimeline from '../../components/common/OrderTimeline';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PrintReceipt from '../../components/common/PrintReceipt';
import { useSocket } from '../../hooks/useSocket';
import toast from 'react-hot-toast';

// ── ما يملكه الأدمن من صلاحيات التحديث ──────────────────────────────────────
// pending  → قبول أو رفض
// accepted → بدء التحضير (preparing)  ← الأدمن
// preparing→ جاهز للطيار (picked)     ← الأدمن يعلم الطيار إن الطلب جاهز
// picked / delivering / delivered  ← الطيار فقط، الأدمن يشاهد فقط

const AdminOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [selected, setSelected] = useState(null);
  const [selectedDriver, setSelectedDriver] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(null);
  const [printData, setPrintData] = useState(null);

  useSocket({
    newOrder: ({ order }) => {
      setOrders(prev => [order, ...prev]);
      toast.success(`🔔 طلب جديد: ${order.orderNumber}`, { duration: 6000 });
    },
    orderUpdated: ({ order }) => {
      setOrders(prev => prev.map(o => o._id === order._id ? { ...o, ...order } : o));
      if (selected?._id === order._id) setSelected(prev => ({ ...prev, ...order }));
    },
    driverEscalated: ({ order, message }) => {
      setOrders(prev => prev.map(o => o._id === order._id ? { ...o, ...order } : o));
      if (selected?._id === order._id) setSelected(prev => ({ ...prev, ...order }));
      toast(`🔄 ${message}`, { duration: 6000 });
    },
    noDriverAvailable: ({ order }) => {
      toast.error(`⚠️ لا يوجد طيار للطلب ${order.orderNumber}`, { duration: 8000 });
    }
  });

  useEffect(() => {
    loadOrders();
    loadDrivers();
  }, [filterStatus]); // eslint-disable-line

  const loadOrders = async () => {
    try {
      const params = filterStatus ? { status: filterStatus } : {};
      const { data } = await ordersAPI.getAll(params);
      setOrders(data.orders);
    } catch { toast.error('خطأ في تحميل الطلبات'); }
    finally { setLoading(false); }
  };

  const loadDrivers = async () => {
    try {
      const { data } = await driverAPI.getList();
      setDrivers(data.drivers);
    } catch {}
  };

  const doAccept = async (orderId) => {
    setActionLoading(true);
    try {
      const { data } = await ordersAPI.accept(orderId, { driverId: selectedDriver || undefined });
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, ...data.order } : o));
      setSelected(data.order);
      toast.success(data.assignedDriver ? `✅ تم القبول — الطيار: ${data.assignedDriver.name}` : '✅ تم قبول الطلب');
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطأ في القبول');
    } finally { setActionLoading(false); }
  };

  const doReject = async (orderId) => {
    setActionLoading(true);
    try {
      const { data } = await ordersAPI.reject(orderId, { reason: rejectReason });
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, ...data.order } : o));
      setSelected(data.order);
      setShowRejectModal(null);
      setRejectReason('');
      toast.success('❌ تم رفض الطلب');
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطأ');
    } finally { setActionLoading(false); }
  };

  const doStatus = async (orderId, status) => {
    setActionLoading(true);
    try {
      const { data } = await ordersAPI.updateStatus(orderId, status);
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, ...data.order } : o));
      setSelected(prev => ({ ...prev, ...data.order }));
      toast.success(`✅ ${data.message}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطأ');
    } finally { setActionLoading(false); }
  };

  const doPrint = async (orderId) => {
    try {
      const { data } = await ordersAPI.getPrintData(orderId);
      setPrintData(data);
    } catch { toast.error('خطأ في تحضير الطباعة'); }
  };

  const statuses = ['', 'pending', 'accepted', 'preparing', 'picked', 'delivering', 'delivered', 'rejected'];
  const statusLabels = {
    '': 'الكل', pending: 'انتظار', accepted: 'مقبول', preparing: 'تحضير',
    picked: 'مع الطيار', delivering: 'في الطريق', delivered: 'مُنجز', rejected: 'مرفوض'
  };

  // ── وصف دور كل مرحلة ─────────────────────────────────────────────────────
  const stageNote = {
    accepted:   '⏳ انتظر — سيبدأ الطيار بالاستلام قريباً',
    preparing:  '👨‍🍳 الأدمن: اضغط "جاهز" عندما ينتهي التحضير',
    picked:     '🛵 الطيار استلم الطلب — في انتظار بدء التوصيل',
    delivering: '🛵 الطيار في الطريق للعميل',
    delivered:  '🎉 تم التوصيل — أكده الطيار',
  };

  if (loading) return <LoadingSpinner text="جاري تحميل الطلبات..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">📋 إدارة الطلبات</h1>

      {/* Filter */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {statuses.map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
              filterStatus === s ? 'bg-orange-500 text-white shadow-md' : 'bg-white text-gray-600 border border-gray-200 hover:border-orange-300'
            }`}
          >{statusLabels[s]} {s === '' ? `(${orders.length})` : ''}</button>
        ))}
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        {/* List */}
        <div className="lg:col-span-2 space-y-3">
          {orders.length === 0 ? (
            <div className="text-center py-16 text-gray-400"><div className="text-4xl mb-3">📭</div><div>لا توجد طلبات</div></div>
          ) : orders.map(order => (
            <div key={order._id}
              onClick={() => { setSelected(order); setSelectedDriver(''); }}
              className={`bg-white rounded-xl border-2 p-4 cursor-pointer transition-all hover:shadow-md ${
                selected?._id === order._id ? 'border-orange-400 shadow-md' : 'border-gray-100'
              } ${order.status === 'pending' ? 'border-yellow-300' : ''}`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-gray-800">{order.orderNumber}</span>
                <StatusBadge status={order.status} />
              </div>
              <div className="text-sm text-gray-500 mb-1">👤 {order.client?.name}</div>
              <div className="text-xs text-gray-400 mb-2">{timeAgo(order.createdAt)} • {formatDate(order.createdAt)}</div>
              <div className="flex items-center justify-between">
                <div className="text-xs text-gray-400 truncate max-w-[150px]">{order.items?.map(i => i.name).join(', ')}</div>
                <span className="font-bold text-orange-600">{formatPrice(order.totalPrice)}</span>
              </div>
              {order.driver && <div className="mt-1 text-xs text-blue-500">🛵 {order.driver.name}</div>}
            </div>
          ))}
        </div>

        {/* Detail */}
        <div className="lg:col-span-3">
          {!selected ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex items-center justify-center h-64 text-gray-400">
              <div className="text-center"><div className="text-4xl mb-2">👈</div><div>اختر طلباً</div></div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-800">{selected.orderNumber}</h2>
                  <p className="text-sm text-gray-400">{formatDate(selected.createdAt)}</p>
                </div>
                <StatusBadge status={selected.status} size="lg" />
              </div>

              {/* Stage note */}
              {stageNote[selected.status] && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-sm text-amber-800 font-medium">
                  {stageNote[selected.status]}
                </div>
              )}

              {/* Timeline */}
              <OrderTimeline order={selected} />

              {/* Client */}
              <div className="bg-gray-50 rounded-xl p-4 text-sm space-y-1">
                <div className="font-semibold text-gray-700 mb-1">👤 العميل</div>
                <div>الاسم: <strong>{selected.client?.name}</strong></div>
                <div>الهاتف: <span className="text-blue-600">{selected.client?.phone || '—'}</span></div>
                <div>العنوان: {selected.address}</div>
                {selected.location && (
                  <button onClick={() => window.open(`https://maps.google.com/?q=${selected.location.lat},${selected.location.lng}`, '_blank')}
                    className="text-blue-500 underline text-xs">📍 فتح الخريطة</button>
                )}
              </div>

              {/* Driver */}
              {selected.driver && (
                <div className="bg-blue-50 rounded-xl p-3 text-sm">
                  <div className="font-semibold text-blue-800 mb-0.5">🛵 الطيار</div>
                  <span className="font-medium">{selected.driver.name}</span>
                  {selected.driver.phone && <span className="text-blue-600 mr-2"> • {selected.driver.phone}</span>}
                </div>
              )}

              {/* Items */}
              <div>
                <div className="font-semibold text-gray-700 mb-2">🧾 الوجبات</div>
                {selected.items?.map((item, i) => (
                  <div key={i} className="flex justify-between text-sm py-1.5 border-b border-gray-50">
                    <span>{item.name} × {item.quantity}</span>
                    <span className="font-medium text-orange-600">{formatPrice(item.price * item.quantity)}</span>
                  </div>
                ))}
                <div className="mt-2 space-y-1">
                  {selected.deliveryFee > 0 && (
                    <div className="flex justify-between text-sm text-gray-500">
                      <span>رسوم التوصيل</span><span>{formatPrice(selected.deliveryFee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-lg border-t pt-2">
                    <span>الإجمالي</span>
                    <span className="text-orange-600">{formatPrice(selected.totalPrice)}</span>
                  </div>
                </div>
              </div>

              {/* ══ أزرار الأدمن ══════════════════════════════════════════════ */}
              <div className="space-y-2 pt-1 border-t border-gray-100">

                {/* PENDING → قبول أو رفض */}
                {selected.status === 'pending' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">اختر طياراً (أو اتركه للتعيين التلقائي)</label>
                      <select value={selectedDriver} onChange={e => setSelectedDriver(e.target.value)}
                        className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                      >
                        <option value="">🤖 تلقائي — الأقل أوردرات</option>
                        {drivers.map(d => (
                          <option key={d._id} value={d._id}>{d.name} • {d.phone}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => doAccept(selected._id)} disabled={actionLoading}
                        className="flex-1 bg-green-500 text-white rounded-xl py-3 font-bold hover:bg-green-600 disabled:opacity-60"
                      >✅ قبول الطلب</button>
                      <button onClick={() => setShowRejectModal(selected._id)}
                        className="flex-1 bg-red-500 text-white rounded-xl py-3 font-bold hover:bg-red-600"
                      >❌ رفض</button>
                    </div>
                  </>
                )}

                {/* ACCEPTED → بدء التحضير */}
                {selected.status === 'accepted' && (
                  <button onClick={() => doStatus(selected._id, 'preparing')} disabled={actionLoading}
                    className="w-full bg-orange-500 text-white rounded-xl py-3 font-bold hover:bg-orange-600 disabled:opacity-60"
                  >👨‍🍳 بدء التحضير</button>
                )}

                {/* PREPARING → جاهز للطيار */}
                {selected.status === 'preparing' && (
                  <button onClick={() => doStatus(selected._id, 'picked')} disabled={actionLoading}
                    className="w-full bg-purple-500 text-white rounded-xl py-3 font-bold hover:bg-purple-600 disabled:opacity-60"
                  >📦 الطلب جاهز — أبلغ الطيار بالاستلام</button>
                )}

                {/* PICKED / DELIVERING / DELIVERED → الطيار فقط */}
                {['picked', 'delivering', 'delivered'].includes(selected.status) && (
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-center text-sm text-blue-700 font-medium">
                    🛵 هذه المرحلة يتحكم فيها الطيار فقط
                    <div className="text-xs text-blue-500 mt-0.5 font-normal">
                      {selected.status === 'picked' && 'الطيار سيضغط "في الطريق" عند الخروج'}
                      {selected.status === 'delivering' && 'الطيار سيضغط "تم التسليم" عند الوصول'}
                      {selected.status === 'delivered' && 'تم التوصيل بنجاح ✅'}
                    </div>
                  </div>
                )}

                {/* Print — متاح لكل الحالات ما عدا pending/rejected */}
                {!['pending', 'rejected'].includes(selected.status) && (
                  <button onClick={() => doPrint(selected._id)}
                    className="w-full bg-gray-100 text-gray-700 rounded-xl py-2.5 font-bold hover:bg-gray-200 flex items-center justify-center gap-2"
                  >🖨️ طباعة الفاتورة</button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="font-bold text-lg text-gray-800 mb-4">❌ رفض الطلب</h3>
            <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)}
              placeholder="سبب الرفض (اختياري)..." rows={3}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-300 resize-none mb-4"
            />
            <div className="flex gap-3">
              <button onClick={() => doReject(showRejectModal)} disabled={actionLoading}
                className="flex-1 bg-red-500 text-white rounded-xl py-2.5 font-bold hover:bg-red-600 disabled:opacity-60"
              >تأكيد الرفض</button>
              <button onClick={() => { setShowRejectModal(null); setRejectReason(''); }}
                className="flex-1 bg-gray-100 text-gray-700 rounded-xl py-2.5 font-bold"
              >إلغاء</button>
            </div>
          </div>
        </div>
      )}

      {/* Print Modal */}
      {printData && (
        <PrintReceipt
          order={printData.order}
          restaurantName={printData.restaurantName}
          restaurantPhone={printData.restaurantPhone}
          copies={printData.copies || 2}
          onClose={() => setPrintData(null)}
        />
      )}
    </div>
  );
};

export default AdminOrdersPage;
