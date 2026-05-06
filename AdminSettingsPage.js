import React, { useState, useEffect } from 'react';
import { settingsAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const AdminSettingsPage = () => {
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState({});
  const [values, setValues] = useState({});

  useEffect(() => { loadSettings(); }, []); // eslint-disable-line

  const loadSettings = async () => {
    try {
      const { data } = await settingsAPI.getAll();
      setSettings(data.settings);
      const vals = {};
      data.settings.forEach(s => { vals[s.key] = s.value; });
      setValues(vals);
    } catch { toast.error('خطأ في تحميل الإعدادات'); }
    finally { setLoading(false); }
  };

  const handleSave = async (key) => {
    setSaving(prev => ({ ...prev, [key]: true }));
    try {
      await settingsAPI.update(key, values[key]);
      toast.success('✅ تم الحفظ');
    } catch { toast.error('خطأ في الحفظ'); }
    finally { setSaving(prev => ({ ...prev, [key]: false })); }
  };

  const SETTING_UI = {
    delivery_fee: { icon: '🛵', type: 'number', suffix: 'ج.م', desc: 'يُضاف تلقائياً على كل طلب' },
    restaurant_name: { icon: '🍽️', type: 'text', desc: 'يظهر على الفواتير والموقع' },
    restaurant_phone: { icon: '📞', type: 'tel', desc: 'رقم التواصل الرئيسي' },
    restaurant_address: { icon: '📍', type: 'text', desc: 'عنوان المطعم للفواتير' },
    print_copies: { icon: '🖨️', type: 'number', suffix: 'نسخة', desc: 'عدد نسخ الفاتورة عند الطباعة' },
    auto_assign_driver:      { icon: '🤖', type: 'boolean', desc: 'يختار الطيار الأقل أوردرات تلقائياً' },
    delivery_timeout_minutes:{ icon: '⏱️', type: 'number', suffix: 'دقيقة', desc: 'بعدها يتم تحويل الطلب للطيار التالي الأقل أوردرات' },
    require_phone_google: { icon: '📱', type: 'boolean', desc: 'إلزامية رقم الهاتف عند الدخول بجوجل' },
  };

  if (loading) return <LoadingSpinner text="جاري تحميل الإعدادات..." />;

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-2">⚙️ إعدادات المطعم</h1>
      <p className="text-gray-500 text-sm mb-6">كل التغييرات تُطبَّق فوراً على الموقع</p>

      <div className="space-y-4">
        {settings.map(setting => {
          const ui = SETTING_UI[setting.key] || { icon: '⚙️', type: 'text' };
          return (
            <div key={setting.key} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center text-xl flex-shrink-0">
                    {ui.icon}
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-gray-800 mb-0.5">{setting.label}</div>
                    {ui.desc && <div className="text-xs text-gray-400">{ui.desc}</div>}

                    {ui.type === 'boolean' ? (
                      <div className="flex items-center gap-3 mt-2">
                        <button
                          onClick={() => setValues(prev => ({ ...prev, [setting.key]: !prev[setting.key] }))}
                          className={`relative w-12 h-6 rounded-full transition-colors ${values[setting.key] ? 'bg-green-500' : 'bg-gray-300'}`}
                        >
                          <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${values[setting.key] ? 'translate-x-6' : 'translate-x-0.5'}`} />
                        </button>
                        <span className={`text-sm font-medium ${values[setting.key] ? 'text-green-600' : 'text-gray-500'}`}>
                          {values[setting.key] ? 'مفعّل' : 'معطّل'}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 mt-2">
                        <input
                          type={ui.type}
                          value={values[setting.key] ?? ''}
                          onChange={e => setValues(prev => ({
                            ...prev,
                            [setting.key]: ui.type === 'number' ? Number(e.target.value) : e.target.value
                          }))}
                          className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 w-48"
                        />
                        {ui.suffix && <span className="text-sm text-gray-500">{ui.suffix}</span>}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => handleSave(setting.key)}
                  disabled={saving[setting.key]}
                  className="bg-orange-500 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-orange-600 transition-colors disabled:opacity-60 flex-shrink-0"
                >
                  {saving[setting.key] ? '⏳' : '💾 حفظ'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AdminSettingsPage;
