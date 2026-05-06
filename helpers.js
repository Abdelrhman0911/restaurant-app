// Format date to Arabic readable format
export const formatDate = (date) => {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleString('ar-EG', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: true
  });
};

export const formatTime = (date) => {
  if (!date) return '';
  return new Date(date).toLocaleString('ar-EG', { hour: '2-digit', minute: '2-digit', hour12: true });
};

export const timeAgo = (date) => {
  if (!date) return '';
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `منذ ${hrs} ساعة`;
  return `منذ ${Math.floor(hrs / 24)} يوم`;
};

export const STATUS_LABELS = {
  pending:    { label: 'في انتظار الموافقة', color: 'yellow', icon: '⏳' },
  accepted:   { label: 'تم قبول الطلب',      color: 'blue',   icon: '✅' },
  rejected:   { label: 'تم رفض الطلب',       color: 'red',    icon: '❌' },
  preparing:  { label: 'جاري التحضير',       color: 'orange', icon: '👨‍🍳' },
  picked:     { label: 'استُلم من المطعم',   color: 'purple', icon: '📦' },
  delivering: { label: 'الطيار في الطريق',   color: 'indigo', icon: '🛵' },
  delivered:  { label: 'تم التوصيل',         color: 'green',  icon: '🎉' },
};

export const getStatusClass = (status) => {
  const map = {
    pending:    'bg-yellow-100 text-yellow-800 border-yellow-200',
    accepted:   'bg-blue-100 text-blue-800 border-blue-200',
    rejected:   'bg-red-100 text-red-800 border-red-200',
    preparing:  'bg-orange-100 text-orange-800 border-orange-200',
    picked:     'bg-purple-100 text-purple-800 border-purple-200',
    delivering: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    delivered:  'bg-green-100 text-green-800 border-green-200',
  };
  return map[status] || 'bg-gray-100 text-gray-800';
};

export const ORDER_STEPS = [
  { key: 'pending',    label: 'الطلب',    icon: '📝' },
  { key: 'accepted',   label: 'موافقة',   icon: '✅' },
  { key: 'preparing',  label: 'تحضير',    icon: '👨‍🍳' },
  { key: 'picked',     label: 'استلام',   icon: '📦' },
  { key: 'delivering', label: 'توصيل',    icon: '🛵' },
  { key: 'delivered',  label: 'وصل',      icon: '🎉' },
];

const STATUS_ORDER = ['pending','accepted','preparing','picked','delivering','delivered'];
export const getStepIndex = (status) => STATUS_ORDER.indexOf(status);
export const formatPrice = (price) => `${Number(price || 0).toFixed(0)} ج.م`;
