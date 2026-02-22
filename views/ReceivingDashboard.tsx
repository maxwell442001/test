
import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Trash2, Save, ShoppingCart, User as UserIcon,
  Phone, MessageCircle,
  Target, Smartphone, Instagram, Facebook,
  ChevronDown, ListTodo, Wallet, UserPlus,
  PackageSearch, Clock, Share2, Star, Calendar, Gift, X, Check,
  TrendingUp, Truck, Plus, Edit2, Percent, Hash, Award, ShieldCheck,
  ChevronLeft, ChevronRight, Search, FilePlus, FileText
} from 'lucide-react';
import { Order, OrderItem, CustomerTag, UnitType, Product, OrderStatus, Customer } from '../types';
import { calculateOrderTotals, getOperationalDay, generateInvoiceCode } from '../utils';
import { MOCK_PRODUCTS_DB } from '../constants';

// Fix: Updated Props interface to match App.tsx requirements and include draft management props
interface Props {
  onSave: (order: Order) => void;
  systemDefinitions: any[];
  customers: Customer[];
  products: Product[];
  onSaveCustomer: (cust: Customer) => Customer;
  drafts: any[];
  setDrafts: React.Dispatch<React.SetStateAction<any[]>>;
  activeIndex: number;
  setActiveIndex: React.Dispatch<React.SetStateAction<number>>;
  globalSequence: number;
  setGlobalSequence: React.Dispatch<React.SetStateAction<number>>;
}

// Fix: Destructured all required props from App.tsx to resolve TypeScript assignment error
const ReceivingDashboard: React.FC<Props> = ({
  onSave,
  systemDefinitions,
  customers,
  products,
  onSaveCustomer,
  drafts,
  setDrafts,
  activeIndex,
  setActiveIndex,
  globalSequence,
  setGlobalSequence
}) => {
  // === System definitions ===
  const custTagsDef = (systemDefinitions.find(d => d.id === 'cust_tags')?.items || []).filter((i: any) => i.active).map((i: any) => i.name);
  const unitsDef = (systemDefinitions.find(d => d.id === 'units')?.items || []).filter((i: any) => i.active).map((i: any) => i.name);
  const sourcesDef = (systemDefinitions.find(d => d.id === 'sources')?.items || []).filter((i: any) => i.active).map((i: any) => i.name);
  const campaignsDef = (systemDefinitions.find(d => d.id === 'campaigns')?.items || []).filter((i: any) => i.active).map((i: any) => i.name);
  const timingsDef = (systemDefinitions.find(d => d.id === 'order_status_msg')?.items || []).filter((i: any) => i.active).map((i: any) => i.name);
  const deliveryZonesDef = (systemDefinitions.find(d => d.id === 'delivery_zones')?.items || []).filter((i: any) => i.active).map((i: any) => i.name);
  const employeesDef = (systemDefinitions.find(d => d.id === 'employees')?.items || []).filter((i: any) => i.active).map((i: any) => i.name);

  // === DRAFTS-BASED STATE (persisted in parent App.tsx) ===
  // Each draft holds the full state of one invoice tab
  const activeDraft = drafts[activeIndex] || drafts[0];

  if (!activeDraft) {
    return (
      <div className="flex flex-col items-center justify-center p-20 animate-pulse">
        <div className="w-16 h-16 bg-[#013F32]/10 rounded-2xl flex items-center justify-center text-[#013F32] mb-4">
          <FilePlus size={32} />
        </div>
        <p className="font-black text-[#013F32]">جاري تحضير مسودة الطلب...</p>
      </div>
    );
  }

  // Helper to update the active draft (autosave to parent)
  const updateActiveDraft = (patch: Partial<typeof activeDraft>) => {
    setDrafts(prev => {
      const updated = [...prev];
      updated[activeIndex] = { ...updated[activeIndex], ...patch };
      return updated;
    });
  };

  // Derive local state from the active draft
  const customer = activeDraft.customer;
  const setCustomer = (val: any) => {
    const newCust = typeof val === 'function' ? val(activeDraft.customer) : val;
    updateActiveDraft({ customer: newCust });
  };
  const items: OrderItem[] = activeDraft.items;
  const setItems = (val: any) => {
    const newItems = typeof val === 'function' ? val(activeDraft.items) : val;
    updateActiveDraft({ items: newItems });
  };
  const discount = activeDraft.discount;
  const setDiscount = (val: any) => updateActiveDraft({ discount: val });
  const redeemLoyalty = activeDraft.redeemLoyalty;
  const setRedeemLoyalty = (val: number) => updateActiveDraft({ redeemLoyalty: val });
  const metadata = activeDraft.metadata;
  const setMetadata = (val: any) => updateActiveDraft({ metadata: val });
  const generalOrderNote = activeDraft.generalOrderNote;
  const setGeneralOrderNote = (val: string) => updateActiveDraft({ generalOrderNote: val });

  // === UI-only state (not persisted) ===
  const [isExistingCustomer, setIsExistingCustomer] = useState(false);
  const [nameSuggestions, setNameSuggestions] = useState<any[]>([]);
  const [showNewCustomerModal, setShowNewCustomerModal] = useState(false);
  const [newCustData, setNewCustData] = useState({ name: '', accountName: '', phone1: '', phone2: '', address1: '', address2: '', shipping: 0, discount: 0, tags: [] as string[], notes: '' });

  const [phoneSuggestions, setPhoneSuggestions] = useState<any[]>([]);
  const [productSuggestions, setProductSuggestions] = useState<Product[]>([]);
  const [activeRowIndex, setActiveRowIndex] = useState<number | null>(null);

  const [showTagDropdown, setShowTagDropdown] = useState(false);
  const [showCampaignDropdown, setShowCampaignDropdown] = useState(false);
  const [showTimingDropdown, setShowTimingDropdown] = useState(false);
  const [showUnitDropdownIndex, setShowUnitDropdownIndex] = useState<number | null>(null);
  const [showZoneDropdown, setShowZoneDropdown] = useState(false);
  const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
  const [customTagInput, setCustomTagInput] = useState('');
  const [invoiceSearchTerm, setInvoiceSearchTerm] = useState('');
  const tabsContainerRef = useRef<HTMLDivElement>(null);

  // === Multi-Invoice Tab Navigation (using parent drafts) ===
  const addNewInvoiceTab = () => {
    const nextSeq = globalSequence + 1;
    setGlobalSequence(nextSeq);
    const invoiceCode = generateInvoiceCode('online', nextSeq);
    const newDraft = {
      id: `draft-${Date.now()}-${nextSeq}`,
      sequence: nextSeq,
      invoiceCode,
      customer: {
        name: '', accountName: '', phones: ['', ''], addresses: ['', ''],
        notes: '', tags: [] as CustomerTag[], deliveryFee: 0, defaultDiscount: 0,
        previousOrdersCount: 0, monthlyAverage: 0, loyaltyPoints: 0, lastOrderDate: ''
      },
      items: Array(3).fill(null).map(() => ({
        id: Math.random().toString(), productId: '', productName: '', unit: 'Piece', description: '', quantity: 0, unitPrice: 0, note: ''
      })),
      discount: { type: 'fixed', value: 0, reason: '' },
      redeemLoyalty: 0,
      metadata: {
        orderSource: sourcesDef[0] || 'واتساب',
        marketingCampaigns: ['بدون حملة'],
        receivingSupervisor: 'سارة خالد',
        orderTiming: timingsDef[0] || 'عادي',
        orderTimingValue: ''
      },
      generalOrderNote: ''
    };
    setDrafts(prev => [...prev, newDraft]);
    setActiveIndex(drafts.length); // will be the new last index
  };

  const removeInvoiceTab = (idx: number) => {
    if (drafts.length <= 1) return;
    setDrafts(prev => prev.filter((_, i) => i !== idx));
    if (activeIndex >= drafts.length - 1) setActiveIndex(Math.max(0, drafts.length - 2));
    else if (idx < activeIndex) setActiveIndex(activeIndex - 1);
  };

  const navigateTab = (direction: 'prev' | 'next') => {
    if (direction === 'prev' && activeIndex > 0) setActiveIndex(activeIndex - 1);
    if (direction === 'next' && activeIndex < drafts.length - 1) setActiveIndex(activeIndex + 1);
  };

  const filteredTabs = invoiceSearchTerm
    ? drafts.filter(d => {
      const label = `فاتورة ${d.sequence}`;
      const code = d.invoiceCode || '';
      const custName = d.customer?.name || '';
      const custPhone = d.customer?.phones?.[0] || '';
      return label.startsWith(invoiceSearchTerm) || code.startsWith(invoiceSearchTerm) || custName.startsWith(invoiceSearchTerm) || custPhone.startsWith(invoiceSearchTerm);
    })
    : drafts;

  // === Customer Save/Create ===
  const [customerSaveStatus, setCustomerSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  const handleSaveCustomerData = async () => {
    if (!customer.name.trim() || !customer.phones[0].trim()) {
      alert('يرجى إدخال اسم العميل ورقم الهاتف أولاً');
      return;
    }
    setCustomerSaveStatus('saving');
    try {
      await onSaveCustomer(customer as any);
      setCustomerSaveStatus('saved');
      setTimeout(() => setCustomerSaveStatus('idle'), 2000);
    } catch {
      setCustomerSaveStatus('idle');
      alert('حدث خطأ في حفظ بيانات العميل');
    }
  };

  const handleCreateNewCustomer = () => {
    clearCustomerData();
    setTimeout(() => {
      const phoneInput = document.querySelector('input[placeholder="0100000000"]') as HTMLInputElement;
      if (phoneInput) phoneInput.focus();
    }, 100);
  };

  // Refs for closing on click outside
  const tagRef = useRef<HTMLDivElement>(null);
  const campaignRef = useRef<HTMLDivElement>(null);
  const timingRef = useRef<HTMLDivElement>(null);
  const unitRefs = useRef<Record<number, HTMLElement | null>>({});

  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      if (tagRef.current && !tagRef.current.contains(e.target as Node)) setShowTagDropdown(false);
      if (campaignRef.current && !campaignRef.current.contains(e.target as Node)) setShowCampaignDropdown(false);
      if (timingRef.current && !timingRef.current.contains(e.target as Node)) setShowTimingDropdown(false);
      if (showUnitDropdownIndex !== null) {
        const currentRef = unitRefs.current[showUnitDropdownIndex];
        if (currentRef && !currentRef.contains(e.target as Node)) setShowUnitDropdownIndex(null);
      }
    };
    document.addEventListener('mousedown', handleGlobalClick);
    return () => document.removeEventListener('mousedown', handleGlobalClick);
  }, [showUnitDropdownIndex]);

  // Invoice code uses generateInvoiceCode from utils

  const handleSaveOrder = () => {
    const validItems = items.filter(item => item.productName.trim() !== '' && item.quantity > 0);

    if (validItems.length === 0) {
      alert('يرجى إضافة صنف واحد على الأقل للطلب');
      return;
    }

    if (!customer.name.trim() || !customer.phones[0].trim()) {
      alert('يرجى التأكد من إدخل اسم العميل ورقم الهاتف');
      return;
    }

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      invoiceNumber: activeDraft.invoiceCode || generateInvoiceCode('online', activeDraft.sequence),
      createdAt: new Date().toISOString(),
      operationalDay: getOperationalDay(new Date()),
      status: 'Received',
      customer: {
        name: customer.name,
        accountName: customer.accountName,
        phones: customer.phones,
        addresses: customer.addresses,
        tags: customer.tags,
        previousOrdersCount: customer.previousOrdersCount,
        monthlyAverage: customer.monthlyAverage,
        notes: generalOrderNote,
        deliveryFee: customer.deliveryFee,
        defaultDiscount: customer.defaultDiscount,
        loyaltyPoints: customer.loyaltyPoints
      },
      items: validItems,
      discount: {
        type: discount.type,
        value: discount.value,
        reason: discount.reason || 'خصم عند الاستلام'
      },
      metadata: {
        receivingSupervisor: metadata.receivingSupervisor,
        orderSource: metadata.orderSource as any,
        deliveryMethod: 'Internal',
        marketingCampaign: metadata.marketingCampaigns,
        orderTiming: metadata.orderTiming as any,
        orderTimingValue: metadata.orderTimingValue,
        isPaidByCourier: false
      },
      timestamps: {
        received: new Date().toISOString()
      }
    };

    onSave(newOrder);
  };

  // وظيفة معالجة اختيار الحملات المتعددة
  const toggleCampaign = (campName: string) => {
    let updated = [...metadata.marketingCampaigns];
    if (campName === 'بدون حملة') {
      updated = ['بدون حملة'];
    } else {
      updated = updated.filter(c => c !== 'بدون حملة');
      if (updated.includes(campName)) {
        updated = updated.filter(c => c !== campName);
      } else {
        updated.push(campName);
      }
      if (updated.length === 0) {
        updated = ['بدون حملة'];
      }
    }
    setMetadata({ ...metadata, marketingCampaigns: updated });
  };

  const clearCustomerData = () => {
    setCustomer({
      name: '', accountName: '', phones: ['', ''], tags: [],
      notes: '', deliveryFee: 0, defaultDiscount: 0,
      previousOrdersCount: 0, monthlyAverage: 0, loyaltyPoints: 0,
      lastOrderDate: '', addresses: ['', '']
    });
    setIsExistingCustomer(false);
    setDiscount({ type: 'fixed', value: 0, reason: '' });
    setRedeemLoyalty(0);
  };

  const handlePhoneInput = (phone: string, index: number) => {
    const updatedPhones = [...customer.phones];
    updatedPhones[index] = phone;
    if (index === 0 && phone.length < 3) clearCustomerData();
    setCustomer(prev => ({ ...prev, phones: updatedPhones }));

    if (phone.trim() === '') {
      setPhoneSuggestions([]);
      return;
    }

    // Fix: Using passed customers prop instead of MOCK_CUSTOMERS_DB for suggestions to ensure dynamic data is used
    if (index === 0) {
      const suggestions = (customers || []).filter(c =>
        c.phones[0]?.startsWith(phone) || (c.phones[1] && c.phones[1].startsWith(phone))
      );
      setPhoneSuggestions(suggestions);
    }
  };

  const selectCustomer = (found: any) => {
    setCustomer({
      ...customer,
      name: found.name,
      accountName: found.accountName,
      phones: found.phones,
      addresses: found.addresses,
      tags: (found.tags || []) as CustomerTag[],
      deliveryFee: found.deliveryFee || 0,
      defaultDiscount: found.defaultDiscount || 0,
      previousOrdersCount: found.previousOrdersCount || 0,
      monthlyAverage: found.monthlyAverage || 0,
      notes: found.notes || '',
      loyaltyPoints: found.loyaltyPoints || Math.floor((found.previousOrdersCount || 0) * 5.5),
      lastOrderDate: found.lastOrderDate || '---'
    });
    setIsExistingCustomer(true);
    if (found.defaultDiscount) {
      setDiscount({ value: found.defaultDiscount, type: 'percentage', reason: 'خصم افتراضي للعميل' });
    }
    setPhoneSuggestions([]);
    setNameSuggestions([]);
  };

  const handleNameInput = (name: string) => {
    setCustomer({ ...customer, name });
    if (name.trim().length < 2) {
      setNameSuggestions([]);
      return;
    }
    const suggestions = (customers || []).filter(c =>
      c.name.toLowerCase().startsWith(name.toLowerCase()) ||
      (c.accountName && c.accountName.toLowerCase().startsWith(name.toLowerCase()))
    );
    setNameSuggestions(suggestions);
  };

  const toggleTag = (tag: CustomerTag) => {
    const newTags = customer.tags.includes(tag)
      ? customer.tags.filter(t => t !== tag)
      : [...customer.tags, tag];
    setCustomer({ ...customer, tags: newTags });
  };

  const addCustomTag = () => {
    if (customTagInput.trim() && !customer.tags.includes(customTagInput)) {
      setCustomer({ ...customer, tags: [...customer.tags, customTagInput] });
      setCustomTagInput('');
    }
  };

  const handleItemInputChange = (index: number, value: string) => {
    const newItems = [...items];
    newItems[index].productName = value;
    setItems(newItems);
    setActiveRowIndex(index);

    if (value.trim() === '') {
      setProductSuggestions([]);
      return;
    }

    // Fix: Using passed products prop instead of MOCK_PRODUCTS_DB for suggestions
    const suggestions = (products || []).filter(p =>
      p.name.toLowerCase().startsWith(value.toLowerCase()) || (p.category && p.category.toLowerCase().startsWith(value.toLowerCase()))
    );
    setProductSuggestions(suggestions);
  };

  const selectProduct = (index: number, product: Product, selectedUnit?: UnitType) => {
    const newItems = [...items];
    const unitPrices = product.unitPrices || {};
    const unitKeys = Object.keys(unitPrices);
    const chosenUnit = selectedUnit || (unitKeys[0] as UnitType) || 'Piece';
    newItems[index] = {
      ...newItems[index],
      productId: product.id,
      productName: product.name,
      unit: chosenUnit,
      unitPrice: (unitPrices as any)[chosenUnit] || 0,
      quantity: newItems[index].quantity || 1
    };

    if (index === items.length - 1) {
      newItems.push({ id: Math.random().toString(), productId: '', productName: '', unit: 'Piece', description: '', quantity: 0, unitPrice: 0, note: '' });
    }

    setItems(newItems);
    setProductSuggestions([]);
    setActiveRowIndex(null);

    // Focus quantity input for this row after a small delay
    setTimeout(() => {
      const qInput = document.getElementById(`qty-input-${index}`) as HTMLInputElement;
      if (qInput) {
        qInput.focus();
        qInput.select();
      }
    }, 50);
  };

  const handleUnitChange = (index: number, unitLabel: string) => {
    const newItems = [...items];
    const productName = newItems[index].productName;
    const productInfo = (products || []).find(p => p.name === productName);

    const unitMap: Record<string, UnitType> = { 'كيلو': 'Kilo', 'قطعة': 'Piece', 'عبوة': 'Package', 'عرض': 'Offer' };
    const unitKey = unitMap[unitLabel] || 'Piece';

    newItems[index].unit = unitKey;
    if (productInfo && productInfo.unitPrices) newItems[index].unitPrice = (productInfo.unitPrices as any)[unitKey] || 0;
    setItems(newItems);
    setShowUnitDropdownIndex(null);
  };

  const handleManualItemChange = (index: number, field: keyof OrderItem, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const handleRemoveItem = (id: string) => {
    if (items.length > 1) setItems(items.filter(i => i.id !== id));
  };

  const orderTotals = calculateOrderTotals({
    items: items.filter(i => i.productName !== ''),
    discount,
    customer
  });

  const finalNet = orderTotals.gross - orderTotals.discount - redeemLoyalty + customer.deliveryFee;

  const getSourceDynamicIcon = (srcName: string) => {
    if (srcName.includes('واتساب')) return MessageCircle;
    if (srcName.includes('فيسبوك')) return Facebook;
    if (srcName.includes('انستجرام')) return Instagram;
    if (srcName.includes('تيك توك')) return Share2;
    if (srcName.includes('موبايل')) return Smartphone;
    if (srcName.includes('أرضي')) return Phone;
    return Hash;
  };

  const inputStyle = "input-field w-full border-2 focus:border-[#DD6A29] text-sm font-bold text-[#013F32] placeholder:text-[#013F32]/20 bg-[#FFF3EA]/60";
  const noArrowsStyle = "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none";

  // دالة منع التمرير على خانات الأرقام
  const handleNumberWheel = (e: React.WheelEvent<HTMLInputElement>) => {
    e.currentTarget.blur();
  };

  return (
    <div className="space-y-6 pb-32">
      {/* 0. شريط التنقل بين الفواتير (نظام التبويبات المتطور) */}
      <section className="bg-[#FFF3EA] sticky top-[-24px] z-[100] pt-6 pb-2 no-print transition-all">
        <div className="bg-white/90 backdrop-blur-md rounded-[2rem] px-5 py-3 flex items-center gap-4 shadow-lg border-b border-gray-100 ring-1 ring-black/5 mx-4">
          {/* RIGHT SIDE: Tabs + Add Button */}
          <div ref={tabsContainerRef} className="flex-1 flex items-center gap-2 overflow-x-auto scrollbar-hide scroll-smooth" style={{ scrollbarWidth: 'none' }}>
            {filteredTabs.map((tab) => {
              const realIdx = drafts.findIndex(t => t.id === tab.id);
              const tabLabel = tab.invoiceCode || `فاتورة ${tab.sequence}`;
              const isActive = realIdx === activeIndex;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveIndex(realIdx)}
                  className={`relative flex items-center gap-3 px-6 py-2.5 rounded-2xl text-xs font-black whitespace-nowrap transition-all shrink-0 border-2 ${isActive
                    ? 'bg-[#013F32] text-white border-[#013F32] shadow-md scale-105'
                    : 'text-[#DD6A29] border-[#DD6A29]/20 bg-white hover:bg-orange-50'
                    }`}
                >
                  <FileText size={14} className={isActive ? 'text-white' : 'text-[#DD6A29]/40'} />
                  <span>{tabLabel}</span>
                  {drafts.length > 1 && (
                    <span
                      onClick={(e) => { e.stopPropagation(); removeInvoiceTab(realIdx); }}
                      className={`mr-1 rounded-full p-0.5 transition-all ${isActive ? 'hover:bg-white/20' : 'hover:bg-rose-100 hover:text-rose-500'
                        }`}
                    >
                      <X size={12} />
                    </span>
                  )}
                </button>
              );
            })}
            {/* (+) Add New Tab inline */}
            <button
              onClick={addNewInvoiceTab}
              className="p-3 bg-[#DD6A29]/10 text-[#DD6A29] rounded-2xl hover:bg-[#DD6A29] hover:text-white transition-all shadow-sm border border-[#DD6A29]/20 group shrink-0 active:scale-90"
              title="فاتورة جديدة"
            >
              <Plus size={18} className="group-hover:rotate-90 transition-transform" />
            </button>
          </div>

          {/* CENTER: Search Field (always visible) */}
          <div className="flex items-center gap-4 shrink-0 border-r border-slate-100 pr-6">
            <div className="relative group">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#DD6A29] transition-colors" size={16} />
              <input
                className="h-10 pr-10 pl-4 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black outline-none focus:ring-2 focus:ring-[#DD6A29]/10 focus:border-[#DD6A29] transition-all w-48 shadow-inner placeholder:text-slate-300"
                placeholder="بحث سريع..."
                value={invoiceSearchTerm}
                onChange={e => setInvoiceSearchTerm(e.target.value)}
              />
            </div>

            {/* LEFT SIDE: Arrows grouped together */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigateTab('next')}
                disabled={activeIndex >= drafts.length - 1}
                className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all shadow-md active:scale-90 bg-white border border-slate-200 ${activeIndex >= drafts.length - 1 ? 'text-slate-200 cursor-not-allowed' : 'text-[#013F32] hover:bg-[#DD6A29] hover:text-white hover:border-[#DD6A29]'}`}
              >
                <ChevronRight size={22} />
              </button>
              <button
                onClick={() => navigateTab('prev')}
                disabled={activeIndex <= 0}
                className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all shadow-md active:scale-90 bg-white border border-slate-200 ${activeIndex <= 0 ? 'text-slate-200 cursor-not-allowed' : 'text-[#013F32] hover:bg-[#DD6A29] hover:text-white hover:border-[#DD6A29]'}`}
              >
                <ChevronLeft size={22} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 1. بيانات العميل */}
      <section className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-visible relative z-[10]">
        <div className="bg-[#013F32] px-8 py-5 flex items-center justify-between rounded-t-[2rem]">
          <div className="flex items-center gap-3 text-white">
            <UserIcon className="text-[#DD6A29]" size={22} />
            <h3 className="font-black text-xl">بيانات العميل</h3>
          </div>
          <div className="flex items-center gap-3">
            {/* Customer Tags */}
            <div className="flex gap-2">
              {customer.tags.map(tag => (
                <span key={tag} className="px-3 py-1 bg-white/10 text-white text-[10px] font-black rounded-lg border border-white/40 whitespace-nowrap">
                  {tag}
                </span>
              ))}
            </div>
            {/* Customer Action Buttons */}
            <div className="flex gap-2 mr-4">
              <button
                onClick={handleSaveCustomerData}
                disabled={customerSaveStatus === 'saving'}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] font-black transition-all active:scale-95 ${customerSaveStatus === 'saved'
                  ? 'bg-emerald-500 text-white'
                  : customerSaveStatus === 'saving'
                    ? 'bg-white/20 text-white/50 cursor-wait'
                    : 'bg-white/10 text-white hover:bg-[#DD6A29] border border-white/20'
                  }`}
              >
                {customerSaveStatus === 'saved' ? <Check size={14} /> : <Save size={14} />}
                {customerSaveStatus === 'saved' ? 'تم الحفظ ✓' : customerSaveStatus === 'saving' ? 'جاري الحفظ...' : 'حفظ البيانات'}
              </button>
              <button
                onClick={() => { setNewCustData({ name: '', accountName: '', phone1: '', phone2: '', address1: '', address2: '', shipping: 0, discount: 0, tags: [], notes: '' }); setShowNewCustomerModal(true); }}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] font-black bg-[#DD6A29] text-white hover:bg-[#c45a20] transition-all active:scale-95 border border-[#DD6A29]"
              >
                <UserPlus size={14} />
                عميل جديد
              </button>
            </div>
          </div>
        </div>

        <div className="p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Field label="الهاتف الأساسي" required>
              <div className="relative">
                <Phone className="absolute right-3 top-1/2 -translate-y-1/2 text-[#DD6A29]/50" size={16} />
                <input
                  className={`${inputStyle} pr-10 font-mono text-[#013F32]`}
                  placeholder="0100000000"
                  value={customer.phones[0]}
                  onChange={e => handlePhoneInput(e.target.value, 0)}
                />
                {phoneSuggestions.length > 0 && (
                  <div className="absolute top-full right-0 w-full bg-white border-2 border-[#013F32]/20 shadow-2xl rounded-xl z-[70] mt-1 overflow-hidden border-t-4 border-t-[#DD6A29]">
                    {phoneSuggestions.map((c, i) => (
                      <button key={i} onClick={() => selectCustomer(c)} className="w-full text-right p-3 hover:bg-[#DD6A29] hover:text-white flex items-center justify-between border-b last:border-none transition-colors group">
                        <div className="flex flex-col"><span className="font-black text-sm text-[#013F32] group-hover:text-white">{c.name}</span><span className="text-[10px] opacity-60 font-mono group-hover:text-white">{c.phones[0]}</span></div>
                        <UserPlus size={16} className="text-[#DD6A29] group-hover:text-white" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </Field>
            <Field label="رقم تواصل إضافي">
              <div className="relative">
                <Phone className="absolute right-3 top-1/2 -translate-y-1/2 text-[#DD6A29]/30" size={16} />
                <input
                  className={`${inputStyle} pr-10 font-mono text-[#013F32]`}
                  placeholder="0100000000"
                  value={customer.phones[1]}
                  onChange={e => handlePhoneInput(e.target.value, 1)}
                />
              </div>
            </Field>
            <Field label="اسم العميل" required>
              <div className="relative">
                <input
                  className={inputStyle}
                  placeholder="بحث او اضافه اسم..."
                  value={customer.name}
                  onChange={e => handleNameInput(e.target.value)}
                />
                {nameSuggestions.length > 0 && (
                  <div className="absolute top-full right-0 w-full bg-white border-2 border-[#013F32]/20 shadow-2xl rounded-xl z-[70] mt-1 overflow-hidden border-t-4 border-t-[#013F32]">
                    {nameSuggestions.slice(0, 6).map((c, i) => (
                      <button key={i} onClick={() => selectCustomer(c)} className="w-full text-right p-3 hover:bg-[#DD6A29] hover:text-white flex items-center justify-between border-b last:border-none transition-colors group">
                        <div className="flex flex-col"><span className="font-black text-sm text-[#013F32] group-hover:text-white">{c.name}</span><span className="text-[10px] opacity-60 font-mono group-hover:text-white">{c.phones?.[0] || '---'}</span></div>
                        <UserPlus size={16} className="text-[#DD6A29] group-hover:text-white" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </Field>
            <Field label="اسم الحساب">
              <input className={inputStyle} placeholder="@username" value={customer.accountName} onChange={e => setCustomer({ ...customer, accountName: e.target.value })} />
            </Field>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Field label="منطقة التوصيل" required>
              <div className="relative">
                <button
                  onClick={() => setShowZoneDropdown(!showZoneDropdown)}
                  className="input-field h-11 w-full flex items-center justify-between bg-[#FFF3EA]/60 text-right border-2 focus:border-[#DD6A29] transition-all"
                >
                  <span className={`truncate text-xs font-black ${!customer.addresses[0] ? 'text-[#013F32]/30' : 'text-[#013F32]'}`}>
                    {customer.addresses[0] || 'اختر المنطقة...'}
                  </span>
                  <Truck className="text-[#DD6A29]" size={16} />
                </button>
                {showZoneDropdown && (
                  <div className="absolute top-full right-0 w-full bg-white border-2 border-[#013F32]/20 shadow-2xl rounded-xl z-[90] mt-1 p-2 flex flex-col gap-1 border-t-4 border-t-[#013F32] max-h-[300px] overflow-y-auto">
                    {deliveryZonesDef.map((zone: string) => (
                      <button
                        key={zone}
                        onClick={() => {
                          setCustomer({ ...customer, addresses: [zone, customer.addresses[1]] });
                          setShowZoneDropdown(false);
                        }}
                        className={`w-full text-right px-4 py-2.5 rounded-lg text-xs font-black transition-all ${customer.addresses[0] === zone ? 'bg-[#013F32] text-white' : 'hover:bg-slate-50'}`}
                      >
                        {zone}
                      </button>
                    ))}
                    {deliveryZonesDef.length === 0 && <p className="p-4 text-center text-xs font-bold text-slate-400">لا توجد مناطق معرفة</p>}
                  </div>
                )}
              </div>
            </Field>
            <Field label="تفاصيل العنوان (شارع/مبنى)" required>
              <input className={inputStyle} placeholder="الحي، اسم الشارع، رقم العمارة، الشقة..." value={customer.addresses[1]} onChange={e => setCustomer({ ...customer, addresses: [customer.addresses[0], e.target.value] })} />
            </Field>
            <Field label="تصنيف العميل">
              <div className="relative" ref={tagRef}>
                <button
                  onClick={() => setShowTagDropdown(!showTagDropdown)}
                  className="input-field h-11 w-full flex items-center justify-between bg-[#FFF3EA]/60 text-right border-2 focus:border-[#DD6A29] transition-all"
                >
                  <span className={`truncate text-xs font-black ${customer.tags.length === 0 ? 'text-[#013F32]/30' : 'text-[#013F32]'}`}>
                    {customer.tags.length === 0 ? 'اختر التصنيفات...' : customer.tags.join(', ')}
                  </span>
                  <ChevronDown className={`text-[#DD6A29] transition-transform ${showTagDropdown ? 'rotate-180' : ''}`} size={16} />
                </button>
                {showTagDropdown && (
                  <div className="absolute top-full right-0 w-full bg-white border-2 border-[#013F32]/20 shadow-2xl rounded-xl z-[80] mt-1 p-3 flex flex-col gap-2 border-t-4 border-t-[#013F32] max-h-[280px] overflow-y-auto">
                    <div className="grid grid-cols-2 gap-2">
                      {custTagsDef.map((tag: string) => (
                        <button
                          key={tag}
                          onClick={() => toggleTag(tag)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-[11px] font-black transition-all border-2 ${customer.tags.includes(tag) ? 'bg-[#DD6A29] border-[#DD6A29] text-white shadow-md' : 'bg-white border-slate-100 text-[#013F32]/60 hover:border-[#DD6A29]/30 hover:bg-slate-50'}`}
                        >
                          {customer.tags.includes(tag) && <Check size={12} />}
                          {tag}
                        </button>
                      ))}
                    </div>
                    <div className="border-t border-slate-100 pt-3 mt-2 flex gap-2">
                      <input
                        className="bg-white border-2 border-slate-100 rounded-lg px-3 py-2 text-xs flex-1 outline-none focus:border-[#DD6A29] font-bold text-[#013F32]"
                        placeholder="إضافة تصنيف مخصص..."
                        value={customTagInput}
                        onChange={e => setCustomTagInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && addCustomTag()}
                      />
                      <button onClick={addCustomTag} className="p-2 bg-[#013F32] text-white rounded-lg hover:bg-black transition-colors"><Plus size={18} /></button>
                    </div>
                  </div>
                )}
              </div>
            </Field>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 pt-6 border-t border-[#013F32]/5">
            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-black text-[#013F32]/60 uppercase px-1 flex items-center justify-center gap-2"><Star size={12} className="text-amber-500" /> إجمالي الطلبات</label>
              <div className="bg-[#013F32]/5 p-4 rounded-xl border border-[#013F32]/10 font-black text-center text-[#013F32] text-lg h-[60px] flex items-center justify-center">
                {customer.previousOrdersCount}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-black text-[#013F32]/60 uppercase px-1 flex items-center justify-center gap-2"><TrendingUp size={12} className="text-blue-500" /> متوسط الشهري</label>
              <div className="bg-[#013F32]/5 p-4 rounded-xl border border-[#013F32]/10 font-black text-center text-[#013F32] text-lg h-[60px] flex items-center justify-center">
                {customer.monthlyAverage}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-black text-[#013F32]/60 uppercase px-1 flex items-center justify-center gap-2"><Calendar size={12} className="text-[#013F32]/40" /> آخر طلب</label>
              <div className="bg-[#013F32]/5 p-4 rounded-xl border border-[#013F32]/10 font-black text-center text-[#013F32] text-lg h-[60px] flex items-center justify-center whitespace-nowrap">
                {customer.lastOrderDate || '---'}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-black text-[#013F32]/60 uppercase px-1 flex items-center justify-center gap-2"><Gift size={12} className="text-[#DD6A29]" /> رصيد الولاء</label>
              <div className="bg-orange-50/30 p-4 rounded-xl border border-[#DD6A29]/20 font-black text-center text-[#DD6A29] text-lg h-[60px] flex items-center justify-center">
                {customer.loyaltyPoints}
              </div>
            </div>
            <div className="flex flex-col gap-2 group">
              <label className="text-[11px] font-black text-[#013F32]/60 uppercase px-1 text-center flex items-center justify-center gap-2">
                <Truck size={12} className="text-[#DD6A29]" /> رسوم الشحن <Edit2 size={10} className="text-[#DD6A29] opacity-40" />
              </label>
              <input type="number" onWheel={handleNumberWheel} className={`input-field w-full text-center py-4 bg-white border-[#DD6A29]/20 font-black text-[#013F32] text-xl h-[60px] border-2 focus:border-[#DD6A29] ${noArrowsStyle}`} value={customer.deliveryFee} onChange={e => setCustomer({ ...customer, deliveryFee: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="flex flex-col gap-2 group">
              <label className="text-[11px] font-black text-[#013F32]/60 uppercase px-1 text-center flex items-center justify-center gap-2">
                <Percent size={12} className="text-[#DD6A29]" /> قيمة الخصم (%) <Edit2 size={10} className="text-[#DD6A29] opacity-40" />
              </label>
              <input type="number" onWheel={handleNumberWheel} className={`input-field w-full text-center py-4 bg-white border-[#DD6A29]/20 font-black text-[#DD6A29] text-xl h-[60px] border-2 focus:border-[#DD6A29] ${noArrowsStyle}`} value={customer.defaultDiscount} onChange={e => setCustomer({ ...customer, defaultDiscount: parseFloat(e.target.value) || 0 })} />
            </div>
          </div>
        </div>
      </section>

      {/* 2. محتويات الطلب */}
      <section className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-visible relative z-[5]">
        <div className="bg-[#013F32] px-8 py-4 text-white font-black text-lg flex items-center gap-3 rounded-t-[2rem]">
          <ShoppingCart size={22} className="text-[#DD6A29]" /> محتويات الطلب
        </div>
        <div className="overflow-visible">
          <table className="w-full text-right">
            <thead className="bg-[#013F32]/5 border-b border-[#013F32]/10">
              <tr className="text-[11px] font-black uppercase text-[#013F32]/80 tracking-widest">
                <th className="p-5 pr-10">اسم الصنف</th>
                <th className="p-5 text-center">الوحدة</th>
                <th className="p-5 text-center w-32">الكمية</th>
                <th className="p-5 text-center w-32">سعر الوحدة</th>
                <th className="p-5">ملاحظات الصنف</th>
                <th className="p-5 text-left pl-10">إجمالي السعر</th>
                <th className="p-5"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={item.id} className="border-b last:border-none hover:bg-gray-50/50 transition-all">
                  <td className="p-3 pr-10 relative overflow-visible">
                    <input className={inputStyle} placeholder="ابحث عن صنف..." value={item.productName} onChange={e => handleItemInputChange(index, e.target.value)} />
                    {activeRowIndex === index && productSuggestions.length > 0 && (
                      <div className="absolute top-full right-2 left-[-400px] bg-white border-2 border-[#013F32]/10 shadow-2xl rounded-2xl z-[200] mt-1 overflow-hidden border-t-4 border-t-[#DD6A29] max-h-[350px] overflow-y-auto">
                        <table className="w-full text-right border-collapse">
                          <thead className="bg-slate-50 text-[10px] font-black text-[#013F32] uppercase border-b sticky top-0 z-10 whitespace-nowrap">
                            <tr>
                              <th className="p-3 pr-4">#</th>
                              <th className="p-3">اسم الصنف</th>
                              <th className="p-3 text-center">كيلو</th>
                              <th className="p-3 text-center">قطعة</th>
                              <th className="p-3 text-center">عبوة</th>
                              <th className="p-3 text-center">عرض</th>
                            </tr>
                          </thead>
                          <tbody>
                            {productSuggestions.slice(0, 8).map((p, i) => (
                              <tr key={p.id} className="hover:bg-slate-50 transition-colors border-b last:border-none group/row">
                                <td className="p-3 pr-4 font-black text-[#DD6A29] text-xs">#{i + 1}</td>
                                <td className="p-3">
                                  <div className="flex flex-col">
                                    <span className="font-black text-sm text-[#013F32] group-hover/row:text-[#DD6A29] transition-colors">{p.name}</span>
                                    {p.offerDescription && (
                                      <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded w-fit mt-0.5 border border-emerald-100 uppercase">{p.offerDescription}</span>
                                    )}
                                    <span className="text-[9px] opacity-40 font-bold mt-0.5">{p.category || 'بدون تصنيف'}</span>
                                  </div>
                                </td>
                                <td className="p-2 text-center">
                                  <button onClick={() => selectProduct(index, p, 'Kilo')} disabled={!p.unitPrices?.Kilo} className={`w-full py-2.5 rounded-xl font-black text-xs transition-all ${p.unitPrices?.Kilo ? 'bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white shadow-sm hover:shadow-md' : 'opacity-10 cursor-not-allowed text-slate-300'}`}>
                                    {p.unitPrices?.Kilo ? `${p.unitPrices.Kilo}` : '-'}
                                  </button>
                                </td>
                                <td className="p-2 text-center">
                                  <button onClick={() => selectProduct(index, p, 'Piece')} disabled={!p.unitPrices?.Piece} className={`w-full py-2.5 rounded-xl font-black text-xs transition-all ${p.unitPrices?.Piece ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white shadow-sm hover:shadow-md' : 'opacity-10 cursor-not-allowed text-slate-300'}`}>
                                    {p.unitPrices?.Piece ? `${p.unitPrices.Piece}` : '-'}
                                  </button>
                                </td>
                                <td className="p-2 text-center">
                                  <button onClick={() => selectProduct(index, p, 'Package')} disabled={!p.unitPrices?.Package} className={`w-full py-2.5 rounded-xl font-black text-xs transition-all ${p.unitPrices?.Package ? 'bg-purple-50 text-purple-700 hover:bg-purple-600 hover:text-white shadow-sm hover:shadow-md' : 'opacity-10 cursor-not-allowed text-slate-300'}`}>
                                    {p.unitPrices?.Package ? `${p.unitPrices.Package}` : '-'}
                                  </button>
                                </td>
                                <td className="p-2 text-center">
                                  <button onClick={() => selectProduct(index, p, 'Offer')} disabled={!p.unitPrices?.Offer} className={`w-full py-2.5 rounded-xl font-black text-xs transition-all ${p.unitPrices?.Offer ? 'bg-orange-50 text-orange-700 hover:bg-orange-600 hover:text-white shadow-sm hover:shadow-md' : 'opacity-10 cursor-not-allowed text-slate-300'}`}>
                                    {p.unitPrices?.Offer ? `${p.unitPrices.Offer}` : '-'}
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </td>
                  <td className="p-3 relative overflow-visible" ref={el => { unitRefs.current[index] = el; }}>
                    <button
                      onClick={() => setShowUnitDropdownIndex(showUnitDropdownIndex === index ? null : index)}
                      className="input-field h-11 w-full flex items-center justify-between bg-[#FFF3EA]/60 border-2 focus:border-[#DD6A29] transition-all"
                    >
                      <span className="text-xs font-black text-[#013F32]">
                        {item.unit === 'Kilo' ? 'كيلو' : item.unit === 'Piece' ? 'قطعة' : item.unit === 'Package' ? 'عبوة' : item.unit === 'Offer' ? 'عرض' : item.unit}
                      </span>
                      <ChevronDown className="text-[#DD6A29]" size={14} />
                    </button>
                    {showUnitDropdownIndex === index && (
                      <div className="absolute top-full left-0 w-full bg-white border-2 border-[#013F32]/10 shadow-2xl rounded-xl overflow-hidden z-[110] mt-1 border-t-4 border-t-[#013F32]">
                        {unitsDef.map((u: string) => (
                          <button
                            key={u}
                            onClick={() => handleUnitChange(index, u)}
                            className="w-full text-right p-3 hover:bg-[#DD6A29] hover:text-white font-bold text-xs transition-all border-b last:border-none text-[#013F32]"
                          >
                            {u}
                          </button>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="p-3">
                    <input id={`qty-input-${index}`} type="number" onWheel={handleNumberWheel} className={`${inputStyle} text-center text-lg ${noArrowsStyle} focus:border-[#DD6A29]`} placeholder="0" value={item.quantity || ''} onChange={e => handleManualItemChange(index, 'quantity', parseFloat(e.target.value) || 0)} />
                  </td>
                  <td className="p-3">
                    <input type="number" onWheel={handleNumberWheel} className={`${inputStyle} text-center text-lg text-[#DD6A29] border-[#DD6A29]/20 focus:border-[#DD6A29] ${noArrowsStyle}`} placeholder="0" value={item.unitPrice || ''} onChange={e => handleManualItemChange(index, 'unitPrice', parseFloat(e.target.value) || 0)} />
                  </td>
                  <td className="p-3">
                    <input className={`${inputStyle} text-sm font-black text-[#013F32] border-slate-200 focus:border-[#DD6A29]`} placeholder="ملحوظة الصنف..." value={item.note} onChange={e => handleManualItemChange(index, 'note', e.target.value)} />
                  </td>
                  <td className="p-3 text-left pl-10 font-black text-[#013F32] text-lg">
                    {((item.quantity || 0) * (item.unitPrice || 0)).toFixed(2)}
                  </td>
                  <td className="p-3 pr-2">
                    <button onClick={() => handleRemoveItem(item.id)} className="p-3 text-rose-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"><Trash2 size={20} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-8 border-t border-[#013F32]/5 bg-slate-50/10">
          <div className="flex flex-col gap-3">
            <label className="text-[12px] font-black text-[#013F32] uppercase px-2 flex items-center gap-2"><ListTodo size={18} className="text-[#DD6A29]" /> ملاحظات عامة على الطلب</label>
            <textarea className={`${inputStyle} min-h-[90px] py-4 bg-white border-[#013F32]/10 focus:border-[#DD6A29]`} placeholder="اكتب أي تعليمات عامة لتجهيز الفاتورة..." value={generalOrderNote} onChange={e => setGeneralOrderNote(e.target.value)} />
          </div>
        </div>
      </section>

      {/* 3. معلومات إضافية وملخص الفاتورة */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch overflow-visible">
        <section className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-visible flex flex-col h-full relative z-[20]">
          <div className="bg-[#013F32] px-8 py-4 text-white font-black text-lg flex items-center gap-3 shrink-0 rounded-t-[2rem]">
            <Target size={22} className="text-[#DD6A29]" /> معلومات إضافية
          </div>
          <div className="p-5 space-y-6 overflow-visible flex-1">
            <Field label="مصدر الطلب">
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {sourcesDef.map((srcName: string) => {
                  const IconComp = getSourceDynamicIcon(srcName);
                  return (
                    <button key={srcName} onClick={() => setMetadata({ ...metadata, orderSource: srcName })} className={`p-3.5 rounded-2xl flex flex-col items-center border-2 transition-all ${metadata.orderSource === srcName ? 'bg-[#013F32] text-white border-[#013F32] shadow-lg' : 'bg-[#FFF3EA]/40 border-transparent text-[#013F32]/40 hover:bg-[#FFF3EA]/80 hover:text-[#013F32]'}`}>
                      <IconComp size={18} /><span className="text-[9px] mt-1.5 font-black whitespace-nowrap">{srcName}</span>
                    </button>
                  );
                })}
              </div>
            </Field>

            <Field label="الحملات التسويقية (اختيار متعدد)">
              <div className="flex flex-wrap gap-2 p-3 bg-[#FFF3EA]/30 border-2 border-dashed border-[#013F32]/10 rounded-3xl min-h-[80px]">
                {campaignsDef.map((camp: string) => {
                  const isSelected = metadata.marketingCampaigns.includes(camp);
                  return (
                    <button
                      key={camp}
                      onClick={() => toggleCampaign(camp)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black transition-all border-2 ${isSelected ? 'bg-[#013F32] border-[#013F32] text-white shadow-md' : 'bg-white border-slate-100 text-[#013F32]/60 hover:border-[#DD6A29]/20 hover:text-[#013F32]'}`}
                    >
                      {isSelected && <Check size={12} strokeWidth={3} className="text-[#DD6A29]" />}
                      {camp}
                    </button>
                  );
                })}
              </div>
            </Field>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 relative overflow-visible z-[100]">
              <Field label="توقيت التسليم">
                <div className="relative" ref={timingRef}>
                  <button
                    onClick={() => setShowTimingDropdown(!showTimingDropdown)}
                    className="input-field h-11 w-full flex items-center justify-between bg-[#FFF3EA]/60 border-2 focus:border-[#DD6A29] transition-all"
                  >
                    <span className="font-black text-xs text-[#013F32]">
                      {metadata.orderTiming || 'اختر الحالة...'}
                    </span>
                    <ChevronDown className={`text-[#DD6A29] transition-transform ${showTimingDropdown ? 'rotate-180' : ''}`} size={16} />
                  </button>
                  {showTimingDropdown && (
                    <div className="absolute top-full mt-1 left-0 w-full bg-white border-2 border-[#013F32]/10 shadow-2xl rounded-xl overflow-hidden z-[200] max-h-56 overflow-y-auto border-t-4 border-t-[#013F32]">
                      {timingsDef.map((t: string) => (
                        <button
                          key={t}
                          onClick={() => { setMetadata({ ...metadata, orderTiming: t }); setShowTimingDropdown(false); }}
                          className="w-full text-right p-3 hover:bg-[#DD6A29] hover:text-white font-bold text-sm transition-all border-b last:border-none text-[#013F32]"
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </Field>

              <Field label="الموظف المتسلم">
                <div className="relative">
                  <button
                    onClick={() => setShowEmployeeDropdown(!showEmployeeDropdown)}
                    className="w-full bg-[#013F32]/5 p-2 rounded-2xl border-2 border-[#013F32]/10 flex flex-col items-center justify-center group hover:bg-white hover:border-[#DD6A29]/30 transition-all shadow-sm gap-1"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-black text-[#013F32] text-sm leading-none">{metadata.receivingSupervisor || 'اختر الموظف...'}</span>
                      <ChevronDown size={14} className={`text-[#DD6A29] transition-transform ${showEmployeeDropdown ? 'rotate-180' : ''}`} />
                    </div>
                    <div className="flex items-center gap-1 px-3 py-0.5 bg-[#DD6A29] text-white rounded-full shadow-lg shadow-[#DD6A29]/20 border border-white/20">
                      <Award size={9} className="animate-pulse" />
                      <span className="text-[8px] font-black uppercase tracking-tight">المسؤول الحالي</span>
                    </div>
                  </button>
                  {showEmployeeDropdown && (
                    <div className="absolute top-full right-0 w-full bg-white border-2 border-[#013F32]/20 shadow-2xl rounded-xl z-[120] mt-1 p-2 flex flex-col gap-1 border-t-4 border-t-[#013F32] max-h-[200px] overflow-y-auto">
                      {employeesDef.map((emp: string) => (
                        <button
                          key={emp}
                          onClick={() => {
                            setMetadata({ ...metadata, receivingSupervisor: emp });
                            setShowEmployeeDropdown(false);
                          }}
                          className={`w-full text-right px-4 py-2.5 rounded-lg text-xs font-black transition-all ${metadata.receivingSupervisor === emp ? 'bg-[#013F32] text-white' : 'hover:bg-slate-50'}`}
                        >
                          {emp}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </Field>
            </div>

            {metadata.orderTiming === 'توقيت محدد' && (
              <div className="animate-in slide-in-from-top-2">
                <Field label="حدد التوقيت المطلوب">
                  <div className="relative group">
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[#DD6A29]/40 group-focus-within:text-[#DD6A29] transition-colors">
                      <Clock size={18} />
                    </div>
                    <input
                      type="time"
                      className="input-field w-full pr-12 py-3 bg-white border-2 border-[#013F32]/10 focus:border-[#DD6A29] rounded-xl font-black text-[#013F32] outline-none"
                      value={metadata.orderTimingValue}
                      onChange={e => setMetadata({ ...metadata, orderTimingValue: e.target.value })}
                    />
                  </div>
                </Field>
              </div>
            )}
          </div>
        </section>

        {/* 4. ملخص الفاتورة */}
        <section className="bg-[#013F32] text-white p-7 rounded-[2.5rem] shadow-2xl flex flex-col justify-between border border-white/5 relative overflow-hidden group h-full">
          <div className="absolute top-0 right-0 w-80 h-80 bg-[#DD6A29] -translate-y-40 translate-x-40 rounded-full blur-[120px] opacity-15 transition-opacity group-hover:opacity-20 pointer-events-none"></div>

          <div className="space-y-4 relative z-10">
            <div className="flex items-center gap-4 border-b border-white/10 pb-3">
              <Wallet className="text-[#DD6A29]" size={22} />
              <h3 className="text-xl font-black">ملخص الطلب</h3>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <div className="space-y-1">
                <span className="text-white/40 text-[10px] font-black uppercase tracking-widest px-1 block">عدد الأصناف</span>
                <div className="bg-white/5 p-4 rounded-2xl border border-white/10 backdrop-blur-sm h-[42px] flex flex-col justify-center shadow-inner">
                  <p className="text-xl font-black tracking-tight">{orderTotals.itemCount} <span className="text-xs opacity-50 font-bold">صنف</span></p>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-white/40 text-[10px] font-black uppercase tracking-widest px-1 block">إجمالي الفاتورة</span>
                <div className="bg-white/5 p-4 rounded-2xl border border-white/10 backdrop-blur-sm h-[42px] flex flex-col justify-center shadow-inner">
                  <p className="text-xl font-black tracking-tight">{orderTotals.gross.toFixed(0)} <span className="text-xs opacity-50 font-bold uppercase">ج.م</span></p>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between items-center px-1">
                    <span className="text-rose-400 text-[10px] font-black uppercase tracking-widest block">قيمة الخصم</span>
                    {discount.type === 'percentage' && (
                      <span className="text-[9px] font-black text-rose-400 bg-rose-400/10 px-2 py-0.5 rounded-full border border-rose-400/20">
                        {((orderTotals.gross * discount.value) / 100).toFixed(0)} ج
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1.5 items-center bg-white/10 p-2 rounded-2xl border border-white/10 h-[42px] hover:border-rose-400/50 transition-colors shadow-inner focus-within:border-rose-400">
                    <input
                      type="number"
                      onWheel={handleNumberWheel}
                      className={`bg-transparent border-none text-center font-black text-rose-400 w-full text-xl outline-none ${noArrowsStyle}`}
                      value={discount.value}
                      onChange={e => setDiscount({ ...discount, value: parseFloat(e.target.value) || 0 })}
                    />
                    <div className="flex flex-col gap-0.5 shrink-0">
                      <button
                        onClick={() => setDiscount({ ...discount, type: 'fixed' })}
                        className={`px-1.5 py-0.5 rounded text-[8px] font-black transition-all ${discount.type === 'fixed' ? 'bg-rose-400 text-white shadow-lg' : 'bg-white/10 text-white/40 hover:text-white'}`}
                      >ج</button>
                      <button
                        onClick={() => setDiscount({ ...discount, type: 'percentage' })}
                        className={`px-1.5 py-0.5 rounded text-[8px] font-black transition-all ${discount.type === 'percentage' ? 'bg-rose-400 text-white shadow-lg' : 'bg-white/10 text-white/40 hover:text-white'}`}
                      >%</button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-amber-400 text-[10px] font-black uppercase tracking-widest block">نقاط الولاء</span>
                    <span className="text-[10px] font-black text-amber-500 whitespace-nowrap">{customer.loyaltyPoints} نقطة</span>
                  </div>
                  <div className="bg-white/10 p-2 rounded-2xl border border-white/10 relative overflow-hidden h-[42px] flex items-center hover:border-amber-400/50 transition-colors shadow-inner focus-within:border-amber-400">
                    <input
                      type="number"
                      onWheel={handleNumberWheel}
                      className={`bg-transparent border-none text-center font-black text-amber-400 w-full outline-none text-xl placeholder-white/10 ${noArrowsStyle}`}
                      placeholder="0"
                      value={redeemLoyalty || ''}
                      onChange={e => setRedeemLoyalty(Math.min(customer.loyaltyPoints, parseFloat(e.target.value) || 0))}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center bg-white/5 p-4 rounded-[1.5rem] border border-white/10 shadow-inner mt-2 h-[42px]">
              <span className="text-sky-400 font-black text-[11px] uppercase tracking-widest flex items-center gap-2"><Truck size={16} /> قيمة التوصيل</span>
              <span className="text-xl font-black text-sky-400">{customer.deliveryFee.toFixed(0)} <span className="text-xs font-bold opacity-30">ج.م</span></span>
            </div>
          </div>

          <div className="pt-6 border-t border-white/10 mt-4 relative z-10">
            <div className="flex justify-between items-end">
              <div>
                <span className="text-white/30 text-[10px] font-black uppercase tracking-[0.3em] block mb-0.5">صافي الفاتورة</span>
                <p className="text-4xl font-black text-white tracking-tighter transition-all">
                  {finalNet.toFixed(0)} <span className="text-base text-[#DD6A29]">جنيه</span>
                </p>
              </div>
              <button
                onClick={handleSaveOrder}
                className="bg-[#DD6A29] hover:bg-[#c45a20] px-8 py-4 rounded-[1.5rem] font-black text-lg shadow-2xl transition-all flex items-center gap-3 active:scale-95 group shadow-[#DD6A29]/20"
              >
                <Save size={22} className="group-hover:scale-110 transition-transform" /> حفظ الطلب
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* New Customer Modal */}
      {showNewCustomerModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[500] flex items-center justify-center p-4" onClick={() => setShowNewCustomerModal(false)}>
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="bg-[#013F32] px-8 py-5 rounded-t-[2rem] flex items-center justify-between">
              <div className="flex items-center gap-3 text-white">
                <UserPlus className="text-[#DD6A29]" size={22} />
                <h3 className="font-black text-xl">إنشاء عميل جديد</h3>
              </div>
              <button onClick={() => setShowNewCustomerModal(false)} className="text-white/50 hover:text-white p-2 rounded-xl hover:bg-white/10 transition-all"><X size={20} /></button>
            </div>
            <div className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <Field label="اسم العميل" required>
                  <input className={inputStyle} placeholder="اسم العميل..." value={newCustData.name} onChange={e => setNewCustData({ ...newCustData, name: e.target.value })} />
                </Field>
                <Field label="اسم الحساب">
                  <input className={inputStyle} placeholder="@username" value={newCustData.accountName} onChange={e => setNewCustData({ ...newCustData, accountName: e.target.value })} />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="الهاتف الأساسي" required>
                  <input className={`${inputStyle} font-mono`} placeholder="0100000000" value={newCustData.phone1} onChange={e => setNewCustData({ ...newCustData, phone1: e.target.value })} />
                </Field>
                <Field label="رقم إضافي">
                  <input className={`${inputStyle} font-mono`} placeholder="0100000000" value={newCustData.phone2} onChange={e => setNewCustData({ ...newCustData, phone2: e.target.value })} />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="العنوان الأساسي" required>
                  <input className={inputStyle} placeholder="المنطقة، الشارع..." value={newCustData.address1} onChange={e => setNewCustData({ ...newCustData, address1: e.target.value })} />
                </Field>
                <Field label="عنوان إضافي">
                  <input className={inputStyle} placeholder="عنوان العمل أو بديل..." value={newCustData.address2} onChange={e => setNewCustData({ ...newCustData, address2: e.target.value })} />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="رسوم الشحن">
                  <input type="number" onWheel={handleNumberWheel} className={`${inputStyle} text-center ${noArrowsStyle}`} placeholder="0" value={newCustData.shipping || ''} onChange={e => setNewCustData({ ...newCustData, shipping: parseFloat(e.target.value) || 0 })} />
                </Field>
                <Field label="نسبة الخصم (%)">
                  <input type="number" onWheel={handleNumberWheel} className={`${inputStyle} text-center ${noArrowsStyle}`} placeholder="0" value={newCustData.discount || ''} onChange={e => setNewCustData({ ...newCustData, discount: parseFloat(e.target.value) || 0 })} />
                </Field>
              </div>
              <Field label="ملاحظات">
                <textarea className={`${inputStyle} min-h-[70px] py-3`} placeholder="ملاحظات عن العميل..." value={newCustData.notes} onChange={e => setNewCustData({ ...newCustData, notes: e.target.value })} />
              </Field>
              <Field label="تصنيفات">
                <div className="flex flex-wrap gap-2">
                  {custTagsDef.map((tag: string) => (
                    <button
                      key={tag}
                      onClick={() => {
                        const newTags = newCustData.tags.includes(tag) ? newCustData.tags.filter(t => t !== tag) : [...newCustData.tags, tag];
                        setNewCustData({ ...newCustData, tags: newTags });
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition-all border-2 ${newCustData.tags.includes(tag) ? 'bg-[#DD6A29] border-[#DD6A29] text-white' : 'bg-white border-slate-100 text-[#013F32]/60 hover:border-[#DD6A29]/30'}`}
                    >
                      {newCustData.tags.includes(tag) && <Check size={10} className="inline ml-1" />}
                      {tag}
                    </button>
                  ))}
                </div>
              </Field>
            </div>
            <div className="px-8 py-5 border-t border-slate-100 flex items-center justify-between">
              <button onClick={() => setShowNewCustomerModal(false)} className="px-6 py-3 text-sm font-black text-[#013F32]/60 hover:text-[#013F32] transition-colors">إلغاء</button>
              <button
                onClick={async () => {
                  if (!newCustData.name.trim() || !newCustData.phone1.trim()) {
                    alert('يرجى إدخال اسم العميل ورقم الهاتف');
                    return;
                  }
                  const custToSave = {
                    name: newCustData.name,
                    accountName: newCustData.accountName,
                    phones: [newCustData.phone1, newCustData.phone2].filter(Boolean),
                    addresses: [newCustData.address1, newCustData.address2].filter(Boolean),
                    tags: newCustData.tags,
                    deliveryFee: newCustData.shipping,
                    defaultDiscount: newCustData.discount,
                    previousOrdersCount: 0,
                    monthlyAverage: 0,
                    loyaltyPoints: 0,
                    notes: newCustData.notes,
                    customerCode: Date.now()
                  } as any;
                  try {
                    const saved = await onSaveCustomer(custToSave);
                    // Auto-select the new customer in the form
                    setCustomer({
                      ...customer,
                      name: custToSave.name,
                      accountName: custToSave.accountName,
                      phones: [newCustData.phone1, newCustData.phone2 || ''],
                      addresses: [newCustData.address1, newCustData.address2 || ''],
                      tags: custToSave.tags as CustomerTag[],
                      deliveryFee: custToSave.deliveryFee,
                      defaultDiscount: custToSave.defaultDiscount,
                      notes: custToSave.notes || ''
                    });
                    setIsExistingCustomer(true);
                    setShowNewCustomerModal(false);
                  } catch (err) {
                    alert('حدث خطأ في حفظ العميل');
                  }
                }}
                className="flex items-center gap-2 bg-[#DD6A29] hover:bg-[#c45a20] text-white px-8 py-3 rounded-xl font-black text-sm transition-all active:scale-95 shadow-lg"
              >
                <Save size={18} />
                حفظ وتحديد العميل
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Field = ({ label, required, children }: any) => (
  <div className="space-y-1.5 flex-1">
    <label className="block text-[11px] font-black text-[#013F32]/60 uppercase px-1">
      {label} {required && <span className="text-rose-500 font-black">*</span>}
    </label>
    {children}
  </div>
);

export default ReceivingDashboard;
