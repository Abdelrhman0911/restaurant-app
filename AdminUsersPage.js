import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { usersAPI, driverAPI } from '../../services/api';
import { formatDate, formatPrice, timeAgo } from '../../utils/helpers';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const roleLabels = {
  admin:  { label: 'مدير',  color: 'bg-purple-100 text-purple-700', icon: '🛡️' },
  driver: { label: 'طيار', color: 'bg-blue-100 text-blue-700',   icon: '🛵' },
  client: { label: 'عميل', color: 'bg-green-100 text-green-700', icon: '👤' },
};

// ── إحصائيات الطيارين مجمّعة ──────────────────────────────────────────────────
const DriversStatsView = ({ drivers }) => {
  const [stats, setStats] = useState({});
  const [period, setPeriod] = useState('daily');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const result = {};
      for (const d of drivers) {
        try {
          const { data } = await usersAPI.getStats(d._id);
          result[d._id] = data.stats;
        } catch { result[d._id] = null; }
      }
      setStats(result);
      setLoading(false);
    };
    if (drivers.length > 0) load();
    else setLoading(false);
  }, [drivers]); // eslint-disable-line

  const periods = {
    daily:   { label: 'اليوم' },
    weekly:  { label: 'الأسبوع' },
    monthly: { label: 'الشهر' },
    yearly:  { label: 'السنة' },
  };

  if (loading) return <LoadingSpinner text="جاري تحميل إحصائيات الطيارين..." />;

  return (
    <div className="space-y-5">
      {/* Period selector */}
      <div className="flex gap-2 flex-wrap">
        {Object.entries(periods).map(([key, val]) => (
          <button key={key} onClick={() => setPeriod(key)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
              period === key ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-gray-600 border border-gray-200 hover:border-blue-300'
            }`}
          >{val.label}</button>
        ))}
      </div>

      {/* Drivers table */}
      {drivers.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-2">🛵</div>
          <div>لا يوجد طيارين</div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-blue-50 border-b border-blue-100">
                <tr>
                  {['الطيار', 'الهاتف', 'طلبات سُلِّمت', 'إيراد التوصيل', 'متوسط/طلب', 'رُفضت', 'انتهت مدتها', 'آخر نشاط', 'إجراءات'].map(h => (
                    <th key={h} className="text-right px-4 py-3 text-xs font-semibold text-blue-700 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {drivers.map(driver => {
                  const s = stats[driver._id]?.[period] || { count: 0, revenue: 0 };
                  const rejects = stats[driver._id]?.todayRejects || 0;
                  const timeouts = stats[driver._id]?.todayTimeouts || 0;
                  return (
                    <tr key={driver._id} className={`hover:bg-gray-50 transition-colors ${!driver.isActive ? 'opacity-50' : ''}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${driver.isActive ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-400'}`}>
                            {driver.name?.charAt(0)}
                          </div>
                          <div>
                            <div className="font-semibold text-gray-800 text-sm">{driver.name}</div>
                            <div className="text-xs text-gray-400">{driver.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <a href={`tel:${driver.phone}`} className="text-blue-600 text-sm font-medium hover:underline">
                          {driver.phone || '—'}
                        </a>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="font-bold text-blue-600 text-lg">{s.count}</span>
                        <div className="text-xs text-gray-400">طلب</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-bold text-green-600">{formatPrice(s.revenue || 0)}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-sm">
                        {s.count > 0 ? formatPrice((s.revenue || 0) / s.count) : '—'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`font-bold text-sm ${rejects > 0 ? 'text-red-500' : 'text-gray-400'}`}>{rejects}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`font-bold text-sm ${timeouts > 0 ? 'text-orange-500' : 'text-gray-400'}`}>{timeouts}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                        {driver.lastSeen ? timeAgo(driver.lastSeen) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Link to={`/admin/users/${driver._id}/stats`}
                          className="text-xs bg-blue-50 text-blue-600 px-3 py-1.5 rounded-lg hover:bg-blue-100 font-medium whitespace-nowrap"
                        >📊 تفاصيل</Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              {/* Totals row */}
              {drivers.length > 1 && (
                <tfoot className="bg-green-50 border-t-2 border-green-100">
                  <tr>
                    <td className="px-4 py-3 font-bold text-gray-700" colSpan={2}>المجموع الكلي</td>
                    <td className="px-4 py-3 text-center font-bold text-blue-600">
                      {drivers.reduce((s, d) => s + (stats[d._id]?.[period]?.count || 0), 0)}
                    </td>
                    <td className="px-4 py-3 font-bold text-green-600">
                      {formatPrice(drivers.reduce((s, d) => s + (stats[d._id]?.[period]?.revenue || 0), 0))}
                    </td>
                    <td colSpan={5} />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

// ── إحصائيات العملاء مجمّعة ──────────────────────────────────────────────────
const ClientsStatsView = ({ clients }) => {
  const [stats, setStats] = useState({});
  const [period, setPeriod] = useState('monthly');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const result = {};
      for (const c of clients.slice(0, 50)) { // max 50
        try {
          const { data } = await usersAPI.getStats(c._id);
          result[c._id] = data.stats;
        } catch { result[c._id] = null; }
      }
      setStats(result);
      setLoading(false);
    };
    if (clients.length > 0) load();
    else setLoading(false);
  }, [clients]); // eslint-disable-line

  if (loading) return <LoadingSpinner text="جاري تحميل إحصائيات العملاء..." />;

  // Sort by orders count desc
  const sorted = [...clients].sort((a, b) => {
    const aCount = stats[a._id]?.[period]?.count || 0;
    const bCount = stats[b._id]?.[period]?.count || 0;
    return bCount - aCount;
  });

  return (
    <div className="space-y-5">
      <div className="flex gap-2 flex-wrap">
        {[
          { key: 'daily', label: 'اليوم' },
          { key: 'weekly', label: 'الأسبوع' },
          { key: 'monthly', label: 'الشهر' },
          { key: 'yearly', label: 'السنة' },
        ].map(p => (
          <button key={p.key} onClick={() => setPeriod(p.key)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
              period === p.key ? 'bg-green-600 text-white shadow-md' : 'bg-white text-gray-600 border border-gray-200'
            }`}
          >{p.label}</button>
        ))}
      </div>

      {sorted.length === 0 ? (
        <div className="text-center py-16 text-gray-400"><div className="text-4xl mb-2">👤</div><div>لا يوجد عملاء</div></div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-green-50 border-b border-green-100">
                <tr>
                  {['#', 'العميل', 'الهاتف', 'عدد الطلبات', 'إجمالي الإنفاق', 'متوسط/طلب', 'تاريخ التسجيل', 'إجراءات'].map(h => (
                    <th key={h} className="text-right px-4 py-3 text-xs font-semibold text-green-700 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {sorted.map((client, idx) => {
                  const s = stats[client._id]?.[period] || { count: 0, revenue: 0 };
                  return (
                    <tr key={client._id} className={`hover:bg-gray-50 transition-colors ${!client.isActive ? 'opacity-50' : ''}`}>
                      <td className="px-4 py-3 text-gray-400 text-sm font-medium">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {client.avatar ? (
                            <img src={client.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center font-bold text-sm">
                              {client.name?.charAt(0)}
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-gray-800 text-sm">{client.name}</div>
                            <div className="text-xs text-gray-400 truncate max-w-[150px]">{client.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-blue-600">{client.phone || '—'}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="font-bold text-blue-600 text-lg">{s.count}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-bold text-orange-600">{formatPrice(s.revenue || 0)}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-sm">
                        {s.count > 0 ? formatPrice((s.revenue || 0) / s.count) : '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">{formatDate(client.createdAt)}</td>
                      <td className="px-4 py-3">
                        <Link to={`/admin/users/${client._id}/stats`}
                          className="text-xs bg-green-50 text-green-600 px-3 py-1.5 rounded-lg hover:bg-green-100 font-medium"
                        >📊</Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

// ── الصفحة الرئيسية ───────────────────────────────────────────────────────────
const AdminUsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('drivers');
  const [showModal, setShowModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', role: 'driver' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadUsers(); }, []); // eslint-disable-line

  const loadUsers = async () => {
    setLoading(true);
    try {
      const { data } = await usersAPI.getAll();
      setUsers(data.users);
    } catch { toast.error('خطأ في تحميل المستخدمين'); }
    finally { setLoading(false); }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await usersAPI.create(form);
      setUsers(prev => [data.user, ...prev]);
      setShowModal(false);
      setForm({ name: '', email: '', password: '', phone: '', role: 'driver' });
      toast.success('✅ تم إنشاء الحساب');
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطأ');
    } finally { setSaving(false); }
  };

  const toggleActive = async (user) => {
    try {
      const { data } = await usersAPI.update(user._id, { isActive: !user.isActive });
      setUsers(prev => prev.map(u => u._id === user._id ? data.user : u));
      toast.success(data.user.isActive ? '✅ تم تفعيل الحساب' : '⛔ تم تعطيل الحساب');
    } catch { toast.error('خطأ'); }
  };

  const handleDelete = async (id) => {
    try {
      await usersAPI.delete(id);
      setUsers(prev => prev.filter(u => u._id !== id));
      setDeleteConfirm(null);
      toast.success('🗑️ تم الحذف');
    } catch (err) { toast.error(err.response?.data?.message || 'خطأ'); }
  };

  const drivers = users.filter(u => u.role === 'driver');
  const clients = users.filter(u => u.role === 'client');
  const admins  = users.filter(u => u.role === 'admin');

  const tabs = [
    { key: 'drivers', label: `🛵 الطيارين (${drivers.length})` },
    { key: 'clients', label: `👤 العملاء (${clients.length})` },
    { key: 'admins',  label: `🛡️ المديرون (${admins.length})` },
  ];

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">👥 إدارة المستخدمين</h1>
        <button onClick={() => setShowModal(true)}
          className="bg-purple-500 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-purple-600 shadow-md flex items-center gap-2"
        >+ إضافة مستخدم</button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-2xl w-fit">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              activeTab === t.key ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >{t.label}</button>
        ))}
      </div>

      {/* Content by tab */}
      {activeTab === 'drivers' && <DriversStatsView drivers={drivers} />}
      {activeTab === 'clients' && <ClientsStatsView clients={clients} />}

      {/* Admins simple table */}
      {activeTab === 'admins' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-purple-50 border-b border-purple-100">
              <tr>
                {['المدير', 'البريد', 'الهاتف', 'تاريخ التسجيل', 'الحالة', 'إجراءات'].map(h => (
                  <th key={h} className="text-right px-4 py-3 text-xs font-semibold text-purple-700">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {admins.map(user => (
                <tr key={user._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center font-bold text-sm">{user.name?.charAt(0)}</div>
                      <span className="font-medium text-gray-800">{user.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{user.email}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{user.phone || '—'}</td>
                  <td className="px-4 py-3 text-xs text-gray-400">{formatDate(user.createdAt)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${user.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {user.isActive ? '● نشط' : '● معطّل'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400">مدير — لا يمكن حذفه</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="font-bold text-xl text-gray-800 mb-5">➕ إضافة مستخدم</h3>
            <form onSubmit={handleCreate} className="space-y-4">
              {[
                { key: 'name', label: 'الاسم الكامل *', type: 'text', ph: 'محمد أحمد' },
                { key: 'email', label: 'البريد *', type: 'email', ph: 'example@email.com' },
                { key: 'password', label: 'كلمة المرور *', type: 'password', ph: '••••••••' },
                { key: 'phone', label: 'الهاتف', type: 'tel', ph: '01000000000' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{f.label}</label>
                  <input type={f.type} value={form[f.key]}
                    onChange={e => setForm({...form, [f.key]: e.target.value})}
                    placeholder={f.ph}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
                  />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الدور *</label>
                <select value={form.role} onChange={e => setForm({...form, role: e.target.value})}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
                >
                  <option value="driver">🛵 طيار</option>
                  <option value="client">👤 عميل</option>
                  <option value="admin">🛡️ مدير</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving}
                  className="flex-1 bg-purple-500 text-white rounded-xl py-3 font-bold hover:bg-purple-600 disabled:opacity-60"
                >{saving ? '⏳...' : '✅ إنشاء'}</button>
                <button type="button" onClick={() => setShowModal(false)}
                  className="flex-1 bg-gray-100 text-gray-700 rounded-xl py-3 font-bold"
                >إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl text-center">
            <div className="text-4xl mb-3">🗑️</div>
            <h3 className="font-bold text-lg mb-1">حذف الحساب نهائياً؟</h3>
            <p className="text-gray-500 text-sm mb-5">حساب <strong>{deleteConfirm.name}</strong></p>
            <div className="flex gap-3">
              <button onClick={() => handleDelete(deleteConfirm._id)}
                className="flex-1 bg-red-500 text-white rounded-xl py-2.5 font-bold"
              >احذف</button>
              <button onClick={() => setDeleteConfirm(null)}
                className="flex-1 bg-gray-100 text-gray-700 rounded-xl py-2.5 font-bold"
              >إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsersPage;
