
import React, { useState, useMemo, useEffect } from 'react';
import {
  Truck, Search, Plus, Edit3, FileBarChart, Power, PowerOff,
  ChevronDown, Phone, MapPin, Calendar, Info, Star, Activity,
  Users, Building2, UserCircle, CheckCircle2, AlertCircle,
  TrendingUp, Wallet, ArrowUpRight, X, Trash2, ShieldCheck,
  Map, Globe, Navigation, Clock, FileDown, Printer, Package,
  Receipt, DollarSign, BarChart4, RefreshCw
} from 'lucide-react';
import { Order } from '../types';
import { calculateOrderTotals, formatCurrency, getOperationalDay } from '../utils';

// Helper to format numbers in English digits for financial clarity
const formatEnglishCurrency = (val: number) => {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0
  }).format(val) + " ج.م";
};

interface Props {
  orders: Order[];
}

interface ShippingProvider {
  id: string;
  type: 'Internal' | 'Shipping Company';
  name: string;
  phone: string;
  contactPerson?: string;
  contactPhone?: string;
  notes: string;
  active: boolean;
  zones?: string[];
}

const INITIAL_PROVIDERS: ShippingProvider[] = [
  { id: 'p1', type: 'Internal', name: 'محمد سمير', phone: '01011223344', notes: 'طيار منطقة المنصورة الرئيسية - متاح صباحاً', active: true },
  { id: 'p2', type: 'Internal', name: 'أحمد كمال', phone: '01222334455', notes: 'طيار طلخا والقرى المجاورة - سريع جداً', active: true },
  { id: 'p3', type: 'Internal', name: 'إبراهيم حسن', phone: '01055667788', notes: 'متاح للطلبات المسائية فقط', active: false },
  { id: 'p4', type: 'Internal', name: 'ياسر جلال', phone: '01099887766', notes: 'طيار وسط المدينة والمشاية', active: true },
  { id: 'p5', type: 'Internal', name: 'سيد علي', phone: '01155443322', notes: 'طيار المناطق البعيدة (سندوب / ميت غمر)', active: true },
  { id: 'c1', type: 'Shipping Company', name: 'أرامكس', phone: '16999', contactPerson: 'كمال السيد', contactPhone: '01022334411', notes: 'تعاقد شحن المحافظات - تسليم خلال 48 ساعة', active: true, zones: ['القاهرة', 'الإسكندرية', 'طنطا'] },
  { id: 'c2', type: 'Shipping Company', name: 'فيديكس اكسبريس', phone: '19988', contactPerson: 'سارة محمود', contactPhone: '01111223399', notes: 'شحن سريع دولي ومحلي - تعاقد VIP', active: true, zones: ['كل المحافظات'] },
  { id: 'c3', type: 'Shipping Company', name: 'بوسطة', phone: '15999', contactPerson: 'محمود جابر', contactPhone: '01233445566', notes: 'تطبيق ذكي - تحصيل يومي للمبالغ', active: true }
];

const ShippingDashboard: React.FC<Props> = ({ orders }) => {
  const [activeTab, setActiveTab] = useState<'Internal' | 'Shipping Company'>('Internal');
  const [searchTerm, setSearchTerm] = useState('');
  const [providers, setProviders] = useState<ShippingProvider[]>(INITIAL_PROVIDERS);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProvider, setEditingProvider] = useState<ShippingProvider | null>(null);
  const [selectedReport, setSelectedReport] = useState<ShippingProvider | null>(null);

  // States for date range filtering
  const todayStr = getOperationalDay(new Date());
  const [tempDateRange, setTempDateRange] = useState({ from: todayStr, to: todayStr });
  const [appliedDateRange, setAppliedDateRange] = useState({ from: todayStr, to: todayStr });

  const [formData, setFormData] = useState<Partial<ShippingProvider>>({
    name: '', phone: '', contactPerson: '', contactPhone: '', notes: ''
  });

  useEffect(() => {
    if (editingProvider) {
      setFormData({
        name: editingProvider.name,
        phone: editingProvider.phone,
        contactPerson: editingProvider.contactPerson || '',
        contactPhone: editingProvider.contactPhone || '',
        notes: editingProvider.notes
      });
    } else {
      setFormData({ name: '', phone: '', contactPerson: '', contactPhone: '', notes: '' });
    }
  }, [editingProvider, showAddModal]);

  const filteredProviders = providers.filter(p =>
    p.type === activeTab &&
    (p.name.includes(searchTerm) || p.phone.includes(searchTerm))
  );

  const getProviderStats = (provider: ShippingProvider) => {
    const totalOrdersList = orders.filter(o => o.metadata.courierName === provider.name);
    const periodOrders = totalOrdersList.filter(o => {
      const orderDate = new Date(o.createdAt).toISOString().split('T')[0];
      return orderDate >= appliedDateRange.from && orderDate <= appliedDateRange.to;
    });
    const totalCollected = periodOrders.reduce((sum, o) => sum + calculateOrderTotals(o).net, 0);
    return {
      totalOrders: totalOrdersList.length,
      periodCount: periodOrders.length,
      totalCollected,
      successRate: 98.5,
      avgTime: 45
    };
  };

  const dashboardStats = useMemo(() => {
    const today = getOperationalDay(new Date());

    // TODAY STATS (Fixed to actual today)
    const todayOrders = orders.filter(o => o.operationalDay === today && o.status !== 'Cancelled');
    const todayInternal = todayOrders.filter(o => o.metadata.deliveryMethod === 'Internal');
    const todayCompanies = todayOrders.filter(o => o.metadata.deliveryMethod === 'Shipping Company');

    // PERIOD STATS (Based on applied filter)
    const periodOrders = orders.filter(o => {
      const orderDate = new Date(o.createdAt).toISOString().split('T')[0];
      return orderDate >= appliedDateRange.from && orderDate <= appliedDateRange.to && o.status !== 'Cancelled';
    });
    const periodInternal = periodOrders.filter(o => o.metadata.deliveryMethod === 'Internal');
    const periodCompanies = periodOrders.filter(o => o.metadata.deliveryMethod === 'Shipping Company');

    const getVal = (list: any[]) => list.reduce((sum, o) => sum + calculateOrderTotals(o).net, 0);

    const getRate = (list: any[]) => {
      if (list.length === 0) return "0%";
      const delivered = list.filter(o => o.status === 'تم التوصيل').length;
      return Math.round((delivered / list.length) * 100) + "%";
    };

    return {
      today: {
        internal: { count: todayInternal.length, value: getVal(todayInternal), rate: getRate(todayInternal) },
        company: { count: todayCompanies.length, value: getVal(todayCompanies), rate: getRate(todayCompanies) },
        total: { count: todayOrders.length, value: getVal(todayOrders), rate: getRate(todayOrders) }
      },
      period: {
        internal: { count: periodInternal.length, value: getVal(periodInternal), rate: getRate(periodInternal) },
        company: { count: periodCompanies.length, value: getVal(periodCompanies), rate: getRate(periodCompanies) },
        total: { count: periodOrders.length, value: getVal(periodOrders), rate: getRate(periodOrders) }
      }
    };
  }, [orders, appliedDateRange]);

  const handleApplyFilter = () => {
    setAppliedDateRange({ ...tempDateRange });
  };

  const handleToggleActive = (id: string) => {
    setProviders(prev => prev.map(p => p.id === id ? { ...p, active: !p.active } : p));
  };

  const handleDelete = (id: string) => {
    if (window.confirm('هل أنت متأكد من رغبتك في حذف هذا السجل؟')) {
      setProviders(prev => prev.filter(p => p.id !== id));
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingProvider) {
      setProviders(prev => prev.map(p => p.id === editingProvider.id ? { ...p, ...formData } as ShippingProvider : p));
    } else {
      const newProv: ShippingProvider = {
        id: `sp-${Date.now()}`,
        type: activeTab,
        active: true,
        name: formData.name || '',
        phone: formData.phone || '',
        contactPerson: formData.contactPerson,
        contactPhone: formData.contactPhone,
        notes: formData.notes || '',
      };
      setProviders([newProv, ...providers]);
    }
    setShowAddModal(false);
    setEditingProvider(null);
  };

  return (
    <div className="space-y-6 pb-32">
      {/* TODAY SUMMARY */}
      <div className="space-y-3">
        <h3 className="text-[11px] font-black text-[#013F32] bg-white w-fit px-4 py-1 rounded-full border border-[#013F32]/10 shadow-sm uppercase tracking-widest">إحصائيات اليوم</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 no-print">
          <DetailedSummaryCard
            label="طرفنا (اليوم)"
            count={dashboardStats.today.internal.count}
            value={dashboardStats.today.internal.value}
            rate={dashboardStats.today.internal.rate}
            icon={UserCircle}
            color="emerald"
          />
          <DetailedSummaryCard
            label="الشركات (اليوم)"
            count={dashboardStats.today.company.count}
            value={dashboardStats.today.company.value}
            rate={dashboardStats.today.company.rate}
            icon={Building2}
            color="blue"
          />
          <DetailedSummaryCard
            label="الإجمالي (اليوم)"
            count={dashboardStats.today.total.count}
            value={dashboardStats.today.total.value}
            rate={dashboardStats.today.total.rate}
            icon={Package}
            color="orange"
          />
        </div>
      </div>

      {/* PERIOD SUMMARY */}
      <div className="space-y-3">
        <h3 className="text-[11px] font-black text-[#013F32] bg-white w-fit px-4 py-1 rounded-full border border-[#013F32]/10 shadow-sm uppercase tracking-widest">الفترة المحددة</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 no-print">
          <DetailedSummaryCard
            label="طرفنا (الفترة)"
            count={dashboardStats.period.internal.count}
            value={dashboardStats.period.internal.value}
            rate={dashboardStats.period.internal.rate}
            icon={Calendar}
            color="emerald"
          />
          <DetailedSummaryCard
            label="الشركات (الفترة)"
            count={dashboardStats.period.company.count}
            value={dashboardStats.period.company.value}
            rate={dashboardStats.period.company.rate}
            icon={Calendar}
            color="blue"
          />
          <DetailedSummaryCard
            label="الإجمالي (الفترة)"
            count={dashboardStats.period.total.count}
            value={dashboardStats.period.total.value}
            rate={dashboardStats.period.total.rate}
            icon={Calendar}
            color="palm"
          />
        </div>
      </div>

      {/* Main Control Panel - ALL IN ONE ROW */}
      <div className="bg-white rounded-[2rem] shadow-xl border border-gray-100 overflow-hidden">

        <div className="p-4 border-b border-gray-50 flex flex-wrap items-center gap-4">

          {/* 1. Tabs */}
          <div className="flex bg-[#FCFAF8] p-1 rounded-xl border-2 border-slate-100 shadow-inner">
            <button
              onClick={() => setActiveTab('Internal')}
              className={`px-4 py-2 rounded-lg text-[10px] font-black transition-all flex items-center gap-2 ${activeTab === 'Internal' ? 'bg-[#013F32] text-white shadow-lg' : 'text-slate-600 hover:text-[#013F32]'}`}
            >
              طيارين
            </button>
            <button
              onClick={() => setActiveTab('Shipping Company')}
              className={`px-4 py-2 rounded-lg text-[10px] font-black transition-all flex items-center gap-2 ${activeTab === 'Shipping Company' ? 'bg-[#013F32] text-white shadow-lg' : 'text-slate-600 hover:text-[#013F32]'}`}
            >
              الشركات
            </button>
          </div>

          {/* 2. Search (Right-ish) */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
            <input
              className="input-field w-full pr-10 py-2 bg-slate-50 border-none rounded-xl font-bold text-xs text-[#013F32]"
              placeholder="بحث بالاسم أو الهاتف..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>

          {/* 3. Date Filter (Center) */}
          <div className="flex items-center gap-3 bg-[#FFF3EA] p-1.5 rounded-xl border border-[#013F32]/10 shadow-sm px-4">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black text-[#013F32]/60">من</span>
              <input type="date" className="bg-transparent border-none text-[10px] font-black outline-none text-[#013F32] cursor-pointer" value={tempDateRange.from} onChange={e => setTempDateRange({ ...tempDateRange, from: e.target.value })} />
            </div>
            <div className="w-px h-4 bg-slate-300 mx-1"></div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black text-[#013F32]/60">إلى</span>
              <input type="date" className="bg-transparent border-none text-[10px] font-black outline-none text-[#013F32] cursor-pointer" value={tempDateRange.to} onChange={e => setTempDateRange({ ...tempDateRange, to: e.target.value })} />
            </div>
            <button
              onClick={handleApplyFilter}
              className={`mr-2 p-1.5 rounded-lg transition-all shadow-md group flex items-center gap-2 ${tempDateRange.from !== appliedDateRange.from || tempDateRange.to !== appliedDateRange.to ? 'bg-[#DD6A29] text-white animate-pulse' : 'bg-[#013F32] text-white hover:bg-black'}`}
              title="تحديث البيانات للفترة المختارة"
            >
              <RefreshCw size={14} className={tempDateRange.from !== appliedDateRange.from || tempDateRange.to !== appliedDateRange.to ? 'animate-spin' : ''} />
              <span className="text-[8px] font-black uppercase">تحديث</span>
            </button>
          </div>

          {/* 4. Add Button (Left) */}
          <button
            onClick={() => { setEditingProvider(null); setShowAddModal(true); }}
            className="bg-[#DD6A29] text-white px-5 py-2.5 rounded-xl font-black text-[10px] shadow-xl hover:scale-105 transition-all flex items-center gap-2 active:scale-95 whitespace-nowrap"
          >
            <Plus size={14} /> إضافة {activeTab === 'Internal' ? 'مندوب' : 'شركة'}
          </button>
        </div>

        {/* List Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="text-[10px] font-black text-[#013F32]/80 uppercase tracking-widest bg-slate-50/80">
                <th className="p-4 pr-8">{activeTab === 'Internal' ? 'الطيار' : 'الشركة'}</th>
                <th className="p-4">رقم التواصل</th>
                <th className="p-4 text-center">الحالة</th>
                <th className="p-4 text-center bg-[#013F32]/5">تاريخي</th>
                <th className="p-4 text-center bg-[#013F32]/5">الفترة</th>
                <th className="p-4">ملاحظات</th>
                <th className="p-4 text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProviders.map(p => {
                const stats = getProviderStats(p);
                return (
                  <tr key={p.id} className={`hover:bg-gray-50/50 transition-all group ${!p.active ? 'opacity-60' : ''}`}>
                    <td className="p-4 pr-8">
                      <div className="flex flex-col">
                        <span className="text-sm font-black text-[#013F32] whitespace-nowrap">{p.name}</span>
                        {p.contactPerson && <span className="text-[10px] font-black text-[#DD6A29]">مسؤول: {p.contactPerson}</span>}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2 text-[#013F32] font-black text-xs" dir="ltr">
                        <Phone size={12} className="text-[#DD6A29]" /> <span>{p.phone}</span>
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => handleToggleActive(p.id)}
                        className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-[10px] font-black transition-all border-2 ${p.active ? 'bg-emerald-50 text-emerald-800 border-emerald-100 shadow-sm' : 'bg-rose-50 text-rose-800 border-rose-100'}`}
                      >
                        {p.active ? <Power size={12} /> : <PowerOff size={12} />}
                        {p.active ? 'نشط' : 'معطل'}
                      </button>
                    </td>
                    <td className="p-4 text-center bg-slate-50/30">
                      <span className="text-lg font-black text-[#013F32] tracking-tighter">{stats.totalOrders}</span>
                    </td>
                    <td className="p-4 text-center bg-slate-50/30">
                      <span className="text-lg font-black text-[#DD6A29] tracking-tighter">{stats.periodCount}</span>
                    </td>
                    <td className="p-4">
                      <p className="text-[10px] font-black text-[#013F32]/60 max-w-[180px] line-clamp-2 leading-relaxed">"{p.notes || '---'}"</p>
                    </td>
                    <td className="p-4">
                      <div className="flex justify-center gap-2">
                        <button onClick={() => setSelectedReport(p)} className="p-2 bg-blue-50 text-blue-900 rounded-lg hover:bg-blue-600 hover:text-white transition-all shadow-sm border border-blue-100" title="الأداء"><FileBarChart size={16} /></button>
                        <button onClick={() => { setEditingProvider(p); setShowAddModal(true); }} className="p-2 bg-orange-50 text-orange-900 rounded-lg hover:bg-orange-600 hover:text-white transition-all shadow-sm border border-orange-100" title="تعديل"><Edit3 size={16} /></button>
                        <button onClick={() => handleDelete(p.id)} className="p-2 bg-rose-50 text-rose-900 rounded-lg hover:bg-rose-600 hover:text-white transition-all shadow-sm border border-rose-100" title="حذف"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-[#013F32]/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-[#013F32] p-6 text-white flex justify-between items-center">
              <div className="flex items-center gap-3">
                <Plus size={20} className="text-[#DD6A29]" />
                <h3 className="text-xl font-black">{editingProvider ? 'تعديل البيانات' : `إضافة ${activeTab === 'Internal' ? 'مندوب' : 'شركة'}`}</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-rose-500 rounded-full text-white transition-all shadow-lg"><X size={20} /></button>
            </div>
            <form onSubmit={handleSave} className="p-8 space-y-6 bg-[#FFF3EA]/40">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-[#013F32]/60 px-2 block uppercase tracking-widest">الاسم الكامل</label>
                  <input className="input-field w-full border-2 border-slate-100 focus:border-[#DD6A29] bg-white font-black py-2.5 px-4 rounded-xl text-[#013F32] outline-none transition-all" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-[#013F32]/60 px-2 block uppercase tracking-widest">رقم الموبايل</label>
                  <input className="input-field w-full border-2 border-slate-100 focus:border-[#DD6A29] bg-white font-mono font-black py-2.5 px-4 rounded-xl text-[#013F32] outline-none transition-all" required value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
                </div>
              </div>

              {activeTab === 'Shipping Company' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-in slide-in-from-top-2">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-[#013F32]/60 px-2 block uppercase">المسؤول</label>
                    <input className="input-field w-full border-2 border-slate-100 focus:border-[#DD6A29] bg-white font-black py-2.5 px-4 rounded-xl text-[#013F32] outline-none transition-all" value={formData.contactPerson} onChange={e => setFormData({ ...formData, contactPerson: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-[#013F32]/60 px-2 block uppercase">تواصل المسؤول</label>
                    <input className="input-field w-full border-2 border-slate-100 focus:border-[#DD6A29] bg-white font-mono font-black py-2.5 px-4 rounded-xl text-[#013F32] outline-none transition-all" value={formData.contactPhone} onChange={e => setFormData({ ...formData, contactPhone: e.target.value })} />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-[#013F32]/60 px-2 block uppercase">ملاحظات</label>
                <textarea className="input-field w-full border-2 border-slate-100 focus:border-[#DD6A29] bg-white min-h-[100px] font-black py-3 px-4 rounded-xl text-[#013F32] outline-none transition-all" placeholder="..." value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
              </div>

              <div className="pt-4 border-t border-slate-200 flex gap-3">
                <button type="submit" className="flex-1 bg-[#013F32] text-white py-3.5 rounded-xl font-black text-md shadow-xl hover:bg-black transition-all">حفظ البيانات</button>
                <button type="button" onClick={() => setShowAddModal(false)} className="px-8 bg-white border border-slate-200 text-slate-600 py-3.5 rounded-xl font-black text-md hover:bg-slate-50 transition-all">إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper Components
const DetailedSummaryCard = ({ label, count, value, rate, icon: Icon, color }: any) => {
  const colorMap: any = {
    emerald: 'bg-emerald-50 text-emerald-800',
    blue: 'bg-blue-50 text-blue-800',
    orange: 'bg-orange-50 text-orange-800',
    palm: 'bg-[#013F32]/5 text-[#013F32]',
  };

  return (
    <div className="bg-white p-4 rounded-[1.5rem] border border-slate-100 shadow-sm flex flex-col gap-2 group hover:shadow-md transition-all relative overflow-hidden">
      <div className="flex items-center justify-between relative z-10">
        <div className={`p-2 rounded-xl ${colorMap[color]} group-hover:scale-110 transition-transform shadow-inner`}><Icon size={18} /></div>
        <span className="text-[10px] font-black text-[#013F32]/60 uppercase tracking-widest">{label}</span>
      </div>
      <div className="flex flex-col relative z-10">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-[#013F32] tracking-tighter">{count}</span>
            <span className="text-[9px] font-black text-[#013F32]/40">طلب</span>
          </div>
          {rate && (
            <div className="bg-emerald-50 text-emerald-800 px-3 py-1 rounded-xl border border-emerald-100 flex items-center gap-1 animate-in fade-in zoom-in shadow-sm">
              <CheckCircle2 size={14} className="text-emerald-600" />
              <span className="text-2xl font-black leading-none">{rate}</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 mt-2">
          <div className="flex items-center gap-1.5 bg-[#FFF3EA] px-3 py-1.5 rounded-xl border border-[#013F32]/5 shadow-inner group-hover:border-[#DD6A29]/20 transition-colors">
            <DollarSign size={12} className="text-[#DD6A29]" />
            <span className="text-sm font-black text-[#013F32] tracking-tight" dir="ltr">
              {formatEnglishCurrency(value)}
            </span>
          </div>
        </div>
      </div>
      <div className={`absolute -bottom-6 -right-6 w-24 h-24 rounded-full opacity-[0.02] ${colorMap[color].split(' ')[0]}`}></div>
    </div>
  );
};

const ReportStatCard = ({ label, value, color, icon: Icon }: any) => (
  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 flex flex-col justify-between hover:shadow-md transition-shadow">
    <div className="flex justify-between items-center mb-4">
      <div className={`p-2 rounded-xl bg-white shadow-sm ${color}`}><Icon size={18} /></div>
    </div>
    <div>
      <p className="text-[10px] font-black text-[#013F32]/60 uppercase tracking-tight mb-1">{label}</p>
      <p className={`text-xl font-black tracking-tighter ${color}`}>{value}</p>
    </div>
  </div>
);

const AreaPerformanceRow = ({ label, percentage }: any) => (
  <div className="space-y-2">
    <div className="flex justify-between items-center px-1">
      <span className="text-xs font-black text-[#013F32]">{label}</span>
      <span className="text-[10px] font-black text-emerald-600">{percentage}%</span>
    </div>
    <div className="w-full bg-white h-2 rounded-full overflow-hidden shadow-inner">
      <div className="h-full bg-emerald-500 rounded-full transition-all duration-1000" style={{ width: `${percentage}%` }}></div>
    </div>
  </div>
);

const RatingBar = ({ label, rating }: any) => (
  <div className="space-y-1">
    <div className="flex justify-between items-center text-[9px] font-black text-[#013F32]/80 uppercase">
      <span>{label}</span>
      <span>{rating}%</span>
    </div>
    <div className="w-full bg-white h-1.5 rounded-full overflow-hidden shadow-inner">
      <div className="h-full bg-[#DD6A29] rounded-full transition-all duration-1000" style={{ width: `${rating}%` }}></div>
    </div>
  </div>
);

export default ShippingDashboard;
