import { STATUS_LABELS, getStatusClass } from '../../utils/helpers';

const StatusBadge = ({ status, size = 'sm' }) => {
  const info = STATUS_LABELS[status] || { label: status, icon: '•' };
  const base = size === 'lg' ? 'px-4 py-2 text-sm' : 'px-2.5 py-0.5 text-xs';
  return (
    <span className={`inline-flex items-center gap-1 rounded-full font-medium border ${base} ${getStatusClass(status)}`}>
      <span>{info.icon}</span>
      <span>{info.label}</span>
    </span>
  );
};
export default StatusBadge;
