import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error('كلمتا المرور غير متطابقتين');
      return;
    }
    setLoading(true);
    try {
      const data = await register({ name: form.name, email: form.email, password: form.password, phone: form.phone });
      toast.success(`مرحباً ${data.user.name}! تم التسجيل بنجاح 🎉`);
      navigate('/menu');
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطأ في التسجيل');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="bg-gradient-to-r from-blue-900 to-blue-700 p-8 text-center text-white">
          <div className="w-16 h-14 mx-auto mb-2 rounded-xl overflow-hidden border-2 border-yellow-400">
            <img src="/logo.jpg" alt="الخديوي" className="w-full h-full object-cover" style={{objectPosition:'50% 35%'}} />
          </div>
          <h1 className="text-2xl font-bold">الخديوي</h1>
          <p className="text-yellow-400 text-sm mt-0.5 font-medium">أصل الدليفري</p>
          <p className="text-blue-200 text-xs mt-1">إنشاء حساب جديد</p>
        </div>
        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { key: 'name', label: 'الاسم الكامل', type: 'text', placeholder: 'محمد أحمد', required: true },
              { key: 'email', label: 'البريد الإلكتروني', type: 'email', placeholder: 'example@email.com', required: true },
              { key: 'phone', label: 'رقم الهاتف', type: 'tel', placeholder: '01000000000', required: false },
              { key: 'password', label: 'كلمة المرور', type: 'password', placeholder: '••••••••', required: true },
              { key: 'confirmPassword', label: 'تأكيد كلمة المرور', type: 'password', placeholder: '••••••••', required: true },
            ].map(field => (
              <div key={field.key}>
                <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
                <input
                  type={field.type}
                  value={form[field.key]}
                  onChange={e => setForm({...form, [field.key]: e.target.value})}
                  placeholder={field.placeholder}
                  required={field.required}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 transition-all"
                />
              </div>
            ))}
            <button type="submit" disabled={loading}
              className="w-full bg-gradient-to-r from-blue-900 to-blue-700 text-white rounded-xl py-3 font-bold hover:from-orange-600 hover:to-red-600 transition-all disabled:opacity-60 shadow-lg shadow-orange-200"
            >
              {loading ? '⏳ جاري التسجيل...' : 'إنشاء الحساب ✨'}
            </button>
          </form>
          <p className="text-center text-sm text-gray-500 mt-6">
            لديك حساب بالفعل؟{' '}
            <Link to="/login" className="text-orange-600 font-semibold hover:text-orange-700">سجل دخولك</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
