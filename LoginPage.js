import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { GoogleLogin } from '@react-oauth/google';
import { usersAPI } from '../../services/api';
import toast from 'react-hot-toast';

const LoginPage = () => {
  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [phoneModal, setPhoneModal] = useState(false);
  const [phone, setPhone] = useState('');
  const [phoneLoading, setPhoneLoading] = useState(false);
  const [debugMsg, setDebugMsg] = useState('');

  const redirectByRole = (role) => {
    const routes = { admin: '/admin', driver: '/driver', client: '/menu' };
    navigate(routes[role] || '/menu');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setDebugMsg('⏳ جاري الإرسال...');
    try {
      const data = await login(form.email, form.password);
      setDebugMsg(`✅ نجح — role: ${data.user.role}`);
      toast.success(`مرحباً ${data.user.name}! 👋`);
      setTimeout(() => redirectByRole(data.user.role), 500);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'خطأ غير معروف';
      setDebugMsg(`❌ خطأ: ${msg} (status: ${err.response?.status})`);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async (credentialResponse) => {
    try {
      const payload = JSON.parse(atob(credentialResponse.credential.split('.')[1]));
      const data = await googleLogin({
        googleId: payload.sub,
        email: payload.email,
        name: payload.name,
        avatar: payload.picture,
      });
      if (data.needsPhone) { setPhoneModal(true); return; }
      toast.success(`مرحباً ${data.user.name}! 🎉`);
      redirectByRole(data.user.role);
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطأ في تسجيل الدخول بجوجل');
    }
  };

  const submitPhone = async () => {
    if (!phone || phone.length < 7) { toast.error('رقم هاتف غير صالح'); return; }
    setPhoneLoading(true);
    try {
      await usersAPI.updateMyPhone(phone);
      toast.success('تم حفظ رقم الهاتف ✅');
      setPhoneModal(false);
      navigate('/menu');
    } catch { toast.error('خطأ في حفظ الرقم'); }
    finally { setPhoneLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">

        {/* Header */}
        <div className="p-8 text-center text-white" style={{background:'linear-gradient(135deg,#0f2744 0%,#1a3a6b 50%,#0f2744 100%)'}}>
          <div className="w-24 h-20 mx-auto mb-3 rounded-2xl overflow-hidden border-2 border-yellow-400 shadow-lg">
            <img src="/logo.jpg" alt="الخديوي" className="w-full h-full object-cover" style={{objectPosition:'50% 35%'}} />
          </div>
          <h1 className="text-2xl font-bold text-white">الخديوي</h1>
          <p className="text-yellow-400 text-sm mt-1 font-medium">أصل الدليفري</p>
          <p className="text-blue-200 text-xs mt-1">تسجيل الدخول للحساب</p>
        </div>

        <div className="p-8">
          {/* Debug message */}
          {debugMsg && (
            <div className={`mb-4 p-3 rounded-xl text-sm font-medium ${
              debugMsg.startsWith('✅') ? 'bg-green-50 text-green-700 border border-green-200' :
              debugMsg.startsWith('❌') ? 'bg-red-50 text-red-700 border border-red-200' :
              'bg-blue-50 text-blue-700 border border-blue-200'
            }`}>
              {debugMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">البريد الإلكتروني</label>
              <input
                type="email"
                value={form.email}
                onChange={e => setForm({...form, email: e.target.value})}
                placeholder="admin@yourdomain.com"
                required
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">كلمة المرور</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm({...form, password: e.target.value})}
                  placeholder="••••••••"
                  required
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl py-3 font-bold hover:from-orange-600 hover:to-red-600 transition-all disabled:opacity-60 shadow-lg shadow-orange-200"
            >
              {loading ? '⏳ جاري الدخول...' : '🚀 تسجيل الدخول'}
            </button>
          </form>

          {/* Quick fill buttons for dev */}
          {process.env.NODE_ENV === 'development' && (
            <div className="mt-4 p-3 bg-gray-50 rounded-xl border border-dashed border-gray-200">
              <p className="text-xs text-gray-400 mb-2 text-center">دخول سريع (للتطوير فقط)</p>
              <div className="flex gap-2">
                {[
                  { label: '🛡️ أدمن', email: 'admin@yourdomain.com', pass: 'Admin@2024!' },
                  { label: '🛵 طيار', email: 'driver@yourdomain.com', pass: 'Driver@2024!' },
                ].map(acc => (
                  <button
                    key={acc.label}
                    type="button"
                    onClick={() => setForm({ email: acc.email, password: acc.pass })}
                    className="flex-1 bg-white border border-gray-200 text-gray-600 rounded-lg py-1.5 text-xs font-medium hover:border-orange-300 hover:text-orange-600 transition-colors"
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-xs text-gray-400">أو</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={handleGoogle}
              onError={() => toast.error('فشل تسجيل الدخول بجوجل')}
              text="signin_with"
              locale="ar"
              shape="rectangular"
              size="large"
              width="320"
            />
          </div>

          <p className="text-center text-sm text-gray-500 mt-6">
            ليس لديك حساب؟{' '}
            <Link to="/register" className="text-orange-600 font-semibold hover:text-orange-700">
              سجل الآن
            </Link>
          </p>
        </div>
      </div>

      {/* Phone Modal */}
      {phoneModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 w-full max-w-sm shadow-2xl text-center">
            <div className="text-4xl mb-3">📱</div>
            <h3 className="font-bold text-xl text-gray-800 mb-2">أدخل رقم هاتفك</h3>
            <p className="text-gray-500 text-sm mb-5">رقم الهاتف مطلوب لإتمام التسجيل</p>
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="01000000000"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 mb-4 text-center text-lg"
            />
            <button
              onClick={submitPhone}
              disabled={phoneLoading}
              className="w-full bg-orange-500 text-white rounded-xl py-3 font-bold hover:bg-orange-600 disabled:opacity-60"
            >
              {phoneLoading ? '⏳ جاري الحفظ...' : '✅ تأكيد'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;
