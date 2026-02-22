import React, { useState, useMemo } from 'react';
import {
  Users, Search, Filter, Phone, MapPin, Tag, FileText,
  ChevronRight, Calendar, Download, Eye, ArrowLeft,
  X, Printer, DollarSign, ShoppingBag, TrendingUp, Plus, Edit3, Trash2, Check, Star, ArrowUp, ArrowDown,
  Gift, Clock, Zap, FileDown, Target, Info, BarChart3, PieChart, ChevronDown, AlertCircle, TrendingDown, Award,
  Truck, History, Percent, Shield
} from 'lucide-react';
import { CUSTOMER_TAGS } from '../constants';
import { Order, CustomerTag } from '../types';
import { calculateOrderTotals, formatCurrency } from '../utils';

interface Props {
  orders: Order[];
  customers: any[];
  onDeleteCustomer?: (id: string) => void;
}

const CustomersDashboard: React.FC<Props> = ({ orders, customers: customersProp, onDeleteCustomer }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomerReport, setSelectedCustomerReport] = useState<any>(null);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [editingCustomer, setEditingCustomer] = useState<any>(null);
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);

  // Process data for the list using the passed customers prop
  const processedCustomers = useMemo(() => {
    return customersProp.map((c, i) => {
      const customerOrders = orders.filter(o => o.customer?.name === c.name);
      const totalsList = customerOrders.map(o => calculateOrderTotals(o));
      const netTotal = totalsList.reduce((sum, t) => sum + t.net, 0);
      const totalPoints = Math.floor(netTotal / 50);
      const sortedOrders = [...customerOrders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      const lastOrder = sortedOrders.length > 0 ? sortedOrders[0] : null;
      const firstOrder = sortedOrders.length > 0 ? sortedOrders[sortedOrders.length - 1] : null;

      const cancelledOrders = customerOrders.filter(o => o.status === 'Cancelled').length;
      const replacedOrders = customerOrders.filter(o => o.evaluation?.status === 'Replacement').length;
      const orderValues = totalsList.map(t => t.net);
      const maxOrder = orderValues.length > 0 ? Math.max(...orderValues) : 0;
      const minOrder = orderValues.length > 0 ? Math.min(...orderValues) : 0;

      return {
        ...c,
        id: c.id || `cust-${i}`,
        customerCode: c.customerCode || i + 1,
        registrationDate: c.registrationDate || '2023-11-01',
        tags: (c.tags || []) as CustomerTag[],
        totalLoyaltyPoints: c.loyaltyPoints || 0,
        usedLoyaltyPoints: 0,
        loyaltyPoints: c.loyaltyPoints || 0,
        netTotal,
        grossTotal: totalsList.reduce((sum, t) => sum + t.gross, 0),
        totalShippingPaid: totalsList.reduce((sum, t) => sum + t.deliveryFee, 0),
        totalDiscountGiven: totalsList.reduce((sum, t) => sum + t.discount, 0),
        lastOrderDate: lastOrder ? lastOrder.createdAt : undefined,
        firstOrderDate: firstOrder ? firstOrder.createdAt : undefined,
        totalOrders: (c.previousOrdersCount || 0) + customerOrders.length,
        cancelledCount: cancelledOrders,
        replacedCount: replacedOrders,
        maxOrderValue: maxOrder,
        minOrderValue: minOrder,
        avgPrepTime: 0,
        avgDeliveryTime: 0,
      };
    }) as any[];
  }, [orders, customersProp]);

  const rankings = useMemo(() => {
    const sortByOrders = [...processedCustomers].sort((a, b) => b.totalOrders - a.totalOrders);
    const sortByValue = [...processedCustomers].sort((a, b) => b.netTotal - a.netTotal);
    return { orders: sortByOrders, value: sortByValue };
  }, [processedCustomers]);

  const getPercentileData = (customer: any, type: 'orders' | 'value') => {
    const list = rankings[type];
    const totalCount = list.length;
    const index = list.findIndex(c => c.id === customer.id);
    const rank = index + 1;
    const percentile = ((totalCount - rank) / (totalCount || 1)) * 100;

    let insight = "أداء أقل من المتوسط";
    if (percentile >= 80) insight = "العميل ضمن أفضل العملاء";
    else if (percentile >= 60) insight = "أداء أعلى من المتوسط";
    else if (percentile >= 40) insight = "أداء قريب من المتوسط";

    return { rank, totalCount, percentile, insight };
  };

  const filteredAndSortedCustomers = useMemo(() => {
    let result = processedCustomers.filter(c => {
      const s = searchTerm.toLowerCase();
      const nameMatch = c.name?.toLowerCase().startsWith(s);
      const phoneMatch = c.phones?.some((p: string) => p.startsWith(s));
      const codeMatch = c.customerCode?.toString().startsWith(s);
      return nameMatch || phoneMatch || codeMatch;
    });
    if (sortConfig) {
      result = [...result].sort((a, b) => {
        const valA = a[sortConfig.key] || 0;
        const valB = b[sortConfig.key] || 0;
        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return result;
  }, [processedCustomers, searchTerm, sortConfig]);

  const handleExportExcel = () => {
    const rows = [
      ["الكود", "العميل", "الهاتف 1", "الهاتف 2", "العنوان 1", "العنوان 2", "إجمالي الطلبات", "متوسط الطلبات", "قيمة الشحن", "نسبة الخصم", "النقاط", "آخر طلب"],
      ...filteredAndSortedCustomers.map(c => [
        c.customerCode, c.name, c.phones[0], c.phones[1] || "", c.addresses[0], c.addresses[1] || "",
        c.totalOrders, c.monthlyAverage, c.deliveryFee, c.defaultDiscount, c.loyaltyPoints,
        c.lastOrderDate ? new Date(c.lastOrderDate).toLocaleDateString('ar-EG') : "---"
      ])
    ];
    const csvContent = "\uFEFF" + rows.map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `قائمة_العملاء_${new Date().toLocaleDateString()}.csv`;
    link.click();
  };

  const openAddModal = () => {
    setModalMode('add');
    setEditingCustomer({
      name: '', accountName: '', phones: ['', ''], addresses: ['', ''],
      deliveryFee: 35, defaultDiscount: 0, tags: [], notes: ''
    });
    setShowCustomerModal(true);
  };

  const openEditModal = (customer: any) => {
    setModalMode('edit');
    setEditingCustomer({ ...customer });
    setShowCustomerModal(true);
  };

  const handleSaveCustomer = () => {
    setShowCustomerModal(false);
  };

  const toggleTag = (tag: string) => {
    const currentTags = editingCustomer.tags || [];
    const newTags = currentTags.includes(tag)
      ? currentTags.filter((t: string) => t !== tag)
      : [...currentTags, tag];
    setEditingCustomer({ ...editingCustomer, tags: newTags });
  };

  // دالة منع التمرير على خانات الأرقام
  const handleNumberWheel = (e: React.WheelEvent<HTMLInputElement>) => {
    e.currentTarget.blur();
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-end gap-6 no-print">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-[#013F32]">قائمة العملاء</h1>
          <p className="text-gray-400 font-bold text-sm">إدارة شاملة لبيانات العملاء، التحليلات، وسجلات الطلبات.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => window.print()} className="flex items-center gap-2 bg-white text-[#013F32] border-2 border-gray-100 px-6 py-3 rounded-2xl font-black shadow-sm hover:bg-gray-50">
            <Printer size={18} /> طباعة PDF
          </button>
          <button onClick={handleExportExcel} className="flex items-center gap-2 bg-white text-[#013F32] border-2 border-gray-100 px-6 py-3 rounded-2xl font-black shadow-sm hover:bg-gray-50">
            <FileDown size={18} /> تصدير Excel
          </button>
          <button onClick={openAddModal} className="flex items-center gap-2 bg-[#DD6A29] text-white px-6 py-3 rounded-2xl font-black shadow-lg hover:scale-105 transition-all">
            <Plus size={18} /> إضافة عميل جديد
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 no-print">
        <div className="relative">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            className="w-full pr-12 pl-6 py-3 bg-gray-50 border border-gray-200 rounded-2xl font-bold text-sm text-[#013F32] outline-none"
            placeholder="بحث بالكود، اسم العميل، رقم الهاتف..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-xl border border-gray-100 overflow-hidden print:shadow-none print:border-none">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead className="bg-[#013F32] text-white text-[10px] font-black uppercase tracking-widest whitespace-nowrap">
              <tr>
                <th className="p-5 pr-8">كود</th>
                <th className="p-5">العميل</th>
                <th className="p-5">أرقام التواصل</th>
                <th className="p-5">العناوين</th>
                <th className="p-5">التصنيف</th>
                <th className="p-5 text-center bg-white/10">إجمالي الطلبات</th>
                <th className="p-5 text-center bg-white/10">متوسط الطلبات</th>
                <th className="p-5 text-center">قيمة التوصيل</th>
                <th className="p-5 text-center">نسبة الخصم</th>
                <th className="p-5 text-center">النقاط</th>
                <th className="p-5 text-center">تاريخ آخر طلب</th>
                <th className="p-5 text-center no-print">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-[11px]">
              {filteredAndSortedCustomers.map(customer => (
                <tr key={customer.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="p-4 pr-8 font-black text-slate-400 text-xs">#{customer.customerCode}</td>
                  <td className="p-4 font-black text-[#013F32]"><span className="whitespace-nowrap">{customer.name}</span></td>
                  <td className="p-4 font-mono text-gray-500">
                    <div className="flex flex-col gap-1">
                      <span className="font-bold text-[#013F32]">{customer.phones[0]}</span>
                      {customer.phones[1] && <span className="text-[10px] text-slate-400 font-bold">{customer.phones[1]}</span>}
                    </div>
                  </td>
                  <td className="p-4 text-gray-600 max-w-[200px]">
                    <div className="flex flex-col gap-1 group relative">
                      <span className="truncate block font-bold cursor-help" title={customer.addresses[0]}>{customer.addresses[0]}</span>
                      {customer.addresses[1] && <span className="text-[10px] text-slate-400 font-bold truncate block" title={customer.addresses[1]}>{customer.addresses[1]}</span>}
                    </div>
                  </td>
                  <td className="p-4 min-w-[120px]">
                    <div className="flex flex-col gap-1 py-1">
                      {customer.tags.map((tag: any) => (
                        <div key={tag} className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-orange-500"></div>
                          <span className="text-[10px] font-black text-slate-600">{tag}</span>
                        </div>
                      ))}
                      {customer.tags.length === 0 && <span className="text-gray-300 italic text-[9px]">بدون تصنيف</span>}
                    </div>
                  </td>
                  <td className="p-4 text-center font-black bg-blue-50/20 border-x border-gray-100 text-lg">{customer.totalOrders}</td>
                  <td className="p-4 text-center font-black bg-emerald-50/20 border-x border-gray-100 text-lg text-emerald-600">{customer.monthlyAverage}</td>
                  <td className="p-4 text-center font-black text-blue-600 text-lg">{Math.round(customer.deliveryFee || 0)}</td>
                  <td className="p-4 text-center font-black text-rose-500">{`${customer.defaultDiscount || 0}%`}</td>
                  <td className="p-4 text-center">
                    <div className="flex items-center justify-center gap-1 bg-amber-50 text-amber-600 px-3 py-1.5 rounded-full border border-amber-100">
                      <Gift size={12} />
                      <span className="font-black text-xs">{customer.loyaltyPoints}</span>
                    </div>
                  </td>
                  <td className="p-4 text-center whitespace-nowrap">
                    {customer.lastOrderDate ? (
                      <div className="flex flex-col bg-slate-50 p-2 rounded-xl border border-slate-100">
                        <span className="font-black text-[#013F32]">{new Date(customer.lastOrderDate).toLocaleDateString('ar-EG')}</span>
                      </div>
                    ) : (<span className="text-gray-300 font-bold">---</span>)}
                  </td>
                  <td className="p-4 no-print">
                    <div className="flex justify-center gap-2">
                      <button onClick={() => setSelectedCustomerReport(customer)} className="p-2.5 text-[#013F32] hover:bg-[#013F32] hover:text-white rounded-xl transition-all shadow-sm border border-gray-100" title="تقرير أداء العميل"><BarChart3 size={18} /></button>
                      <button onClick={() => openEditModal(customer)} className="p-2.5 text-orange-500 hover:bg-orange-500 hover:text-white rounded-xl transition-all shadow-sm border border-gray-100" title="تعديل"><Edit3 size={18} /></button>
                      <button
                        onClick={() => onDeleteCustomer && onDeleteCustomer(customer.id)}
                        className="p-2.5 text-rose-500 hover:bg-rose-500 hover:text-white rounded-xl transition-all shadow-sm border border-gray-100"
                        title="حذف"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showCustomerModal && editingCustomer && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-[#013F32]/80 backdrop-blur-sm no-print">
          <div className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300 flex flex-col max-h-[90vh]">
            <div className="bg-[#013F32] p-8 text-white relative">
              <div className="flex justify-between items-center relative z-10">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/10 rounded-2xl">
                    {modalMode === 'add' ? <Plus size={24} className="text-[#DD6A29]" /> : <Edit3 size={24} className="text-[#DD6A29]" />}
                  </div>
                  <h3 className="text-2xl font-black">{modalMode === 'add' ? 'إضافة عميل جديد' : 'تعديل بيانات العميل'}</h3>
                </div>
                <button onClick={() => setShowCustomerModal(false)} className="p-2 hover:bg-rose-500 rounded-full transition-all"><X size={24} /></button>
              </div>
            </div>
            <div className="p-8 overflow-y-auto space-y-8 bg-[#FFF3EA]/30 flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <ModalField label="اسم العميل" required><input className="input-field w-full border-2 focus:border-[#DD6A29] bg-white" value={editingCustomer.name} onChange={e => setEditingCustomer({ ...editingCustomer, name: e.target.value })} /></ModalField>
                <ModalField label="اسم الحساب"><input className="input-field w-full border-2 focus:border-[#DD6A29] bg-white" value={editingCustomer.accountName} onChange={e => setEditingCustomer({ ...editingCustomer, accountName: e.target.value })} /></ModalField>
                <ModalField label="رقم التواصل الأساسي" required><input className="input-field w-full border-2 focus:border-[#DD6A29] bg-white font-mono" value={editingCustomer.phones[0]} onChange={e => setEditingCustomer({ ...editingCustomer, phones: [e.target.value, editingCustomer.phones[1]] })} /></ModalField>
                <ModalField label="رقم تواصل إضافي"><input className="input-field w-full border-2 focus:border-[#DD6A29] bg-white font-mono" value={editingCustomer.phones[1]} onChange={e => setEditingCustomer({ ...editingCustomer, phones: [editingCustomer.phones[0], e.target.value] })} /></ModalField>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <ModalField label="العنوان" required><input className="input-field w-full border-2 focus:border-[#DD6A29] bg-white" value={editingCustomer.addresses[0]} onChange={e => setEditingCustomer({ ...editingCustomer, addresses: [e.target.value, editingCustomer.addresses[1]] })} /></ModalField>
                <ModalField label="عنوان إضافي"><input className="input-field w-full border-2 focus:border-[#DD6A29] bg-white" value={editingCustomer.addresses[1]} onChange={e => setEditingCustomer({ ...editingCustomer, addresses: [editingCustomer.addresses[0], e.target.value] })} /></ModalField>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <ModalField label="قيمة الشحن"><input type="number" onWheel={handleNumberWheel} className="input-field w-full border-2 focus:border-[#DD6A29] bg-white" value={editingCustomer.deliveryFee} onChange={e => setEditingCustomer({ ...editingCustomer, deliveryFee: parseFloat(e.target.value) || 0 })} /></ModalField>
                <ModalField label="نسبة الخصم (%)"><input type="number" onWheel={handleNumberWheel} className="input-field w-full border-2 focus:border-[#DD6A29] bg-white" value={editingCustomer.defaultDiscount} onChange={e => setEditingCustomer({ ...editingCustomer, defaultDiscount: parseFloat(e.target.value) || 0 })} /></ModalField>
              </div>
              <ModalField label="تصنيف العميل">
                <div className="flex flex-wrap gap-2 p-4 bg-white border-2 border-slate-100 rounded-3xl">
                  {CUSTOMER_TAGS.map(tag => (
                    <button key={tag} onClick={() => toggleTag(tag)} className={`px-4 py-2 rounded-xl text-xs font-black border-2 transition-all ${editingCustomer.tags.includes(tag) ? 'bg-[#DD6A29] border-[#DD6A29] text-white shadow-md' : 'bg-slate-50 border-transparent text-slate-400 hover:border-orange-100'}`}>{tag}</button>
                  ))}
                </div>
              </ModalField>
            </div>
            <div className="p-8 bg-white border-t border-slate-100 flex gap-4">
              <button onClick={handleSaveCustomer} className="flex-1 bg-[#013F32] text-white py-4 rounded-2xl font-black text-lg shadow-xl hover:bg-black transition-all active:scale-95">{modalMode === 'add' ? 'إضافة العميل' : 'حفظ التغييرات'}</button>
              <button onClick={() => setShowCustomerModal(false)} className="px-8 bg-slate-100 text-slate-400 py-4 rounded-2xl font-black text-lg hover:bg-slate-200 transition-all">إلغاء</button>
            </div>
          </div>
        </div>
      )}

      {/* Analysis Report */}
      {selectedCustomerReport && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 md:p-8 bg-[#013F32]/85 backdrop-blur-lg no-print overflow-y-auto">
          <div className="bg-[#FFF3EA] w-full max-w-6xl rounded-[4rem] shadow-2xl overflow-hidden animate-in zoom-in duration-300 border border-white/50 flex flex-col h-fit max-h-[96vh] relative">

            <div className="bg-[#013F32] p-8 text-white relative overflow-hidden shrink-0">
              <div className="absolute top-0 right-0 w-96 h-96 bg-[#DD6A29] rounded-full blur-[140px] opacity-25 -translate-y-1/2 translate-x-1/2"></div>

              <div className="flex flex-col md:flex-row justify-between items-center gap-6 relative z-10">
                <div className="flex items-center gap-6">
                  <div className="p-4 bg-white/10 rounded-[2rem] backdrop-blur-md shadow-inner border border-white/10">
                    <Users size={28} className="text-[#DD6A29]" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black mb-1 tracking-tight">تحليلات العميل الاستراتيجية</h2>
                    <div className="flex items-center gap-3 text-white/50 font-bold text-xs">
                      <span className="text-white font-black text-lg">{selectedCustomerReport.name}</span>
                      <span className="h-4 w-px bg-white/20"></span>
                      <span className="bg-[#DD6A29] text-white px-2 py-0.5 rounded-lg">ID: #{selectedCustomerReport.customerCode}</span>
                    </div>
                  </div>
                </div>

                <button onClick={() => setSelectedCustomerReport(null)} className="p-2.5 bg-white/10 hover:bg-rose-500 text-white rounded-full transition-all shrink-0 hover:scale-110 shadow-lg">
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar bg-[#FFF3EA]/50">

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <HistoryCard icon={ShoppingBag} label="إجمالي الطلبات" value={selectedCustomerReport.totalOrders} color="bg-blue-50 text-blue-600" />
                <HistoryCard icon={TrendingUp} label="صافي المبيعات" value={formatCurrency(selectedCustomerReport.netTotal)} color="bg-emerald-50 text-emerald-600" />
                <HistoryCard icon={Gift} label="نقاط الولاء المتاحة" value={selectedCustomerReport.loyaltyPoints} color="bg-amber-50 text-amber-600" />
                <HistoryCard icon={Clock} label="آخر تاريخ طلب" value={selectedCustomerReport.lastOrderDate ? new Date(selectedCustomerReport.lastOrderDate).toLocaleDateString('ar-EG') : "---"} color="bg-slate-100 text-slate-600" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-8 space-y-8">
                  <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                    <h4 className="font-black text-lg text-[#013F32] flex items-center gap-4 mb-8">
                      <Target size={20} className="text-[#DD6A29]" /> مقارنة الأداء (Percentile)
                    </h4>
                    <div className="space-y-10">
                      <ComparisonBar
                        label="الترتيب حسب عدد الطلبات"
                        data={getPercentileData(selectedCustomerReport, 'orders')}
                        color="from-emerald-500 to-emerald-400"
                      />
                      <ComparisonBar
                        label="الترتيب حسب القيمة المالية"
                        data={getPercentileData(selectedCustomerReport, 'value')}
                        color="from-blue-500 to-blue-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
                      <h5 className="font-black text-xs text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><DollarSign size={14} className="text-[#DD6A29]" /> تفاصيل القيم المالية</h5>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl"><span className="text-[10px] font-black text-slate-500">أعلى قيمة طلب</span><span className="text-sm font-black text-[#013F32]">{formatCurrency(selectedCustomerReport.maxOrderValue)}</span></div>
                        <div className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl"><span className="text-[10px] font-black text-slate-500">أدنى قيمة طلب</span><span className="text-sm font-black text-[#013F32]">{formatCurrency(selectedCustomerReport.minOrderValue)}</span></div>
                        <div className="flex justify-between items-center p-3 bg-[#013F32]/5 rounded-2xl border border-[#013F32]/5"><span className="text-[10px] font-black text-[#013F32]">إجمالي الشحن المدفوع</span><span className="text-sm font-black text-[#DD6A29]">{formatCurrency(selectedCustomerReport.totalShippingPaid)}</span></div>
                      </div>
                    </div>
                    <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
                      <h5 className="font-black text-xs text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><Zap size={14} className="text-[#DD6A29]" /> الكفاءة التشغيلية</h5>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl"><span className="text-[10px] font-black text-slate-500">متوسط وقت التحضير</span><span className="text-sm font-black text-[#013F32]">{selectedCustomerReport.avgPrepTime} دقيقة</span></div>
                        <div className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl"><span className="text-[10px] font-black text-slate-500">متوسط وقت التوصيل</span><span className="text-sm font-black text-[#013F32]">{selectedCustomerReport.avgDeliveryTime} دقيقة</span></div>
                        <div className="flex justify-between items-center p-3 bg-rose-50 rounded-2xl border border-rose-100"><span className="text-[10px] font-black text-rose-600">طلبات ملغاة / مستبدلة</span><span className="text-sm font-black text-rose-600">{selectedCustomerReport.cancelledCount} / {selectedCustomerReport.replacedCount}</span></div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-8">
                  <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                    <h4 className="font-black text-lg text-[#013F32] flex items-center gap-4 mb-8">
                      <Tag size={20} className="text-[#DD6A29]" /> السلوك والولاء
                    </h4>
                    <div className="space-y-6">
                      <div className="space-y-3">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">تصنيفات العميل</span>
                        <div className="flex flex-wrap gap-2">
                          {selectedCustomerReport.tags.map((tag: any) => (
                            <span key={tag} className="px-3 py-1.5 bg-[#FFF3EA] text-[#013F32] rounded-xl text-[10px] font-black border border-[#DD6A29]/10 shadow-sm">{tag}</span>
                          ))}
                        </div>
                      </div>

                      <div className="p-5 bg-[#013F32] rounded-[2rem] text-white relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-[#DD6A29] -translate-y-12 translate-x-12 rounded-full blur-2xl opacity-20"></div>
                        <div className="relative z-10">
                          <span className="text-[9px] font-black text-white/40 uppercase tracking-widest block mb-4">ملخص برنامج الولاء</span>
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex flex-col">
                              <span className="text-2xl font-black text-white">{selectedCustomerReport.totalLoyaltyPoints}</span>
                              <span className="text-[8px] font-bold text-white/40 uppercase">إجمالي النقاط المكتسبة</span>
                            </div>
                            <Gift size={24} className="text-[#DD6A29]" />
                          </div>
                          <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden mb-4">
                            <div className="h-full bg-[#DD6A29] rounded-full" style={{ width: `${(selectedCustomerReport.loyaltyPoints / selectedCustomerReport.totalLoyaltyPoints) * 100}%` }}></div>
                          </div>
                          <div className="flex justify-between text-[10px] font-bold">
                            <span className="text-white/40">مستخدم: {selectedCustomerReport.usedLoyaltyPoints}</span>
                            <span className="text-[#DD6A29]">متاح: {selectedCustomerReport.loyaltyPoints}</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                        <h5 className="font-black text-[10px] text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><Info size={14} className="text-[#DD6A29]" /> ملاحظات دائمة</h5>
                        <p className="text-[11px] font-bold text-slate-600 leading-relaxed italic">
                          "{selectedCustomerReport.notes || "لا توجد ملاحظات مسجلة للعميل حالياً"}"
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                    <h4 className="font-black text-lg text-[#013F32] flex items-center gap-4 mb-6">
                      <History size={20} className="text-[#DD6A29]" /> آخر 3 طلبات
                    </h4>
                    <div className="space-y-3">
                      {orders.filter(o => o.customer.name === selectedCustomerReport.name).slice(0, 3).map(order => (
                        <div key={order.id} className="p-4 bg-slate-50/50 rounded-2xl border border-transparent hover:border-[#DD6A29]/20 transition-all flex justify-between items-center group">
                          <div className="flex flex-col">
                            <span className="text-xs font-black text-[#013F32]">#{order.invoiceNumber}</span>
                            <span className="text-[9px] font-bold text-slate-400">{new Date(order.createdAt).toLocaleDateString('ar-EG')}</span>
                          </div>
                          <span className="text-xs font-black text-[#DD6A29]">{formatCurrency(calculateOrderTotals(order).net)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

            </div>

            <div className="p-8 bg-white border-t border-slate-200 flex flex-col md:flex-row justify-between items-center gap-6 shrink-0 z-30">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-500 shadow-inner">
                  <Shield size={20} />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-black text-[#013F32]">أمان بيانات العميل</span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">تم تشفير جميع سجلات التواصل والبيانات الحساسة</span>
                </div>
              </div>
              <div className="flex gap-4 w-full md:w-auto">
                <button onClick={() => window.print()} className="flex-1 md:flex-none flex items-center justify-center gap-3 bg-white text-[#013F32] border-2 border-slate-200 px-8 py-4 rounded-[1.5rem] font-black text-sm hover:bg-slate-50 transition-all">
                  <Printer size={18} /> طباعة
                </button>
                <button className="flex-1 md:flex-none flex items-center justify-center gap-3 bg-[#013F32] text-white px-10 py-4 rounded-[1.5rem] font-black text-sm hover:bg-black transition-all shadow-xl">
                  <FileText size={18} /> تصدير التقرير
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #013F3220; border-radius: 20px; border: 2px solid transparent; background-clip: content-box; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #DD6A2940; border-radius: 20px; border: 2px solid transparent; background-clip: content-box; }
      `}</style>
    </div>
  );
};

const ModalField = ({ label, required, children }: any) => (
  <div className="space-y-2">
    <label className="text-xs font-black text-[#013F32] px-2 uppercase flex items-center gap-1">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
  </div>
);

const HistoryCard = ({ value, label, icon: Icon, color }: any) => (
  <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col justify-between hover:border-[#DD6A29]/20 transition-all group">
    <div className="flex items-center justify-between mb-4">
      <div className={`p-2 rounded-xl ${color} shadow-inner`}>
        <Icon size={16} />
      </div>
    </div>
    <div className="space-y-0.5">
      <span className="text-[10px] font-black text-slate-500 uppercase tracking-tight block">{label}</span>
      <span className="text-lg font-black text-[#013F32] tracking-tighter truncate block">{value}</span>
    </div>
  </div>
);

const ComparisonBar = ({ label, data, color }: any) => (
  <div className="space-y-4">
    <div className="flex justify-between items-center px-2">
      <span className="text-sm font-black text-[#013F32]">{label}</span>
      <span className="text-xl font-black text-[#DD6A29] leading-none">{Math.round(data.percentile)}%</span>
    </div>
    <div className="relative pt-4 pb-2">
      <div className="h-3 w-full bg-slate-100 rounded-full shadow-inner border border-slate-200/50 relative">
        <div
          className={`h-full rounded-full bg-gradient-to-l ${color} transition-all duration-1000 relative`}
          style={{ width: `${data.percentile}%` }}
        >
          <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 bg-white border-4 border-current rounded-full shadow-xl z-10 flex items-center justify-center transition-all duration-1000" style={{ color: 'inherit' }}>
            <div className="w-1.5 h-1.5 bg-current rounded-full"></div>
          </div>
        </div>
      </div>
      <div className="flex justify-between mt-3 text-[9px] font-black text-slate-300 uppercase tracking-widest">
        <span>0%</span>
        <span>50%</span>
        <span>100%</span>
      </div>
    </div>
    <div className="flex flex-col gap-1 bg-slate-50/50 p-3 rounded-2xl border border-dashed border-slate-200">
      <div className="flex justify-between items-center">
        <span className="text-[10px] font-bold text-slate-400">الترتيب الفعلي للعميل</span>
        <span className="text-xs font-black text-[#013F32]">{data.rank} من {data.totalCount} عميل</span>
      </div>
      <p className={`text-[11px] font-black mt-1 ${data.percentile >= 60 ? 'text-emerald-600' : data.percentile >= 40 ? 'text-blue-600' : 'text-rose-500'}`}>
        {data.insight}
      </p>
    </div>
  </div>
);

export default CustomersDashboard;
