
import React, { useState } from 'react';
import { Search, Filter, Star, Eye, FileText, CheckCircle2, AlertCircle, MessageSquare } from 'lucide-react';
import { Order } from '../types';
import { getStatusColor, calculateOrderTotals } from '../utils';
import { STATUS_LABELS } from '../constants';

interface Props {
  orders: Order[];
  onUpdate: (order: Order) => void;
  onChatOpen: (orderId: string) => void;
}

const HistoryDashboard: React.FC<Props> = ({ orders, onChatOpen }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const filteredOrders = orders.filter(o => 
    o.customer.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    o.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            className="w-full pr-10 pl-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="بحث برقم الفاتورة أو اسم العميل..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 text-slate-600 font-medium hover:bg-slate-50 rounded-lg">
            <Filter size={18} /> تصفية
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-800 font-bold rounded-lg hover:bg-slate-200">
            تصدير التقرير
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                <th className="p-5">بيانات الطلب</th>
                <th className="p-5">فريق العمل</th>
                <th className="p-5">البيانات المالية</th>
                <th className="p-5">الأداء والجودة</th>
                <th className="p-5">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.map(order => {
                const totals = calculateOrderTotals(order);
                return (
                  <tr key={order.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="p-5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800">{order.invoiceNumber}</span>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${getStatusColor(order.status)}`}>
                            {STATUS_LABELS[order.status]}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-600">{order.customer.name}</p>
                        <p className="text-[10px] text-slate-400">{new Date(order.createdAt).toLocaleString('ar-EG')}</p>
                      </div>
                    </td>
                    <td className="p-5">
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400 font-medium">استلام:</span>
                          <span className="text-slate-700">{order.metadata.receivingSupervisor}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400 font-medium">تجهيز:</span>
                          <span className="text-slate-700">{order.metadata.preparingStaff || '---'}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-5">
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-slate-900">{totals.net.toFixed(2)} ج.م</p>
                        <div className="flex gap-2 text-[10px]">
                          <span className="text-slate-400">أصناف: {totals.itemCount}</span>
                          <span className="text-red-400">خصم: -{totals.discount.toFixed(2)}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-5">
                      <div className="flex items-center gap-4">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1 text-amber-500">
                            <Star size={14} fill="currentColor" />
                            <span className="text-sm font-bold">{order.evaluation?.productQuality || 0}</span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-medium">تقييم الجودة</span>
                        </div>
                        <div className="h-8 w-px bg-slate-200"></div>
                        <div className="flex flex-col gap-1">
                          {/* Fix: Replaced non-existent 'accuracy' with 'status' from Evaluation type */}
                          {order.evaluation?.status === 'Completed' ? (
                            <CheckCircle2 size={16} className="text-green-500" />
                          ) : (
                            <AlertCircle size={16} className="text-orange-500" />
                          )}
                          <span className="text-[10px] text-slate-400 font-medium">{order.evaluation?.status === 'Completed' ? 'مطابق' : 'معلق'}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-5">
                      <div className="flex gap-2">
                        <button 
                          onClick={() => onChatOpen(order.id)}
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="دردشة الطلب"
                        >
                          <MessageSquare size={18} />
                        </button>
                        <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                          <Eye size={18} />
                        </button>
                        <button className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors">
                          <FileText size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default HistoryDashboard;
