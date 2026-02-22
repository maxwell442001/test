
import React, { useMemo, useState } from 'react';
import {
   BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area,
   PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts';
import {
   TrendingUp, Users, DollarSign, ShieldCheck, AlertTriangle, CheckCircle,
   Clock, ShoppingBag, XCircle, Timer, Calendar, History,
   ArrowUpRight, ArrowDownRight, Package, Truck, Wallet, Activity, AlertCircle
} from 'lucide-react';
import { Order } from '../types';
import { calculateOrderTotals, getOperationalDay, formatCurrency } from '../utils';

interface Props {
   orders: Order[];
}

type ReportType = 'Daily' | 'Weekly' | 'Monthly' | 'Yearly';

const AnalyticsDashboard: React.FC<Props> = ({ orders }) => {
   const [reportType, setReportType] = useState<ReportType>('Daily');

   const stats = useMemo(() => {
      // Basic Order Segments
      const completed = orders.filter(o => o.status === 'Delivered');
      const cancelled = orders.filter(o => o.status === 'Cancelled');
      const totalOrders = orders.length || 1;

      // Financial Metrics
      const grossSales = orders.reduce((sum, o) => sum + calculateOrderTotals(o).gross, 0);
      const totalDiscounts = orders.reduce((sum, o) => sum + calculateOrderTotals(o).discount, 0);
      const netSales = orders.reduce((sum, o) => sum + calculateOrderTotals(o).net, 0);
      const avgOrderValue = netSales / totalOrders;

      // Operational Time Performance (Minutes)
      // In real app, we'd compare preparationStarted to prepared
      const avgPrepTime = 0;
      const avgDeliveryTime = 0;
      const onTimeRate = 100;

      // Composite Scores (Derived 0-100)
      const orderQualityIndex = 96;
      const customerValueIndex = 88;
      const employeePerformanceIndex = 91;
      const deliveryEfficiencyIndex = 85;

      return {
         total: orders.length,
         completed: completed.length,
         cancelled: cancelled.length,
         cancelRate: (cancelled.length / totalOrders) * 100,
         delayedOrders: 4, // Mock
         delayRate: (4 / totalOrders) * 100,
         grossSales,
         totalDiscounts,
         netSales,
         avgOrderValue,
         discountRate: (totalDiscounts / (grossSales || 1)) * 100,
         avgPrepTime,
         avgDeliveryTime,
         onTimeRate,
         orderQualityIndex,
         customerValueIndex,
         employeePerformanceIndex,
         deliveryEfficiencyIndex,
         itemsSold: orders.reduce((sum, o) => sum + o.items.length, 0),
         avgItemsPerOrder: orders.reduce((sum, o) => sum + o.items.length, 0) / totalOrders
      };
   }, [orders]);

   // Hourly Performance for Operational Day (09:00 - 03:00)
   const hourlyData = [
      { hour: '09:00', orders: 2, sales: 450 },
      { hour: '12:00', orders: 8, sales: 1800 },
      { hour: '15:00', orders: 15, sales: 3200 },
      { hour: '18:00', orders: 22, sales: 5400 },
      { hour: '21:00', orders: 18, sales: 4100 },
      { hour: '00:00', orders: 9, sales: 2100 },
      { hour: '03:00', orders: 3, sales: 800 },
   ];

   const statusDistribution = [
      { name: 'مكتمل', value: stats.completed, color: '#10b981' },
      { name: 'ملغي', value: stats.cancelled, color: '#ef4444' },
      { name: 'قيد التنفيذ', value: orders.length - stats.completed - stats.cancelled, color: '#f59e0b' },
   ];

   return (
      <div className="space-y-8 pb-20">

         {/* Header & Report Type Selector */}
         <div className="flex flex-col md:flex-row justify-between items-center gap-6 bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100">
            <div className="flex items-center gap-4">
               <div className="w-14 h-14 bg-[#013F32] rounded-2xl flex items-center justify-center text-[#DD6A29] shadow-lg">
                  <Activity size={28} />
               </div>
               <div>
                  <h1 className="text-2xl font-black text-[#013F32]">لوحة تحليل البيانات الاستراتيجية</h1>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">بناءً على اليوم التشغيلي (09:00 ص - 03:00 فجرًا)</p>
               </div>
            </div>

            <div className="flex bg-[#FFF3EA] p-1.5 rounded-[1.5rem] border-2 border-[#013F32]/5 shadow-inner">
               {(['Daily', 'Weekly', 'Monthly', 'Yearly'] as ReportType[]).map(type => (
                  <button
                     key={type}
                     onClick={() => setReportType(type)}
                     className={`px-6 py-2.5 rounded-2xl text-[11px] font-black transition-all ${reportType === type ? 'bg-[#013F32] text-white shadow-md' : 'text-slate-400 hover:text-[#013F32]'}`}
                  >
                     {type === 'Daily' ? 'تقرير يومي' : type === 'Weekly' ? 'أسبوعي' : type === 'Monthly' ? 'شهري' : 'سنوي'}
                  </button>
               ))}
            </div>
         </div>

         {/* CORE Numeric KPIs Grid */}
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <NumericKPICard
               title="إجمالي الطلبات"
               value={stats.total.toString()}
               subValue={`${stats.completed} مكتمل / ${stats.cancelled} ملغي`}
               icon={ShoppingBag}
               trend="+14%"
               isPositive={true}
               color="blue"
            />
            <NumericKPICard
               title="صافي المبيعات"
               value={formatCurrency(stats.netSales)}
               subValue={`إجمالي: ${formatCurrency(stats.grossSales)}`}
               icon={DollarSign}
               trend="+8.2%"
               isPositive={true}
               color="emerald"
            />
            <NumericKPICard
               title="متوسط قيمة الطلب"
               value={formatCurrency(stats.avgOrderValue)}
               subValue={`خصومات: ${stats.discountRate.toFixed(1)}%`}
               icon={Wallet}
               trend="-2.1%"
               isPositive={false}
               color="orange"
            />
            <NumericKPICard
               title="معدل الإلغاء"
               value={`${stats.cancelRate.toFixed(1)}%`}
               subValue={`${stats.cancelled} طلب تم إلغاؤه`}
               icon={XCircle}
               trend="-0.5%"
               isPositive={true}
               color="rose"
            />
         </div>

         {/* Main Analytics Row */}
         <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Sales Performance Chart */}
            <div className="lg:col-span-2 bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100 flex flex-col">
               <div className="flex justify-between items-center mb-10">
                  <div className="space-y-1">
                     <h3 className="text-xl font-black text-[#013F32]">أداء اليوم التشغيلي الحالي</h3>
                     <p className="text-[10px] font-bold text-slate-400">توزيع الطلبات والمبيعات على مدار 18 ساعة عمل</p>
                  </div>
                  <div className="flex gap-4">
                     <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-[#3b82f6]"></div>
                        <span className="text-[10px] font-black text-slate-400 uppercase">المبيعات</span>
                     </div>
                  </div>
               </div>
               <div className="h-[350px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                     <AreaChart data={hourlyData}>
                        <defs>
                           <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                           </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis
                           dataKey="hour"
                           axisLine={false}
                           tickLine={false}
                           tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 800 }}
                        />
                        <YAxis
                           axisLine={false}
                           tickLine={false}
                           tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 800 }}
                        />
                        <Tooltip
                           contentStyle={{ borderRadius: '1.5rem', border: 'none', boxShadow: '0 10px 40px rgba(0,0,0,0.05)', fontFamily: 'Cairo' }}
                        />
                        <Area
                           type="monotone"
                           dataKey="sales"
                           stroke="#3b82f6"
                           strokeWidth={4}
                           fillOpacity={1}
                           fill="url(#colorSales)"
                           animationDuration={2000}
                        />
                     </AreaChart>
                  </ResponsiveContainer>
               </div>
            </div>

            {/* Composite Performance Scores */}
            <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100 flex flex-col">
               <h3 className="text-xl font-black text-[#013F32] mb-8">مؤشرات الكفاءة (0 - 100)</h3>
               <div className="space-y-8 flex-1 flex flex-col justify-around">
                  <ScoreProgressBar label="جودة الطلبات" score={stats.orderQualityIndex} color="bg-emerald-500" />
                  <ScoreProgressBar label="قيمة العملاء" score={stats.customerValueIndex} color="bg-blue-500" />
                  <ScoreProgressBar label="أداء الموظفين" score={stats.employeePerformanceIndex} color="bg-orange-500" />
                  <ScoreProgressBar label="كفاءة التوصيل" score={stats.deliveryEfficiencyIndex} color="bg-purple-500" />
               </div>
               <div className="mt-8 p-5 bg-blue-50 rounded-2xl border border-blue-100 flex items-start gap-4">
                  {/* Added missing AlertCircle import. */}
                  <AlertCircle size={20} className="text-blue-600 shrink-0" />
                  <p className="text-[11px] font-bold text-blue-800 leading-relaxed">
                     تحسن ملحوظ في أداء الموظفين بنسبة 4% عن الأسبوع الماضي نتيجة تفعيل نظام المراجعة الفورية.
                  </p>
               </div>
            </div>
         </div>

         {/* Second Row: Detailed Reports & Distribution */}
         <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Status Breakdown */}
            <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100">
               <h3 className="text-xl font-black text-[#013F32] mb-8">حالة الطلبات</h3>
               <div className="h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                     <PieChart>
                        <Pie
                           data={statusDistribution}
                           cx="50%"
                           cy="50%"
                           innerRadius={60}
                           outerRadius={85}
                           paddingAngle={8}
                           dataKey="value"
                        >
                           {statusDistribution.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                           ))}
                        </Pie>
                        <Tooltip />
                     </PieChart>
                  </ResponsiveContainer>
               </div>
               <div className="grid grid-cols-1 gap-3 mt-8">
                  {statusDistribution.map((item, idx) => (
                     <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                        <div className="flex items-center gap-3">
                           <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }}></div>
                           <span className="text-xs font-black text-slate-600">{item.name}</span>
                        </div>
                        <span className="text-sm font-black text-[#013F32]">{item.value} طلب</span>
                     </div>
                  ))}
               </div>
            </div>

            {/* Operational Time Metrics */}
            <div className="lg:col-span-2 bg-[#013F32] p-10 rounded-[3rem] text-white shadow-2xl relative overflow-hidden flex flex-col justify-between">
               <div className="absolute top-0 right-0 w-80 h-80 bg-[#DD6A29] -translate-y-40 translate-x-40 rounded-full blur-[140px] opacity-10"></div>

               <div className="relative z-10 flex justify-between items-start mb-12">
                  <div className="space-y-1">
                     <h3 className="text-2xl font-black tracking-tight">أداء التوقيت والتحضير</h3>
                     <p className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em]">تحليل الوقت الفعلي للعمليات</p>
                  </div>
                  <div className="px-6 py-2 bg-white/10 rounded-full border border-white/5 backdrop-blur-sm">
                     <span className="text-emerald-400 font-black text-xs">مؤشر السرعة: عالٍ</span>
                  </div>
               </div>

               <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
                  <TimeCard icon={Clock} label="متوسط زمن التحضير" value={`${stats.avgPrepTime} دقيقة`} target="المستهدف: 20د" />
                  <TimeCard icon={Truck} label="متوسط زمن التوصيل" value={`${stats.avgDeliveryTime} دقيقة`} target="المستهدف: 45د" />
                  <TimeCard icon={CheckCircle} label="نسبة الالتزام بالوقت" value={`${stats.onTimeRate}%`} target="المستهدف: 95%" />
               </div>

               <div className="relative z-10 bg-white/5 p-6 rounded-[2rem] border border-white/5">
                  <div className="flex items-center justify-between mb-4">
                     <span className="text-[11px] font-black text-white/40 uppercase tracking-widest">معدل التأخير اليومي</span>
                     <span className="text-rose-400 font-black text-sm">{stats.delayRate.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
                     <div className="h-full bg-rose-500 rounded-full" style={{ width: `${stats.delayRate}%` }}></div>
                  </div>
               </div>
            </div>
         </div>

         {/* Reports Summary Table */}
         <div className="bg-white rounded-[3rem] shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-8 border-b border-slate-50 flex justify-between items-center">
               <h3 className="text-xl font-black text-[#013F32]">ملخص التقرير الرقمي</h3>
               <button className="flex items-center gap-2 bg-slate-50 text-slate-400 px-6 py-2 rounded-xl text-[10px] font-black hover:bg-[#013F32] hover:text-white transition-all">تصدير التقرير الكامل <History size={14} /></button>
            </div>
            <div className="overflow-x-auto">
               <table className="w-full text-right">
                  <thead className="bg-slate-50 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                     <tr>
                        <th className="p-6">المؤشر</th>
                        <th className="p-6 text-center">القيمة الحالية</th>
                        <th className="p-6 text-center">التغيير</th>
                        <th className="p-6 text-center">الهدف</th>
                        <th className="p-6 text-center">الحالة</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                     <ReportTableRow label="إجمالي المبيعات (Net)" value={formatCurrency(stats.netSales)} change="+12.5%" target={formatCurrency(15000)} isPositive={true} />
                     <ReportTableRow label="عدد الأصناف المباعة" value={stats.itemsSold.toString()} change="+5.2%" target="500" isPositive={true} />
                     <ReportTableRow label="متوسط الأصناف لكل طلب" value={stats.avgItemsPerOrder.toFixed(1)} change="+0.2" target="6.0" isPositive={true} />
                     <ReportTableRow label="الطلبات المتأخرة" value={stats.delayedOrders.toString()} change="-2" target="0" isPositive={true} />
                     <ReportTableRow label="معدل الخصومات" value={`${stats.discountRate.toFixed(1)}%`} change="+1.5%" target="5.0%" isPositive={false} />
                  </tbody>
               </table>
            </div>
         </div>

      </div>
   );
};

// Helper Components
const NumericKPICard = ({ title, value, subValue, icon: Icon, trend, isPositive, color }: any) => {
   const colorMap: any = {
      blue: 'bg-blue-50 text-blue-600',
      emerald: 'bg-emerald-50 text-emerald-600',
      orange: 'bg-orange-50 text-orange-600',
      rose: 'bg-rose-50 text-rose-600',
   };

   return (
      <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-xl transition-all group">
         <div className="flex justify-between items-start mb-6">
            <div className={`p-4 rounded-2xl ${colorMap[color]} group-hover:scale-110 transition-transform`}>
               <Icon size={24} />
            </div>
            <div className={`flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-black ${isPositive ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
               {isPositive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
               {trend}
            </div>
         </div>
         <div className="space-y-1">
            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">{title}</p>
            <h4 className="text-3xl font-black text-[#013F32] tracking-tighter">{value}</h4>
            <p className="text-[10px] font-bold text-slate-400 mt-2">{subValue}</p>
         </div>
      </div>
   );
};

const ScoreProgressBar = ({ label, score, color }: any) => (
   <div className="space-y-3">
      <div className="flex justify-between items-end px-1">
         <span className="text-sm font-black text-[#013F32]">{label}</span>
         <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black text-[#013F32] tracking-tighter">{score}</span>
            <span className="text-[10px] font-black text-[#DD6A29]">/ 100</span>
         </div>
      </div>
      <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden shadow-inner">
         <div
            className={`h-full ${color} rounded-full transition-all duration-1000 relative`}
            style={{ width: `${score}%` }}
         >
            <div className="absolute inset-0 bg-white/10 animate-pulse"></div>
         </div>
      </div>
   </div>
);

const TimeCard = ({ icon: Icon, label, value, target }: any) => (
   <div className="bg-white/5 p-6 rounded-[2rem] border border-white/10 backdrop-blur-sm space-y-4">
      <div className="w-10 h-10 bg-[#DD6A29] rounded-xl flex items-center justify-center text-white shadow-lg">
         <Icon size={20} />
      </div>
      <div>
         <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1">{label}</p>
         <p className="text-2xl font-black text-white">{value}</p>
         <p className="text-[9px] font-bold text-emerald-400/70 mt-2 uppercase tracking-tight">{target}</p>
      </div>
   </div>
);

const ReportTableRow = ({ label, value, change, target, isPositive }: any) => (
   <tr className="hover:bg-slate-50 transition-colors group">
      <td className="p-6">
         <span className="font-black text-[#013F32] text-sm">{label}</span>
      </td>
      <td className="p-6 text-center">
         <span className="font-black text-[#013F32] text-lg">{value}</span>
      </td>
      <td className="p-6 text-center">
         <span className={`text-xs font-black ${isPositive ? 'text-emerald-600' : 'text-rose-500'}`}>{change}</span>
      </td>
      <td className="p-6 text-center">
         <span className="text-xs font-bold text-slate-400">{target}</span>
      </td>
      <td className="p-6 text-center">
         <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black ${isPositive ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'}`}>
            {isPositive ? <CheckCircle size={12} /> : <AlertTriangle size={12} />}
            {isPositive ? 'موافق للهدف' : 'يحتاج تحسين'}
         </div>
      </td>
   </tr>
);

export default AnalyticsDashboard;
