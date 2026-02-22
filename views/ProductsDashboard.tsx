
import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus, Filter, Edit3, Trash2, X, Check, ArrowUp, ArrowDown,
  ShoppingBag, Printer, FileText, ChevronDown,
  TrendingUp, Activity, Users, AlertTriangle, Award, BarChart3, Clock,
  DollarSign, PieChart, Info, ArrowLeft, Target, Calendar, MinusCircle,
  ChevronRight, Search, FileDown, Layers, ChevronLeft, Zap, Sparkles, Tag,
  XCircle, Megaphone
} from 'lucide-react';
import { MOCK_CUSTOMERS_DB, MOCK_PRODUCTS_DB } from '../constants';
import { Product, UnitType } from '../types';
import { formatCurrency } from '../utils';

interface Props {
  systemDefinitions: any[];
  products: Product[];
  onSave: (product: Product) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  'خضروات': 'bg-emerald-50 text-emerald-700 border-emerald-100',
  'فواكه': 'bg-orange-50 text-orange-700 border-orange-100',
  'ألبان': 'bg-slate-100 text-slate-800 border-slate-200',
  'مجمدات': 'bg-blue-50 text-blue-700 border-blue-100',
};

const ProductsDashboard: React.FC<Props> = ({ systemDefinitions, products: initialProducts, onSave }) => {
  const [products, setProducts] = useState<Product[]>(initialProducts);

  useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tempProduct, setTempProduct] = useState<Product | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);
  const [selectedReportProduct, setSelectedReportProduct] = useState<Product | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [showOffersOnly, setShowOffersOnly] = useState(false);
  const [showInStockOnly, setShowInStockOnly] = useState(false);

  const [showCategoryDropdown, setShowCategoryDropdown] = useState<string | null>(null);
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);

  // استخراج كافة التصنيفات (للعرض التاريخي) والتصنيفات النشطة (للإضافة والفلترة)
  const productCategoriesLabels = (systemDefinitions.find(d => d.id === 'product_categories')?.items || []).map((i: any) => i.name);
  const activeProductCategoriesLabels = (systemDefinitions.find(d => d.id === 'product_categories')?.items || []).filter((i: any) => i.active).map((i: any) => i.name);

  // Report Date Filters
  const [reportStartDate, setReportStartDate] = useState('2024-01-01');
  const [reportEndDate, setReportEndDate] = useState(new Date().toISOString().split('T')[0]);

  const filteredAndSortedProducts = useMemo(() => {
    let result = products.filter(p => {
      const matchSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCategory = categoryFilter ? p.category === categoryFilter : true;
      const matchOffer = showOffersOnly ? (p.unitPrices.Offer && p.unitPrices.Offer > 0) : true;
      const matchStock = showInStockOnly ? p.status === 'Available' : true;
      return matchSearch && matchCategory && matchOffer && matchStock;
    });

    if (sortConfig && sortConfig.key === 'category') {
      result = [...result].sort((a, b) => {
        const valA = a.category;
        const valB = b.category;
        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return result;
  }, [products, searchTerm, sortConfig, categoryFilter, showOffersOnly, showInStockOnly]);

  const handleSort = (key: string) => {
    if (key !== 'category') return;
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const startEdit = (product: Product) => {
    setEditingId(product.id);
    setTempProduct({ ...product });
  };

  const saveEdit = () => {
    if (tempProduct) {
      onSave(tempProduct);
      setEditingId(null);
      setTempProduct(null);
      setShowCategoryDropdown(null);
    }
  };

  const handlePriceChange = (unit: UnitType, value: string) => {
    if (tempProduct) {
      setTempProduct({
        ...tempProduct,
        unitPrices: { ...tempProduct.unitPrices, [unit]: parseFloat(value) || 0 }
      });
    }
  };

  const handleExportExcel = () => {
    if (!selectedReportProduct) return;

    // Creating a CSV structure for Excel
    const rows = [
      ["تقرير أداء الصنف", selectedReportProduct.name],
      ["الفترة من", reportStartDate, "إلى", reportEndDate],
      [""],
      ["المؤشر", "القيمة"],
      ["عدد مرات الطلب", "286 مرة"],
      ["إجمالي الكمية المباعة", "482 وحدة"],
      ["إجمالي قيمة المبيعات", "9450 ج.م"],
      ["متوسط السعر الفعلي", "19.60 ج.م"],
      ["ترتيب الصنف", `#3 في ${selectedReportProduct.category}`],
      ["نسبة المساهمة", "12.5%"],
      ["عدد مرات عدم التوفر", "14 مرة"],
      ["الارتباط بحملة تسويقية", "85%"],
      [""],
      ["توزيع المبيعات"],
      ["الكيلو", "65% (312 كجم)"],
      ["العبوة", "25% (120 عبوة)"],
      ["القطعة", "10% (50 قطعة)"]
    ];

    const csvContent = "\uFEFF" + rows.map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `تقرير_أداء_${selectedReportProduct.name}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    window.print();
  };

  const editInputStyle = "w-full bg-white border-2 border-[#DD6A29]/30 rounded-lg px-2 py-1.5 text-xs font-bold text-[#013F32] focus:border-[#DD6A29] outline-none shadow-sm";
  const noArrowsStyle = "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none";

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-end gap-6 no-print">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-[#013F32]">قائمة الأصناف</h1>
          <p className="text-gray-400 font-bold text-sm">إدارة الوحدات والأسعار والعروض بشكل مباشر.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => window.print()} className="flex items-center gap-2 bg-white text-[#013F32] border-2 border-gray-100 px-6 py-3 rounded-2xl font-black shadow-sm hover:bg-gray-50"><Printer size={18} /> طباعة القائمة</button>
          <button onClick={() => {
            const newId = `p-new-${Date.now()}`;
            // Added missing mandatory stock and cost fields during initialization
            const newProduct: Product = {
              id: newId,
              name: '',
              status: 'Available',
              category: activeProductCategoriesLabels[0] || 'خضروات',
              unitPrices: { Kilo: 0 },
              stockQuantity: 0,
              minStockAlert: 0,
              costPrice: 0
            };
            setProducts([newProduct, ...products]);
            startEdit(newProduct);
          }} className="flex items-center gap-2 bg-[#DD6A29] text-white px-6 py-3 rounded-2xl font-black shadow-lg hover:scale-105 transition-all"><Plus size={18} /> إضافة صنف</button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 flex flex-wrap items-center gap-6 no-print overflow-visible">
        <div className="relative flex-1 min-w-[200px]">
          <input className="input-field w-full py-2.5 text-sm font-bold text-slate-700 bg-[#FFF3EA]/40" placeholder="بحث باسم الصنف..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-xs font-black text-[#013F32] cursor-pointer">
            <input type="checkbox" className="w-4 h-4 rounded border-gray-200 text-orange-500" checked={showOffersOnly} onChange={e => setShowOffersOnly(e.target.checked)} />
            العروض فقط
          </label>
          <label className="flex items-center gap-2 text-xs font-black text-[#013F32] cursor-pointer">
            <input type="checkbox" className="w-4 h-4 rounded border-gray-200 text-orange-500" checked={showInStockOnly} onChange={e => setShowInStockOnly(e.target.checked)} />
            المتوفر فقط
          </label>
        </div>

        <div className="relative">
          <button
            onClick={() => setShowFilterDropdown(!showFilterDropdown)}
            className="flex items-center gap-3 bg-[#FFF3EA] border-2 border-[#013F32]/10 px-4 py-2.5 rounded-xl font-bold text-xs text-[#013F32] hover:border-[#DD6A29] transition-all"
          >
            <span>{categoryFilter || 'كل التصنيفات'}</span>
            <ChevronDown size={14} className={`text-[#DD6A29] transition-transform ${showFilterDropdown ? 'rotate-180' : ''}`} />
          </button>
          {showFilterDropdown && (
            <div className="absolute top-full mt-1 right-0 w-48 bg-[#FFF3EA] border-2 border-[#013F32]/10 shadow-2xl rounded-xl overflow-hidden z-[100] border-t-4 border-t-[#013F32]">
              <button onClick={() => { setCategoryFilter(''); setShowFilterDropdown(false); }} className="w-full text-right p-3 hover:bg-[#DD6A29] hover:text-white font-bold text-xs border-b last:border-none">كل التصنيفات</button>
              {activeProductCategoriesLabels.map((c: string) => (
                <button key={c} onClick={() => { setCategoryFilter(c); setShowFilterDropdown(false); }} className="w-full text-right p-3 hover:bg-[#DD6A29] hover:text-white font-bold text-xs border-b last:border-none">{c}</button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-visible print:shadow-none print:border-none">
        <table className="w-full text-right border-collapse">
          <thead className="bg-[#013F32] text-white">
            <tr className="text-[10px] font-black uppercase tracking-wider">
              <th className="p-4 pr-6">اسم الصنف</th>
              <th className="p-4 text-center cursor-pointer hover:bg-white/10" onClick={() => handleSort('category')}>التصنيف {sortConfig?.key === 'category' && (sortConfig.direction === 'asc' ? <ArrowUp size={10} className="inline ml-1" /> : <ArrowDown size={10} className="inline ml-1" />)}</th>
              <th className="p-4 text-center bg-blue-500/10 border-x border-white/5">الكيلو</th>
              <th className="p-4 text-center bg-blue-500/10 border-x border-white/5">القطعة</th>
              <th className="p-4 text-center bg-blue-500/10 border-x border-white/5">العبوة</th>
              <th className="p-4 text-center bg-orange-500/10 border-x border-white/5">سعر العرض</th>
              <th className="p-4 text-center bg-orange-500/10 border-x border-white/5">وصف العرض</th>
              <th className="p-4 text-center no-print">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filteredAndSortedProducts.map(product => {
              const isEditing = editingId === product.id;
              const p = isEditing ? tempProduct! : product;
              return (
                <tr key={product.id} className={`transition-colors overflow-visible ${isEditing ? 'bg-orange-50/20' : 'hover:bg-gray-50/30'}`} onDoubleClick={() => !isEditing && startEdit(product)}>
                  <td className="p-3 px-6">
                    {isEditing ? <input className={editInputStyle} value={p.name} onChange={e => setTempProduct({ ...p, name: e.target.value })} autoFocus /> : <span className="font-black text-[#013F32] text-[13px]">{p.name}</span>}
                  </td>
                  <td className="p-3 text-center relative overflow-visible">
                    {isEditing ? (
                      <div className="relative">
                        <button onClick={() => setShowCategoryDropdown(showCategoryDropdown === p.id ? null : p.id)} className="w-full flex items-center justify-between bg-white border-2 border-[#DD6A29]/30 rounded-lg px-2 py-1.5 text-[10px] font-black">
                          <span className="truncate">{p.category}</span>
                          <ChevronDown size={10} className="text-[#DD6A29]" />
                        </button>
                        {showCategoryDropdown === p.id && (
                          <div className="absolute top-full mt-1 right-0 w-32 bg-[#FFF3EA] border-2 border-[#013F32]/10 shadow-2xl rounded-xl overflow-hidden z-[120] border-t-2 border-t-[#013F32]">
                            {activeProductCategoriesLabels.map((c: string) => (
                              <button key={c} onClick={() => { setTempProduct({ ...p, category: c }); setShowCategoryDropdown(null); }} className="w-full text-right p-2 hover:bg-[#DD6A29] hover:text-white font-bold text-[10px] border-b last:border-none">{c}</button>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black border ${CATEGORY_COLORS[p.category] || 'bg-slate-100 text-slate-800'}`}>{p.category}</span>
                    )}
                  </td>
                  <td className="p-3 text-center bg-blue-50/30 border-x border-gray-100">
                    {isEditing ? <input type="number" className={`${editInputStyle} text-center ${noArrowsStyle}`} value={p.unitPrices.Kilo || ''} onChange={e => handlePriceChange('Kilo', e.target.value)} /> : <span className="font-black text-sm text-slate-600">{p.unitPrices.Kilo || '-'}</span>}
                  </td>
                  <td className="p-3 text-center bg-blue-50/30 border-x border-gray-100">
                    {isEditing ? <input type="number" className={`${editInputStyle} text-center ${noArrowsStyle}`} value={p.unitPrices.Piece || ''} onChange={e => handlePriceChange('Piece', e.target.value)} /> : <span className="font-black text-sm text-slate-600">{p.unitPrices.Piece || '-'}</span>}
                  </td>
                  <td className="p-3 text-center bg-blue-50/30 border-x border-gray-100">
                    {isEditing ? <input type="number" className={`${editInputStyle} text-center ${noArrowsStyle}`} value={p.unitPrices.Package || ''} onChange={e => handlePriceChange('Package', e.target.value)} /> : <span className="font-black text-sm text-slate-600">{p.unitPrices.Package || '-'}</span>}
                  </td>
                  <td className="p-3 text-center bg-orange-50/30 border-x border-gray-100">
                    {isEditing ? <input type="number" className={`${editInputStyle} text-center text-orange-600 ${noArrowsStyle}`} value={p.unitPrices.Offer || ''} onChange={e => handlePriceChange('Offer', e.target.value)} /> : <span className="text-orange-600 font-black text-lg">{p.unitPrices.Offer || '-'}</span>}
                  </td>
                  <td className="p-3 text-center bg-orange-50/30 border-x border-gray-100">
                    {isEditing ? <input className={editInputStyle} value={p.offerDescription || ''} placeholder="وصف العرض..." onChange={e => setTempProduct({ ...p, offerDescription: e.target.value })} /> : <span className="text-[10px] font-bold text-gray-400 max-w-[120px] truncate block">{p.offerDescription || '-'}</span>}
                  </td>
                  <td className="p-3 no-print">
                    <div className="flex justify-center gap-1.5">
                      {isEditing ? (
                        <>
                          <button onClick={saveEdit} className="p-2 bg-green-500 text-white rounded-xl shadow-lg hover:bg-green-600 transition-all"><Check size={16} /></button>
                          <button onClick={() => { setEditingId(null); setTempProduct(null); setShowCategoryDropdown(null); }} className="p-2 bg-gray-400 text-white rounded-xl shadow-lg hover:bg-gray-500 transition-all"><X size={16} /></button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => setSelectedReportProduct(product)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-xl transition-all" title="تحليلات الصنف"><FileText size={18} /></button>
                          <button onClick={() => startEdit(product)} className="p-2 text-green-600 hover:bg-green-50 rounded-xl transition-all"><Edit3 size={18} /></button>
                          <button className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-all"><Trash2 size={18} /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* تقرير أداء الصنف */}
      {selectedReportProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 bg-[#013F32]/85 backdrop-blur-lg no-print overflow-y-auto">
          <div className="bg-[#FFF3EA] w-full max-w-6xl rounded-[4rem] shadow-2xl overflow-hidden animate-in zoom-in duration-300 border border-white/50 flex flex-col h-fit max-h-[96vh] relative">

            {/* Header Area - Reduced Height */}
            <div className="bg-[#013F32] p-6 md:p-8 text-white relative overflow-hidden shrink-0">
              <div className="absolute top-0 right-0 w-96 h-96 bg-[#DD6A29] rounded-full blur-[140px] opacity-25 -translate-y-1/2 translate-x-1/2"></div>

              <div className="flex flex-col md:flex-row justify-between items-center gap-6 relative z-10">
                <div className="flex items-center gap-6">
                  <div className="p-4 bg-white/10 rounded-[2rem] backdrop-blur-md shadow-inner border border-white/10">
                    <ShoppingBag size={28} className="text-[#DD6A29]" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black mb-1 tracking-tight">تقرير أداء الصنف</h2>
                    <div className="flex items-center gap-3 text-white/50 font-bold text-xs">
                      <span className="text-white font-black text-lg">{selectedReportProduct.name}</span>
                      <span className="h-4 w-px bg-white/20"></span>
                      <Layers size={12} className="text-[#DD6A29]" />
                      <span>قسم {selectedReportProduct.category}</span>
                    </div>
                  </div>
                </div>

                <button onClick={() => setSelectedReportProduct(null)} className="p-2.5 bg-white/10 hover:bg-rose-500 text-white rounded-full transition-all shrink-0 hover:scale-110 shadow-lg">
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Date Filters Area */}
            <div className="bg-white/90 backdrop-blur-sm border-b border-slate-200 px-8 py-4 flex flex-col md:flex-row justify-between items-center gap-4 shrink-0 z-20 shadow-sm">
              <div className="flex items-center gap-4 text-[#013F32]">
                <Calendar size={18} className="text-[#DD6A29]" />
                <span className="text-sm font-black uppercase tracking-widest">فترة التحليل</span>
              </div>

              <div className="flex items-center gap-3 bg-[#FFF3EA] p-1.5 rounded-[2rem] border-2 border-[#013F32]/10 shadow-md">
                <div className="flex items-center gap-3 px-4 py-1 cursor-pointer" onClick={() => (document.getElementById('startDate') as any)?.showPicker?.()}>
                  <span className="text-[10px] font-black text-slate-400 uppercase">من</span>
                  <input id="startDate" type="date" className="bg-transparent border-none text-[#013F32] font-black text-sm outline-none cursor-pointer" value={reportStartDate} onChange={e => setReportStartDate(e.target.value)} />
                </div>
                <div className="w-px h-6 bg-slate-300"></div>
                <div className="flex items-center gap-3 px-4 py-1 cursor-pointer" onClick={() => (document.getElementById('endDate') as any)?.showPicker?.()}>
                  <span className="text-[10px] font-black text-slate-400 uppercase">إلى</span>
                  <input id="endDate" type="date" className="bg-transparent border-none text-[#013F32] font-black text-sm outline-none cursor-pointer" value={reportEndDate} onChange={e => setReportEndDate(e.target.value)} />
                </div>
                <button className="bg-[#013F32] text-white px-6 py-2 rounded-full font-black text-[11px] hover:bg-black transition-all flex items-center gap-2 shadow-lg active:scale-95 ml-1">
                  <Zap size={12} className="text-[#DD6A29]" /> تحديث
                </button>
              </div>
            </div>

            {/* Scrollable Content Body */}
            <div className="flex-1 overflow-y-auto p-8 space-y-10 custom-scrollbar bg-[#FFF3EA]/50">

              {/* Row 1: Core Performance Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <MetricCard icon={TrendingUp} label="عدد مرات الطلب" value="286 مرة" color="bg-emerald-50 text-emerald-600" trend="نمو مستقر" />
                <MetricCard icon={Activity} label="إجمالي الكمية المباعة" value="482 وحدة" color="bg-blue-50 text-blue-600" trend="نمو مستقر" />
                <MetricCard icon={DollarSign} label="إجمالي قيمة المبيعات" value="9,450 ج.م" color="bg-orange-50 text-orange-600" trend="نمو مالي" />
                <MetricCard icon={Target} label="متوسط السعر الفعلي" value="19.60 ج.م" color="bg-purple-50 text-purple-600" trend="مستقر" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Left Area: KPIs & Distribution */}
                <div className="lg:col-span-8 space-y-10">

                  {/* Performance KPIs */}
                  <div className="space-y-6">
                    <div className="flex items-center justify-between px-2">
                      <h4 className="font-black text-lg text-[#013F32] flex items-center gap-3">
                        <BarChart3 size={20} className="text-[#DD6A29]" /> مؤشرات الأداء والترتيب
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <KPIBox icon={Award} label="ترتيب الصنف فئوياً" value={`#3 في ${selectedReportProduct.category}`} color="border-emerald-200 bg-emerald-50/50 text-emerald-800" sub="بناءً على المبيعات" />
                      <KPIBox icon={Sparkles} label="نسبة المساهمة" value="12.5%" color="border-[#DD6A29]/20 bg-orange-50/50 text-[#DD6A29]" sub="من إجمالي القسم" />
                      <KPIBox icon={XCircle} label="عدد مرات عدم التوفر" value="14 مرة" color="border-rose-200 bg-rose-50/50 text-rose-800" sub="تأثير على المبيعات" />
                      <KPIBox icon={MinusCircle} label="طلبات ملغاة" value="5 طلبات" color="border-rose-200 bg-rose-50/50 text-rose-800" sub="معدل منخفض جداً" />
                      <KPIBox icon={Megaphone} label="الارتباط بحملة تسويقية" value="قوي (85%)" color="border-purple-200 bg-purple-50/50 text-purple-800" sub="أداء الحملة التسويقية" />
                      <KPIBox icon={AlertTriangle} label="مرتجعات مسجلة" value="2 قطعة" color="border-slate-200 bg-slate-50 text-slate-600" sub="أقل من 0.1%" />
                    </div>
                  </div>

                  {/* Unit Distribution */}
                  <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                    <h4 className="font-black text-lg text-[#013F32] flex items-center gap-4 mb-8">
                      <PieChart size={20} className="text-[#DD6A29]" /> توزيع المبيعات حسب الوحدة
                    </h4>
                    <div className="space-y-8">
                      <UnitProgressDisplay label="الكيلو" percentage={65} color="bg-emerald-500" value="312 كجم" />
                      <UnitProgressDisplay label="العبوة" percentage={25} color="bg-[#DD6A29]" value="120 عبوة" />
                      <UnitProgressDisplay label="القطعة" percentage={10} color="bg-blue-500" value="50 قطعة" />
                    </div>
                  </div>
                </div>

                {/* Right Area: Offers & Peak Demand */}
                <div className="lg:col-span-4 space-y-10">
                  {/* Generic Offers Overview */}
                  <div className="bg-gradient-to-br from-[#013F32] to-[#012f25] p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#DD6A29] -translate-y-16 translate-x-16 rounded-full blur-3xl opacity-30"></div>

                    <h4 className="text-[10px] font-black text-[#DD6A29] uppercase tracking-[0.3em] mb-8 flex items-center gap-3 relative z-10">
                      <Tag size={16} fill="#DD6A29" /> عروض الصنف
                    </h4>

                    <div className="space-y-6 relative z-10">
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                        <span className="text-[10px] font-black text-white/40 uppercase block mb-1">إجمالي مبيعات العروض</span>
                        <p className="text-2xl font-black text-white">{formatCurrency(3450)}</p>
                        <p className="text-[9px] text-emerald-400 mt-1 font-bold">تمثل 36% من دخل الصنف</p>
                      </div>

                      <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                        <span className="text-[10px] font-black text-white/40 uppercase block mb-1">عدد مرات الطلب في العروض</span>
                        <div className="flex items-center justify-between">
                          <p className="text-2xl font-black text-[#DD6A29]">102 <span className="text-xs opacity-50">مرة</span></p>
                        </div>
                      </div>

                      <div className="pt-2 flex items-center justify-between text-[10px] font-bold text-white/40 border-t border-white/10">
                        <span>آخر تفعيل لعرض</span>
                        <span className="text-white font-black">منذ 3 أيام</span>
                      </div>
                    </div>
                  </div>

                  {/* Peak Demand Visualizer */}
                  <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                    <h4 className="text-[11px] font-black text-[#013F32] uppercase tracking-[0.2em] mb-8 flex items-center gap-3">
                      <Clock size={16} className="text-[#DD6A29]" /> ذروة الطلب اليومي
                    </h4>
                    <div className="space-y-5">
                      <PeakBar label="09:00 صباحاً - 01:00 ظهراً" percentage={35} color="bg-emerald-500" />
                      <PeakBar label="01:00 ظهراً - 06:00 عصراً" percentage={82} color="bg-[#DD6A29]" />
                      <PeakBar label="06:00 عصراً - 10:00 مساءً" percentage={54} color="bg-blue-500" />
                      <PeakBar label="10:00 مساءً - 03:00 فجراً" percentage={18} color="bg-slate-300" />
                    </div>

                    <div className="mt-8 pt-6 border-t border-slate-50 flex flex-col items-center gap-2">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">أفضل ساعتين للمنتج</span>
                      <div className="bg-[#013F32] text-white px-6 py-2 rounded-2xl font-black text-sm shadow-lg">
                        02:00 م - 04:00 م
                      </div>
                    </div>
                  </div>

                  {/* Loyalty Overview */}
                  <div className="bg-white p-6 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                    <h4 className="font-black text-[#013F32] mb-6 flex items-center gap-3 text-xs">
                      <Users size={16} className="text-[#DD6A29]" /> كبار العملاء طلباً
                    </h4>
                    <div className="space-y-2">
                      {MOCK_CUSTOMERS_DB.slice(0, 3).map((cust, i) => (
                        <div key={i} className="flex items-center justify-between p-3 bg-slate-50/50 rounded-2xl border border-transparent hover:border-[#DD6A29]/20 hover:bg-white transition-all group">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-[#013F32] text-white flex items-center justify-center font-black text-[10px]">
                              {cust.name.substring(0, 1)}
                            </div>
                            <span className="text-xs font-black text-[#013F32]">{cust.name}</span>
                          </div>
                          <span className="text-[9px] font-black text-emerald-600">{formatCurrency(240 - i * 30)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* Footer - Reduced Height */}
            <div className="p-6 bg-white border-t border-slate-200 flex flex-col md:flex-row justify-between items-center gap-6 shrink-0 relative z-30">
              <div className="flex items-center gap-4 text-slate-400">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#013F32]/5 flex items-center justify-center text-[#013F32]">
                    <Info size={14} />
                  </div>
                  <span className="text-[9px] font-black uppercase tracking-widest text-[#013F32]/60">تحليلات دقيقة بناءً على مبيعات تاريخية</span>
                </div>
              </div>
              <div className="flex gap-4 w-full md:w-auto">
                <button onClick={() => window.print()} className="flex-1 md:flex-none flex items-center justify-center gap-3 bg-white text-[#013F32] border-2 border-slate-200 px-6 py-3 rounded-[1.2rem] font-black text-xs hover:bg-slate-50 transition-all shadow-md">
                  <Printer size={16} /> طباعة
                </button>
                <button onClick={handleExportExcel} className="flex-1 md:flex-none flex items-center justify-center gap-3 bg-white text-[#013F32] border-2 border-slate-200 px-6 py-3 rounded-[1.2rem] font-black text-xs hover:bg-slate-50 transition-all shadow-md">
                  <FileDown size={16} /> تصدير Excel
                </button>
                <button onClick={handleExportPDF} className="flex-1 md:flex-none flex items-center justify-center gap-3 bg-[#013F32] text-white px-8 py-3 rounded-[1.2rem] font-black text-xs hover:bg-black transition-all shadow-xl">
                  <FileText size={16} /> تصدير PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Styles for custom scrollbar in report */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #013F3220; border-radius: 20px; border: 2px solid transparent; background-clip: content-box; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #DD6A2940; border-radius: 20px; border: 2px solid transparent; background-clip: content-box; }
      `}</style>
    </div>
  );
};

// Internal Helper Components
const MetricCard = ({ icon: Icon, label, value, color, trend }: any) => (
  <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 flex flex-col justify-between hover:border-[#DD6A29]/30 transition-all group relative overflow-hidden h-full">
    <div className="absolute top-0 right-0 w-1.5 h-full bg-slate-50 group-hover:bg-[#DD6A29]/20 transition-colors"></div>

    <div className="flex items-center justify-between mb-6">
      <div className={`p-2 rounded-[0.8rem] ${color} group-hover:scale-110 transition-transform shadow-sm flex items-center justify-center`}>
        <Icon size={16} />
      </div>
      <div className="flex flex-col items-end">
        <span className="text-[9px] font-black text-emerald-500 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded-full flex items-center gap-1">
          <ArrowUp size={8} /> {trend}
        </span>
      </div>
    </div>

    <div className="space-y-1">
      <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.1em] block">{label}</span>
      <span className="text-xl font-black text-[#013F32] tracking-tighter">{value}</span>
    </div>
  </div>
);

const KPIBox = ({ icon: Icon, label, value, color, sub }: any) => (
  <div className={`p-5 rounded-[2rem] border-2 ${color} flex flex-col justify-between h-full shadow-sm hover:shadow-md transition-shadow group`}>
    <div className="flex items-center justify-between mb-4">
      <div className="p-2 bg-white/40 rounded-xl group-hover:scale-110 transition-transform text-current flex items-center justify-center">
        <Icon size={16} />
      </div>
      <span className="text-[9px] font-black opacity-50 uppercase tracking-widest">{sub}</span>
    </div>
    <div className="space-y-1">
      <p className="text-[10px] font-bold opacity-70 uppercase mb-1">{label}</p>
      <p className="text-lg font-black tracking-tight leading-none">{value}</p>
    </div>
  </div>
);

const UnitProgressDisplay = ({ label, percentage, color, value }: any) => (
  <div className="space-y-3">
    <div className="flex justify-between items-end px-1">
      <div className="flex flex-col">
        <span className="text-sm font-black text-[#013F32] mb-0.5">{label}</span>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{value}</span>
      </div>
      <div className="flex items-baseline gap-1 bg-[#013F32]/5 px-3 py-1 rounded-full">
        <span className="text-xl font-black text-[#013F32] tracking-tighter leading-none">{percentage}</span>
        <span className="text-xs font-black text-[#DD6A29]">%</span>
      </div>
    </div>
    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden shadow-inner border border-slate-200/50">
      <div className={`h-full ${color} rounded-full transition-all duration-1000 shadow-sm relative`} style={{ width: `${percentage}%` }}>
        <div className="absolute inset-0 bg-white/10 animate-pulse"></div>
      </div>
    </div>
  </div>
);

const PeakBar = ({ label, percentage, color }: any) => (
  <div className="space-y-1.5">
    <div className="flex justify-between items-center text-[9px] font-black px-1">
      <span className="text-slate-500 uppercase">{label}</span>
      <span className="text-[#013F32]">{percentage}%</span>
    </div>
    <div className="w-full bg-slate-50 h-1.5 rounded-full overflow-hidden shadow-inner">
      <div className={`h-full ${color} rounded-full opacity-70 transition-all duration-1000`} style={{ width: `${percentage}%` }}></div>
    </div>
  </div>
);

export default ProductsDashboard;
