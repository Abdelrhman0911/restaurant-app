import React, { useState, useEffect } from 'react';
import { ordersAPI } from '../../services/api';
import { useSocket } from '../../hooks/useSocket';
import { timeAgo } from '../../utils/helpers';

// Shows who is currently online — admin only widget
const OnlineUsers = () => {
  const [online, setOnline] = useState([]);
  const [open, setOpen] = useState(false);

  useSocket({
    onlineUsersUpdate: (users) => setOnline(users),
  });

  useEffect(() => {
    ordersAPI.getOnlineUsers?.()
      .then(r => setOnline(r.data.onlineUsers || []))
      .catch(() => {});
  }, []); // eslint-disable-line

  const roleInfo = {
    admin:  { icon: '🛡️', label: 'أدمن',  color: 'bg-purple-100 text-purple-700' },
    driver: { icon: '🛵', label: 'طيار',  color: 'bg-blue-100 text-blue-700' },
    client: { icon: '👤', label: 'عميل', color: 'bg-green-100 text-green-700' },
  };

  const clients  = online.filter(u => u.role === 'client');
  const drivers  = online.filter(u => u.role === 'driver');
  const admins   = online.filter(u => u.role === 'admin');

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm hover:bg-gray-50 transition-colors"
      >
        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
        <span className="font-medium text-gray-700">{online.length} متصل</span>
        <span className="text-gray-400">▾</span>
      </button>

      {open && (
        <div className="absolute left-0 top-12 bg-white rounded-2xl shadow-xl border border-gray-100 w-72 z-50 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 text-sm">المتصلون الآن</h3>
            <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
          </div>

          {/* Summary row */}
          <div className="flex gap-3 p-3 bg-gray-50 border-b border-gray-100">
            {[
              { label: 'عملاء', count: clients.length, color: 'text-green-600' },
              { label: 'طيارين', count: drivers.length, color: 'text-blue-600' },
              { label: 'أدمن', count: admins.length, color: 'text-purple-600' },
            ].map(s => (
              <div key={s.label} className="flex-1 text-center">
                <div className={`text-lg font-bold ${s.color}`}>{s.count}</div>
                <div className="text-xs text-gray-500">{s.label}</div>
              </div>
            ))}
          </div>

          {/* User list */}
          <div className="max-h-64 overflow-y-auto">
            {online.length === 0 ? (
              <div className="text-center py-6 text-gray-400 text-sm">لا أحد متصل الآن</div>
            ) : online.map(user => {
              const ri = roleInfo[user.role] || roleInfo.client;
              return (
                <div key={user.userId} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${ri.color}`}>
                    {ri.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-800 text-sm truncate">{user.name || 'مستخدم'}</div>
                    <div className="text-xs text-gray-400">
                      {ri.label} • منذ {user.connectedAt ? timeAgo(user.connectedAt) : '—'}
                    </div>
                  </div>
                  <div className="w-2 h-2 bg-green-400 rounded-full flex-shrink-0"></div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default OnlineUsers;
