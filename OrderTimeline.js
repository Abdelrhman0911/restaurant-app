import React from 'react';
import { ORDER_STEPS, getStepIndex, formatDate } from '../../utils/helpers';

// Full order timeline component with timestamps
const OrderTimeline = ({ order }) => {
  const currentIndex = getStepIndex(order.status);
  const isRejected = order.status === 'rejected';

  if (isRejected) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-4">
        <div className="flex items-center gap-2 text-red-700 font-bold mb-1">
          <span>❌</span> تم رفض الطلب
        </div>
        <div className="text-sm text-red-600">{order.rejectionReason || 'تم الرفض من قِبل الإدارة'}</div>
      </div>
    );
  }

  return (
    <div>
      {/* Step progress bar */}
      <div className="flex items-center mb-6 overflow-x-auto pb-2">
        {ORDER_STEPS.map((step, idx) => {
          const done = idx <= currentIndex;
          const active = idx === currentIndex;
          return (
            <React.Fragment key={step.key}>
              <div className="flex flex-col items-center min-w-[60px]">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg transition-all duration-500
                  ${done ? 'bg-green-500 shadow-lg shadow-green-200' : 'bg-gray-100'}
                  ${active ? 'ring-4 ring-green-200 scale-110' : ''}`}
                >
                  {step.icon}
                </div>
                <span className={`text-xs mt-1.5 font-medium text-center ${done ? 'text-green-700' : 'text-gray-400'}`}>
                  {step.label}
                </span>
              </div>
              {idx < ORDER_STEPS.length - 1 && (
                <div className={`flex-1 h-1 mx-1 rounded transition-all duration-700 min-w-[20px]
                  ${idx < currentIndex ? 'bg-green-400' : 'bg-gray-200'}`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Full timeline log with timestamps */}
      {order.timeline && order.timeline.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">سجل الأحداث</div>
          {[...order.timeline].reverse().map((entry, idx) => (
            <div key={idx} className="flex items-start gap-3 animate-slide-in">
              <div className="flex flex-col items-center">
                <div className="w-2.5 h-2.5 rounded-full bg-orange-400 mt-1 flex-shrink-0" />
                {idx < order.timeline.length - 1 && (
                  <div className="w-0.5 h-6 bg-gray-200 mt-1" />
                )}
              </div>
              <div className="flex-1 pb-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">{entry.label}</span>
                  <span className="text-xs text-gray-400">{formatDate(entry.timestamp)}</span>
                </div>
                {entry.note && <div className="text-xs text-red-500 mt-0.5">{entry.note}</div>}
                {entry.actor && <div className="text-xs text-gray-400">بواسطة: {entry.actor}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrderTimeline;
