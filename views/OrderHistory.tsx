
import React, { useState, useMemo, useEffect } from 'react';
import {
  Search, User, ShoppingCart, Truck, Star, Clock,
  MessageSquare, UserCheck, ShieldCheck, Activity, Phone, Hash,
  Megaphone, ChevronDown, CheckCircle2,
  Smartphone, Facebook, Instagram, MessageCircle, Share2,
  UserCircle, Info, AlertOctagon, CreditCard, MapPin,
  Calendar, Timer, Award, Zap, Edit2, Shield, MoreVertical, Printer, Trash2
} from 'lucide-react';
import { Order } from '../types';
import { calculateOrderTotals, formatPriceEnglish } from '../utils';

interface Props {
  orders: Order[];
  onUpdate: (order: Order) => void;
  onChatOpen: (orderId: string) => void;
  systemDefinitions: any[];
}

const FINAL_STATUS_STYLES: Record<string, string> = {
  'مكتمل': 'bg-emerald-500 text-white border-emerald-600',
  'مرتجع بالكامل': 'bg-rose-500 text-white border-rose-600',
  'ملغي': 'bg-slate-400 text-white border-slate-500',
  'استبدال': 'bg-blue-500 text-white border-blue-600',
  'ناقص (مرتجع جزئي)': 'bg-amber-500 text-white border-amber-600',
  'شكوى': 'bg-orange-600 text-white border-orange-700'
};

const OrderHistory: React.FC<Props> = ({ orders, onUpdate, onChatOpen, systemDefinitions }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<{ orderId: string, type: string } | null>(null);
  const [filterByStatus, setFilterByStatus] = useState<string | 'All'>('All');

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (openDropdown && !(event.target as HTMLElement).closest('.dropdown-container')) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [openDropdown]);

  const invoiceStatusLabels = (systemDefinitions.find(d => d.id === 'invoice_status')?.items || []).map((i: any) => i.name);
  const activeInvoiceStatusLabels = (systemDefinitions.find(d => d.id === 'invoice_status')?.items || []).filter((i: any) => i.active).map((i: any) => i.name);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const matchSearch = o.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.customer.name.includes(searchTerm) ||
        o.customer.phones.some(p => p.includes(searchTerm));
      const orderDate = new Date(o.createdAt).toISOString().split('T')[0];
      const matchStart = startDate ? orderDate >= startDate : true;
      const matchEnd = endDate ? orderDate <= endDate : true;
      const evalStatus = o.evaluation?.status || 'مكتمل';
      const matchStatus = filterByStatus === 'All' ? true : evalStatus === filterByStatus;
      return matchSearch && matchStart && matchEnd && matchStatus;
    });
  }, [orders, searchTerm, startDate, endDate, filterByStatus]);

  const kpiStats = useMemo(() => {
    const stats: Record<string, number> = {};
    invoiceStatusLabels.forEach((s: string) => stats[s] = 0);
    orders.forEach(o => {
      const s = (o.evaluation?.status || 'مكتمل');
      if (stats.hasOwnProperty(s)) stats[s]++;
    });
    return stats;
  }, [orders, invoiceStatusLabels]);

  const handleUpdateEval = (order: Order, field: string, value: any) => {
    onUpdate({
      ...order,
      evaluation: {
        ...(order.evaluation || {
          productQuality: 'ممتاز', productQualityNote: '',
          deliverySpeed: 'سريع', deliverySpeedNote: '',
          courierBehavior: 'مؤدب', courierBehaviorNote: '',
          status: 'مكتمل'
        }),
        [field]: value
      }
    });
    setOpenDropdown(null);
  };

  return (
    <div className="space-y-8 pb-32 overflow-visible">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 no-print overflow-visible">
        {invoiceStatusLabels.map((label: string) => (
          <HistoryKPICard
            key={label}
            label={label}
            count={kpiStats[label]}
            active={filterByStatus === label}
            onClick={() => setFilterByStatus(label)}
            color={label === 'شكوى' ? 'orange' : label === 'مكتمل' ? 'emerald' : label.includes('مرتجع') ? 'rose' : 'slate'}
            icon={label === 'شكوى' ? AlertOctagon : CheckCircle2}
          />
        ))}
        <button onClick={() => setFilterByStatus('All')} className={`p-4 rounded-[2rem] border-2 font-black text-xs transition-all ${filterByStatus === 'All' ? 'bg-[#013F32] text-white border-[#013F32]' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'}`}>الكل</button>
      </div>

      <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col xl:flex-row gap-6 items-center justify-between no-print overflow-visible">
        <div className="relative w-full xl:w-1/3">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-[#013F32]/20" size={20} />
          <input className="w-full pr-12 pl-6 py-4 bg-[#FFF3EA]/40 border border-[#013F32]/5 rounded-[1.5rem] font-black text-[#013F32] focus:ring-2 focus:ring-[#DD6A29]/20 outline-none" placeholder="بحث باسم العميل، رقم الهاتف، أو رقم الفاتورة..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>

        <div className="flex items-center gap-3 bg-[#FFF3EA] p-1.5 rounded-[1.5rem] border-2 border-[#013F32]/10 shadow-sm">
          <div className="flex items-center gap-3 px-4 py-1 cursor-pointer" onClick={() => (document.getElementById('histFrom') as any)?.showPicker?.()}>
            <span className="text-[10px] font-black text-[#013F32]/60 uppercase">من تاريخ</span>
            <input id="histFrom" type="date" className="bg-transparent border-none text-[#013F32] font-black text-xs outline-none cursor-pointer" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div className="w-px h-6 bg-slate-300"></div>
          <div className="flex items-center gap-3 px-4 py-1 cursor-pointer" onClick={() => (document.getElementById('histTo') as any)?.showPicker?.()}>
            <span className="text-[10px] font-black text-[#013F32]/60 uppercase">إلى تاريخ</span>
            <input id="histTo" type="date" className="bg-transparent border-none text-[#013F32] font-black text-xs outline-none cursor-pointer" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="space-y-4 overflow-visible">
        {filteredOrders.map(order => {
          const totals = calculateOrderTotals(order);
          const isExpanded = expandedOrderId === order.id;
          const currentEvalStatus = order.evaluation?.status || 'مكتمل';
          const isDropdownOpen = openDropdown?.orderId === order.id;

          return (
            <div
              key={order.id}
              className={`bg-white rounded-[2.5rem] shadow-sm border transition-all duration-300 relative ${isExpanded ? 'border-[#DD6A29]/30 ring-1 ring-[#DD6A29]/10 shadow-xl' : 'border-slate-100 hover:border-slate-200'} ${isDropdownOpen ? 'z-[100]' : 'z-auto'}`}
            >
              <div
                onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                className={`p-5 cursor-pointer transition-all rounded-[2.5rem] bg-[#013F32] text-white shadow-md hover:bg-[#023329] flex flex-col gap-4 relative overflow-visible group`}
              >
                <div className="absolute top-0 left-0 w-32 h-full bg-[#DD6A29] opacity-0 group-hover:opacity-5 -translate-x-full group-hover:translate-x-0 transition-all duration-700 skew-x-12 pointer-events-none"></div>

                <div className="flex items-center justify-between relative z-10">
                  <div className="flex items-center gap-6 flex-1 min-w-0">
                    <div className="flex flex-col border-l pl-6 shrink-0 border-white/10">
                      <span className="text-[9px] font-black uppercase text-[#DD6A29] mb-0.5 tracking-widest">رقم الطلب</span>
                      <span className="text-2xl font-black tracking-tight">{order.invoiceNumber}</span>
                    </div>
                    <div className="flex flex-col min-w-0">
                      <h4 className="font-black text-xl truncate">{order.customer.name}</h4>
                      <div className="flex items-center gap-4 mt-1">
                        <div className="flex items-center gap-1.5"><Phone size={12} className="text-[#DD6A29]" /><span className="text-[11px] font-mono font-bold opacity-60">{order.customer.phones[0]}</span></div>
                        <div className="flex items-center gap-1.5 bg-white/5 px-2 py-0.5 rounded-lg border border-white/5"><MapPin size={10} className="text-[#DD6A29]" /><span className="text-[9px] font-bold text-white/50 truncate max-w-[200px]">{order.customer.addresses[0]}</span></div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 shrink-0 mr-4 overflow-visible">
                    <div className="flex flex-col items-center px-4 border-r border-white/10">
                      <span className="text-[8px] font-black text-[#DD6A29] uppercase mb-0.5 tracking-widest">صافي الفاتورة</span>
                      <span className="text-xl font-black text-white">{formatPriceEnglish(totals.net)}</span>
                    </div>
                    <div className="flex flex-col items-center px-4 border-r border-white/10">
                      <span className="text-[8px] font-black text-blue-300 uppercase mb-0.5 tracking-widest">التوصيل</span>
                      <span className="text-sm font-black text-white">{formatPriceEnglish(totals.deliveryFee)}</span>
                    </div>

                    <div className="flex flex-col items-end px-4 border-r border-white/10 dropdown-container" onClick={e => e.stopPropagation()}>
                      <span className="text-[8px] font-black text-white/40 uppercase mb-1">موقف الفاتورة</span>
                      <div className="relative">
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setOpenDropdown(openDropdown?.orderId === order.id && openDropdown.type === 'status_header' ? null : { orderId: order.id, type: 'status_header' });
                          }}
                          className={`flex items-center justify-between gap-2 px-3 py-1 rounded-lg text-[9px] font-black border transition-colors ${FINAL_STATUS_STYLES[currentEvalStatus] || 'bg-white text-slate-800 border-slate-200'}`}
                        >
                          <span>{currentEvalStatus}</span>
                          <ChevronDown size={10} className="opacity-60" />
                        </button>

                        {openDropdown?.orderId === order.id && openDropdown.type === 'status_header' && (
                          <div className="absolute top-full mt-1 right-0 w-44 bg-white border-2 border-[#013F32]/10 shadow-2xl rounded-xl overflow-hidden z-[999] border-t-4 border-t-[#DD6A29] animate-in fade-in slide-in-from-top-1 duration-200">
                            <div className="max-h-56 overflow-y-auto">
                              {activeInvoiceStatusLabels.map(s => (
                                <button
                                  key={s}
                                  onClick={(e) => { e.stopPropagation(); handleUpdateEval(order, 'status', s); }}
                                  className="w-full text-right px-4 py-2.5 hover:bg-[#DD6A29] hover:text-white font-black text-[10px] border-b last:border-none text-[#013F32] transition-colors flex items-center justify-between group"
                                >
                                  <span>{s}</span>
                                  {currentEvalStatus === s && <CheckCircle2 size={12} className="group-hover:text-white text-emerald-500" />}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 dropdown-container" onClick={e => e.stopPropagation()}>
                      <div className="relative">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenDropdown(openDropdown?.orderId === order.id && openDropdown.type === 'more_actions' ? null : { orderId: order.id, type: 'more_actions' });
                          }}
                          className={`p-2.5 rounded-xl transition-all border ${openDropdown?.orderId === order.id && openDropdown.type === 'more_actions' ? 'bg-[#DD6A29] text-white border-[#DD6A29]' : 'bg-white/5 text-white/40 hover:bg-[#DD6A29] hover:text-white border-white/5'}`}
                        >
                          <MoreVertical size={18} />
                        </button>

                        {openDropdown?.orderId === order.id && openDropdown.type === 'more_actions' && (
                          <div className="absolute top-full mt-2 left-0 w-48 bg-white border-2 border-[#013F32]/10 shadow-[0_15px_40px_rgba(0,0,0,0.2)] rounded-2xl overflow-hidden z-[999] border-t-4 border-t-[#DD6A29] animate-in fade-in slide-in-from-top-1 duration-200">
                            <div className="p-1.5">
                              <button className="w-full text-right px-4 py-3 hover:bg-slate-50 text-[#013F32] font-black text-[11px] flex items-center justify-between group rounded-xl transition-all">
                                <span>طباعة الفاتورة</span>
                                <Printer size={14} className="text-slate-400 group-hover:text-[#DD6A29]" />
                              </button>
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(order.invoiceNumber);
                                  setOpenDropdown(null);
                                }}
                                className="w-full text-right px-4 py-3 hover:bg-slate-50 text-[#013F32] font-black text-[11px] flex items-center justify-between group rounded-xl transition-all"
                              >
                                <span>نسخ رقم الطلب</span>
                                <Hash size={14} className="text-slate-400 group-hover:text-[#DD6A29]" />
                              </button>
                              <button className="w-full text-right px-4 py-3 hover:bg-slate-50 text-[#013F32] font-black text-[11px] flex items-center justify-between group rounded-xl transition-all">
                                <span>تكرار الطلب</span>
                                <Zap size={14} className="text-slate-400 group-hover:text-amber-500" />
                              </button>
                              <div className="h-px bg-slate-50 my-1 mx-2"></div>
                              <button className="w-full text-right px-4 py-3 hover:bg-rose-50 text-rose-600 font-black text-[11px] flex items-center justify-between group rounded-xl transition-all">
                                <span>حذف من السجل</span>
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                      <div className={`transition-transform duration-500 ${isExpanded ? 'rotate-180 text-[#DD6A29]' : 'text-white/20'}`}><ChevronDown size={28} /></div>
                    </div>
                  </div>
                </div>
              </div>

              {isExpanded && (
                <div className="p-8 space-y-8 animate-in slide-in-from-top-4 duration-500 bg-[#FCFAF8]/60 rounded-b-[2.5rem] overflow-visible">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch overflow-visible">
                    <section className="bg-white p-7 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col h-full relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-1 h-full bg-[#DD6A29] opacity-40"></div>
                      <DetailSectionTitle icon={UserCircle} label="ملف العميل الكامل" />
                      <div className="mt-6 space-y-5 flex-1">
                        <div>
                          <h4 className="text-lg font-black text-[#013F32] leading-tight mb-1">{order.customer.name}</h4>
                          <div className="flex items-center gap-2">
                            <span className="bg-orange-50 text-[#DD6A29] text-[9px] font-black px-2 py-0.5 rounded-lg border border-[#DD6A29]/10 shadow-sm">ID: #{order.id.slice(-5)}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 gap-3">
                          <div className="flex items-center justify-between p-3 bg-slate-50/50 rounded-2xl border border-slate-100">
                            <div className="flex items-center gap-3"><Phone size={14} className="text-[#DD6A29]" /><span className="text-[11px] font-mono font-bold text-[#013F32]">{order.customer.phones[0]}</span></div>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-start gap-3 p-3 bg-white border border-slate-100 rounded-2xl shadow-sm">
                            <MapPin size={16} className="text-[#DD6A29] shrink-0 mt-0.5" />
                            <div className="flex flex-col gap-1 overflow-hidden">
                              <span className="text-[11px] font-bold text-slate-600 leading-relaxed">{order.customer.addresses[0]}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </section>

                    <section className="bg-[#013F32] p-7 rounded-[2.5rem] text-white relative overflow-hidden flex flex-col h-full shadow-2xl border border-white/5 group">
                      <div className="absolute top-0 right-0 w-64 h-64 bg-[#DD6A29] rounded-full blur-[100px] opacity-10 pointer-events-none group-hover:opacity-15 transition-opacity"></div>
                      <DetailSectionTitle icon={ShoppingCart} label="ملخص البيانات المالية" dark />
                      <div className="mt-8 space-y-4 relative z-10 flex-1 flex flex-col justify-between">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-white/5 p-4 rounded-3xl border border-white/10 shadow-inner hover:bg-white/10 transition-colors">
                            <span className="text-[9px] font-black text-white/40 uppercase block mb-1 tracking-widest">إجمالي الأصناف</span>
                            <span className="text-2xl font-black text-white">{formatPriceEnglish(totals.gross)}</span>
                          </div>
                          <div className="bg-white/5 p-4 rounded-3xl border border-white/10 shadow-inner hover:bg-white/10 transition-colors">
                            <span className="text-[9px] font-black text-white/40 uppercase block mb-1 tracking-widest">البنود</span>
                            <span className="text-2xl font-black text-white">{totals.itemCount}</span>
                          </div>
                        </div>
                        <div className="pt-6 border-t border-white/10 flex flex-col items-center gap-5 mt-4">
                          <div className="text-center">
                            <span className="text-white/20 text-[10px] font-black uppercase tracking-[0.4em] block mb-1">الصافي النهائي المستحق</span>
                            <p className="text-6xl font-black text-white tracking-tighter drop-shadow-xl">{formatPriceEnglish(totals.net)}</p>
                          </div>
                        </div>
                      </div>
                    </section>

                    <section className="bg-white p-7 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col h-full relative overflow-hidden group">
                      <div className="absolute top-0 left-0 w-1 h-full bg-[#013F32] opacity-40"></div>
                      <DetailSectionTitle icon={UserCheck} label="فريق العمل والعمليات" />
                      <div className="mt-8 space-y-6 flex-1">
                        <div className="grid grid-cols-1 gap-4">
                          <div className="p-4 bg-[#FCFAF8] rounded-[1.8rem] border border-slate-100 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow">
                            <div className="w-12 h-12 bg-[#013F32] text-white rounded-2xl flex items-center justify-center font-black text-lg shadow-inner">{order.metadata.receivingSupervisor.substring(0, 1)}</div>
                            <div className="flex flex-col">
                              <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">مسؤول الاستقبال</span>
                              <span className="text-[13px] font-black text-[#013F32]">{order.metadata.receivingSupervisor}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </section>
                  </div>

                  <div className="grid grid-cols-1 overflow-visible">
                    <section className="bg-white p-7 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col gap-6 overflow-visible">
                      <DetailSectionTitle icon={ShieldCheck} label="تقييم الجودة والخدمة للطلب" />
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 overflow-visible">
                        <div className="space-y-3">
                          <EvalDropdown
                            label="جودة الأصناف"
                            value={order.evaluation?.productQuality || 'اختر...'}
                            options={['ممتاز', 'متوسط', 'سيء', 'بعض المنتجات سيئة', 'ملاحظات بسيطة']}
                            isOpen={openDropdown?.orderId === order.id && openDropdown?.type === 'eval_prod'}
                            toggle={() => setOpenDropdown(openDropdown?.orderId === order.id && openDropdown?.type === 'eval_prod' ? null : { orderId: order.id, type: 'eval_prod' })}
                            onSelect={(v: any) => handleUpdateEval(order, 'productQuality', v)}
                          />
                          <textarea
                            className="w-full bg-slate-50 border border-slate-100 rounded-[1.5rem] p-3 text-[11px] font-bold text-slate-600 outline-none focus:border-[#DD6A29] transition-all resize-none h-16 shadow-inner"
                            placeholder="ملاحظات جودة الأصناف..."
                            value={order.evaluation?.productQualityNote || ''}
                            onChange={(e) => handleUpdateEval(order, 'productQualityNote', e.target.value)}
                          />
                        </div>
                        <div className="space-y-3">
                          <EvalDropdown
                            label="سرعة التوصيل"
                            value={order.evaluation?.deliverySpeed || 'اختر...'}
                            options={['سريع', 'متوسط', 'بطيء', 'تأخير كبير']}
                            isOpen={openDropdown?.orderId === order.id && openDropdown?.type === 'eval_speed'}
                            toggle={() => setOpenDropdown(openDropdown?.orderId === order.id && openDropdown?.type === 'eval_speed' ? null : { orderId: order.id, type: 'eval_speed' })}
                            onSelect={(v: any) => handleUpdateEval(order, 'deliverySpeed', v)}
                          />
                          <textarea
                            className="w-full bg-slate-50 border border-slate-100 rounded-[1.5rem] p-3 text-[11px] font-bold text-slate-600 outline-none focus:border-[#DD6A29] transition-all resize-none h-16 shadow-inner"
                            placeholder="ملاحظات سرعة التوصيل..."
                            value={order.evaluation?.deliverySpeedNote || ''}
                            onChange={(e) => handleUpdateEval(order, 'deliverySpeedNote', e.target.value)}
                          />
                        </div>
                        <div className="space-y-3">
                          <EvalDropdown
                            label="أداء المندوب"
                            value={order.evaluation?.courierBehavior || 'اختر...'}
                            options={['مؤدب', 'اسلوبه سيء', 'طلب فلوس زيادة', 'رفض صعود الأوردر']}
                            isOpen={openDropdown?.orderId === order.id && openDropdown?.type === 'eval_courier'}
                            toggle={() => setOpenDropdown(openDropdown?.orderId === order.id && openDropdown?.type === 'eval_courier' ? null : { orderId: order.id, type: 'eval_courier' })}
                            onSelect={(v: any) => handleUpdateEval(order, 'courierBehavior', v)}
                          />
                          <textarea
                            className="w-full bg-slate-50 border border-slate-100 rounded-[1.5rem] p-3 text-[11px] font-bold text-slate-600 outline-none focus:border-[#DD6A29] transition-all resize-none h-16 shadow-inner"
                            placeholder="ملاحظات سلوك المندوب..."
                            value={order.evaluation?.courierBehaviorNote || ''}
                            onChange={(e) => handleUpdateEval(order, 'courierBehaviorNote', e.target.value)}
                          />
                        </div>
                        <div className="space-y-3 overflow-visible">
                          <EvalDropdown
                            label="موقف الفاتورة النهائي"
                            value={currentEvalStatus}
                            options={activeInvoiceStatusLabels}
                            isOpen={openDropdown?.orderId === order.id && openDropdown?.type === 'status_inner'}
                            toggle={() => setOpenDropdown(openDropdown?.orderId === order.id && openDropdown?.type === 'status_inner' ? null : { orderId: order.id, type: 'status_inner' })}
                            onSelect={(v: any) => handleUpdateEval(order, 'status', v)}
                            highlight
                            customStyles={FINAL_STATUS_STYLES}
                          />
                        </div>
                      </div>
                    </section>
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

const HistoryKPICard = ({ label, count, active, onClick, color, icon: Icon }: any) => {
  const colorMap: any = {
    emerald: active ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-white border-slate-200 text-emerald-800 hover:border-emerald-500',
    rose: active ? 'bg-rose-500 border-rose-500 text-white' : 'bg-white border-slate-200 text-rose-800 hover:border-rose-500',
    slate: active ? 'bg-[#013F32] border-[#013F32] text-white' : 'bg-white border-slate-200 text-[#013F32] hover:border-[#013F32]',
    orange: active ? 'bg-orange-600 border-orange-600 text-white' : 'bg-white border-slate-200 text-orange-800 hover:border-orange-500'
  };
  return (
    <button onClick={onClick} className={`p-4 rounded-[2rem] border-2 transition-all flex items-center justify-between shadow-sm relative group ${colorMap[color]} ${active ? 'shadow-lg scale-105' : 'hover:bg-slate-50'}`}>
      <div className="flex flex-col items-start">
        <span className="text-2xl font-black leading-none mb-1">{count}</span>
        <span className="text-[10px] font-black uppercase tracking-wider opacity-70">{label}</span>
      </div>
      <div className={`p-2 rounded-xl ${active ? 'bg-white/20' : 'bg-slate-50 group-hover:bg-white transition-colors'}`}><Icon size={20} /></div>
    </button>
  );
};

const DetailSectionTitle = ({ icon: Icon, label, dark }: any) => (
  <h5 className={`flex items-center gap-3 font-black text-sm border-r-4 border-[#DD6A29] pr-3 ${dark ? 'text-white' : 'text-[#013F32]'}`}>
    <Icon size={18} className="text-[#DD6A29]" /> {label}
  </h5>
);

const EvalDropdown = ({ label, value, options, isOpen, toggle, onSelect, highlight, customStyles }: any) => {
  const currentStyle = customStyles && customStyles[value] ? customStyles[value] : (highlight ? 'bg-orange-50/50 border-orange-200 text-orange-800' : 'bg-white border-slate-200 text-[#013F32]');
  return (
    <div className="space-y-1.5 relative dropdown-container overflow-visible">
      <label className="text-[9px] font-black text-slate-400 uppercase block px-3 tracking-widest">{label}</label>
      <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(); }} className={`w-full h-11 flex items-center justify-between px-4 rounded-xl border-2 transition-colors ${currentStyle}`}>
        <span className={`${value === 'اختر...' ? 'text-slate-300' : ''} font-black text-xs truncate`}>{value}</span>
        <ChevronDown size={14} className={`${value === 'اختر...' ? 'text-slate-300' : 'opacity-60'} shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <div className="absolute top-full mt-1 right-0 w-full bg-white border-2 border-[#013F32]/10 shadow-[0_15px_40px_rgba(0,0,0,0.2)] rounded-xl overflow-hidden z-[999] border-t-4 border-t-[#DD6A29] animate-in fade-in slide-in-from-top-1">
          <div className="max-h-56 overflow-y-auto">
            {options.map((opt: any) => (
              <button key={opt} onClick={(e) => { e.preventDefault(); e.stopPropagation(); onSelect(opt); }} className="w-full text-right p-3 hover:bg-[#DD6A29] hover:text-white font-black text-[10px] border-b last:border-none transition-colors text-[#013F32] flex items-center justify-between group">
                <span>{opt}</span>
                {value === opt && <CheckCircle2 size={12} className="group-hover:text-white text-emerald-500" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderHistory;
