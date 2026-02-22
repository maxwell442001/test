
import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Package, Clock, Phone, ChevronLeft, MessageSquare,
  User, MapPin, Tag, TrendingUp, AlertTriangle,
  CheckCircle2, Info, Truck, UserCheck,
  Wallet, Star, Activity, Hash, MessageCircle, Instagram,
  Facebook, Smartphone, Smartphone as MobileIcon, Plus, Check, ChevronDown, Gift, XCircle, MinusCircle, ShieldCheck,
  ShoppingCart, AlertCircle, Search, Filter, Megaphone, Edit3, UserPlus, Building2, ListTodo, Percent, Headset, PackageCheck,
  Printer, FileDown, FileText, ChevronUp, Share2, Layers, AlertOctagon, CreditCard, X, Trash2, UserCircle, Briefcase, History, FileEdit,
  FileSpreadsheet, Calendar, Send, UserRoundPlus
} from 'lucide-react';
import { Order, OrderStatus, OrderItem, UnitType, PaymentMethod, Product } from '../types';
import { getStatusColor, calculateOrderTotals, getStatusGradient, formatOrderNumber } from '../utils';
import { MOCK_PRODUCTS_DB } from '../constants';

const formatCurrencyShort = (value: number) => {
  return `${Math.round(value)} ج`;
};

const KPICard = ({ label, count, active, onClick, highlight, pulse }: any) => (
  <button onClick={onClick} className={`flex flex-col items-center justify-center p-2 rounded-xl border-2 transition-all relative overflow-hidden ${active ? `bg-[#013F32] text-white shadow-lg border-[#013F32]` : highlight && count > 0 ? 'from-rose-50 to-rose-100 border-rose-400 text-rose-900 animate-pulse' : 'bg-white border-slate-200 text-slate-900 hover:border-[#DD6A29]/50 hover:bg-slate-50'}`}>
    <span className="text-lg font-black leading-none mb-0.5">{count}</span>
    <span className={`text-[7px] font-black uppercase tracking-tighter text-center ${active ? 'opacity-80' : 'text-slate-600'}`}>{label}</span>
    {pulse && count > 0 && !active && <div className="absolute top-1 right-1 w-1.5 h-1.5 bg-rose-500 rounded-full animate-ping"></div>}
  </button>
);

const INITIAL_PILOTS = [
  { name: 'محمد سمير', phone: '01011223344' },
  { name: 'أحمد كمال', phone: '01222334455' }
];

const INITIAL_COMPANIES = [
  { name: 'أرامكس', phone: '16999' },
  { name: 'فيديكس', phone: '19988' }
];

interface Props {
  orders: Order[];
  onUpdate: (order: Order) => void;
  onChatOpen: (orderId: string) => void;
  initialExpandedOrderId?: string | null;
  systemDefinitions: any[];
  products: Product[];
}

const PreparationDashboard: React.FC<Props> = ({ orders, onUpdate, onChatOpen, initialExpandedOrderId, systemDefinitions, products }) => {
  const [filterStatus, setFilterStatus] = useState<string | 'All'>('All');
  const [openDropdown, setOpenDropdown] = useState<{ orderId: string, itemId?: string, type: string } | null>(null);
  const [expandedOrders, setExpandedOrders] = useState<string[]>([]);
  const [productSuggestions, setProductSuggestions] = useState<Product[]>([]);
  const [activeRowIndex, setActiveRowIndex] = useState<{ orderId: string, itemId: string } | null>(null);

  // Ref for global click detection to close dropdowns
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      // Check if the click is outside any potential dropdown container
      if (openDropdown && !(event.target as HTMLElement).closest('.dropdown-container')) {
        setOpenDropdown(null);
        setActiveRowIndex(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [openDropdown]);

  // Date & Time Filters
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState<string>('09:00');
  const [endTime, setEndTime] = useState<string>('03:00');
  const [quickDate, setQuickDateState] = useState<'yesterday' | 'today' | 'tomorrow' | 'all'>('today');

  const [pilots, setPilots] = useState(INITIAL_PILOTS);
  const [companies, setCompanies] = useState(INITIAL_COMPANIES);
  const [showAddNewCourier, setShowAddNewCourier] = useState<string | null>(null);
  const [newCourierData, setNewCourierData] = useState({ name: '', phone: '' });

  const workflowLabels = (systemDefinitions.find(d => d.id === 'order_workflow')?.items || []).map((i: any) => i.name);
  const activeWorkflowLabels = (systemDefinitions.find(d => d.id === 'order_workflow')?.items || []).filter((i: any) => i.active).map((i: any) => i.name);
  const activeItemStatusDef = (systemDefinitions.find(d => d.id === 'item_status')?.items || []).filter((i: any) => i.active).map((i: any) => i.name);
  const activeUnitsDef = (systemDefinitions.find(d => d.id === 'units')?.items || []).filter((i: any) => i.active).map((i: any) => i.name);
  const activePaymentDef = (systemDefinitions.find(d => d.id === 'payment_methods')?.items || []).filter((i: any) => i.active).map((i: any) => i.name);
  const pilotsDef = (systemDefinitions.find(d => d.id === 'pilots')?.items || []).filter((i: any) => i.active).map((i: any) => ({ name: i.name, phone: i.phone || '01...' }));

  const STATUS_MAP: Record<string, string> = {
    'تم الاستقبال': 'Received',
    'تحت المراجعة': 'Under Review',
    'تم التأكيد': 'Confirmed',
    'جاري التجهيز': 'In Preparation',
    'تم التحضير': 'Prepared',
    'انتظار طيار': 'Waiting for Courier',
    'تم التسليم للمندوب': 'Handed Over',
    'تم التوصيل': 'Delivered',
    'تم الإلغاء': 'Cancelled'
  };

  const getStatusFromLabel = (label: string): OrderStatus => {
    return (STATUS_MAP[label] || label) as OrderStatus;
  };

  const getLabelFromStatus = (status: string): string => {
    const entry = Object.entries(STATUS_MAP).find(([label, val]) => val === status);
    return entry ? entry[0] : status;
  };

  useEffect(() => {
    if (initialExpandedOrderId) {
      setExpandedOrders(prev => prev.includes(initialExpandedOrderId) ? prev : [...prev, initialExpandedOrderId]);
      const targetOrder = orders.find(o => o.id === initialExpandedOrderId);
      if (targetOrder && filterStatus !== 'All' && targetOrder.status !== filterStatus) {
        setFilterStatus('All');
      }
    }
  }, [initialExpandedOrderId, orders]);

  const handleQuickDate = (type: 'yesterday' | 'today' | 'tomorrow' | 'all') => {
    setQuickDateState(type);
    if (type === 'all') {
      setStartDate('');
      setEndDate('');
      return;
    }
    const d = new Date();
    if (type === 'yesterday') d.setDate(d.getDate() - 1);
    if (type === 'tomorrow') d.setDate(d.getDate() + 1);
    const dateStr = d.toISOString().split('T')[0];
    setStartDate(dateStr);
    setEndDate(dateStr);
  };

  const counts = useMemo(() => {
    const base: Record<string, number> = {};
    workflowLabels.forEach((label: string) => base[label] = 0);
    orders.forEach(o => {
      const label = getLabelFromStatus(o.status);
      if (base.hasOwnProperty(label)) base[label]++;
    });
    return base;
  }, [orders, workflowLabels]);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      let matchStatus = true;
      if (filterStatus !== 'All') {
        matchStatus = getLabelFromStatus(o.status) === filterStatus;
      } else {
        matchStatus = !['Delivered', 'Cancelled'].includes(o.status);
      }
      const orderDate = new Date(o.createdAt).toISOString().split('T')[0];
      const matchStart = startDate ? orderDate >= startDate : true;
      const matchEnd = endDate ? orderDate <= endDate : true;
      return matchStatus && matchStart && matchEnd;
    });
  }, [orders, filterStatus, startDate, endDate]);

  const toggleExpand = (orderId: string) => {
    setExpandedOrders(prev => prev.includes(orderId) ? prev.filter(id => id !== orderId) : [...prev, orderId]);
  };

  const handleStatusChange = (order: Order, statusLabel: string) => {
    onUpdate({ ...order, status: getStatusFromLabel(statusLabel) });
    setOpenDropdown(null);
  };

  const handleItemSearch = (order: Order, itemId: string, value: string) => {
    const newItems = order.items.map(item => item.id === itemId ? { ...item, productName: value } : item);
    onUpdate({ ...order, items: newItems });
    setActiveRowIndex({ orderId: order.id, itemId });
    const suggestions = (products || []).filter(p =>
      p.name.toLowerCase().includes(value.toLowerCase()) || (p.category && p.category.toLowerCase().includes(value.toLowerCase()))
    );
    setProductSuggestions(suggestions);
  };

  const selectProduct = (order: Order, itemId: string, product: Product) => {
    const unitKeys = Object.keys(product.unitPrices);
    const newItems = order.items.map(item =>
      item.id === itemId ? {
        ...item, productId: product.id, productName: product.name,
        unit: (unitKeys[0] as UnitType) || 'Piece',
        unitPrice: (product.unitPrices as any)[unitKeys[0]] || 0
      } : item
    );
    onUpdate({ ...order, items: newItems });
    setProductSuggestions([]);
    setActiveRowIndex(null);
  };

  const updateItemField = (order: Order, itemId: string, field: keyof OrderItem, value: any) => {
    const newItems = order.items.map(item => item.id === itemId ? { ...item, [field]: value } : item);
    onUpdate({ ...order, items: newItems });
  };

  const addNewItemRow = (order: Order) => {
    const newItem: OrderItem = { id: `new-${Date.now()}`, productId: '', productName: '', unit: 'Piece', description: '', quantity: 1, unitPrice: 0, availability: 'Available' };
    onUpdate({ ...order, items: [...order.items, newItem] });
  };

  const removeItemRow = (order: Order, itemId: string) => {
    if (order.items.length <= 1) return;
    onUpdate({ ...order, items: order.items.filter(i => i.id !== itemId) });
  };

  const handleAddNewCourier = (order: Order) => {
    if (!newCourierData.name || !newCourierData.phone) return;
    if (order.metadata.deliveryMethod === 'Internal') {
      setPilots([...pilots, { ...newCourierData }]);
      onUpdate({ ...order, metadata: { ...order.metadata, courierName: newCourierData.name, courierPhone: newCourierData.phone } });
    } else {
      setCompanies([...companies, { ...newCourierData }]);
      onUpdate({ ...order, metadata: { ...order.metadata, courierName: newCourierData.name, courierPhone: newCourierData.phone } });
    }
    setShowAddNewCourier(null);
    setNewCourierData({ name: '', phone: '' });
  };

  const getSourceIcon = (source: string) => {
    if (source.includes('واتساب')) return <MessageCircle size={14} />;
    if (source.includes('انستجرام')) return <Instagram size={14} />;
    if (source.includes('فيسبوك')) return <Facebook size={14} />;
    if (source.includes('موبايل')) return <Smartphone size={14} />;
    return <Hash size={14} />;
  };

  const handleShareOrder = (order: Order) => {
    const totals = calculateOrderTotals(order);
    const text = `الأطيب - فاتورة طلب ${order.invoiceNumber}\nالعميل: ${order.customer.name}\nالصافي: ${totals.net} ج.م`;
    if (navigator.share) { navigator.share({ title: 'فاتورة الأطيب', text, url: window.location.origin }); }
    else { navigator.clipboard.writeText(text); alert('تم نسخ التفاصيل'); }
  };

  const exportToExcel = () => {
    const headers = ["رقم الفاتورة", "العميل", "صافي الفاتورة", "الحالة"];
    const rows = filteredOrders.map(o => [o.invoiceNumber, o.customer.name, calculateOrderTotals(o).net, getLabelFromStatus(o.status)]);
    const csvContent = "\uFEFF" + [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `orders_export.csv`;
    link.click();
  };

  const noArrowsStyle = "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none";
  const handleNumberWheel = (e: React.WheelEvent<HTMLInputElement>) => e.currentTarget.blur();

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto pb-20">
      {/* KPI & Filter Combined Bar */}
      <div className="flex flex-col gap-4 no-print">
        <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-2">
          {workflowLabels.map((label: string) => (
            <KPICard key={label} label={label} count={counts[label]} active={filterStatus === label} highlight={label === 'تحت المراجعة'} pulse={label === 'تحت المراجعة'} onClick={() => setFilterStatus(label)} />
          ))}
          <button onClick={() => setFilterStatus('All')} className={`p-2 rounded-xl border-2 font-black text-[10px] transition-all ${filterStatus === 'All' ? 'bg-[#013F32] text-white border-[#013F32]' : 'bg-white text-slate-500 hover:bg-slate-50 border-slate-200'}`}>الكل</button>
        </div>

        {/* Compact Single Row Filter & Export Bar - UPGRADED COLORS */}
        <div className="bg-white p-3 rounded-[1.8rem] shadow-sm border border-gray-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex bg-[#FFF3EA] p-1 rounded-xl border border-[#013F32]/10 shadow-sm shrink-0">
              {['yesterday', 'today', 'tomorrow', 'all'].map((type: any) => (
                <button key={type} onClick={() => handleQuickDate(type)} className={`px-4 py-1.5 rounded-lg text-[10px] font-black transition-all ${quickDate === type ? 'bg-[#013F32] text-white shadow-md' : 'text-slate-600 hover:text-[#013F32]'}`}>{type === 'yesterday' ? 'أمس' : type === 'today' ? 'اليوم' : type === 'tomorrow' ? 'غداً' : 'الكل'}</button>
              ))}
            </div>
            <div className="flex items-center gap-3 bg-[#FFF3EA] p-1 rounded-xl border border-[#013F32]/10 shadow-sm">
              <div className="flex items-center gap-2 px-3 py-1 bg-white rounded-lg border border-[#DD6A29]/30 cursor-pointer group hover:border-[#DD6A29] transition-all relative" onClick={() => (document.getElementById('prepStart') as any)?.showPicker?.()}>
                <Calendar size={12} className="text-[#DD6A29]" /><input id="prepStart" type="date" className="bg-transparent border-none text-[#013F32] font-black text-[10px] outline-none cursor-pointer w-20 relative z-10" value={startDate} onChange={e => { setStartDate(e.target.value); setQuickDateState('all'); }} />
              </div>
              <div className="flex items-center gap-2 px-3 py-1 bg-white rounded-lg border border-[#DD6A29]/30 group hover:border-[#DD6A29] transition-all relative">
                <Clock size={12} className="text-[#DD6A29]" /><input type="time" className="bg-transparent border-none text-[#013F32] font-black text-[10px] outline-none w-14 relative z-10" value={startTime} onChange={e => setStartTime(e.target.value)} />
              </div>
              <div className="text-[#013F32]/40 font-black text-[10px] uppercase">إلى</div>
              <div className="flex items-center gap-2 px-3 py-1 bg-white rounded-lg border border-[#DD6A29]/30 cursor-pointer group hover:border-[#DD6A29] transition-all relative" onClick={() => (document.getElementById('prepEnd') as any)?.showPicker?.()}>
                <Calendar size={12} className="text-[#DD6A29]" /><input id="prepEnd" type="date" className="bg-transparent border-none text-[#013F32] font-black text-[10px] outline-none cursor-pointer w-20 relative z-10" value={endDate} onChange={e => { setEndDate(e.target.value); setQuickDateState('all'); }} />
              </div>
              <div className="flex items-center gap-2 px-3 py-1 bg-white rounded-lg border border-[#DD6A29]/30 group hover:border-[#DD6A29] transition-all relative">
                <Clock size={12} className="text-[#DD6A29]" /><input type="time" className="bg-transparent border-none text-[#013F32] font-black text-[10px] outline-none w-14 relative z-10" value={endTime} onChange={e => setEndTime(e.target.value)} />
              </div>
            </div>
          </div>
          <div className="flex gap-2 mr-auto">
            <button onClick={exportToExcel} className="w-10 h-10 bg-[#FFF3EA] text-[#013F32] border border-[#013F32]/10 rounded-xl flex items-center justify-center hover:bg-[#013F32] hover:text-white transition-all shadow-sm" title="تصدير Excel"><FileSpreadsheet size={18} /></button>
            <button onClick={() => { }} className="w-10 h-10 bg-[#FFF3EA] text-[#013F32] border border-[#013F32]/10 rounded-xl flex items-center justify-center hover:bg-[#013F32] hover:text-white transition-all shadow-sm" title="تصدير PDF"><FileText size={18} /></button>
            <button onClick={() => window.print()} className="w-10 h-10 bg-[#FFF3EA] text-[#013F32] border border-[#013F32]/10 rounded-xl flex items-center justify-center hover:bg-[#DD6A29] hover:text-white transition-all shadow-sm" title="طباعة"><Printer size={18} /></button>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-[2rem] p-16 text-center border border-dashed border-slate-200"><Package size={48} className="mx-auto text-slate-200 mb-4" /><p className="font-black text-slate-400 text-lg">لا توجد طلبات</p></div>
        ) : filteredOrders.map((order) => {
          const totals = calculateOrderTotals(order);
          const isExpanded = expandedOrders.includes(order.id);
          const currentLabel = getLabelFromStatus(order.status);
          const hasSpecialTiming = order.metadata.orderTiming !== 'عادي' && order.metadata.orderTiming !== 'Normal';

          return (
            <div key={order.id} className={`bg-white rounded-[2.2rem] shadow-sm border-2 transition-all duration-300 relative ${isExpanded ? 'border-[#DD6A29]/30' : 'border-slate-100 hover:border-slate-200'}`}>
              {/* Header Bar */}
              <div onClick={() => toggleExpand(order.id)} className={`p-4 flex items-stretch transition-all duration-300 bg-[#013F32] text-white shadow-md cursor-pointer ${isExpanded ? 'rounded-t-[2rem]' : 'rounded-[2.1rem]'}`}>
                <div className="flex flex-col border-l border-white/10 pl-4 shrink-0 justify-center" onClick={e => e.stopPropagation()}>
                  <div className="flex flex-col">
                    <span className="text-[8px] font-black text-[#DD6A29] uppercase tracking-wider">رقم الطلب</span>
                    <span className="text-2xl font-black leading-tight tracking-tight">{order.invoiceNumber}</span>
                    {hasSpecialTiming && (
                      <div className="mt-0.5">
                        <span className={`px-2 py-0.5 rounded-lg text-[8px] font-black border flex items-center gap-1 ${order.metadata.orderTiming === 'مستعجل جداً' || order.metadata.orderTiming === 'Urgent' ? 'bg-rose-500 border-rose-400' : 'bg-amber-500 border-amber-400'}`}>
                          {order.metadata.orderTiming === 'توقيت محدد' ? <Clock size={8} /> : <Activity size={8} />} {order.metadata.orderTimingValue || order.metadata.orderTiming}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="relative mt-2 dropdown-container">
                    <button onClick={() => setOpenDropdown(openDropdown?.orderId === order.id && openDropdown.type === 'status' ? null : { orderId: order.id, type: 'status' })} className={`flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg text-[9px] font-black border border-white/10 ${getStatusColor(order.status)}`}>
                      <span>{currentLabel}</span><ChevronDown size={10} className="opacity-60" />
                    </button>
                    {openDropdown?.orderId === order.id && openDropdown.type === 'status' && (
                      <div className="absolute top-full mt-1 right-0 w-36 bg-white border-2 border-[#013F32]/10 shadow-2xl rounded-xl overflow-hidden z-[100] border-t-4 border-t-[#DD6A29] animate-in fade-in slide-in-from-top-1">
                        {activeWorkflowLabels.map((s: string) => (<button key={s} onClick={() => handleStatusChange(order, s)} className="w-full text-right p-2.5 hover:bg-[#DD6A29] hover:text-white font-black text-[10px] border-b last:border-none text-[#013F32] transition-colors">{s}</button>))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex-1 flex flex-col justify-between mr-4 overflow-hidden">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-[150px]">
                      <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-[#DD6A29] shrink-0 border border-white/10"><User size={20} /></div>
                      <div className="overflow-hidden">
                        <span className="text-lg font-black truncate block">{order.customer.name}</span>
                        <div className="flex flex-wrap gap-1 mt-0.5">{order.customer.tags.slice(0, 2).map(tag => (<span key={tag} className="px-1.5 py-0.5 bg-white/10 text-white/70 text-[7px] font-black rounded-md border border-white/5">{tag}</span>))}</div>
                      </div>
                    </div>
                    <div className="flex flex-col shrink-0 px-3 border-r border-white/10">
                      <div className="flex items-center gap-2 text-[#DD6A29]"><Phone size={16} /><span className="font-mono font-black text-xl tracking-tighter">{order.customer.phones[0]}</span></div>
                      {order.customer.phones[1] && <span className="font-mono font-bold text-[11px] opacity-50 pr-7">{order.customer.phones[1]}</span>}
                    </div>

                    <div className="flex flex-col justify-center gap-1.5 shrink-0 px-4 border-r border-white/10 min-w-[120px]">
                      <div className="flex items-center justify-between gap-2 bg-white/5 px-2 py-0.5 rounded-lg border border-white/10">
                        <span className="text-[8px] font-black text-white/50 uppercase">إجمالي الطلبات:</span>
                        <span className="text-[10px] font-black text-[#DD6A29]">{order.customer.previousOrdersCount || 0}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 bg-white/5 px-2 py-0.5 rounded-lg border border-white/10">
                        <span className="text-[8px] font-black text-white/50 uppercase">المتوسط الشهري:</span>
                        <span className="text-[10px] font-black text-emerald-400">{order.customer.monthlyAverage || 0}</span>
                      </div>
                    </div>

                    <div className="flex flex-col justify-center gap-1.5 shrink-0 px-4 border-r border-white/10 min-w-[140px]">
                      <div className="flex items-center justify-between gap-3 group relative bg-white/5 px-2 py-0.5 rounded-lg border border-white/10 cursor-help" title={order.metadata.orderSource}><span className="text-[9px] font-black text-white/60 uppercase">المصدر:</span><div className="text-white flex items-center gap-1.5"><span className="text-[8px] font-bold">{order.metadata.orderSource}</span>{getSourceIcon(order.metadata.orderSource)}</div></div>
                      <div className="flex items-center justify-between gap-3 group relative bg-white/5 px-2 py-0.5 rounded-lg border border-white/10 cursor-help" title={Array.isArray(order.metadata.marketingCampaign) ? order.metadata.marketingCampaign.join('، ') : order.metadata.marketingCampaign}><span className="text-[9px] font-black text-white/60 uppercase">الحملة:</span><div className="text-white flex items-center gap-1.5"><span className={`text-[8px] font-black truncate max-w-[60px] ${order.metadata.marketingCampaign && order.metadata.marketingCampaign !== 'بدون حملة' ? 'text-orange-400' : 'text-white/30'}`}>{order.metadata.marketingCampaign && order.metadata.marketingCampaign !== 'بدون حملة' ? 'يتبع حملة' : 'لا يوجد'}</span><Megaphone size={12} /></div></div>
                    </div>
                    <div className="flex-1"></div>
                  </div>
                  <div className="mt-3 flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 group"><MapPin size={12} className="text-[#DD6A29] shrink-0" /><span className="text-[11px] font-bold text-white/80 truncate w-full" title={order.customer.addresses[0]}>{order.customer.addresses[0]}</span></div>
                </div>

                <div className="flex items-center gap-3 mr-4 shrink-0 h-full">
                  <div className="flex flex-col gap-2 h-full justify-center">
                    <div className="flex items-center gap-2">
                      <button onClick={(e) => { e.stopPropagation(); onChatOpen(order.id); }} className="w-10 h-10 bg-white/10 hover:bg-[#DD6A29] text-white rounded-xl flex items-center justify-center transition-all shadow-md border border-white/10 active:scale-90"><MessageSquare size={20} /></button>
                      <button onClick={(e) => { e.stopPropagation(); handleShareOrder(order); }} className="w-10 h-10 bg-white/10 hover:bg-[#DD6A29] text-white rounded-xl flex items-center justify-center transition-all shadow-md border border-white/10 active:scale-90"><Send size={18} /></button>
                    </div>
                    <div className="flex flex-col items-center bg-white/5 p-1.5 rounded-xl border border-white/10 hover:bg-[#DD6A29]/20 transition-all"><span className="text-[7px] font-black text-[#DD6A29] uppercase tracking-tighter">صافي القيمة</span><span className="text-lg font-black text-white leading-none tracking-tighter">{formatCurrencyShort(totals.net)}</span></div>
                  </div>
                  <div className={`transition-transform duration-500 self-center ${isExpanded ? 'rotate-180 text-[#DD6A29]' : 'text-white/30'}`}><ChevronDown size={28} /></div>
                </div>
              </div>

              {/* Expandable Body */}
              {isExpanded && (
                <div className="p-6 bg-[#fcfaf8]/40 border-t border-slate-200 animate-in slide-in-from-top-4 duration-500 overflow-visible">
                  <div className="space-y-6 overflow-visible">
                    <section className="bg-white rounded-[1.8rem] shadow-sm border border-slate-200 overflow-visible">
                      <div className="bg-slate-50/50 px-6 py-4 flex items-center justify-between border-b border-slate-200 rounded-t-[1.8rem]"><h4 className="text-xs font-black text-[#013F32] flex items-center gap-2 uppercase tracking-widest"><ShoppingCart size={16} className="text-[#DD6A29]" /> محتويات الطلب</h4><button onClick={() => addNewItemRow(order)} className="bg-[#013F32] text-white px-3 py-1.5 rounded-lg text-[9px] font-black flex items-center gap-2 hover:bg-black transition-all"><Plus size={12} /> إضافة صنف</button></div>
                      <table className="w-full text-right overflow-visible">
                        <thead className="bg-[#013F32]/5 text-[10px] font-black text-[#013F32] uppercase border-b border-slate-200"><tr><th className="p-3 pr-6">الصنف</th><th className="p-3 text-center">الوحدة</th><th className="p-3 text-center w-24">الكمية</th><th className="p-3 text-center w-24">السعر</th><th className="p-3 text-center">الموقف</th><th className="p-3 text-left pl-6">الإجمالي</th><th className="p-3 text-center w-10"></th></tr></thead>
                        <tbody className="divide-y divide-slate-100">{order.items.map((item) => (<tr key={item.id} className="hover:bg-gray-50/50 overflow-visible"><td className="p-2 pr-6 relative overflow-visible dropdown-container"><input className="w-full bg-white border-2 border-slate-200 focus:border-[#DD6A29] font-black text-[#013F32] text-xs p-1.5 rounded-lg outline-none transition-all" value={item.productName} onChange={e => handleItemSearch(order, item.id, e.target.value)} />{activeRowIndex?.itemId === item.id && productSuggestions.length > 0 && (<div className="absolute top-full right-6 w-52 bg-white border-2 border-[#013F32]/10 shadow-2xl rounded-xl overflow-hidden z-[200] border-t-4 border-t-[#DD6A29]">{productSuggestions.map(p => (<button key={p.id} onClick={() => selectProduct(order, item.id, p)} className="w-full text-right p-2.5 hover:bg-[#DD6A29] hover:text-white font-black text-[10px] border-b last:border-none">{p.name}</button>))}</div>)}</td><td className="p-2 text-center relative overflow-visible dropdown-container"><button onClick={() => setOpenDropdown(openDropdown?.itemId === item.id && openDropdown.type === 'unit' ? null : { orderId: order.id, itemId: item.id, type: 'unit' })} className="w-full flex items-center justify-between bg-white px-2 py-1.5 rounded-lg text-[10px] font-black border-2 border-slate-200"><span>{item.unit === 'Kilo' ? 'كيلو' : item.unit === 'Piece' ? 'قطعة' : item.unit === 'Package' ? 'عبوة' : item.unit === 'Offer' ? 'عرض' : item.unit}</span><ChevronDown size={10} /></button>{openDropdown?.itemId === item.id && openDropdown.type === 'unit' && (<div className="absolute top-full left-0 w-24 bg-white border-2 border-[#013F32]/10 shadow-2xl rounded-xl z-[150] overflow-hidden border-t-4 border-t-[#DD6A29]">{activeUnitsDef.map((u: string) => (<button key={u} onClick={() => { const map: any = { 'كيلو': 'Kilo', 'قطعة': 'Piece', 'عبوة': 'Package', 'عرض': 'Offer' }; updateItemField(order, item.id, 'unit', map[u] || u); setOpenDropdown(null); }} className="w-full text-right p-2.5 hover:bg-[#DD6A29] hover:text-white font-black text-[10px] border-b last:border-none">{u}</button>))}</div>)}</td><td className="p-2"><input type="number" onWheel={handleNumberWheel} className={`w-full bg-white border-2 border-slate-200 text-center font-black text-sm p-1.5 rounded-lg outline-none transition-all focus:border-[#DD6A29] ${noArrowsStyle}`} value={item.quantity} onChange={e => updateItemField(order, item.id, 'quantity', parseFloat(e.target.value) || 0)} /></td><td className="p-2"><input type="number" onWheel={handleNumberWheel} className={`w-full bg-white border-2 border-slate-200 text-center font-black text-sm p-1.5 rounded-lg outline-none transition-all focus:border-[#DD6A29] ${noArrowsStyle}`} value={item.unitPrice} onChange={e => updateItemField(order, item.id, 'unitPrice', parseFloat(e.target.value) || 0)} /></td><td className="p-2 relative overflow-visible dropdown-container"><button onClick={() => setOpenDropdown(openDropdown?.itemId === item.id && openDropdown.type === 'availability' ? null : { orderId: order.id, itemId: item.id, type: 'availability' })} className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-[10px] font-black bg-white border-2 border-slate-200 transition-all focus:border-[#DD6A29]"><span>{item.availability || 'متوفر'}</span><ChevronDown size={10} /></button>{openDropdown?.itemId === item.id && openDropdown.type === 'availability' && (<div className="absolute top-full left-0 right-0 bg-white border-2 border-[#013F32]/10 shadow-2xl rounded-xl z-[150] overflow-hidden border-t-4 border-t-[#DD6A29]">{activeItemStatusDef.map((opt: string) => (<button key={opt} onClick={() => { updateItemField(order, item.id, 'availability', opt); setOpenDropdown(null); }} className="w-full text-right p-2.5 hover:bg-[#DD6A29] hover:text-white font-black text-[10px] border-b last:border-none">{opt}</button>))}</div>)}</td><td className="p-2 text-left pl-6 font-black text-[#013F32] text-sm">{formatCurrencyShort(item.quantity * item.unitPrice)}</td><td className="p-2 text-center"><button onClick={() => removeItemRow(order, item.id)} className="p-1.5 text-rose-300 hover:text-rose-600 transition-colors"><Trash2 size={16} /></button></td></tr>))}</tbody></table></section>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                      <div className="lg:col-span-7 space-y-6">
                        <section className="bg-white p-6 rounded-[1.8rem] border border-slate-200 shadow-sm space-y-6 flex-1 h-full">
                          <div className="flex items-center justify-between border-b border-slate-200 pb-3"><h4 className="text-xs font-black text-[#013F32] flex items-center gap-2 uppercase tracking-widest"><Truck size={16} className="text-[#DD6A29]" /> التوصيل والشحن</h4><button onClick={() => setShowAddNewCourier(showAddNewCourier === order.id ? null : order.id)} className="p-1.5 text-[10px] font-black text-[#DD6A29] bg-[#FFF3EA] rounded-lg border border-[#DD6A29]/20 flex items-center gap-1 hover:bg-[#DD6A29] hover:text-white transition-all"><Plus size={12} /> {order.metadata.deliveryMethod === 'Internal' ? 'إضافة طيار جديد' : 'إضافة شركة جديدة'}</button></div>
                          {showAddNewCourier === order.id && (<div className="bg-[#FFF3EA] p-4 rounded-2xl border-2 border-dashed border-[#DD6A29]/30 space-y-3 animate-in slide-in-from-top-2"><div className="grid grid-cols-2 gap-3"><div><label className="text-[9px] font-black text-[#013F32]/60 mb-1 block uppercase">الاسم</label><input className="w-full h-10 bg-white rounded-xl px-4 text-xs font-bold border border-slate-200 focus:border-[#DD6A29] outline-none" placeholder="مثال: أحمد محمد" value={newCourierData.name} onChange={e => setNewCourierData({ ...newCourierData, name: e.target.value })} /></div><div><label className="text-[9px] font-black text-[#013F32]/60 mb-1 block uppercase">رقم الموبايل</label><input className="w-full h-10 bg-white rounded-xl px-4 text-xs font-mono border border-slate-200 focus:border-[#DD6A29] outline-none" placeholder="010..." value={newCourierData.phone} onChange={e => setNewCourierData({ ...newCourierData, phone: e.target.value })} /></div></div><div className="flex gap-2"><button onClick={() => handleAddNewCourier(order)} className="flex-1 bg-[#013F32] text-white py-2 rounded-xl text-[10px] font-black shadow-md hover:bg-black transition-all">حفظ البيانات</button><button onClick={() => setShowAddNewCourier(null)} className="px-4 py-2 bg-white text-slate-500 rounded-xl text-[10px] font-black border border-slate-200 hover:bg-slate-50">إلغاء</button></div></div>)}
                          <div className="space-y-4">
                            <div className="flex bg-[#FFF3EA] p-1 rounded-xl border border-[#013F32]/10 w-fit">
                              <button onClick={() => onUpdate({ ...order, metadata: { ...order.metadata, deliveryMethod: 'Internal' } })} className={`px-6 py-1.5 rounded-lg text-[10px] font-black transition-all ${order.metadata.deliveryMethod === 'Internal' ? 'bg-[#013F32] text-white shadow-md' : 'text-[#013F32]/40 hover:text-[#013F32]'}`}>طرفنا</button>
                              <button onClick={() => onUpdate({ ...order, metadata: { ...order.metadata, deliveryMethod: 'Shipping Company' } })} className={`px-6 py-1.5 rounded-lg text-[10px] font-black transition-all ${order.metadata.deliveryMethod === 'Shipping Company' ? 'bg-[#013F32] text-white shadow-md' : 'text-[#013F32]/40 hover:text-[#013F32]'}`}>شركة شحن</button>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="relative dropdown-container"><label className="text-[9px] font-black text-[#013F32]/60 uppercase block mb-1">{order.metadata.deliveryMethod === 'Internal' ? 'اسم الطيار' : 'اسم الشركة'}</label><button onClick={() => setOpenDropdown(openDropdown?.orderId === order.id && openDropdown.type === 'courier' ? null : { orderId: order.id, type: 'courier' })} className="w-full h-11 bg-white border border-slate-200 hover:border-[#DD6A29] rounded-xl px-4 flex items-center justify-between text-xs font-black text-[#013F32]"><span>{order.metadata.courierName || 'اختر من القائمة...'}</span><ChevronDown size={12} className="text-[#DD6A29]" /></button>{openDropdown?.orderId === order.id && openDropdown.type === 'courier' && (<div className="absolute top-full mt-1 right-0 w-full bg-white border-2 border-[#013F32]/10 shadow-2xl rounded-xl overflow-hidden z-[200] border-t-4 border-t-[#DD6A29]">{order.metadata.deliveryMethod === 'Internal' ? pilotsDef.map((p: any) => (<button key={p.name} onClick={() => { onUpdate({ ...order, metadata: { ...order.metadata, courierName: p.name, courierPhone: p.phone } }); setOpenDropdown(null); }} className="w-full text-right p-3 hover:bg-[#DD6A29] hover:text-white font-black text-[11px] border-b last:border-none flex justify-between"><span>{p.name}</span><span className="opacity-40 font-mono">{p.phone}</span></button>)) : companies.map((p: any) => (<button key={p.name} onClick={() => { onUpdate({ ...order, metadata: { ...order.metadata, courierName: p.name, courierPhone: p.phone } }); setOpenDropdown(null); }} className="w-full text-right p-3 hover:bg-[#DD6A29] hover:text-white font-black text-[11px] border-b last:border-none flex justify-between"><span>{p.name}</span><span className="opacity-40 font-mono">{p.phone}</span></button>))}</div>)}</div>
                              <div><label className="text-[9px] font-black text-[#013F32]/60 uppercase block mb-1">الموبايل</label><input className="w-full h-11 bg-white border border-slate-200 focus:border-[#DD6A29] outline-none rounded-xl px-4 text-xs font-mono font-black text-[#013F32]" value={order.metadata.courierPhone || ''} onChange={e => onUpdate({ ...order, metadata: { ...order.metadata, courierPhone: e.target.value } })} /></div>
                            </div>
                            {order.metadata.deliveryMethod === 'Shipping Company' && (<div className="grid grid-cols-2 gap-4 pt-2 animate-in slide-in-from-top-2"><div><label className="text-[9px] font-black text-[#013F32]/60 uppercase block mb-1">اسم مندوب الشركة</label><div className="relative"><UserRoundPlus size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" /><input className="w-full h-11 bg-white border border-slate-200 focus:border-[#DD6A29] outline-none rounded-xl px-4 pr-10 text-xs font-black text-[#013F32]" placeholder="مثال: كمال السيد" /></div></div><div><label className="text-[9px] font-black text-[#013F32]/60 uppercase block mb-1">رقم تواصل المندوب</label><div className="relative"><Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" /><input className="w-full h-11 bg-white border border-slate-200 focus:border-[#DD6A29] outline-none rounded-xl px-4 pr-10 text-xs font-mono font-black text-[#013F32]" placeholder="01..." /></div></div></div>)}
                          </div>
                          <div className="pt-4 mt-2 border-t border-slate-100">
                            <h4 className="text-[10px] font-black text-[#013F32] flex items-center gap-2 uppercase tracking-widest mb-4"><Wallet size={14} className="text-[#DD6A29]" /> التسوية المالية</h4>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-1.5 dropdown-container"><span className="text-[8px] font-black text-[#013F32]/60 uppercase block">طريقة التحصيل</span><div className="relative"><button onClick={() => setOpenDropdown(openDropdown?.orderId === order.id && openDropdown.type === 'pay_method' ? null : { orderId: order.id, type: 'pay_method' })} className="w-full h-10 bg-white border border-slate-200 hover:border-[#DD6A29] rounded-xl px-4 flex items-center justify-between text-xs font-black text-[#013F32]"><span>{order.metadata.paymentMethod || 'اختر...'}</span><ChevronDown size={12} className="text-[#DD6A29]" /></button>{openDropdown?.orderId === order.id && openDropdown.type === 'pay_method' && (<div className="absolute top-full mt-1 right-0 w-full bg-white border-2 border-[#013F32]/10 shadow-2xl rounded-xl overflow-hidden z-[200] border-t-4 border-t-[#DD6A29]">{activePaymentDef.map((m: string) => (<button key={m} onClick={() => { onUpdate({ ...order, metadata: { ...order.metadata, paymentMethod: m as any } }); setOpenDropdown(null); }} className="w-full text-right p-3 hover:bg-[#DD6A29] hover:text-white font-black text-[11px] border-b last:border-none text-[#013F32]">{m}</button>))}</div>)}</div></div>
                              <div className="space-y-1.5"><span className="text-[8px] font-black text-[#013F32]/60 uppercase block">سداد قيمة الفاتورة</span><button onClick={() => onUpdate({ ...order, metadata: { ...order.metadata, isPaidByCourier: !order.metadata.isPaidByCourier } })} className={`w-full h-10 flex items-center justify-between px-4 rounded-xl border-2 transition-all ${order.metadata.isPaidByCourier ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-slate-200'}`}><div className="flex items-center gap-2"><div className={`w-4 h-4 rounded flex items-center justify-center ${order.metadata.isPaidByCourier ? 'bg-emerald-600 text-white' : 'bg-slate-100'}`}>{order.metadata.isPaidByCourier && <Check size={10} strokeWidth={4} />}</div><span className={`text-[9px] font-black ${order.metadata.isPaidByCourier ? 'text-emerald-700' : 'text-[#013F32]/60'}`}>{order.metadata.isPaidByCourier ? 'تم السداد' : 'تم السداد'}</span></div></button></div>
                            </div>
                          </div>
                        </section>
                      </div>

                      {/* Order Summary UPGRADED per User Request */}
                      <div className="lg:col-span-5">
                        <section className="bg-[#013F32] text-white p-6 rounded-[2.5rem] shadow-2xl flex flex-col justify-between border border-white/5 h-full relative overflow-hidden group">
                          <div className="absolute top-0 right-0 w-80 h-80 bg-[#DD6A29] -translate-y-40 translate-x-40 rounded-full blur-[120px] opacity-15 pointer-events-none"></div>

                          <div className="space-y-4 relative z-10 flex-1">
                            <div className="flex items-center gap-4 border-b border-white/10 pb-3"><Wallet className="text-[#DD6A29]" size={20} /><h3 className="text-xl font-black">ملخص الطلب <span className="text-xs text-[#DD6A29] font-black">({order.items.length} صنف)</span></h3></div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-1"><span className="text-white/50 text-[10px] font-black uppercase tracking-widest px-1 block">إجمالي الطلب</span><div className="bg-white/5 p-3 rounded-2xl border border-white/10 backdrop-blur-sm h-[42px] flex flex-col justify-center shadow-inner"><p className="text-xl font-black tracking-tight">{totals.gross.toFixed(0)} <span className="text-[10px] opacity-50 font-bold uppercase">ج.م</span></p></div></div>
                              <div className="space-y-1"><div className="flex flex-col gap-1"><div className="flex items-center justify-between px-1"><span className="text-blue-400 text-[10px] font-black uppercase tracking-widest block">قيمة التوصيل</span></div><div className="bg-white/10 p-2 rounded-2xl border border-white/10 h-[42px] flex items-center shadow-inner focus-within:border-blue-400 transition-all"><input type="number" onWheel={handleNumberWheel} className={`bg-transparent border-none text-center font-black text-blue-300 w-full outline-none text-xl ${noArrowsStyle}`} value={order.customer.deliveryFee} onChange={e => onUpdate({ ...order, customer: { ...order.customer, deliveryFee: parseFloat(e.target.value) || 0 } })} /></div></div></div>

                              {/* Discount Section */}
                              <div className="space-y-1 col-span-2 md:col-span-1">
                                <div className="flex flex-col gap-1">
                                  <div className="flex justify-between items-center px-1">
                                    <span className="text-rose-400 text-[10px] font-black uppercase tracking-widest block">قيمة الخصم</span>
                                    {order.discount.type === 'percentage' && (
                                      <span className="text-xs font-black text-rose-400 bg-rose-400/10 px-1.5 py-0.5 rounded-full border border-rose-400/20">
                                        {((totals.gross * order.discount.value) / 100).toFixed(0)} ج
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex gap-1.5 items-center bg-white/10 p-2 rounded-2xl border border-white/10 h-[42px] hover:border-rose-400/50 transition-colors shadow-inner focus-within:border-rose-400">
                                    <input
                                      type="number"
                                      onWheel={handleNumberWheel}
                                      className={`bg-transparent border-none text-center font-black text-rose-400 w-full text-xl outline-none ${noArrowsStyle}`}
                                      value={order.discount.value}
                                      onChange={e => onUpdate({ ...order, discount: { ...order.discount, value: parseFloat(e.target.value) || 0 } })}
                                    />
                                    <div className="flex flex-col gap-0.5 shrink-0">
                                      <button
                                        onClick={() => onUpdate({ ...order, discount: { ...order.discount, type: 'fixed' } })}
                                        className={`px-1.5 py-0.5 rounded text-[8px] font-black transition-all ${order.discount.type === 'fixed' ? 'bg-rose-400 text-white shadow-lg' : 'bg-white/10 text-white/40 hover:text-white'}`}
                                      >ج</button>
                                      <button
                                        onClick={() => onUpdate({ ...order, discount: { ...order.discount, type: 'percentage' } })}
                                        className={`px-1.5 py-0.5 rounded text-[8px] font-black transition-all ${order.discount.type === 'percentage' ? 'bg-rose-400 text-white shadow-lg' : 'bg-white/10 text-white/40 hover:text-white'}`}
                                      >%</button>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Loyalty Points Section */}
                              <div className="space-y-1 col-span-2 md:col-span-1">
                                <div className="flex flex-col gap-1">
                                  <div className="flex items-center justify-between px-1">
                                    <span className="text-amber-400 text-[10px] font-black uppercase tracking-widest block">نقاط الولاء</span>
                                    <span className="text-[10px] font-black text-amber-500 whitespace-nowrap">{(order.customer.loyaltyPoints || 0) - (order.metadata.loyaltyDiscountUsed || 0)} نقطة</span>
                                  </div>
                                  <div className="bg-white/10 p-2 rounded-2xl border border-white/10 relative overflow-hidden h-[42px] flex items-center hover:border-amber-400/50 transition-colors shadow-inner focus-within:border-amber-400">
                                    <input
                                      type="number"
                                      onWheel={handleNumberWheel}
                                      className={`bg-transparent border-none text-center font-black text-amber-400 w-full outline-none text-xl placeholder-white/10 ${noArrowsStyle}`}
                                      placeholder="خصم نقاط"
                                      value={order.metadata.loyaltyDiscountUsed || ''}
                                      onChange={e => onUpdate({ ...order, metadata: { ...order.metadata, loyaltyDiscountUsed: Math.min(order.customer.loyaltyPoints || 0, parseFloat(e.target.value) || 0) } })}
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="pt-5 border-t border-white/10 mt-6 relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                            <div className="text-right">
                              <span className="text-white/30 text-[9px] font-black uppercase tracking-[0.2em] block mb-0.5">الصافي النهائي</span>
                              <p className="text-4xl font-black text-white tracking-tighter drop-shadow-2xl">{Math.round(totals.net)} <span className="text-base text-[#DD6A29]">ج.م</span></p>
                            </div>

                            <button onClick={() => handleStatusChange(order, 'تم التسليم للمندوب')} className="flex-1 max-w-[200px] py-4 bg-[#DD6A29] hover:bg-[#c45a20] text-white rounded-[1.5rem] font-black text-md shadow-2xl shadow-[#DD6A29]/20 transition-all active:scale-95 flex items-center justify-center gap-3 group"><PackageCheck size={24} className="group-hover:scale-110 transition-transform" /> تأكيد وتسليم</button>
                          </div>
                        </section>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PreparationDashboard;
