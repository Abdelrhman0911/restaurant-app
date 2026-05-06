import React, { useState, useEffect } from 'react';
import { productsAPI } from '../../services/api';
import { formatPrice } from '../../utils/helpers';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const EMPTY_FORM = { name: '', description: '', price: '', category: '', image: '', available: true };

const AdminProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => { loadProducts(); }, []);

  const loadProducts = async () => {
    try {
      const { data } = await productsAPI.getAll();
      setProducts(data.products);
    } catch { toast.error('خطأ في تحميل المنتجات'); }
    finally { setLoading(false); }
  };

  const openCreate = () => { setForm(EMPTY_FORM); setEditProduct(null); setShowModal(true); };
  const openEdit = (p) => { setForm({ name: p.name, description: p.description, price: p.price, category: p.category, image: p.image, available: p.available }); setEditProduct(p); setShowModal(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name || !form.price) { toast.error('الاسم والسعر مطلوبان'); return; }
    setSaving(true);
    try {
      if (editProduct) {
        const { data } = await productsAPI.update(editProduct._id, form);
        setProducts(prev => prev.map(p => p._id === editProduct._id ? data.product : p));
        toast.success('✅ تم تحديث المنتج');
      } else {
        const { data } = await productsAPI.create(form);
        setProducts(prev => [data.product, ...prev]);
        toast.success('✅ تم إضافة المنتج');
      }
      setShowModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطأ في الحفظ');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    try {
      await productsAPI.delete(id);
      setProducts(prev => prev.filter(p => p._id !== id));
      setDeleteConfirm(null);
      toast.success('🗑️ تم حذف المنتج');
    } catch { toast.error('خطأ في الحذف'); }
  };

  const toggleAvailable = async (p) => {
    try {
      const { data } = await productsAPI.update(p._id, { available: !p.available });
      setProducts(prev => prev.map(pr => pr._id === p._id ? data.product : pr));
      toast.success(data.product.available ? '✅ المنتج متاح الآن' : '⛔ تم إخفاء المنتج');
    } catch { toast.error('خطأ في التحديث'); }
  };

  if (loading) return <LoadingSpinner text="جاري تحميل المنتجات..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">🍔 إدارة المنتجات</h1>
        <button onClick={openCreate}
          className="bg-orange-500 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-orange-600 transition-colors shadow-md shadow-orange-200 flex items-center gap-2"
        >
          + إضافة منتج
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {products.map(product => (
          <div key={product._id} className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-all ${product.available ? 'border-gray-100' : 'border-red-100 opacity-60'}`}>
            <div className="relative h-40 overflow-hidden">
              {product.image ? (
                <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-orange-50 flex items-center justify-center text-4xl">🍔</div>
              )}
              <div className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-xs font-bold ${product.available ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {product.available ? '✅ متاح' : '⛔ مخفي'}
              </div>
            </div>
            <div className="p-4">
              <div className="font-bold text-gray-800 mb-0.5">{product.name}</div>
              {product.category && <div className="text-xs text-gray-400 mb-1">{product.category}</div>}
              <div className="text-orange-600 font-bold text-lg mb-3">{formatPrice(product.price)}</div>
              <div className="flex gap-2">
                <button onClick={() => openEdit(product)}
                  className="flex-1 bg-blue-50 text-blue-600 rounded-lg py-1.5 text-sm font-medium hover:bg-blue-100 transition-colors"
                >✏️ تعديل</button>
                <button onClick={() => toggleAvailable(product)}
                  className="flex-1 bg-gray-50 text-gray-600 rounded-lg py-1.5 text-sm font-medium hover:bg-gray-100 transition-colors"
                >{product.available ? '⛔ إخفاء' : '✅ إظهار'}</button>
                <button onClick={() => setDeleteConfirm(product._id)}
                  className="bg-red-50 text-red-500 rounded-lg px-2.5 py-1.5 text-sm hover:bg-red-100 transition-colors"
                >🗑️</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Add/Edit Product */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-xl text-gray-800 mb-5">
              {editProduct ? '✏️ تعديل المنتج' : '➕ إضافة منتج جديد'}
            </h3>
            <form onSubmit={handleSave} className="space-y-4">
              {[
                { key: 'name', label: 'اسم المنتج *', type: 'text', placeholder: 'مثال: برجر كلاسيك' },
                { key: 'description', label: 'الوصف', type: 'text', placeholder: 'وصف قصير للوجبة' },
                { key: 'price', label: 'السعر (ج.م) *', type: 'number', placeholder: '65' },
                { key: 'category', label: 'التصنيف', type: 'text', placeholder: 'مثال: برجر، بيتزا، مشروبات' },
                { key: 'image', label: 'رابط الصورة', type: 'url', placeholder: 'https://...' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{f.label}</label>
                  <input
                    type={f.type}
                    value={form[f.key]}
                    onChange={e => setForm({...form, [f.key]: e.target.value})}
                    placeholder={f.placeholder}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                  />
                </div>
              ))}

              {form.image && (
                <div className="rounded-xl overflow-hidden h-32 border border-gray-100">
                  <img src={form.image} alt="preview" className="w-full h-full object-cover" onError={e => e.target.style.display='none'} />
                </div>
              )}

              <label className="flex items-center gap-3 cursor-pointer">
                <div className={`w-12 h-6 rounded-full transition-colors ${form.available ? 'bg-green-500' : 'bg-gray-300'}`}
                  onClick={() => setForm({...form, available: !form.available})}
                >
                  <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform mt-0.5 ${form.available ? 'translate-x-6' : 'translate-x-0.5'}`} />
                </div>
                <span className="text-sm font-medium text-gray-700">متاح للطلب</span>
              </label>

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving}
                  className="flex-1 bg-orange-500 text-white rounded-xl py-3 font-bold hover:bg-orange-600 transition-colors disabled:opacity-60"
                >{saving ? '⏳ جاري الحفظ...' : '💾 حفظ'}</button>
                <button type="button" onClick={() => setShowModal(false)}
                  className="flex-1 bg-gray-100 text-gray-700 rounded-xl py-3 font-bold hover:bg-gray-200 transition-colors"
                >إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl text-center">
            <div className="text-4xl mb-3">🗑️</div>
            <h3 className="font-bold text-lg text-gray-800 mb-2">تأكيد الحذف</h3>
            <p className="text-gray-500 text-sm mb-5">هل أنت متأكد من حذف هذا المنتج؟ لا يمكن التراجع.</p>
            <div className="flex gap-3">
              <button onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 bg-red-500 text-white rounded-xl py-2.5 font-bold hover:bg-red-600"
              >نعم، احذف</button>
              <button onClick={() => setDeleteConfirm(null)}
                className="flex-1 bg-gray-100 text-gray-700 rounded-xl py-2.5 font-bold hover:bg-gray-200"
              >إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProductsPage;
