
import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search, ShoppingCart, User, Plus, Trash2,
  CreditCard, X, ChevronDown,
  Receipt, Wallet, Smartphone, Zap, Gift,
  Calendar, Clock, Check, Edit2, Box, Barcode,
  Save, Printer, Send, FileDown, FileSpreadsheet, FileJson, FileEdit, UserPlus,
  ChevronRight, ChevronLeft, UserCheck
} from 'lucide-react';
import { MOCK_PRODUCTS_DB, MOCK_CUSTOMERS_DB, CUSTOMER_TAGS } from '../constants';
import { Order, Customer, UnitType, Product } from '../types';
import { getOperationalDay, calculateOrderTotals, formatSmartNumber, generateInvoiceCode } from '../utils';

interface ActiveInvoice {
  id: string;
  sequence: number;
  customer: any | null;
  items: any[];
  globalDiscount: { type: 'fixed' | 'percentage'; value: number };
  loyaltyPointsUsed: number;
  changeDiscount: number;
  manualAdjustment: number;
  notes: string;
  paymentMethod: string;
  invoiceCode?: string;
}

interface POSProps {
  onCommitSale: (order: Order) => void;
  products: Product[];
  customers: Customer[];
  onSaveCustomer: (cust: Customer) => Promise<any>;
  onSaveProduct: (prod: Product) => Promise<any>;
  systemDefinitions: any[];
}

const POSDashboard: React.FC<POSProps> = ({ onCommitSale, products, customers, onSaveCustomer, onSaveProduct, systemDefinitions }) => {
  const unitsDef = (systemDefinitions.find(d => d.id === 'units')?.items || []).filter((i: any) => i.active).map((i: any) => i.name);
  const categoriesDef = (systemDefinitions.find(d => d.id === 'product_categories')?.items || []).filter((i: any) => i.active).map((i: any) => i.name);
  const payDef = (systemDefinitions.find(d => d.id === 'payment_methods')?.items || []).filter((i: any) => i.active).map((i: any) => i.name);

  const TREASURIES = payDef.map((name: string) => {
    if (name === 'Cash') return { id: 'Staff', name: 'خزينة الموظف (الافتراضية)', icon: Wallet, color: 'text-emerald-500' };
    if (name === 'Vodafone Cash') return { id: 'Vodafone Cash', name: 'فودافون كاش', icon: Smartphone, color: 'text-rose-500' };
    if (name === 'InstaPay') return { id: 'InstaPay', name: 'انستا باي', icon: Zap, color: 'text-purple-500' };
    return { id: name, name, icon: CreditCard, color: 'text-blue-600' };
  });

  if (TREASURIES.length === 0) {
    TREASURIES.push({ id: 'Staff', name: 'خزينة الموظف (الافتراضية)', icon: Wallet, color: 'text-emerald-500' });
  }
  const [globalSequence, setGlobalSequence] = useState(1);
  const [invoiceSearchTerm, setInvoiceSearchTerm] = useState('');

  const noArrowsStyle = "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none";
  const cellInputBase = "w-full h-9 bg-white border border-slate-200 focus:border-[#DD6A29] rounded-lg px-2 text-center text-xs font-black outline-none transition-all disabled:bg-slate-50 disabled:text-slate-300";
  const readOnlyCell = "w-full h-9 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center text-xs font-black text-[#013F32]";

  const formatSeq = (num: number) => num.toString().padStart(6, '0');

  const createEmptyItems = (count = 4) => Array(count).fill(null).map(() => ({
    id: Math.random().toString(),
    productId: '',
    productName: '',
    unit: 'Piece' as UnitType,
    quantity: 0,
    unitPrice: 0,
    itemDiscount: 0,
    isPlaceholder: true
  }));

  const [invoices, setInvoices] = useState<ActiveInvoice[]>([
    { id: `inv-${Date.now()}`, sequence: 1, invoiceCode: generateInvoiceCode('pos', 1), customer: null, items: createEmptyItems(), globalDiscount: { type: 'percentage', value: 0 }, loyaltyPointsUsed: 0, changeDiscount: 0, manualAdjustment: 0, notes: '', paymentMethod: 'Staff' }
  ]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [productSearch, setProductSearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerSearch, setShowCustomerSearch] = useState(false);
  const [showProductResults, setShowProductResults] = useState(false);
  const [showTreasuryDropdown, setShowTreasuryDropdown] = useState(false);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showExportOptions, setShowExportOptions] = useState(false);

  const activeInvoice = invoices[activeIndex];
  const searchInputRef = useRef<HTMLInputElement>(null);
  const treasuryRef = useRef<HTMLDivElement>(null);
  const customerSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F1') { e.preventDefault(); handleCommit(true); }
      else if (e.key === 'F2') { e.preventDefault(); handleCommit(false); }
      else if (e.key === 'F3') { e.preventDefault(); window.print(); }
      else if (e.key === 'ArrowRight' && e.ctrlKey) { e.preventDefault(); nextInvoice(); }
      else if (e.key === 'ArrowLeft' && e.ctrlKey) { e.preventDefault(); prevInvoice(); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, invoices]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (treasuryRef.current && !treasuryRef.current.contains(e.target as Node)) setShowTreasuryDropdown(false);
      if (customerSearchRef.current && !customerSearchRef.current.contains(e.target as Node)) setShowCustomerSearch(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const totals = useMemo(() => {
    const activeItems = activeInvoice.items.filter(i => !i.isPlaceholder);
    const gross = activeItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    const itemsTotalDiscount = activeItems.reduce((sum, item) => sum + (item.itemDiscount || 0), 0);
    let baseDiscountCalculated = activeInvoice.globalDiscount.type === 'percentage'
      ? gross * (activeInvoice.globalDiscount.value / 100)
      : activeInvoice.globalDiscount.value;
    const totalDiscounts = baseDiscountCalculated + (activeInvoice.loyaltyPointsUsed || 0) + (activeInvoice.changeDiscount || 0) + (activeInvoice.manualAdjustment || 0) + itemsTotalDiscount;
    const net = Math.max(0, gross - totalDiscounts);
    return { gross, totalDiscounts, net, itemCount: activeItems.length, baseDiscountCalculated };
  }, [activeInvoice]);

  const handleCommit = (print: boolean) => {
    const activeItems = activeInvoice.items.filter(i => !i.isPlaceholder);
    if (activeItems.length === 0) return;
    onCommitSale({
      id: activeInvoice.id,
      invoiceNumber: generateInvoiceCode('pos', activeInvoice.sequence),
      createdAt: new Date().toISOString(),
      operationalDay: getOperationalDay(new Date()),
      status: 'Delivered',
      customer: (activeInvoice.customer || {
        name: 'عميل نقدي', phones: ['---'], addresses: ['استلام فوري'],
        customerCode: 0, tags: [], previousOrdersCount: 0, monthlyAverage: 0, notes: '', loyaltyPoints: 0
      }) as Customer,
      items: activeItems.map(i => ({ ...i, description: '' })),
      discount: { type: activeInvoice.globalDiscount.type, value: activeInvoice.globalDiscount.value, reason: 'POS Sale' },
      metadata: {
        receivingSupervisor: 'سارة خالد',
        preparingStaff: 'سارة خالد',
        courierName: 'استلام فرع',
        courierPhone: '---',
        orderSource: 'POS',
        isPaidByCourier: true,
        deliveryMethod: 'Internal',
        orderTiming: 'Normal',
        orderTimingValue: '',
        paymentMethod: activeInvoice.paymentMethod as any,
        loyaltyDiscountUsed: activeInvoice.loyaltyPointsUsed,
        changeDiscount: activeInvoice.changeDiscount,
        manualAdjustment: { amount: activeInvoice.manualAdjustment, reason: 'Manual Net Total Override' },
        marketingCampaign: 'بدون حملة'
      },
      timestamps: { received: new Date().toISOString(), delivered: new Date().toISOString() }
    });

    const nextSeq = globalSequence + 1;
    setGlobalSequence(nextSeq);
    setInvoices(prev => {
      const updated = [...prev];
      updated[activeIndex] = { id: `inv-${Date.now()}`, sequence: nextSeq, customer: null, items: createEmptyItems(), globalDiscount: { type: 'percentage', value: 0 }, loyaltyPointsUsed: 0, changeDiscount: 0, manualAdjustment: 0, notes: '', paymentMethod: 'Staff' };
      return updated;
    });
    if (print) window.print();
  };

  const updateItem = (itemIndex: number, field: string, value: any) => {
    setInvoices(prev => {
      const updated = [...prev];
      const currentItems = [...updated[activeIndex].items];
      if (field === 'full_product') {
        currentItems[itemIndex] = { ...currentItems[itemIndex], ...value };
      } else if (field === 'unit') {
        const product = (products || []).find(p => p.id === currentItems[itemIndex].productId);
        currentItems[itemIndex].unit = value;
        const unitPrices = product?.unitPrices || {};
        currentItems[itemIndex].unitPrice = (unitPrices as any)[value] || 0;
      } else if (field === 'subtotal') {
        const qty = currentItems[itemIndex].quantity || 1;
        currentItems[itemIndex].unitPrice = value / qty;
      } else {
        (currentItems[itemIndex] as any)[field] = value;
      }
      updated[activeIndex] = { ...updated[activeIndex], items: currentItems };
      return updated;
    });
  };

  const addToInvoice = (product: Product, selectedUnit: UnitType) => {
    setInvoices(prev => {
      const updated = [...prev];
      const currentItems = [...updated[activeIndex].items];
      const firstEmptyIndex = currentItems.findIndex(item => item.isPlaceholder);
      const newItem = {
        id: Math.random().toString(),
        productId: product.id,
        productName: product.name,
        unit: selectedUnit,
        quantity: 1,
        unitPrice: product.unitPrices[selectedUnit] || 0,
        itemDiscount: 0,
        isPlaceholder: false
      };
      if (firstEmptyIndex > -1) currentItems[firstEmptyIndex] = newItem;
      else currentItems.push(newItem);
      updated[activeIndex] = { ...updated[activeIndex], items: currentItems };
      return updated;
    });
    setProductSearch('');
    setShowProductResults(false);
    searchInputRef.current?.focus();
  };

  const handleManualNetChange = (newNet: number) => {
    const activeItems = activeInvoice.items.filter(i => !i.isPlaceholder);
    const gross = activeItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    const itemsTotalDiscount = activeItems.reduce((sum, item) => sum + (item.itemDiscount || 0), 0);
    let baseDiscount = activeInvoice.globalDiscount.type === 'percentage' ? gross * (activeInvoice.globalDiscount.value / 100) : activeInvoice.globalDiscount.value;
    const others = baseDiscount + (activeInvoice.loyaltyPointsUsed || 0) + (activeInvoice.changeDiscount || 0) + itemsTotalDiscount;
    const newAdj = gross - others - newNet;
    setInvoices(prev => {
      const updated = [...prev];
      updated[activeIndex] = { ...updated[activeIndex], manualAdjustment: newAdj };
      return updated;
    });
  };

  const applyChangeDiscount = () => {
    const currentNet = totals.net;
    const targetNet = Math.floor(currentNet);
    const fractionalPart = Number((currentNet - targetNet).toFixed(2));
    if (fractionalPart > 0) {
      setInvoices(prev => {
        const updated = [...prev];
        const inv = { ...updated[activeIndex] };
        inv.changeDiscount = Number(((inv.changeDiscount || 0) + fractionalPart).toFixed(2));
        updated[activeIndex] = inv;
        return updated;
      });
    }
  };

  const addNewInvoice = () => {
    const nextSeq = globalSequence + 1;
    setGlobalSequence(nextSeq);
    const newInv: ActiveInvoice = {
      id: `inv-${Date.now()}`, sequence: nextSeq, invoiceCode: generateInvoiceCode('pos', nextSeq), customer: null, items: createEmptyItems(),
      globalDiscount: { type: 'percentage', value: 0 }, loyaltyPointsUsed: 0, changeDiscount: 0,
      manualAdjustment: 0, notes: '', paymentMethod: 'Staff'
    };
    setInvoices(prev => [...prev, newInv]);
    setActiveIndex(invoices.length);
  };

  const nextInvoice = () => setActiveIndex(prev => (prev + 1) % invoices.length);
  const prevInvoice = () => setActiveIndex(prev => (prev - 1 + invoices.length) % invoices.length);

  const handleSearchActiveInvoices = (term: string) => {
    setInvoiceSearchTerm(term);
    const foundIndex = invoices.findIndex(inv => inv.sequence.toString().includes(term));
    if (foundIndex !== -1 && term !== '') setActiveIndex(foundIndex);
  };

  const filteredProducts = useMemo(() => {
    if (!productSearch.trim()) return [];
    const search = productSearch.toLowerCase();
    return (products || []).filter(p =>
      p.name.toLowerCase().includes(search) ||
      p.id.toLowerCase().includes(search) ||
      (p.category && p.category.toLowerCase().includes(search))
    );
  }, [productSearch, products]);

  const [newCustData, setNewCustData] = useState({ name: '', accountName: '', phone1: '', phone2: '', address1: '', address2: '', shipping: 35, discount: 0, tags: [] as string[] });
  const [newProdData, setNewProdData] = useState({ name: '', category: categoriesDef[0] || 'عام', kiloPrice: '', offerPrice: '', packagePrice: '', stock: '100', cost: '0' });

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-500 relative" dir="rtl">
      <div className="sticky top-[-24px] z-[110] bg-[#FFF3EA] pt-6 pb-2 no-print">
        <div className="flex items-center justify-between px-4 bg-white/90 backdrop-blur-md py-3 rounded-[2rem] border-b border-gray-100 shadow-lg ring-1 ring-black/5">
          <div className="flex items-center gap-2 flex-1 overflow-x-auto scrollbar-hide py-1 pr-2 ml-4">
            {invoices.map((inv, idx) => (
              <button key={inv.id} onClick={() => setActiveIndex(idx)} className={`flex items-center gap-3 px-6 py-2.5 rounded-2xl font-black text-xs transition-all border-2 shrink-0 ${activeIndex === idx ? 'bg-[#013F32] text-white border-[#013F32] shadow-md' : 'text-[#DD6A29] border-[#DD6A29]/20 bg-white hover:bg-orange-50'}`}>
                <span className="whitespace-nowrap">{inv.invoiceCode || `فاتورة ${inv.sequence}`}</span>
                {invoices.length > 1 && (
                  <X size={14} className="mr-1 opacity-30 hover:text-rose-500 hover:opacity-100 transition-all p-0.5" onClick={(e) => { e.stopPropagation(); const newInvs = invoices.filter((_, i) => i !== idx); setInvoices(newInvs); setActiveIndex(Math.max(0, idx - 1)); }} />
                )}
              </button>
            ))}
            <button onClick={addNewInvoice} className="p-3 bg-[#DD6A29]/10 text-[#DD6A29] rounded-2xl hover:bg-[#DD6A29] hover:text-white transition-all ml-2 shadow-sm border border-[#DD6A29]/20 group shrink-0"><Plus size={20} className="group-hover:rotate-90 transition-transform" /></button>
          </div>
          <div className="flex items-center gap-4 shrink-0 border-r border-slate-100 pr-6">
            <div className="relative group">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#DD6A29] transition-colors" size={16} />
              <input type="text" className="h-10 pr-10 pl-4 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black outline-none focus:ring-2 focus:ring-[#DD6A29]/10 focus:border-[#DD6A29] transition-all w-48 shadow-inner" placeholder="بحث سريع..." value={invoiceSearchTerm} onChange={e => handleSearchActiveInvoices(e.target.value)} />
            </div>
            <div className="flex items-center gap-2">
              <button onClick={prevInvoice} className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 text-[#013F32] rounded-xl hover:bg-[#DD6A29] hover:text-white hover:border-[#DD6A29] transition-all shadow-md active:scale-90"><ChevronRight size={22} /></button>
              <button onClick={nextInvoice} className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 text-[#013F32] rounded-xl hover:bg-[#DD6A29] hover:text-white hover:border-[#DD6A29] transition-all shadow-md active:scale-90"><ChevronLeft size={22} /></button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4 px-2 pb-2">
        <div className="col-span-12 lg:col-span-6 bg-white p-5 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col gap-4 relative h-full" ref={customerSearchRef}>
          <div className="flex items-center justify-between gap-4 relative z-10">
            <div className="relative flex-1 group">
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#DD6A29]" size={18} />
              <input className="w-full pr-12 pl-4 py-3 bg-slate-50 border-none rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-[#DD6A29]/20" placeholder="ابحث بالهاتف أو الاسم..." value={customerSearch} onChange={e => { setCustomerSearch(e.target.value); setShowCustomerSearch(true); }} onFocus={() => setShowCustomerSearch(true)} />
              {showCustomerSearch && (
                <div className="absolute top-full right-0 left-0 mt-2 bg-white border-2 border-[#013F32]/10 shadow-2xl rounded-2xl overflow-hidden z-[150] animate-in fade-in slide-in-from-top-1">
                  {(customers || []).filter(c => c.name.toLowerCase().startsWith(customerSearch.toLowerCase()) || (c.phones && c.phones[0]?.startsWith(customerSearch))).map((c, idx) => (
                    <button key={c.id || c.name} onClick={() => { setInvoices(prev => { const updated = [...prev]; updated[activeIndex] = { ...updated[activeIndex], customer: c, globalDiscount: { ...updated[activeIndex].globalDiscount, value: c.defaultDiscount || 0 }, manualAdjustment: 0 }; return updated; }); setShowCustomerSearch(false); setCustomerSearch(''); }} className="w-full text-right p-4 hover:bg-[#FFF3EA] border-b last:border-none flex flex-col gap-1 transition-colors">
                      <div className="flex items-center gap-2"><span className="font-black text-[#DD6A29] text-[10px] bg-orange-50 px-1.5 rounded">#{idx + 1}</span><span className="font-black text-[#013F32] text-sm">{c.name}</span></div>
                      <div className="flex gap-3 pr-8"><span className="text-[10px] font-bold text-slate-400">{c.phones?.[0] || '---'}</span></div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button onClick={() => setShowAddCustomerModal(true)} className="p-3 bg-[#DD6A29]/10 text-[#DD6A29] rounded-xl hover:bg-[#DD6A29] hover:text-white transition-all shadow-sm active:scale-95 flex items-center gap-2"><UserPlus size={20} /><span className="text-xs font-black hidden sm:block">عميل جديد</span></button>
          </div>
          <div className="relative flex-1">
            {activeInvoice.customer ? (
              <div className="w-full h-full flex flex-col gap-3 relative animate-in fade-in duration-300">
                <button onClick={() => setInvoices(prev => { const updated = [...prev]; updated[activeIndex].customer = null; return updated; })} className="absolute -top-12 -left-2 p-2 bg-white border-2 border-slate-100 text-slate-300 hover:text-rose-500 rounded-full shadow-md z-20 hover:scale-110"><X size={14} /></button>
                <div className="grid grid-cols-3 gap-3">
                  <MetricBox label="كود العميل" value={`#${activeInvoice.customer.customerCode || '---'}`} color="text-[#DD6A29]" isMono />
                  <div className="flex flex-col gap-1 col-span-1"><span className="text-[10px] font-black text-slate-400 uppercase px-1">اسم العميل</span><div className="h-10 bg-[#013F32] rounded-xl flex items-center px-4 border border-[#013F32] shadow-inner"><span className="text-xs font-black text-white truncate">{activeInvoice.customer.name}</span></div></div>
                  <MetricBox label="رقم التواصل" value={activeInvoice.customer.phones[0]} color="text-[#013F32]" isMono />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <MetricBox label="إجمالي الفواتير" value={activeInvoice.customer.previousOrdersCount || 0} color="text-slate-600" />
                  <MetricBox label="متوسط الفواتير" value={formatSmartNumber(activeInvoice.customer.monthlyAverage || 0)} color="text-emerald-600" />
                  <MetricBox label="تاريخ آخر طلب" value={activeInvoice.customer.lastInvoiceDate || '---'} color="text-blue-600" />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <MetricBox label="نقط الولاء" value={activeInvoice.customer.loyaltyPoints || 0} color="text-amber-600 bg-amber-50/50" />
                  <MetricBox label="الخصم (%)" value={`${activeInvoice.customer.defaultDiscount || 0}%`} color="text-[#DD6A29] bg-orange-50/50" />
                </div>
              </div>
            ) : (
              <div className="w-full h-full min-h-[140px] flex items-center justify-center bg-[#FCFAF8] rounded-[2rem] border-2 border-dashed border-[#FFF3EA] py-8 italic text-slate-300 font-bold text-sm text-center px-4">يرجى البحث عن عميل للبدء</div>
            )}
          </div>
        </div>

        <div className="col-span-12 lg:col-span-6 bg-[#013F32] p-5 rounded-[2.5rem] text-white shadow-xl flex flex-col justify-between relative overflow-visible group">
          <div className="absolute top-0 right-0 w-40 h-40 bg-[#DD6A29] rounded-full blur-[100px] opacity-10 pointer-events-none"></div>
          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-3"><Receipt size={18} className="text-[#DD6A29]" /><span className="text-sm font-black uppercase text-white tracking-widest">بيانات الفاتورة ({totals.itemCount} صنف)</span></div>
              <span className="text-[11px] font-black font-mono bg-white/10 px-4 py-1 rounded-xl border border-white/10 shadow-inner">#{formatSeq(activeInvoice.sequence)}</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-1.5"><span className="text-[10px] text-white/40 font-black uppercase px-1">إجمالي الفاتورة</span><div className="bg-white/5 p-2 rounded-xl border border-white/10 flex items-center justify-center h-11 shadow-inner"><span className="text-lg font-black text-white">{formatSmartNumber(totals.gross)}</span></div></div>
              <div className="flex flex-col gap-1.5 dropdown-container" ref={treasuryRef}>
                <span className="text-[10px] text-white/40 font-black uppercase px-1">طريقة الدفع</span>
                <div className="relative">
                  <button onClick={() => setShowTreasuryDropdown(!showTreasuryDropdown)} className={`w-full bg-white/5 h-11 rounded-xl border border-white/10 flex items-center justify-between px-3 text-[10px] font-black transition-all ${showTreasuryDropdown ? 'border-[#DD6A29]' : ''}`}><span className="truncate text-[#DD6A29]">{TREASURIES.find(t => t.id === activeInvoice.paymentMethod)?.name.split(' ')[0] || 'نقدي'}</span><ChevronDown size={12} className="text-[#DD6A29]" /></button>
                  {showTreasuryDropdown && (
                    <div className="absolute top-full mt-1 right-0 w-52 bg-white border-2 border-[#013F32]/10 shadow-2xl rounded-xl overflow-hidden z-[300] border-t-4 border-t-[#013F32]">
                      {TREASURIES.map(tr => (<button key={tr.id} onClick={() => { setInvoices(prev => { const updated = [...prev]; updated[activeIndex].paymentMethod = tr.id; return updated; }); setShowTreasuryDropdown(false); }} className={`w-full p-3 text-right hover:bg-[#FFF3EA] text-[#013F32] font-black text-xs border-b last:border-none flex items-center justify-between ${activeInvoice.paymentMethod === tr.id ? 'bg-[#013F32]/5' : ''}`}><span>{tr.name}</span>{activeInvoice.paymentMethod === tr.id && <Check size={12} className="text-[#DD6A29]" />}</button>))}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-1.5"><div className="flex justify-between items-center px-1"><span className="text-[10px] text-amber-300 font-black uppercase">نقاط الولاء</span></div><div className="relative"><Gift className="absolute right-2 top-1/2 -translate-y-1/2 text-amber-500/40" size={14} /><input type="number" onWheel={e => e.currentTarget.blur()} className={`w-full h-11 bg-white/5 border border-white/10 rounded-xl pr-7 pl-2 text-center text-sm font-black text-amber-400 outline-none focus:border-amber-400 transition-all ${noArrowsStyle}`} placeholder="0" value={activeInvoice.loyaltyPointsUsed || ''} onChange={e => setInvoices(prev => { const updated = [...prev]; updated[activeIndex].loyaltyPointsUsed = Math.min(activeInvoice.customer?.loyaltyPoints || 0, parseFloat(e.target.value) || 0); return updated; })} /></div></div>
            </div>
            <div className="grid grid-cols-3 gap-3 border-t border-white/5 pt-4">
              <div className="flex flex-col gap-1.5"><div className="flex justify-between items-center px-1"><span className="text-[10px] text-rose-300 font-black uppercase">قيمة الخصم</span><div className="flex gap-1 bg-white/10 p-0.5 rounded-lg"><button onClick={() => setInvoices(prev => { const updated = [...prev]; updated[activeIndex].globalDiscount.type = 'fixed'; return updated; })} className={`px-2 py-0.5 rounded-md text-[8px] font-black transition-all ${activeInvoice.globalDiscount.type === 'fixed' ? 'bg-rose-500 text-white' : 'text-white/40'}`}>ج</button><button onClick={() => setInvoices(prev => { const updated = [...prev]; updated[activeIndex].globalDiscount.type = 'percentage'; return updated; })} className={`px-2 py-0.5 rounded-md text-[8px] font-black transition-all ${activeInvoice.globalDiscount.type === 'percentage' ? 'bg-rose-500 text-white' : 'text-white/40'}`}>%</button></div></div><input type="number" className={`w-full h-11 bg-white/10 border border-white/10 rounded-xl px-4 text-center text-lg font-black text-rose-300 outline-none ${noArrowsStyle}`} value={activeInvoice.globalDiscount.value || ''} placeholder="0.0" onChange={e => { const val = parseFloat(e.target.value) || 0; setInvoices(prev => { const updated = [...prev]; updated[activeIndex] = { ...updated[activeIndex], globalDiscount: { ...updated[activeIndex].globalDiscount, value: val }, manualAdjustment: 0 }; return updated; }); }} /></div>
              <div className="flex flex-col gap-1.5"><span className="text-[10px] text-rose-400 font-black uppercase px-1">إجمالي الخصم</span><input type="number" className={`h-11 bg-rose-500/10 border border-rose-500 rounded-xl text-center font-black text-sm text-rose-400 outline-none ${noArrowsStyle}`} value={totals.totalDiscounts} readOnly /></div>
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center px-1"><span className="text-[10px] text-[#DD6A29] font-black uppercase">صافي الفاتورة</span><button onClick={applyChangeDiscount} className="p-1 bg-[#DD6A29]/20 text-[#DD6A29] rounded-lg transition-all active:scale-90"><Zap size={14} fill="currentColor" /></button></div>
                <input type="number" className={`w-full h-11 bg-white/15 border border-[#DD6A29]/30 rounded-xl text-center text-xl font-black text-white outline-none ${noArrowsStyle}`} value={totals.net} onChange={e => handleManualNetChange(parseFloat(e.target.value) || 0)} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-2 no-print mb-2">
        <div className="bg-[#013F32] p-2.5 rounded-[2.2rem] shadow-xl relative">
          <Barcode className="absolute right-6 top-1/2 -translate-y-1/2 text-[#DD6A29]" size={20} />
          <input ref={searchInputRef} className="w-full pr-16 pl-10 py-3 bg-white/10 border-none rounded-2xl font-black text-sm text-white outline-none focus:ring-4 focus:ring-white/5" placeholder="مسح الباركود أو كتابة اسم الصنف..." value={productSearch} onChange={e => { setProductSearch(e.target.value); setShowProductResults(true); }} onFocus={() => setShowProductResults(true)} />
          {showProductResults && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white border-2 border-[#013F32]/10 shadow-2xl rounded-[2rem] overflow-hidden z-[200] max-h-[400px] overflow-y-auto border-t-4 border-t-[#DD6A29]">
              {filteredProducts.length === 0 ? (
                <button
                  onClick={() => {
                    setNewProdData({ ...newProdData, name: productSearch });
                    setShowAddProductModal(true);
                    setShowProductResults(false);
                  }}
                  className="w-full p-6 text-center hover:bg-slate-50 transition-colors flex flex-col items-center gap-2 group"
                >
                  <Plus size={32} className="text-[#DD6A29] group-hover:scale-110 transition-transform" />
                  <span className="font-black text-[#013F32]">إضافة صنف جديد: "{productSearch}"</span>
                  <span className="text-[10px] text-slate-400 font-bold italic">هذا الصنف غير مسجل، انقر للإضافة السريعة</span>
                </button>
              ) : (
                <table className="w-full text-right border-collapse">
                  <thead className="bg-slate-50 text-[10px] font-black text-[#013F32] uppercase border-b sticky top-0 z-10 whitespace-nowrap">
                    <tr>
                      <th className="p-3 pr-6">كود</th>
                      <th className="p-3">اسم الصنف</th>
                      <th className="p-3 text-center">كيلو</th>
                      <th className="p-3 text-center">عرض</th>
                      <th className="p-3 text-center">عبوة</th>
                      <th className="p-3 text-center">إضافة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((p, idx) => (
                      <tr key={p.id} className="hover:bg-slate-50 transition-colors border-b last:border-none">
                        <td className="p-3 pr-6 font-black text-[#DD6A29]">#{idx + 1}</td>
                        <td className="p-3 font-black text-[#013F32] text-sm">{p.name}</td>
                        <td className="p-2 text-center"><button onClick={() => addToInvoice(p, 'Kilo')} disabled={!p.unitPrices.Kilo} className={`w-full h-8 rounded-xl font-black text-xs transition-all ${p.unitPrices.Kilo ? 'bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white' : 'opacity-10 cursor-not-allowed'}`}>{p.unitPrices.Kilo || '-'}</button></td>
                        <td className="p-2 text-center"><button onClick={() => addToInvoice(p, 'Offer')} disabled={!p.unitPrices.Offer} className={`w-full h-8 rounded-xl font-black text-xs transition-all ${p.unitPrices.Offer ? 'bg-orange-50 text-orange-700 hover:bg-orange-600 hover:text-white' : 'opacity-10 cursor-not-allowed'}`}>{p.unitPrices.Offer || '-'}</button></td>
                        <td className="p-2 text-center"><button onClick={() => addToInvoice(p, 'Package')} disabled={!p.unitPrices.Package} className={`w-full h-8 rounded-xl font-black text-xs transition-all ${p.unitPrices.Package ? 'bg-purple-50 text-purple-700 hover:bg-purple-600 hover:text-white' : 'opacity-10 cursor-not-allowed'}`}>{p.unitPrices.Package || '-'}</button></td>
                        <td className="p-2 text-center">
                          <button
                            onClick={() => {
                              const preferredUnit = p.unitPrices.Kilo ? 'Kilo' : p.unitPrices.Piece ? 'Piece' : p.unitPrices.Package ? 'Package' : 'Offer';
                              addToInvoice(p, preferredUnit as UnitType);
                            }}
                            className="bg-emerald-50 text-emerald-600 p-2 rounded-lg hover:bg-emerald-600 hover:text-white transition-all"
                          >
                            <Plus size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-[#FFF3EA]/30">
                      <td colSpan={6} className="p-0">
                        <button
                          onClick={() => {
                            setNewProdData({ ...newProdData, name: productSearch });
                            setShowAddProductModal(true);
                            setShowProductResults(false);
                          }}
                          className="w-full py-4 text-center hover:bg-[#DD6A29]/10 transition-colors font-black text-[10px] text-[#DD6A29] flex items-center justify-center gap-2"
                        >
                          <Plus size={14} /> هل تبحث عن صنف آخر؟ أضفه الآن كصنف جديد
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mx-2 bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden relative z-10 mb-4">
        <table className="w-full text-right border-collapse table-fixed">
          <thead className="bg-[#013F32]/5 border-b border-[#013F32]/10 text-[#013F32]">
            <tr className="text-[10px] font-black uppercase tracking-widest"><th className="p-3 w-10 text-center">م</th><th className="p-3 w-12 text-center">تعديل</th><th className="p-3">اسم الصنف</th><th className="p-3 w-28 text-center">الوحدة</th><th className="p-3 w-20 text-center">الكمية</th><th className="p-3 w-20 text-center">السعر</th><th className="p-3 w-24 text-center">الإجمالي</th><th className="p-3 w-20 text-center">الخصم</th><th className="p-3 w-32 text-center">الصافي</th><th className="p-3 w-12 text-center">حذف</th></tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {activeInvoice.items.map((item, idx) => {
              const itemSub = item.quantity * item.unitPrice;
              const itemNet = itemSub - (item.itemDiscount || 0);
              const product = (products || []).find(p => p.id === item.productId);
              const unitPrices = product?.unitPrices || {};
              const units = Object.keys(unitPrices);
              return (
                <tr key={item.id} className={`hover:bg-gray-50/30 transition-colors ${item.isPlaceholder ? 'opacity-30' : ''}`}>
                  <td className="p-2 text-center font-black text-slate-300">{idx + 1}</td>
                  <td className="p-2 text-center"><button onClick={() => { setProductSearch(''); searchInputRef.current?.focus(); }} className="p-1.5 bg-blue-50 text-blue-600 rounded-lg"><Edit2 size={12} /></button></td>
                  <td className="p-2 font-black text-[#013F32] text-xs">{item.productName}</td>
                  <td className="p-2"><select className={cellInputBase} value={item.unit} onChange={e => updateItem(idx, 'unit', e.target.value)} disabled={item.isPlaceholder}>{!item.productId && <option value="">...</option>}{units.map(u => (<option key={u} value={u}>{u === 'Kilo' ? 'كيلو' : u === 'Piece' ? 'قطعة' : u === 'Package' ? 'عبوة' : u === 'Offer' ? 'عرض' : (unitsDef.includes(u) ? u : u)}</option>))}</select></td>
                  <td className="p-2"><input type="number" step="0.25" className={`${cellInputBase} ${noArrowsStyle}`} placeholder="0" value={item.quantity || ''} onChange={e => updateItem(idx, 'quantity', parseFloat(e.target.value) || 0)} disabled={item.isPlaceholder} /></td>
                  <td className="p-2"><input type="number" className={`${cellInputBase} text-[#DD6A29] ${noArrowsStyle}`} placeholder="0" value={item.unitPrice || ''} onChange={e => updateItem(idx, 'unitPrice', parseFloat(e.target.value) || 0)} disabled={item.isPlaceholder} /></td>
                  <td className="p-2 text-center text-xs font-black text-blue-600">{formatSmartNumber(itemSub)}</td>
                  <td className="p-2"><input type="number" className={`${cellInputBase} text-rose-500 ${noArrowsStyle}`} placeholder="0" value={item.itemDiscount || ''} onChange={e => updateItem(idx, 'itemDiscount', parseFloat(e.target.value) || 0)} disabled={item.isPlaceholder} /></td>
                  <td className="p-2"><div className={`${readOnlyCell} text-lg font-black h-10`}>{formatSmartNumber(itemNet)}</div></td>
                  <td className="p-2 text-center"><button onClick={() => { const items = [...activeInvoice.items]; items[idx] = { id: Math.random().toString(), productId: '', productName: '', unit: 'Piece' as UnitType, quantity: 0, unitPrice: 0, itemDiscount: 0, isPlaceholder: true }; setInvoices(prev => { const updated = [...prev]; updated[activeIndex].items = items; return updated; }); }} className="p-2 text-rose-300 hover:text-rose-600"><Trash2 size={16} /></button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="bg-white border-2 border-[#DD6A29]/40 p-6 no-print rounded-[3rem] mx-2 mb-6 flex flex-col gap-4">
        <div className="flex flex-wrap justify-between gap-3 items-center">
          <div className="flex flex-wrap gap-3">
            <button onClick={() => handleCommit(true)} className="px-8 py-4 bg-[#DD6A29] text-white rounded-2xl font-black text-sm flex items-center gap-3 shadow-xl"><Printer size={18} /> حفظ وطباعة (F1)</button>
            <button onClick={() => handleCommit(false)} className="px-8 py-4 bg-[#FFF3EA] text-[#013F32] border-2 border-[#013F32]/5 rounded-2xl font-black text-sm flex items-center gap-3"><Save size={18} className="text-[#DD6A29]" /> حفظ فقط (F2)</button>
            <button onClick={() => window.print()} className="px-8 py-4 bg-white text-[#013F32] border-2 border-slate-200 rounded-2xl font-black text-sm flex items-center gap-3"><Printer size={18} className="text-slate-400" /> طباعة فقط (F3)</button>
          </div>
          <button onClick={() => setShowExportOptions(!showExportOptions)} className="px-8 py-4 bg-[#013F32] text-white rounded-2xl font-black text-sm flex items-center gap-3"><FileDown size={18} className="text-[#DD6A29]" /> تصدير <ChevronDown size={14} /></button>
        </div>
        <div className="space-y-2 border-t border-slate-100 pt-4">
          <label className="text-xs font-black text-[#013F32]/60 uppercase px-2">ملاحظات الفاتورة</label>
          <textarea className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3 text-sm font-black text-[#013F32] outline-none transition-all min-h-[60px]" placeholder="..." value={activeInvoice.notes} onChange={e => setInvoices(prev => { const updated = [...prev]; updated[activeIndex].notes = e.target.value; return updated; })} />
        </div>
      </div>

      {showAddProductModal && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-4 bg-[#013F32]/80 backdrop-blur-md" dir="rtl">
          <div className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-[#DD6A29] p-8 text-white flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-white/20 rounded-2xl"><Plus size={24} /></div>
                <div>
                  <h3 className="text-2xl font-black">إضافة صنف سريع</h3>
                  <p className="text-white/60 text-xs font-bold">تسجيل صنف جديد في النظام والمخزن فوراً</p>
                </div>
              </div>
              <button onClick={() => setShowAddProductModal(false)} className="p-2 hover:bg-black/10 rounded-full transition-all text-white"><X size={24} /></button>
            </div>
            <div className="p-8 overflow-y-auto space-y-8 bg-[#FFF3EA]/30 flex-1 text-right">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 px-2 uppercase">اسم الصنف الجديد *</label>
                  <input className="w-full h-12 bg-white border-2 border-slate-100 focus:border-[#DD6A29] rounded-2xl px-5 font-black text-sm outline-none transition-all" value={newProdData.name} onChange={e => setNewProdData({ ...newProdData, name: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 px-2 uppercase">التصنيف</label>
                  <select className="w-full h-12 bg-white border-2 border-slate-100 focus:border-[#DD6A29] rounded-2xl px-5 font-black text-sm outline-none transition-all cursor-pointer" value={newProdData.category} onChange={e => setNewProdData({ ...newProdData, category: e.target.value })}>
                    {categoriesDef.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-[10px] font-black text-[#DD6A29] px-2 uppercase tracking-widest border-b pb-2">أسعار البيع (ج.م)</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 px-2 uppercase">سعر الكيلو</label>
                    <input type="number" step="0.5" className="w-full h-12 bg-white border-2 border-slate-100 focus:border-[#DD6A29] rounded-2xl px-4 text-center font-black text-lg text-[#013F32] outline-none" placeholder="0.0" value={newProdData.kiloPrice} onChange={e => setNewProdData({ ...newProdData, kiloPrice: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 px-2 uppercase">سعر العرض</label>
                    <input type="number" step="0.5" className="w-full h-12 bg-white border-2 border-slate-100 focus:border-[#DD6A29] rounded-2xl px-4 text-center font-black text-lg text-[#DD6A29] outline-none" placeholder="0.0" value={newProdData.offerPrice} onChange={e => setNewProdData({ ...newProdData, offerPrice: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 px-2 uppercase">سعر العبوة</label>
                    <input type="number" step="0.5" className="w-full h-12 bg-white border-2 border-slate-100 focus:border-[#DD6A29] rounded-2xl px-4 text-center font-black text-lg text-purple-600 outline-none" placeholder="0.0" value={newProdData.packagePrice} onChange={e => setNewProdData({ ...newProdData, packagePrice: e.target.value })} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 pt-4 border-t border-slate-100">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 px-2 uppercase text-rose-500">سعر التكلفة (اختياري)</label>
                  <input type="number" className="w-full h-12 bg-white border-2 border-slate-100 focus:border-rose-500 rounded-2xl px-5 font-black text-sm outline-none transition-all" value={newProdData.cost} onChange={e => setNewProdData({ ...newProdData, cost: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 px-2 uppercase text-cyan-600">الكمية الافتتاحية</label>
                  <input type="number" className="w-full h-12 bg-white border-2 border-slate-100 focus:border-cyan-600 rounded-2xl px-5 font-black text-sm outline-none transition-all" value={newProdData.stock} onChange={e => setNewProdData({ ...newProdData, stock: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="p-8 bg-white border-t border-slate-100 flex gap-4">
              <button
                onClick={async () => {
                  if (!newProdData.name) return alert('يرجى إدخال اسم الصنف');
                  const newP: Product = {
                    id: `p-new-${Date.now()}`,
                    name: newProdData.name,
                    category: newProdData.category,
                    status: 'Available',
                    unitPrices: {
                      Kilo: parseFloat(newProdData.kiloPrice) || undefined,
                      Offer: parseFloat(newProdData.offerPrice) || undefined,
                      Package: parseFloat(newProdData.packagePrice) || undefined
                    },
                    stockQuantity: parseFloat(newProdData.stock) || 0,
                    costPrice: parseFloat(newProdData.cost) || 0,
                    minStockAlert: 5
                  };
                  const savedProduct = await onSaveProduct(newP);

                  if (savedProduct) {
                    // Auto-add the returned product to invoice
                    const selectedUnit = savedProduct.unitPrices.Kilo ? 'Kilo' : savedProduct.unitPrices.Offer ? 'Offer' : 'Package';
                    addToInvoice(savedProduct, selectedUnit as UnitType);
                  }

                  setShowAddProductModal(false);
                  setNewProdData({ name: '', category: categoriesDef[0] || 'عام', kiloPrice: '', offerPrice: '', packagePrice: '', stock: '100', cost: '0' });
                  setProductSearch('');
                }}
                className="flex-1 bg-[#013F32] text-white py-4 rounded-2xl font-black text-lg shadow-xl hover:bg-black transition-all"
              >
                تأكيد وإضافة الصنف
              </button>
              <button onClick={() => setShowAddProductModal(false)} className="px-8 bg-slate-100 text-slate-400 py-4 rounded-2xl font-black text-lg">إلغاء</button>
            </div>
          </div>
        </div>
      )}

      {showAddCustomerModal && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-4 bg-[#013F32]/80 backdrop-blur-md" dir="rtl">
          <div className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-[#013F32] p-8 text-white flex justify-between items-center text-right w-full">
              <h3 className="text-2xl font-black">إضافة عميل جديد</h3>
              <button onClick={() => setShowAddCustomerModal(false)} className="p-2 hover:bg-rose-500 rounded-full transition-all text-white"><X size={24} /></button>
            </div>
            <div className="p-8 overflow-y-auto space-y-8 bg-[#FFF3EA]/30 flex-1 text-right">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 px-2 uppercase">الاسم *</label><input className="w-full h-12 bg-white border-2 border-slate-100 focus:border-[#DD6A29] rounded-2xl px-5 font-black text-sm outline-none transition-all" value={newCustData.name} onChange={e => setNewCustData({ ...newCustData, name: e.target.value })} /></div>
                <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 px-2 uppercase">الهاتف الأساسي *</label><input className="w-full h-12 bg-white border-2 border-slate-100 focus:border-[#DD6A29] rounded-2xl px-5 font-black text-sm outline-none transition-all font-mono" value={newCustData.phone1} onChange={e => setNewCustData({ ...newCustData, phone1: e.target.value })} /></div>
              </div>
              <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 px-2 uppercase">العنوان *</label><textarea className="w-full bg-white border-2 border-slate-100 focus:border-[#DD6A29] rounded-2xl px-5 py-3 text-sm font-black outline-none transition-all min-h-[60px]" value={newCustData.address1} onChange={e => setNewCustData({ ...newCustData, address1: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 px-2 uppercase">رسوم توصيل</label><input type="number" className="w-full h-12 bg-white border-2 border-slate-100 focus:border-[#DD6A29] rounded-2xl px-5 font-black text-sm outline-none transition-all text-center" value={newCustData.shipping} onChange={e => setNewCustData({ ...newCustData, shipping: parseFloat(e.target.value) || 0 })} /></div>
                <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 px-2 uppercase">خصم (%)</label><input type="number" className="w-full h-12 bg-white border-2 border-slate-100 focus:border-[#DD6A29] rounded-2xl px-5 font-black text-sm outline-none transition-all text-center" value={newCustData.discount} onChange={e => setNewCustData({ ...newCustData, discount: parseFloat(e.target.value) || 0 })} /></div>
              </div>
            </div>
            <div className="p-8 bg-white border-t border-slate-100 flex gap-4">
              <button onClick={async () => {
                const newC: Customer = {
                  name: newCustData.name,
                  accountName: newCustData.accountName,
                  phones: [newCustData.phone1, newCustData.phone2].filter(p => p),
                  addresses: [newCustData.address1, newCustData.address2].filter(a => a),
                  defaultDiscount: newCustData.discount,
                  deliveryFee: newCustData.shipping,
                  previousOrdersCount: 0,
                  monthlyAverage: 0,
                  tags: newCustData.tags,
                  loyaltyPoints: 0,
                  notes: ''
                };
                const savedCust = await onSaveCustomer(newC);
                setInvoices(prev => {
                  const updated = [...prev];
                  updated[activeIndex].customer = savedCust || newC;
                  updated[activeIndex].globalDiscount = { type: 'percentage', value: newCustData.discount };
                  return updated;
                });
                setShowAddCustomerModal(false);
                setNewCustData({ name: '', accountName: '', phone1: '', phone2: '', address1: '', address2: '', shipping: 35, discount: 0, tags: [] });
              }} className="flex-1 bg-[#013F32] text-white py-4 rounded-2xl font-black text-lg shadow-xl hover:bg-black transition-all">حفظ العميل</button>
              <button onClick={() => setShowAddCustomerModal(false)} className="px-8 bg-slate-100 text-slate-400 py-4 rounded-2xl font-black text-lg">إلغاء</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(1, 63, 50, 0.1); border-radius: 20px; }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
};

const MetricBox = ({ label, value, color, unit, isMono }: any) => (
  <div className="flex flex-col gap-1 flex-1 min-w-0">
    <span className="text-[10px] font-black text-slate-400 px-1 uppercase tracking-widest leading-none">{label}</span>
    <div className={`h-10 rounded-xl border border-[#FFF3EA] flex items-center px-4 shadow-sm group overflow-hidden transition-all hover:border-[#DD6A29]/20 ${color.includes('bg-') ? color : 'bg-white'}`}>
      <span className={`text-[12px] font-black truncate w-full ${isMono ? 'font-mono' : ''} ${color.includes('text-') ? color.split(' ')[0] : color}`}>{value} {unit && <span className="text-[10px] font-bold opacity-40">{unit}</span>}</span>
    </div>
  </div>
);

export default POSDashboard;
