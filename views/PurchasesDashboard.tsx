
import React, { useState, useEffect, useMemo } from 'react';
import {
   ShoppingBag, Plus, Search, Truck, Filter,
   CheckCircle2, Clock, AlertTriangle, FileText,
   TrendingUp, Activity, User, Building2, Package, Tag, Layers,
   X, ChevronDown, Download, Calendar, DollarSign, History, Trash2, Edit3, Save, RefreshCw
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import { Product, Supplier, PurchaseInvoice } from '../types';

const PurchasesDashboard: React.FC = () => {
   const [invoices, setInvoices] = useState<PurchaseInvoice[]>([]);
   const [suppliers, setSuppliers] = useState<Supplier[]>([]);
   const [products, setProducts] = useState<Product[]>([]);
   const [loading, setLoading] = useState(true);
   const [showInvoiceModal, setShowInvoiceModal] = useState(false);
   const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
   const [selectedAlert, setSelectedAlert] = useState<Product | null>(null);
   const [searchTerm, setSearchTerm] = useState('');

   // New Invoice State
   const [newInvoice, setNewInvoice] = useState({
      supplierId: '',
      items: [] as any[],
      paidAmount: '',
      paymentMethod: 'Cash'
   });

   useEffect(() => {
      fetchInitialData();
   }, []);

   const fetchInitialData = async () => {
      setLoading(true);
      try {
         // Fetch Products (needed for warehouse / alerts)
         const { data: productsData } = await supabase.from('products').select('*');
         if (productsData) setProducts(productsData.map((p: any) => ({
            ...p,
            unitPrices: p.unit_prices,
            stockQuantity: p.stock_quantity,
            minStockAlert: p.min_stock_alert,
            costPrice: p.cost_price
         })));

         // Fetch Suppliers
         const { data: suppliersData } = await supabase.from('suppliers').select('*');
         if (suppliersData) {
            setSuppliers(suppliersData);
         } else {
            // Fallback mock data if table doesn't exist yet
            setSuppliers([
               { id: 'sup1', name: 'شركة الهدى للألبان', phone: '01012345678', companyName: 'الهدى', balance: 4500, category: 'ألبان' },
               { id: 'sup2', name: 'مزارع الوادي', phone: '01222334455', companyName: 'الوادي', balance: 0, category: 'خضروات' },
               { id: 'sup3', name: 'تجار الجملة - المنصورة', phone: '01155667788', companyName: 'الجملة', balance: 12400, category: 'مواد غذائية' }
            ]);
         }

         // Fetch Invoices
         const { data: invoicesData } = await supabase.from('purchase_invoices').select('*').order('date', { ascending: false });
         if (invoicesData) setInvoices(invoicesData);

      } catch (err) {
         console.error('Error fetching data:', err);
      } finally {
         setLoading(false);
      }
   };

   const inventoryAlerts = useMemo(() => {
      return products.filter(p => (p.stockQuantity || 0) <= (p.minStockAlert || 5)).sort((a, b) => ((a.stockQuantity || 0) - (a.minStockAlert || 5)) - ((b.stockQuantity || 0) - (b.minStockAlert || 5)));
   }, [products]);

   const filteredInvoices = useMemo(() => {
      return invoices.filter(inv =>
         inv.invoiceNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
         inv.supplierName?.toLowerCase().includes(searchTerm.toLowerCase())
      );
   }, [invoices, searchTerm]);

   const handleSaveInvoice = async () => {
      if (!newInvoice.supplierId || newInvoice.items.length === 0) {
         alert('الرجاء اختيار مورد وإضافة أصناف');
         return;
      }

      const supplier = suppliers.find(s => s.id === newInvoice.supplierId);
      const totalAmount = newInvoice.items.reduce((sum, item) => sum + (item.quantity * item.costPrice), 0);

      try {
         const invoiceData = {
            invoice_number: `PUR-${Date.now()}`,
            supplier_id: newInvoice.supplierId,
            supplier_name: supplier?.name,
            date: new Date().toISOString(),
            total_amount: totalAmount,
            paid_amount: parseFloat(newInvoice.paidAmount) || 0,
            payment_method: newInvoice.paymentMethod,
            items: newInvoice.items
         };

         const { data, error } = await supabase.from('purchase_invoices').insert([invoiceData]).select();
         if (error) throw error;

         // Update Stock
         for (const item of newInvoice.items) {
            const product = products.find(p => p.id === item.productId);
            if (product) {
               const { error: stockError } = await supabase
                  .from('products')
                  .update({ stock_quantity: (product.stockQuantity || 0) + item.quantity, cost_price: item.costPrice })
                  .eq('id', product.id);
               if (stockError) console.error('Error updating stock:', stockError);
            }
         }

         // Update Supplier Balance (if not fully paid)
         if (totalAmount > (parseFloat(newInvoice.paidAmount) || 0)) {
            const debt = totalAmount - (parseFloat(newInvoice.paidAmount) || 0);
            await supabase.from('suppliers').update({ balance: (supplier?.balance || 0) + debt }).eq('id', newInvoice.supplierId);
         }

         fetchInitialData();
         setShowInvoiceModal(false);
         setNewInvoice({ supplierId: '', items: [], paidAmount: '', paymentMethod: 'Cash' });
         alert('تم حفظ فاتورة الشراء بنجاح وتحديث المخزن');
      } catch (err) {
         console.error('Error saving invoice:', err);
         alert('حدث خطأ أثناء الحفظ. تأكد من وجود جداول الموردين والمشتريات في قاعدة البيانات.');
      }
   };

   return (
      <div className="space-y-8 animate-in fade-in duration-500 pb-20">
         <div className="flex flex-col md:flex-row justify-between items-end gap-6" dir="rtl">
            <div className="space-y-1">
               <h1 className="text-3xl font-black text-[#013F32]">المشتريات والمخزن</h1>
               <p className="text-slate-400 font-bold text-sm">إدارة فواتير الموردين وتحديث كميات المخزون.</p>
            </div>
            <button
               onClick={() => setShowInvoiceModal(true)}
               className="bg-[#DD6A29] text-white px-8 py-4 rounded-[1.5rem] font-black shadow-xl hover:scale-105 transition-all flex items-center gap-3 active:scale-95"
            >
               <Plus size={20} /> فاتورة شراء جديدة
            </button>
         </div>

         <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" dir="rtl">
            <div className="lg:col-span-8 space-y-6">
               <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-gray-100">
                  <div className="relative group">
                     <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#DD6A29] transition-colors" size={20} />
                     <input
                        className="w-full pr-12 py-4 bg-[#FFF3EA]/40 border-none rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-[#DD6A29]/10 transition-all text-right"
                        placeholder="بحث برقم فاتورة الشراء أو اسم المورد..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                     />
                  </div>
               </div>

               <div className="bg-white rounded-[3rem] shadow-xl border border-gray-100 overflow-hidden min-h-[500px] flex flex-col">
                  <div className="p-8 border-b border-slate-50 flex items-center justify-between">
                     <h3 className="text-xl font-black text-[#013F32] flex items-center gap-3"><History className="text-[#DD6A29]" /> سجل فواتير المشتريات</h3>
                     <button onClick={fetchInitialData} className="p-3 bg-slate-50 rounded-2xl text-slate-400 hover:text-[#013F32] transition-all"><RefreshCw size={18} /></button>
                  </div>

                  <div className="flex-1 overflow-auto">
                     <table className="w-full text-right border-collapse">
                        <thead className="bg-[#FCFAF8] text-[10px] font-black text-slate-400 uppercase tracking-widest sticky top-0 z-10">
                           <tr>
                              <th className="p-6">رقم الفاتورة</th>
                              <th className="p-6">المورد</th>
                              <th className="p-6">التاريخ</th>
                              <th className="p-6 text-center">القيمة</th>
                              <th className="p-6 text-center">الحالة</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                           {loading ? (
                              <tr><td colSpan={5} className="p-20 text-center"><Clock className="animate-spin mx-auto text-[#DD6A29]" size={32} /></td></tr>
                           ) : filteredInvoices.length === 0 ? (
                              <tr><td colSpan={5} className="p-20 text-center text-slate-300 font-bold italic">لا توجد سجلات مطابقة للبحث أو قيد التحميل</td></tr>
                           ) : (
                              filteredInvoices.map(inv => (
                                 <tr key={inv.id} className="hover:bg-[#FFF3EA]/10 transition-colors cursor-pointer group">
                                    <td className="p-6 font-black text-[#013F32]">{inv.invoiceNumber}</td>
                                    <td className="p-6 font-bold text-slate-600">{inv.supplierName}</td>
                                    <td className="p-6 text-xs font-bold text-slate-400">{new Date(inv.date).toLocaleDateString('ar-EG')}</td>
                                    <td className="p-6 text-center font-black text-[#013F32]">{inv.totalAmount?.toLocaleString()} <span className="text-[10px] opacity-40">ج.م</span></td>
                                    <td className="p-6 text-center">
                                       <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black ${inv.totalAmount === (inv.paidAmount || 0) ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-500 border border-rose-100'}`}>
                                          {inv.totalAmount === (inv.paidAmount || 0) ? 'مدفوعة' : 'آجل'}
                                       </span>
                                    </td>
                                 </tr>
                              ))
                           )}
                        </tbody>
                     </table>
                  </div>
               </div>
            </div>

            <div className="lg:col-span-4 space-y-8">
               <div className="bg-[#013F32] p-8 rounded-[3rem] text-white relative overflow-hidden shadow-2xl">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[#DD6A29] -translate-y-16 translate-x-16 rounded-full blur-3xl opacity-30"></div>
                  <h4 className="text-[10px] font-black text-[#DD6A29] uppercase tracking-[0.3em] mb-6 flex items-center gap-3 relative z-10"><Building2 size={16} /> الموردين النشطين</h4>
                  <div className="space-y-3 relative z-10 text-right">
                     {suppliers.slice(0, 5).map(sup => (
                        <div key={sup.id} onClick={() => setSelectedSupplier(sup)} className="flex justify-between items-center p-4 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/10 transition-all cursor-pointer group">
                           <div className="flex flex-col items-start">
                              <span className="text-xs font-black">{sup.name}</span>
                              <span className="text-[9px] text-[#DD6A29]">{sup.category || 'عام'}</span>
                           </div>
                           <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black text-white/40">{sup.balance?.toLocaleString()} ج.م</span>
                              <ChevronRight size={14} className="text-[#DD6A29] transition-transform group-hover:translate-x-1" />
                           </div>
                        </div>
                     ))}
                     {suppliers.length === 0 && <p className="text-xs text-white/30 italic text-center py-4">لا يوجد موردين مسجلين</p>}
                  </div>
               </div>

               <div className="bg-white p-8 rounded-[3rem] border border-gray-100 shadow-sm space-y-6">
                  <h4 className="text-sm font-black text-[#013F32] flex items-center gap-3 uppercase tracking-widest border-b border-slate-50 pb-4"><Package size={20} className="text-[#DD6A29]" /> تنبيهات المخزون</h4>
                  <div className="space-y-3 max-h-[300px] overflow-auto pr-2 custom-scrollbar text-right">
                     {inventoryAlerts.map(prod => (
                        <div key={prod.id} onClick={() => setSelectedAlert(prod)} className={`p-4 rounded-2xl flex justify-between items-center border transition-all cursor-pointer group ${(prod.stockQuantity || 0) === 0 ? 'bg-rose-50 border-rose-100' : 'bg-amber-50 border-amber-100'}`}>
                           <div className="flex items-center gap-3">
                              <div className={`w-2 h-2 rounded-full ${(prod.stockQuantity || 0) === 0 ? 'bg-rose-500 animate-pulse' : 'bg-amber-500'}`}></div>
                              <span className={`text-xs font-black ${(prod.stockQuantity || 0) === 0 ? 'text-rose-800' : 'text-amber-800'}`}>{prod.name}</span>
                           </div>
                           <div className="text-left">
                              <span className={`text-[10px] font-black block ${(prod.stockQuantity || 0) === 0 ? 'text-rose-600' : 'text-amber-600'}`}>
                                 {(prod.stockQuantity || 0) === 0 ? 'نفذ بالكامل' : `منخفض (${prod.stockQuantity})`}
                              </span>
                              <span className="text-[8px] text-slate-400 font-bold">حد الأمان: {prod.minStockAlert || 5}</span>
                           </div>
                        </div>
                     ))}
                     {inventoryAlerts.length === 0 && (
                        <div className="p-8 text-center bg-emerald-50 rounded-2xl border border-emerald-100">
                           <CheckCircle2 className="mx-auto text-emerald-500 mb-2" />
                           <p className="text-[10px] font-black text-emerald-800">المخزون بوضع آمن</p>
                        </div>
                     )}
                  </div>
               </div>
            </div>
         </div>

         {/* New Invoice Modal */}
         {showInvoiceModal && (
            <div className="fixed inset-0 z-[100] bg-[#013F32]/95 backdrop-blur-xl flex items-center justify-center p-4 md:p-10 animate-in fade-in duration-300" dir="rtl">
               <div className="bg-white w-full max-w-5xl h-full md:h-auto max-h-[90vh] rounded-[4rem] shadow-2xl overflow-hidden flex flex-col">
                  <div className="p-8 bg-[#FCFAF8] border-b border-slate-100 flex justify-between items-center">
                     <div className="flex items-center gap-4">
                        <div className="p-4 bg-[#DD6A29] text-white rounded-3xl shadow-lg"><ShoppingBag size={24} /></div>
                        <div>
                           <h2 className="text-3xl font-black text-[#013F32]">فاتورة شراء جديدة</h2>
                           <p className="text-slate-400 font-bold text-sm">إدخال بضائع للمستودع وتحديث أرصدة الموردين</p>
                        </div>
                     </div>
                     <button onClick={() => setShowInvoiceModal(false)} className="p-4 bg-slate-100 text-slate-400 rounded-2xl hover:bg-rose-500 hover:text-white transition-all"><X size={24} /></button>
                  </div>

                  <div className="flex-1 overflow-auto p-10 grid grid-cols-1 lg:grid-cols-2 gap-10 text-right">
                     <div className="space-y-8">
                        <div className="space-y-4">
                           <h4 className="text-sm font-black text-[#013F32] flex items-center gap-2 uppercase tracking-widest"><Building2 size={18} className="text-[#DD6A29]" /> بيانات المورد</h4>
                           <select
                              className="w-full bg-slate-50 border-2 border-transparent focus:border-[#DD6A29] rounded-2xl px-6 py-4 font-black text-sm outline-none transition-all appearance-none cursor-pointer"
                              value={newInvoice.supplierId}
                              onChange={(e) => setNewInvoice({ ...newInvoice, supplierId: e.target.value })}
                           >
                              <option value="">اختر المورد...</option>
                              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name} (رصيد: {s.balance} ج.م)</option>)}
                           </select>
                        </div>

                        <div className="space-y-4">
                           <h4 className="text-sm font-black text-[#013F32] flex items-center gap-2 uppercase tracking-widest"><Package size={18} className="text-[#DD6A29]" /> إضافة أصناف</h4>
                           <div className="space-y-3">
                              <div className="flex gap-2">
                                 <select className="flex-1 bg-slate-50 border-none rounded-2xl px-4 py-3 font-bold text-xs outline-none" id="product_select">
                                    <option value="">اختر الصنف...</option>
                                    {products.map(p => <option key={p.id} value={p.id}>{p.name} (متاح: {p.stockQuantity})</option>)}
                                 </select>
                                 <input type="number" placeholder="الكمية" className="w-24 bg-slate-50 border-none rounded-2xl px-4 py-3 font-bold text-xs outline-none" id="qty_input" />
                                 <input type="number" placeholder="التكلفة" className="w-24 bg-slate-50 border-none rounded-2xl px-4 py-3 font-bold text-xs outline-none" id="cost_input" />
                                 <button
                                    onClick={() => {
                                       const pid = (document.getElementById('product_select') as HTMLSelectElement).value;
                                       const qty = parseFloat((document.getElementById('qty_input') as HTMLInputElement).value);
                                       const cost = parseFloat((document.getElementById('cost_input') as HTMLInputElement).value);
                                       if (pid && qty > 0 && cost > 0) {
                                          const p = products.find(prod => prod.id === pid);
                                          setNewInvoice({
                                             ...newInvoice,
                                             items: [...newInvoice.items, { productId: pid, productName: p?.name, quantity: qty, costPrice: cost }]
                                          });
                                          (document.getElementById('product_select') as HTMLSelectElement).value = '';
                                          (document.getElementById('qty_input') as HTMLInputElement).value = '';
                                          (document.getElementById('cost_input') as HTMLInputElement).value = '';
                                       }
                                    }}
                                    className="bg-[#013F32] text-white p-3 rounded-2xl hover:bg-[#DD6A29] transition-all"
                                 >
                                    <Plus size={20} />
                                 </button>
                              </div>
                           </div>

                           <div className="bg-slate-50 rounded-[2.5rem] p-6 space-y-4 min-h-[150px]">
                              {newInvoice.items.length === 0 ? (
                                 <p className="text-center text-slate-300 font-bold italic py-10">لم يتم إضافة أصناف للفاتورة بعد</p>
                              ) : (
                                 newInvoice.items.map((item, idx) => (
                                    <div key={idx} className="flex justify-between items-center bg-white p-3 rounded-2xl shadow-sm border border-slate-100">
                                       <div className="flex flex-col items-start text-right">
                                          <span className="text-xs font-black text-[#013F32]">{item.productName}</span>
                                          <span className="text-[10px] text-slate-400 font-bold">{item.quantity} وحدة × {item.costPrice} ج.م</span>
                                       </div>
                                       <div className="flex items-center gap-3">
                                          <span className="font-black text-[#DD6A29] text-sm">{(item.quantity * item.costPrice).toLocaleString()} ج.م</span>
                                          <button
                                             onClick={() => setNewInvoice({ ...newInvoice, items: newInvoice.items.filter((_, i) => i !== idx) })}
                                             className="text-rose-300 hover:text-rose-500 transition-colors"
                                          >
                                             <Trash2 size={16} />
                                          </button>
                                       </div>
                                    </div>
                                 ))
                              )}
                           </div>
                        </div>
                     </div>

                     <div className="space-y-8 bg-[#FCFAF8] p-10 rounded-[3rem]">
                        <div className="flex flex-col items-center justify-center p-8 bg-[#013F32] text-white rounded-[2.5rem] shadow-2xl relative overflow-hidden">
                           <div className="absolute top-0 right-0 w-24 h-24 bg-[#DD6A29]/20 rounded-full blur-3xl"></div>
                           <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-2">إجمالي قيمة الفاتورة</p>
                           <h3 className="text-6xl font-black tracking-tighter">
                              {newInvoice.items.reduce((sum, item) => sum + (item.quantity * item.costPrice), 0).toLocaleString()}
                              <span className="text-lg opacity-40 mr-2">ج.م</span>
                           </h3>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                           <div className="space-y-2">
                              <label className="text-[10px] font-black text-slate-400 uppercase pr-2">المبلغ المدفوع</label>
                              <input
                                 type="number"
                                 className="w-full bg-white border-2 border-slate-100 focus:border-[#DD6A29] rounded-2xl px-6 py-4 font-black text-xl outline-none transition-all text-center"
                                 placeholder="0.00"
                                 value={newInvoice.paidAmount}
                                 onChange={(e) => setNewInvoice({ ...newInvoice, paidAmount: e.target.value })}
                              />
                           </div>
                           <div className="space-y-2">
                              <label className="text-[10px] font-black text-slate-400 uppercase pr-2">طريقة الدفع</label>
                              <select
                                 className="w-full bg-white border-2 border-slate-100 rounded-2xl px-6 py-4 font-black text-sm outline-none cursor-pointer"
                                 value={newInvoice.paymentMethod}
                                 onChange={(e) => setNewInvoice({ ...newInvoice, paymentMethod: e.target.value })}
                              >
                                 <option>Cash</option>
                                 <option>Vodafone Cash</option>
                                 <option>InstaPay</option>
                                 <option>Visa</option>
                                 <option>آجل (مديونية)</option>
                              </select>
                           </div>
                        </div>

                        <button
                           onClick={handleSaveInvoice}
                           className="w-full bg-[#DD6A29] text-white py-6 rounded-3xl font-black text-xl shadow-xl shadow-orange-100 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3"
                        >
                           <Save size={24} /> تأكيد وحفظ الفاتورة
                        </button>
                     </div>
                  </div>
               </div>
            </div>
         )}

         {/* Supplier Detail Modal */}
         {selectedSupplier && (
            <div className="fixed inset-0 z-[110] bg-[#013F32]/95 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in zoom-in duration-300" onClick={() => setSelectedSupplier(null)} dir="rtl">
               <div className="bg-white w-full max-w-xl rounded-[3rem] p-10 space-y-8" onClick={e => e.stopPropagation()}>
                  <div className="flex items-center gap-6">
                     <div className="w-20 h-20 bg-slate-50 rounded-[2rem] flex items-center justify-center text-[#013F32] font-black text-2xl shadow-inner">{selectedSupplier.name[0]}</div>
                     <div className="flex-1 text-right">
                        <input
                           className="text-3xl font-black text-[#013F32] bg-transparent border-none outline-none w-full"
                           value={selectedSupplier.name}
                           onChange={(e) => {
                              const newName = e.target.value;
                              setSuppliers(prev => prev.map(s => s.id === selectedSupplier.id ? { ...s, name: newName } : s));
                              setSelectedSupplier({ ...selectedSupplier, name: newName });
                           }}
                        />
                        <input
                           className="text-[#DD6A29] font-bold bg-transparent border-none outline-none w-full"
                           value={selectedSupplier.category || ''}
                           placeholder="تصنيف المورد..."
                           onChange={(e) => {
                              const newCat = e.target.value;
                              setSuppliers(prev => prev.map(s => s.id === selectedSupplier.id ? { ...s, category: newCat } : s));
                              setSelectedSupplier({ ...selectedSupplier, category: newCat });
                           }}
                        />
                     </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                     <div className="p-6 bg-slate-50 rounded-3xl text-right">
                        <p className="text-[10px] font-black text-slate-400 uppercase mb-1">المديونية الحالية</p>
                        <h4 className="text-2xl font-black text-rose-500">{selectedSupplier.balance?.toLocaleString()} ج.م</h4>
                     </div>
                     <div className="p-6 bg-[#013F32]/5 rounded-3xl text-right">
                        <p className="text-[10px] font-black text-slate-400 uppercase mb-1">رقم الهاتف</p>
                        <input
                           className="text-2xl font-black text-[#013F32] bg-transparent border-none outline-none w-full"
                           dir="ltr"
                           value={selectedSupplier.phone || ''}
                           onChange={(e) => {
                              const newPhone = e.target.value;
                              setSuppliers(prev => prev.map(s => s.id === selectedSupplier.id ? { ...s, phone: newPhone } : s));
                              setSelectedSupplier({ ...selectedSupplier, phone: newPhone });
                           }}
                        />
                     </div>
                  </div>
                  <button
                     onClick={async () => {
                        await supabase.from('suppliers').upsert(selectedSupplier);
                        alert('تم حفظ التغييرات');
                        setSelectedSupplier(null);
                     }}
                     className="w-full py-4 bg-[#013F32] text-white rounded-2xl font-black text-sm shadow-xl hover:bg-black transition-all flex items-center justify-center gap-2"
                  >
                     <Save size={18} /> حفظ التغييرات
                  </button>
                  <button onClick={() => setSelectedSupplier(null)} className="w-full py-4 bg-slate-100 text-slate-600 rounded-2xl font-black text-sm hover:bg-slate-200 transition-all">إغلاق</button>
               </div>
            </div>
         )}

         {/* Inventory Alert Modal/Detail */}
         {selectedAlert && (
            <div className="fixed inset-0 z-[110] bg-[#013F32]/95 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in zoom-in duration-300" onClick={() => setSelectedAlert(null)} dir="rtl">
               <div className="bg-white w-full max-w-xl rounded-[3rem] p-10 space-y-8" onClick={e => e.stopPropagation()}>
                  <div className="flex items-center gap-6">
                     <div className="p-5 bg-rose-50 text-rose-500 rounded-[2rem] shadow-sm"><Package size={40} /></div>
                     <div className="text-right">
                        <h3 className="text-3xl font-black text-[#013F32]">{selectedAlert.name}</h3>
                        <p className="text-rose-500 font-bold">{(selectedAlert.stockQuantity || 0) === 0 ? 'رصيد منتهي' : 'رصيد منخفض جداً'}</p>
                     </div>
                  </div>
                  <div className="space-y-4 text-right">
                     <div className="flex justify-between items-center p-6 bg-slate-50 rounded-3xl border border-slate-100">
                        <span className="text-sm font-black text-slate-400">الرصيد المتاح</span>
                        <span className="text-2xl font-black text-[#013F32]">{selectedAlert.stockQuantity || 0} <span className="text-xs">كيلو/قطعة</span></span>
                     </div>
                     <div className="flex flex-col gap-2 p-6 bg-slate-50 rounded-3xl border border-slate-100">
                        <span className="text-sm font-black text-slate-400">حد الطلب (الحد الأدنى)</span>
                        <div className="flex items-center gap-4">
                           <input
                              type="number"
                              className="text-2xl font-black text-[#DD6A29] bg-white px-4 py-2 rounded-xl w-32 outline-none focus:ring-2 focus:ring-[#DD6A29]/20 text-center"
                              value={selectedAlert.minStockAlert || 5}
                              onChange={(e) => {
                                 const newVal = parseFloat(e.target.value);
                                 setSelectedAlert({ ...selectedAlert, minStockAlert: newVal });
                              }}
                           />
                           <button
                              onClick={async () => {
                                 await supabase.from('products').update({ min_stock_alert: selectedAlert.minStockAlert }).eq('id', selectedAlert.id);
                                 fetchInitialData();
                                 alert('تم تحديث حد الأمان');
                              }}
                              className="bg-[#013F32] text-white p-3 rounded-xl hover:bg-black transition-all"
                           >
                              <Save size={18} />
                           </button>
                        </div>
                     </div>
                  </div>
                  <div className="flex gap-4">
                     <button
                        onClick={() => {
                           setSelectedAlert(null);
                           setShowInvoiceModal(true);
                        }}
                        className="flex-1 py-5 bg-[#DD6A29] text-white rounded-2xl font-black text-sm shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3"
                     >
                        <Plus size={20} /> طلب توريد
                     </button>
                     <button onClick={() => setSelectedAlert(null)} className="px-8 py-5 bg-slate-100 text-slate-600 rounded-2xl font-black text-sm hover:bg-slate-200 transition-all">إغلاق</button>
                  </div>
               </div>
            </div>
         )}
      </div>
   );
};

const ChevronRight = ({ size, className }: any) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="m9 18 6-6-6-6" /></svg>;

export default PurchasesDashboard;
