
import { Order } from './types';

export const getOperationalDay = (date: Date): string => {
  const d = new Date(date);
  const hour = d.getHours();

  if (hour < 3) {
    d.setDate(d.getDate() - 1);
  }

  return d.toISOString().split('T')[0];
};

export const formatOrderNumber = (dateStr: string, index: number) => {
  const d = new Date(dateStr);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = String(d.getFullYear()).slice(-2);
  const sequence = String(index + 1).padStart(5, '0');
  return `${day}${month}${year}${sequence}`;
};

/**
 * Generate invoice code:
 * ONLINE/DELIVERY: N + DD + MM + Sequence  → e.g. N22021
 * POS/OFFLINE:     F + DD + MM + Sequence  → e.g. F22021
 */
export const generateInvoiceCode = (type: 'online' | 'pos', sequence: number): string => {
  const d = new Date();
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const prefix = type === 'online' ? 'N' : 'F';
  return `${prefix}${day}${month}${sequence}`;
};

// تنسيق الأرقام: رقم صحيح إذا لم يوجد كسر، ورقمين عشريين إذا وجد
export const formatSmartNumber = (value: number): string => {
  return Number(value.toFixed(2)).toLocaleString('en-US');
};

export const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: 'EGP',
    maximumFractionDigits: 2,
    minimumFractionDigits: 0
  }).format(value);
};

// تنسيق المبالغ بالأرقام الإنجليزية وكلمة "جنيه" مع المنطق الذكي للكسور
export const formatPriceEnglish = (value: number) => {
  const formatted = Number(value.toFixed(2)).toLocaleString('en-US');
  return `${formatted} جنيه`;
};

export const calculateOrderTotals = (order: any) => {
  const items = order.items || [];
  const grossValue = items.reduce((sum: number, item: any) => sum + (item.quantity * item.unitPrice), 0);
  let discountValue = 0;
  if (order.discount?.type === 'percentage') {
    discountValue = grossValue * (order.discount.value / 100);
  } else if (order.discount?.value) {
    discountValue = order.discount.value;
  }

  const deliveryFee = (order.customer?.deliveryFee || order.deliveryFee) || 0;
  const loyaltyDiscount = order.metadata?.loyaltyDiscountUsed || 0;

  // المعادلة المطلوبة: الصافي = الإجمالي - التوصيل - الخصم - خصم نقاط الولاء
  const net = grossValue - deliveryFee - discountValue - loyaltyDiscount;

  return {
    gross: grossValue,
    discount: discountValue,
    deliveryFee: deliveryFee,
    loyaltyDiscount: loyaltyDiscount,
    net: net,
    itemCount: items.length,
  };
};

export const getStatusGradient = (status: string) => {
  switch (status) {
    case 'Received': return 'from-slate-100 to-slate-200 text-slate-900 border-slate-300';
    case 'Under Review': return 'from-rose-400 to-rose-600 text-white border-rose-700 shadow-rose-200';
    case 'Reviewed': return 'from-blue-100 to-blue-200 text-blue-900 border-blue-300';
    case 'Confirmed': return 'from-emerald-400 to-emerald-600 text-white border-emerald-700 shadow-emerald-200';
    case 'In Preparation': return 'from-orange-400 to-orange-500 text-white border-orange-600 shadow-orange-200';
    case 'Prepared': return 'from-cyan-400 to-cyan-500 text-white border-cyan-600 shadow-cyan-200';
    case 'Waiting for Courier': return 'from-purple-400 to-purple-500 text-white border-purple-600 shadow-purple-200';
    case 'Handed Over': return 'from-[#013F32] to-[#06372d] text-white border-black shadow-black/20';
    case 'Delivered': return 'from-green-500 to-green-700 text-white border-green-800 shadow-green-200';
    case 'Cancelled': return 'from-gray-400 to-gray-500 text-white border-gray-600';
    default: return 'from-gray-100 to-gray-200 text-gray-800';
  }
};

export const getStatusColor = (status: string) => {
  switch (status) {
    case 'Received': return 'bg-slate-100 text-slate-900 border-slate-200';
    case 'Under Review': return 'bg-rose-500 text-white border-rose-600 animate-pulse';
    case 'Reviewed': return 'bg-blue-100 text-blue-900 border-blue-200';
    case 'Confirmed': return 'bg-emerald-500 text-white border-emerald-600';
    case 'In Preparation': return 'bg-orange-500 text-white border-orange-600';
    case 'Prepared': return 'bg-cyan-500 text-white border-cyan-600';
    case 'Waiting for Courier': return 'bg-purple-500 text-white border-purple-600';
    case 'Handed Over': return 'bg-[#013F32] text-white';
    case 'Delivered': return 'bg-green-600 text-white shadow-sm';
    case 'Cancelled': return 'bg-rose-100 text-rose-900 border-rose-200';
    default: return 'bg-gray-100 text-gray-800';
  }
};
