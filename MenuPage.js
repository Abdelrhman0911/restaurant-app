import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { productsAPI } from '../../services/api';
import { formatPrice } from '../../utils/helpers';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';
import { useSocket } from '../../hooks/useSocket';

const MenuPage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem('cart') || '{}'); } catch { return {}; }
  });
  const [selectedCategory, setSelectedCategory] = useState('الكل');
  const [search, setSearch] = useState('');

  // Listen for real-time product updates
  useSocket({
    productUpdated: ({ action, product, productId }) => {
      if (action === 'created') setProducts(prev => [product, ...prev]);
      if (action === 'updated') setProducts(prev => prev.map(p => p._id === product._id ? product : p));
      if (action === 'deleted') setProducts(prev => prev.filter(p => p._id !== productId));
    }
  });

  useEffect(() => {
    loadProducts();
  }, []);

  // Persist cart to localStorage
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  const loadProducts = async () => {
    try {
      const { data } = await productsAPI.getAll();
      setProducts(data.products);
    } catch {
      toast.error('خطأ في تحميل القائمة');
    } finally {
      setLoading(false);
    }
  };

  const categories = ['الكل', ...new Set(products.map(p => p.category).filter(Boolean))];

  const filtered = products.filter(p => {
    const matchCat = selectedCategory === 'الكل' || p.category === selectedCategory;
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch && p.available;
  });

  const cartCount = Object.values(cart).reduce((s, q) => s + q, 0);

  const addToCart = (product) => {
    setCart(prev => ({ ...prev, [product._id]: (prev[product._id] || 0) + 1 }));
    toast.success(`✅ أُضيف: ${product.name}`, { duration: 1500 });
  };

  const removeFromCart = (productId) => {
    setCart(prev => {
      const next = { ...prev };
      if (next[productId] > 1) next[productId]--;
      else delete next[productId];
      return next;
    });
  };

  if (loading) return <LoadingSpinner text="جاري تحميل القائمة..." />;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">🍽️ قائمة الطعام</h1>
          <p className="text-gray-500 text-sm">{filtered.length} وجبة متاحة</p>
        </div>
        {cartCount > 0 && (
          <Link to="/cart"
            className="bg-orange-500 text-white px-4 py-2.5 rounded-xl font-bold hover:bg-orange-600 transition-all flex items-center gap-2 shadow-lg shadow-orange-200 animate-bounce"
          >
            🛒 السلة
            <span className="bg-white text-orange-500 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">
              {cartCount}
            </span>
          </Link>
        )}
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="ابحث عن وجبة..."
          className="w-full pr-10 pl-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-300 bg-white"
        />
      </div>

      {/* Categories */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
              selectedCategory === cat
                ? 'bg-orange-500 text-white shadow-md shadow-orange-200'
                : 'bg-white text-gray-600 border border-gray-200 hover:border-orange-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Products Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <div className="text-5xl mb-4">🍽️</div>
          <div>لا توجد وجبات في هذا التصنيف</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(product => {
            const qty = cart[product._id] || 0;
            return (
              <div key={product._id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group overflow-hidden"
              >
                {/* Image */}
                <div className="relative h-44 overflow-hidden">
                  {product.image ? (
                    <img src={product.image} alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full bg-orange-50 flex items-center justify-center text-5xl">🍔</div>
                  )}
                  {product.category && (
                    <span className="absolute top-2 right-2 bg-white/90 text-gray-700 text-xs px-2 py-0.5 rounded-full font-medium">
                      {product.category}
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="p-4">
                  <h3 className="font-bold text-gray-800 mb-1">{product.name}</h3>
                  {product.description && (
                    <p className="text-gray-400 text-xs mb-3 line-clamp-2">{product.description}</p>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-orange-600 font-bold text-lg">{formatPrice(product.price)}</span>
                    {qty === 0 ? (
                      <button
                        onClick={() => addToCart(product)}
                        className="bg-orange-500 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors"
                      >
                        + أضف
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 bg-orange-50 rounded-lg p-1">
                        <button onClick={() => removeFromCart(product._id)}
                          className="w-7 h-7 bg-white rounded-md flex items-center justify-center font-bold text-orange-600 hover:bg-orange-100 shadow-sm"
                        >−</button>
                        <span className="w-6 text-center font-bold text-orange-700">{qty}</span>
                        <button onClick={() => addToCart(product)}
                          className="w-7 h-7 bg-orange-500 rounded-md flex items-center justify-center font-bold text-white hover:bg-orange-600"
                        >+</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating cart button */}
      {cartCount > 0 && (
        <Link to="/cart"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gradient-to-r from-orange-500 to-red-500 text-white px-8 py-3.5 rounded-2xl font-bold shadow-2xl shadow-orange-300 flex items-center gap-3 hover:scale-105 transition-transform z-40"
        >
          <span>🛒</span>
          <span>عرض السلة ({cartCount} عناصر)</span>
          <span className="bg-white/20 rounded-lg px-2 py-0.5 text-sm">
            {formatPrice(Object.entries(cart).reduce((s, [id, qty]) => {
              const p = products.find(pr => pr._id === id);
              return s + (p?.price || 0) * qty;
            }, 0))}
          </span>
        </Link>
      )}
    </div>
  );
};

export default MenuPage;
