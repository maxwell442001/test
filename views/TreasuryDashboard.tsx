
import React, { useState, useEffect, useMemo } from 'react';
import {
   Banknote, ArrowDownCircle, ArrowUpCircle, History, Filter,
   Plus, Search, Wallet, TrendingUp, TrendingDown, Clock,
   CheckCircle2, AlertCircle, FileText, Receipt, PieChart, Trash2,
   X, ChevronDown, Download, Calendar, ArrowLeftRight, User, Printer
} from 'lucide-react';
import { supabase } from '../supabaseClient';

interface FinancialTransaction {
   id: string;
   type: 'Income' | 'Expense';
   category: string;
   amount: number;
   description: string;
   recorded_by: string;
   created_at: string;
   reference_no?: string;
   receiver_name?: string;
}

const TreasuryDashboard: React.FC = () => {
   const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
   const [loading, setLoading] = useState(true);
   const [showDetailed, setShowDetailed] = useState(false);
   const [activeTab, setActiveTab] = useState<'Income' | 'Expense'>('Income');
   const [searchTerm, setSearchTerm] = useState('');

   // Form State
   const [amount, setAmount] = useState('');
   const [category, setCategory] = useState('مبيعات');
   const [description, setDescription] = useState('');
   const [refNo, setRefNo] = useState('');
   const [receiver, setReceiver] = useState('');
   const [isSubmitting, setIsSubmitting] = useState(false);

   useEffect(() => {
      fetchTransactions();
   }, []);

   const fetchTransactions = async () => {
      try {
         const { data, error } = await supabase
            .from('financial_transactions')
            .select('*')
            .order('created_at', { ascending: false });

         if (error) throw error;
         setTransactions(data || []);
      } catch (err) {
         console.error('Error fetching transactions:', err);
      } finally {
         setLoading(false);
      }
   };

   const handleConfirmTransaction = async () => {
      if (!amount || parseFloat(amount) <= 0) {
         alert('الرجاء إدخال مبلغ صحيح');
         return;
      }

      setIsSubmitting(true);
      try {
         const newTransaction = {
            type: activeTab,
            category,
            amount: parseFloat(amount),
            description,
            recorded_by: 'سارة خالد', // This would come from auth context
            reference_no: refNo,
            receiver_name: receiver
         };

         const { data, error } = await supabase
            .from('financial_transactions')
            .insert([newTransaction])
            .select();

         if (error) throw error;

         setTransactions([data[0], ...transactions]);

         // Reset form
         setAmount('');
         setDescription('');
         setRefNo('');
         setReceiver('');

         alert(activeTab === 'Income' ? 'تم توريد النقد بنجاح' : 'تم صرف النقد بنجاح');
      } catch (err) {
         console.error('Error saving transaction:', err);
         alert('حدث خطأ أثناء حفظ الحركة');
      } finally {
         setIsSubmitting(false);
      }
   };

   const totals = useMemo(() => {
      const today = new Date().toISOString().split('T')[0];
      const income = transactions.reduce((sum, t) => t.type === 'Income' ? sum + t.amount : sum, 0);
      const expense = transactions.reduce((sum, t) => t.type === 'Expense' ? sum + t.amount : sum, 0);

      const todayIncome = transactions
         .filter(t => t.type === 'Income' && t.created_at.startsWith(today))
         .reduce((sum, t) => sum + t.amount, 0);

      const todayExpense = transactions
         .filter(t => t.type === 'Expense' && t.created_at.startsWith(today))
         .reduce((sum, t) => sum + t.amount, 0);

      return { balance: income - expense, income, expense, todayIncome, todayExpense };
   }, [transactions]);

   const exportToExcel = () => {
      const headers = ["التاريخ", "البيان", "التصنيف", "المرجع", "الوارد", "المنصرف", "بواسطة"];
      const rows = transactions.map(t => [
         new Date(t.created_at).toLocaleDateString('ar-EG'),
         t.description || '',
         t.category || '',
         t.reference_no || '',
         t.type === 'Income' ? t.amount : 0,
         t.type === 'Expense' ? t.amount : 0,
         t.recorded_by || ''
      ]);

      const csvContent = "\uFEFF" + [headers, ...rows].map(e => e.join(",")).join("\n");
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `كشف_حساب_الخزينة_${new Date().toLocaleDateString()}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
   };

   const filteredTransactions = transactions.filter(t =>
      t.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.receiver_name?.toLowerCase().includes(searchTerm.toLowerCase())
   );

   return (
      <div className="space-y-8 animate-in fade-in duration-500 pb-20">
         <style>{`
            @media print {
               @page { size: A4; margin: 1cm; }
               body { background: white !important; }
               .no-print { display: none !important; }
               .print-container { 
                  position: static !important;
                  width: 100% !important;
                  height: auto !important;
                  overflow: visible !important;
                  box-shadow: none !important;
                  border: none !important;
                  padding: 0 !important;
                  margin: 0 !important;
                  background: white !important;
               }
               table { 
                  width: 100% !important; 
                  border: 1px solid #000 !important;
               }
               th { 
                  background-color: #013F32 !important; 
                  color: white !important;
                  -webkit-print-color-adjust: exact;
                  font-size: 10pt !important;
               }
               td { 
                  border-bottom: 1px solid #eee !important;
                  font-size: 9pt !important;
               }
               .fixed { position: static !important; background: transparent !important; }
               .backdrop-blur-xl { backdrop-filter: none !important; }
               .bg-[#013F32] { background-color: #013F32 !important; -webkit-print-color-adjust: exact; }
               .print-total { border: 2px solid #DD6A29 !important; padding: 15px !important; }
            }
         `}</style>
         {/* Top Header */}
         <div className="flex items-center justify-between no-print">
            <div className="space-y-1">
               <h1 className="text-3xl font-black text-[#013F32]">الخزينة والمصروفات</h1>
               <p className="text-gray-400 font-bold text-sm">متابعة السيولة النقدية، المقبوضات والمصروفات اليومية.</p>
            </div>
            <div className="flex gap-3">
               <button
                  onClick={() => setShowDetailed(true)}
                  className="flex items-center gap-2 bg-[#013F32] text-white px-6 py-3 rounded-2xl font-black shadow-lg hover:scale-105 transition-all"
               >
                  <History size={18} className="text-[#DD6A29]" /> كشف حساب تفصيلي
               </button>
            </div>
         </div>

         {/* Stats Row */}
         <div className="grid grid-cols-1 md:grid-cols-3 gap-6 no-print">
            <div className="bg-[#013F32] p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden group">
               <div className="absolute top-0 right-0 w-32 h-32 bg-[#DD6A29] -translate-y-16 translate-x-16 rounded-full blur-3xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
               <Wallet size={24} className="text-[#DD6A29] mb-4" />
               <p className="text-white/40 text-[10px] font-black uppercase tracking-widest mb-1">الرصيد الحالي في الخزينة</p>
               <h3 className="text-5xl font-black tracking-tighter">{totals.balance.toLocaleString()} <span className="text-lg text-[#DD6A29]">ج.م</span></h3>
            </div>
            <div className="bg-white p-8 rounded-[3rem] border border-gray-100 shadow-sm flex flex-col justify-between">
               <div className="flex items-center gap-3 text-emerald-600 mb-4"><ArrowUpCircle size={24} /><span className="font-black text-xs uppercase tracking-widest">إجمالي المقبوضات (اليوم)</span></div>
               <h4 className="text-4xl font-black text-[#013F32] tracking-tighter">+{totals.todayIncome.toLocaleString()} <span className="text-sm opacity-30 uppercase font-bold">ج.م</span></h4>
            </div>
            <div className="bg-white p-8 rounded-[3rem] border border-gray-100 shadow-sm flex flex-col justify-between">
               <div className="flex items-center gap-3 text-rose-500 mb-4"><ArrowDownCircle size={24} /><span className="font-black text-xs uppercase tracking-widest">إجمالي المصروفات (اليوم)</span></div>
               <h4 className="text-4xl font-black text-[#013F32] tracking-tighter">-{totals.todayExpense.toLocaleString()} <span className="text-sm opacity-30 uppercase font-bold">ج.م</span></h4>
            </div>
         </div>

         {/* Main Content */}
         <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 no-print">
            {/* Operations Card */}
            <div className="lg:col-span-5 bg-white p-10 rounded-[4rem] shadow-sm border border-gray-100 space-y-8 h-fit sticky top-6">
               <div className="flex items-center justify-between">
                  <h3 className="text-xl font-black text-[#013F32] flex items-center gap-3"><Receipt size={24} className="text-[#DD6A29]" /> تسجيل حركة نقدية</h3>
                  <div className="flex items-center gap-2 bg-[#FCFAF8] p-1.5 rounded-2xl border border-slate-100">
                     <button
                        onClick={() => setActiveTab('Income')}
                        className={`px-6 py-2 rounded-xl font-black text-[10px] transition-all ${activeTab === 'Income' ? 'bg-[#013F32] text-white shadow-md' : 'text-slate-400 hover:text-[#013F32]'}`}
                     >توريد (قبض)</button>
                     <button
                        onClick={() => setActiveTab('Expense')}
                        className={`px-6 py-2 rounded-xl font-black text-[10px] transition-all ${activeTab === 'Expense' ? 'bg-rose-500 text-white shadow-md' : 'text-slate-400 hover:text-rose-500'}`}
                     >صرف (دفع)</button>
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-400 uppercase px-2 block tracking-widest">المبلغ المستلم/المدفوع</label>
                        <div className="relative">
                           <input
                              type="number"
                              value={amount}
                              onChange={(e) => setAmount(e.target.value)}
                              className="w-full bg-[#FFF3EA]/40 border-2 border-transparent focus:border-[#DD6A29] rounded-2xl px-6 py-4 text-3xl font-black text-[#013F32] outline-none transition-all placeholder:text-slate-300"
                              placeholder="0.00"
                           />
                           <span className="absolute left-6 top-1/2 -translate-y-1/2 font-black text-slate-300">ج.م</span>
                        </div>
                     </div>
                     <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-400 uppercase px-2 block tracking-widest">التصنيف / البند</label>
                        <select
                           value={category}
                           onChange={(e) => setCategory(e.target.value)}
                           className="w-full h-[68px] bg-[#FFF3EA]/40 border-none rounded-2xl px-6 font-black text-sm outline-none appearance-none cursor-pointer"
                        >
                           {activeTab === 'Income' ? (
                              <>
                                 <option>مبيعات POS</option>
                                 <option>مبيعات دليفري</option>
                                 <option>إيرادات استثمار</option>
                                 <option>أخرى</option>
                              </>
                           ) : (
                              <>
                                 <option>مشتريات بضاعة</option>
                                 <option>أجور ورواتب</option>
                                 <option>إيجار ومرافق</option>
                                 <option>صيانة وتجهيزات</option>
                                 <option>مصروفات إدارية</option>
                                 <option>نثريات</option>
                              </>
                           )}
                        </select>
                     </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-400 uppercase px-2 block tracking-widest">المستلم / المورد</label>
                        <div className="relative">
                           <User size={16} className="absolute right-6 top-1/2 -translate-y-1/2 text-[#DD6A29]/40" />
                           <input
                              type="text"
                              value={receiver}
                              onChange={(e) => setReceiver(e.target.value)}
                              className="w-full bg-[#FCFAF8] border-2 border-slate-100 focus:border-[#DD6A29] rounded-2xl px-12 py-4 font-bold text-sm outline-none transition-all"
                              placeholder="اسم الشخص..."
                           />
                        </div>
                     </div>
                     <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-400 uppercase px-2 block tracking-widest">رقم المرجع / المستند</label>
                        <div className="relative">
                           <FileText size={16} className="absolute right-6 top-1/2 -translate-y-1/2 text-[#DD6A29]/40" />
                           <input
                              type="text"
                              value={refNo}
                              onChange={(e) => setRefNo(e.target.value)}
                              className="w-full bg-[#FCFAF8] border-2 border-slate-100 focus:border-[#DD6A29] rounded-2xl px-12 py-4 font-bold text-sm outline-none transition-all placeholder:font-normal"
                              placeholder="رقم الفاتورة أو الإيصال..."
                           />
                        </div>
                     </div>
                  </div>

                  <div className="space-y-1.5">
                     <label className="text-[10px] font-black text-slate-400 uppercase px-2 block tracking-widest">البيان / تفاصيل الحركة</label>
                     <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full bg-[#FCFAF8] border-2 border-slate-100 focus:border-[#DD6A29] rounded-2xl px-6 py-4 font-black text-xs outline-none min-h-[100px] transition-all"
                        placeholder="اكتب ملاحظات إضافية هنا لتوضيح سبب الصرف أو القبض..."
                     ></textarea>
                  </div>

                  <button
                     onClick={handleConfirmTransaction}
                     disabled={isSubmitting}
                     className={`w-full py-5 rounded-3xl font-black text-lg shadow-xl transition-all flex items-center justify-center gap-3 ${activeTab === 'Income' ? 'bg-[#013F32] text-white shadow-emerald-100' : 'bg-rose-600 text-white shadow-rose-100'} hover:scale-[1.02] active:scale-95 disabled:opacity-50`}
                  >
                     {isSubmitting ? (
                        <Clock className="animate-spin" size={24} />
                     ) : (
                        <>
                           {activeTab === 'Income' ? <ArrowUpCircle size={24} /> : <ArrowDownCircle size={24} />}
                           <span>تأكيد وتسجيل الحركة</span>
                        </>
                     )}
                  </button>
               </div>
            </div>

            {/* History List */}
            <div className="lg:col-span-7 bg-white rounded-[4rem] shadow-sm border border-gray-100 overflow-hidden flex flex-col min-h-[600px]">
               <div className="p-8 border-b border-gray-50 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                     <div className="bg-[#FFF3EA] p-3 rounded-2xl text-[#DD6A29]"><History size={20} /></div>
                     <div>
                        <h3 className="font-black text-xl text-[#013F32]">أحدث الحركات المالية</h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">سجل العمليات اليومية للتدفقات</p>
                     </div>
                  </div>
                  <div className="relative group">
                     <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#DD6A29] transition-colors" size={16} />
                     <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="h-11 pr-10 pl-6 bg-slate-50 border-none rounded-xl text-xs font-black outline-none w-48 transition-all focus:ring-2 focus:ring-[#DD6A29]/10"
                        placeholder="بحث سريع..."
                     />
                  </div>
               </div>

               <div className="flex-1 overflow-y-auto">
                  <table className="w-full text-right border-collapse">
                     <thead className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest sticky top-0 z-10">
                        <tr>
                           <th className="p-6">الحركة والنقدية</th>
                           <th className="p-6">التصنيف</th>
                           <th className="p-6">رقم المرجع</th>
                           <th className="p-6 text-center">التوقيت</th>
                           <th className="p-6 text-center">المسؤول</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-50">
                        {loading ? (
                           <tr><td colSpan={5} className="p-20 text-center"><Clock className="animate-spin mx-auto text-[#DD6A29]" size={32} /></td></tr>
                        ) : filteredTransactions.length === 0 ? (
                           <tr><td colSpan={5} className="p-20 text-center text-slate-300 font-bold">لا توجد حركات مسجلة حالياً</td></tr>
                        ) : filteredTransactions.slice(0, 10).map(t => (
                           <tr key={t.id} className="hover:bg-gray-50/50 transition-colors group">
                              <td className="p-6">
                                 <div className="flex items-center gap-4">
                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${t.type === 'Income' ? 'bg-emerald-50 text-emerald-600 shadow-sm border border-emerald-100' : 'bg-rose-50 text-rose-500 shadow-sm border border-rose-100'}`}>
                                       {t.type === 'Income' ? <ArrowUpCircle size={22} /> : <ArrowDownCircle size={22} />}
                                    </div>
                                    <div className="flex flex-col">
                                       <span className="font-black text-sm text-[#013F32]">{t.description || 'بدون بيان'}</span>
                                       <span className={`font-black text-lg ${t.type === 'Income' ? 'text-emerald-600' : 'text-rose-500'}`}>{t.type === 'Income' ? '+' : '-'}{t.amount.toLocaleString()} ج.م</span>
                                    </div>
                                 </div>
                              </td>
                              <td className="p-6">
                                 <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black ${t.type === 'Income' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'} border border-black/5`}>
                                    {t.category}
                                 </span>
                              </td>
                              <td className="p-6 font-mono font-bold text-slate-400 text-xs">#{t.reference_no || '---'}</td>
                              <td className="p-6 text-center text-xs font-bold text-slate-400">{new Date(t.created_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</td>
                              <td className="p-6 text-center">
                                 <div className="flex items-center justify-center gap-2">
                                    <div className="w-8 h-8 rounded-lg bg-[#013F32]/5 flex items-center justify-center text-[#013F32] font-black text-[10px]">{t.recorded_by?.substring(0, 1)}</div>
                                    <span className="font-black text-[#013F32] text-[10px]">{t.recorded_by}</span>
                                 </div>
                              </td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>

               <div className="p-8 bg-slate-50/50 border-t border-gray-100 text-center">
                  <button
                     onClick={() => setShowDetailed(true)}
                     className="text-xs font-black text-[#DD6A29] uppercase tracking-widest hover:text-[#013F32] transition-colors flex items-center justify-center gap-2 mx-auto"
                  >
                     <span>مشاهدة كافة الحركات في كشف حساب تفصيلي</span>
                     <ChevronDown size={14} className="-rotate-90" />
                  </button>
               </div>
            </div>
         </div>

         {/* Detailed Statement Modal */}
         {showDetailed && (
            <div className="fixed inset-0 z-[100] bg-[#013F32]/95 backdrop-blur-xl flex items-center justify-center p-4 md:p-10 animate-in fade-in duration-300">
               <div className="bg-white w-full max-w-7xl h-full rounded-[4rem] shadow-2xl overflow-hidden flex flex-col relative print-container">
                  <button
                     onClick={() => setShowDetailed(false)}
                     className="absolute top-8 left-8 p-4 bg-slate-100 text-[#013F32] rounded-3xl hover:bg-rose-500 hover:text-white transition-all z-20 shadow-xl no-print"
                  >
                     <X size={24} />
                  </button>

                  <div className="p-10 bg-[#FCFAF8] border-b border-gray-100 shrink-0">
                     <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div className="space-y-2">
                           <h2 className="text-4xl font-black text-[#013F32] flex items-center gap-4">
                              <FileText className="text-[#DD6A29]" size={36} />
                              <span>كشف حساب تفصيلي</span>
                           </h2>
                           <p className="text-slate-400 font-bold">عرض تاريخي مفصل لكافة الحركات المالية والتحويلات.</p>
                        </div>

                        <div className="flex flex-wrap gap-4 items-center no-print">
                           <div className="flex items-center gap-2 bg-white px-6 py-3 rounded-2xl border border-slate-100 shadow-inner">
                              <Filter size={16} className="text-[#DD6A29]" />
                              <span className="text-xs font-black text-slate-400">تصفية حسب التاريخ:</span>
                              <input type="date" className="bg-transparent border-none font-black text-xs outline-none cursor-pointer text-[#013F32]" />
                           </div>
                           <button
                              onClick={() => window.print()}
                              className="flex items-center gap-3 bg-white text-[#013F32] border-2 border-slate-100 px-6 py-3 rounded-2xl font-black text-sm hover:bg-slate-50 transition-all shadow-sm"
                           >
                              <Printer size={18} className="text-[#DD6A29]" /> طباعة الكشف
                           </button>
                           <button
                              onClick={exportToExcel}
                              className="flex items-center gap-3 bg-emerald-500 text-white px-8 py-3 rounded-2xl font-black text-sm hover:bg-emerald-600 transition-all shadow-lg"
                           >
                              <Download size={18} /> تصدير Excel
                           </button>
                        </div>
                     </div>
                  </div>

                  <div className="flex-1 overflow-auto p-10">
                     <table className="w-full text-right border-collapse rounded-3xl overflow-hidden border border-slate-100 shadow-sm">
                        <thead className="bg-[#013F32] text-white text-xs font-black uppercase tracking-widest leading-loose">
                           <tr>
                              <th className="p-6">التاريخ والتوقيت</th>
                              <th className="p-6">البيان</th>
                              <th className="p-6">التصنيف</th>
                              <th className="p-6">المرجع</th>
                              <th className="p-6">وارد (+)</th>
                              <th className="p-6">منصرف (-)</th>
                              <th className="p-6">الرصيد التراكمي</th>
                              <th className="p-6 text-center">بواسطة</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                           {transactions.map((t, idx) => {
                              // Calculate cumulative balance for this row (simplified for view)
                              const runningBalance = transactions
                                 .slice(idx)
                                 .reduce((sum, item) => item.type === 'Income' ? sum + item.amount : sum - item.amount, totals.balance);

                              return (
                                 <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                                    <td className="p-6">
                                       <div className="flex flex-col">
                                          <span className="font-black text-sm text-[#013F32] leading-none mb-1">{new Date(t.created_at).toLocaleDateString('ar-EG')}</span>
                                          <span className="text-[10px] font-bold text-slate-400">{new Date(t.created_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</span>
                                       </div>
                                    </td>
                                    <td className="p-6 font-bold text-xs text-slate-600 max-w-[250px]">{t.description || '---'}</td>
                                    <td className="p-6"><span className="px-3 py-1 bg-white border border-slate-100 rounded-lg text-[10px] font-black text-slate-500">{t.category}</span></td>
                                    <td className="p-6 font-mono font-bold text-slate-300 text-xs">#{t.reference_no || '---'}</td>
                                    <td className="p-6 font-black text-emerald-600 text-lg">{t.type === 'Income' ? `+${t.amount.toLocaleString()}` : ''}</td>
                                    <td className="p-6 font-black text-rose-500 text-lg">{t.type === 'Expense' ? `-${t.amount.toLocaleString()}` : ''}</td>
                                    <td className="p-6 font-black text-[#013F32] text-lg bg-slate-50/50 border-x border-slate-100/50">{runningBalance.toLocaleString()}</td>
                                    <td className="p-6 text-center font-black text-[#013F32] text-[10px]">{t.recorded_by}</td>
                                 </tr>
                              );
                           })}
                        </tbody>
                     </table>
                  </div>

                  <div className="p-10 bg-[#013F32] text-white shrink-0 grid grid-cols-3 gap-10 print-footer">
                     <div className="bg-white/5 p-6 rounded-[2.5rem] border border-white/10 no-print">
                        <p className="text-white/40 text-[10px] font-black uppercase tracking-widest mb-1">إجمالي الوارد</p>
                        <h4 className="text-3xl font-black text-emerald-400 tracking-tighter">+{totals.income.toLocaleString()} <span className="text-sm font-bold opacity-30">ج.م</span></h4>
                     </div>
                     <div className="bg-white/5 p-6 rounded-[2.5rem] border border-white/10 no-print">
                        <p className="text-white/40 text-[10px] font-black uppercase tracking-widest mb-1">إجمالي المنصرف</p>
                        <h4 className="text-3xl font-black text-rose-400 tracking-tighter">-{totals.expense.toLocaleString()} <span className="text-sm font-bold opacity-30">ج.م</span></h4>
                     </div>
                     <div className="bg-[#DD6A29] p-6 rounded-[2.5rem] shadow-2xl border border-white/20 col-span-3 md:col-span-1 print-total">
                        <p className="text-white/60 text-[10px] font-black uppercase tracking-widest mb-1">صافي رصيد الخزينة</p>
                        <h4 className="text-4xl font-black text-white tracking-tighter">{totals.balance.toLocaleString()} <span className="text-sm font-bold opacity-30">ج.م</span></h4>
                     </div>
                  </div>
               </div>
            </div>
         )}
      </div>
   );
};

export default TreasuryDashboard;
