import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { productsAPI, ordersAPI, settingsAPI } from '../../services/api';
import { formatPrice } from '../../utils/helpers';
import MapPicker from '../../components/common/MapPicker';
import toast from 'react-hot-toast';

const CartPage = () => {
  const navigate = useNavigate();
  const [cartRaw, setCartRaw] = useState(() => {
    try { return JSON.parse(localStorage.getItem('cart') || '{}'); } catch { return {}; }
  });
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ address: '', notes: '' });
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [deliveryFee, setDeliveryFee] = useState(0);

  useEffect(() => {
    if (Object.keys(cartRaw).length > 0) loadProducts();
    loadDeliveryFee();
  }, []); // eslint-disable-line

  const loadDeliveryFee = async () => {
    try {
      const { data } = await settingsAPI.getPublic();
      setDeliveryFee(data.settings.delivery_fee || 0);
    } catch { setDeliveryFee(0); }
  };

  const loadProducts = async () => {
    const { data } = await productsAPI.getAll();
    setProducts(data.products);
  };

  const cartItems = products
    .filter(p => cartRaw[p._id])
    .map(p => ({ ...p, quantity: cartRaw[p._id] }));

  const subtotal = cartItems.reduce((s, item) => s + item.price * item.quantity, 0);
  const total = subtotal + deliveryFee;

  const updateQty = (id, delta) => {
    setCartRaw(prev => {
      const next = { ...prev };
      next[id] = Math.max(0, (next[id] || 0) + delta);
      if (next[id] === 0) delete next[id];
      localStorage.setItem('cart', JSON.stringify(next));
      return next;
    });
  };

  const placeOrder = async () => {
    if (!form.address.trim()) { toast.error('الرجاء إدخال العنوان'); return; }
    if (!location) { toast.error('الرجاء تحديد موقعك على الخريطة'); return; }
    if (!cartItems.length) { toast.error('السلة فارغة'); return; }

    setLoading(true);
    try {
      const { data } = await ordersAPI.create({
        items: cartItems.map(i => ({ productId: i._id, quantity: i.quantity })),
        address: form.address,
        location,
        notes: form.notes,
      });
      localStorage.removeItem('cart');
      toast.success('✅ تم إرسال طلبك!');
      navigate(`/orders/${data.order._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطأ في الطلب');
    } finally { setLoading(false); }
  };

  if (!Object.keys(cartRaw).length) return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center">
      <div className="text-6xl mb-4">🛒</div>
      <h2 className="text-xl font-bold text-gray-700 mb-2">السلة فارغة</h2>
      <button onClick={() => navigate('/menu')} className="bg-orange-500 text-white px-8 py-3 rounded-xl font-bold hover:bg-orange-600">🍽️ تصفح القائمة</button>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">🛒 سلة الطلب</h1>
      <div className="grid lg:grid-cols-5 gap-6">
        {/* Items */}
        <div className="lg:col-span-3 space-y-3">
          {cartItems.map(item => (
            <div key={item._id} className="bg-white rounded-xl border border-gray-100 p-4 flex gap-4 items-center shadow-sm">
              {item.image
                ? <img src={item.image} alt={item.name} className="w-20 h-20 object-cover rounded-xl flex-shrink-0" />
                : <div className="w-20 h-20 bg-orange-50 rounded-xl flex items-center justify-center text-3xl flex-shrink-0">🍔</div>
              }
              <div className="flex-1">
                <h3 className="font-bold text-gray-800">{item.name}</h3>
                <p className="text-orange-600 font-semibold">{formatPrice(item.price)}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => updateQty(item._id, -1)} className="w-8 h-8 bg-gray-100 rounded-lg font-bold text-gray-700 hover:bg-red-100 hover:text-red-600 flex items-center justify-center">−</button>
                <span className="w-8 text-center font-bold">{item.quantity}</span>
                <button onClick={() => updateQty(item._id, 1)} className="w-8 h-8 bg-orange-500 rounded-lg font-bold text-white hover:bg-orange-600 flex items-center justify-center">+</button>
              </div>
              <div className="font-bold text-gray-800 min-w-[70px] text-right">{formatPrice(item.price * item.quantity)}</div>
            </div>
          ))}
        </div>

        {/* Checkout */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm mb-4">
            <h2 className="font-bold text-gray-800 mb-4">📋 ملخص الطلب</h2>
            {cartItems.map(item => (
              <div key={item._id} className="flex justify-between text-sm py-1">
                <span className="text-gray-600">{item.name} × {item.quantity}</span>
                <span className="font-medium">{formatPrice(item.price * item.quantity)}</span>
              </div>
            ))}
            <div className="border-t pt-2 mt-2 space-y-1">
              <div className="flex justify-between text-sm text-gray-500">
                <span>المجموع الجزئي</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-500">
                <span>🛵 رسوم التوصيل</span>
                <span className={deliveryFee === 0 ? 'text-green-600 font-medium' : ''}>
                  {deliveryFee === 0 ? 'مجاناً 🎁' : formatPrice(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-lg pt-1 border-t">
                <span>الإجمالي</span>
                <span className="text-orange-600">{formatPrice(total)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
            <h2 className="font-bold text-gray-800 mb-4">📍 بيانات التوصيل</h2>
            <textarea value={form.address} onChange={e => setForm({...form, address: e.target.value})}
              placeholder="مثال: شارع النيل، المعادي، الدور الثالث شقة 12..." rows={3}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 resize-none mb-3"
            />
            <div className="mb-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">تحديد الموقع *</label>
              <MapPicker onLocationSelect={setLocation} initialLocation={location} />
            </div>
            <input value={form.notes} onChange={e => setForm({...form, notes: e.target.value})}
              placeholder="ملاحظات (اختياري)..."
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 mb-4"
            />
            <button onClick={placeOrder} disabled={loading || !form.address || !location}
              className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white py-3.5 rounded-xl font-bold hover:from-orange-600 hover:to-red-600 disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-orange-200"
            >{loading ? '⏳ جاري الإرسال...' : `🚀 تأكيد الطلب • ${formatPrice(total)}`}</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
