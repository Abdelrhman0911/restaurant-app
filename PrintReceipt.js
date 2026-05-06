import React, { useRef } from 'react';
import { formatDate, formatPrice } from '../../utils/helpers';

// Printable receipt component — supports multiple copies
const PrintReceipt = ({ order, restaurantName, restaurantPhone, copies = 2, onClose }) => {
  const printRef = useRef();

  const handlePrint = () => {
    const content = printRef.current.innerHTML;
    const win = window.open('', '_blank', 'width=800,height=600');
    win.document.write(`
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>فاتورة ${order.orderNumber}</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'Cairo', Arial, sans-serif; direction: rtl; background: white; }
          .receipt { width: 80mm; padding: 8px; border: 1px dashed #ccc; margin: 0 auto 20px; page-break-after: always; }
          .receipt:last-child { page-break-after: auto; }
          .header { text-align: center; border-bottom: 1px dashed #ccc; padding-bottom: 8px; margin-bottom: 8px; }
          .title { font-size: 16px; font-weight: bold; }
          .sub { font-size: 11px; color: #555; margin-top: 2px; }
          .order-num { font-size: 14px; font-weight: bold; text-align: center; margin: 8px 0; padding: 4px; border: 1px solid #000; border-radius: 4px; }
          .section { margin-bottom: 8px; }
          .section-title { font-size: 11px; font-weight: bold; border-bottom: 1px solid #eee; padding-bottom: 3px; margin-bottom: 4px; }
          .item-row { display: flex; justify-content: space-between; font-size: 12px; padding: 2px 0; }
          .total-row { display: flex; justify-content: space-between; font-size: 13px; font-weight: bold; border-top: 1px dashed #ccc; padding-top: 6px; margin-top: 4px; }
          .fee-row { display: flex; justify-content: space-between; font-size: 11px; color: #555; }
          .info-row { font-size: 11px; margin: 2px 0; }
          .footer { text-align: center; font-size: 10px; color: #888; margin-top: 8px; border-top: 1px dashed #ccc; padding-top: 6px; }
          .copy-label { text-align: center; font-size: 10px; font-weight: bold; color: #666; margin-bottom: 4px; }
          @media print {
            body { margin: 0; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>${content}</body>
      </html>
    `);
    win.document.close();
    setTimeout(() => { win.print(); }, 500);
  };

  const ReceiptCopy = ({ copyNum }) => (
    <div className="receipt">
      <div className="copy-label">نسخة {copyNum === 1 ? 'المطعم' : 'العميل'}</div>
      <div className="header">
        <div className="title">{restaurantName}</div>
        {restaurantPhone && <div className="sub">📞 {restaurantPhone}</div>}
        <div className="sub">{formatDate(order.createdAt)}</div>
      </div>

      <div className="order-num">#{order.orderNumber}</div>

      <div className="section">
        <div className="section-title">👤 بيانات العميل</div>
        <div className="info-row">الاسم: {order.client?.name}</div>
        <div className="info-row">الهاتف: {order.client?.phone || '—'}</div>
        <div className="info-row">العنوان: {order.address}</div>
      </div>

      {order.driver && (
        <div className="section">
          <div className="section-title">🛵 الطيار</div>
          <div className="info-row">{order.driver.name} — {order.driver.phone}</div>
        </div>
      )}

      <div className="section">
        <div className="section-title">🧾 الطلب</div>
        {order.items?.map((item, i) => (
          <div key={i} className="item-row">
            <span>{item.name} × {item.quantity}</span>
            <span>{formatPrice(item.price * item.quantity)}</span>
          </div>
        ))}
      </div>

      <div className="fee-row">
        <span>المجموع الجزئي</span>
        <span>{formatPrice(order.subtotal || order.totalPrice)}</span>
      </div>
      {order.deliveryFee > 0 && (
        <div className="fee-row">
          <span>رسوم التوصيل</span>
          <span>{formatPrice(order.deliveryFee)}</span>
        </div>
      )}
      <div className="total-row">
        <span>الإجمالي</span>
        <span>{formatPrice(order.totalPrice)}</span>
      </div>

      <div className="footer">شكراً لاختيارك {restaurantName} 🍕</div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Preview */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-lg text-gray-800">🖨️ طباعة الفاتورة</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
          </div>
          <div className="bg-gray-50 rounded-xl p-4 text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-500">رقم الطلب</span>
              <span className="font-bold">{order.orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">العميل</span>
              <span className="font-medium">{order.client?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">الإجمالي</span>
              <span className="font-bold text-orange-600">{formatPrice(order.totalPrice)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">عدد النسخ</span>
              <span className="font-medium">{copies} نسخة</span>
            </div>
          </div>
        </div>

        {/* Hidden print content */}
        <div ref={printRef} style={{ display: 'none' }}>
          {Array.from({ length: copies }).map((_, i) => (
            <ReceiptCopy key={i} copyNum={i + 1} />
          ))}
        </div>

        <div className="p-6 flex gap-3">
          <button onClick={handlePrint}
            className="flex-1 bg-orange-500 text-white rounded-xl py-3 font-bold hover:bg-orange-600 transition-colors flex items-center justify-center gap-2"
          >🖨️ طباعة {copies} نسخ</button>
          <button onClick={onClose}
            className="flex-1 bg-gray-100 text-gray-700 rounded-xl py-3 font-bold hover:bg-gray-200"
          >إلغاء</button>
        </div>
      </div>
    </div>
  );
};

export default PrintReceipt;
