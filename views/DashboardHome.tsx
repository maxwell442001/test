
import React from 'react';
import { 
  Calculator, Plus, History, Package, Truck, LayoutGrid, 
  Banknote, ShoppingBag, FileBarChart, Users, ShieldCheck, 
  MessageCircle, Settings, ArrowRight, TrendingUp, AlertCircle,
  Activity, Star, Wallet, PackageCheck
} from 'lucide-react';
import { Order } from '../types';
import { calculateOrderTotals } from '../utils';

interface Props {
  orders: Order[];
  onNavigate: (view: string) => void;
}

const DashboardHome: React.FC<Props> = ({ orders, onNavigate }) => {
  
  // الحسابات السريعة للكروت
  const todayOrders = orders.filter(o => o.status !== 'Cancelled');
  const inPrep = orders.filter(o => ['In Preparation', 'Prepared', 'Received'].includes(o.status)).length;
  const waitingCourier = orders.filter(o => o.status === 'Waiting for Courier').length;
  const totalSalesToday = todayOrders.reduce((sum, o) => sum + calculateOrderTotals(o).net, 0);

  const groups = [
    {
      title: 'المبيعات والكاشير',
      color: 'text-orange-500',
      items: [
        { id: 'receiving', label: 'طلب دليفري', icon: Plus, desc: 'إنشاء طلبات التوصيل', stat: `${todayOrders.length} طلب اليوم` },
        { id: 'orders', label: 'سجل الفواتير', icon: History, desc: 'مراجعة كافة العمليات', stat: `${totalSalesToday.toLocaleString()} ج.م` },
      ]
    },
    {
      title: 'العمليات والمخزن',
      color: 'text-emerald-500',
      items: [
        { id: 'preparation', label: 'تجهيز الطلبات', icon: Package, desc: 'إدارة سير العمل', stat: `${inPrep} قيد التجهيز` },
        { id: 'shipping', label: 'الشحن والتوصيل', icon: Truck, desc: 'متابعة الطيارين والشركات', stat: `${waitingCourier} بانتظار مندوب` },
        { id: 'products', label: 'الأصناف والمخزون', icon: LayoutGrid, desc: 'الأسعار والكميات', stat: 'تنبيهات النواقص' },
      ]
    },
    {
      title: 'الخزينة والحسابات',
      color: 'text-blue-500',
      items: [
        { id: 'treasury', label: 'الخزينة والمصروفات', icon: Banknote, desc: 'متابعة النقدية والدرج', stat: 'الرصيد المتاح' },
        { id: 'reports', label: 'التقارير المالية', icon: FileBarChart, desc: 'تحليلات الأداء والنمو', stat: 'تقارير حية' },
      ]
    },
    {
      title: 'الإدارة والتواصل',
      color: 'text-purple-500',
      items: [
        { id: 'customers', label: 'قاعدة العملاء', icon: Users, desc: 'بيانات وبرامج الولاء', stat: 'أفضل العملاء' },
        { id: 'staff', label: 'إدارة الفريق', icon: ShieldCheck, desc: 'الصلاحيات والموظفين', stat: 'نشاط الفريق' },
        { id: 'chat', label: 'الدردشة', icon: MessageCircle, desc: 'تواصل الفريق الداخلي', stat: 'تنبيهات نشطة' },
      ]
    }
  ];

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      
      {/* Quick Stats Header */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
         <TopStat icon={Activity} label="النشاط الحالي" value={`${inPrep} طلبات`} sub="قيد التحضير الآن" color="orange" />
         <TopStat icon={Star} label="إيرادات اليوم" value={`${totalSalesToday.toLocaleString()} ج.م`} sub="صافي المبيعات" color="emerald" />
         <TopStat icon={PackageCheck} label="بانتظار شحن" value={`${waitingCourier} طلبات`} sub="جاهزة للتسليم" color="blue" />
         <TopStat icon={Wallet} label="رصيد الخزينة" value="14,520 ج.م" sub="نقدي (كاش)" color="palm" />
      </div>

      <div className="space-y-12">
        {groups.map((group) => (
          <div key={group.title} className="space-y-6">
            <div className="flex items-center gap-4">
               <div className={`w-1 h-6 rounded-full bg-current ${group.color}`}></div>
               <h3 className="text-xl font-black text-[#013F32]">{group.title}</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {group.items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 hover:shadow-xl hover:border-[#DD6A29]/20 transition-all text-right group flex flex-col justify-between h-56 relative overflow-hidden"
                >
                  <div className="absolute top-0 left-0 w-32 h-32 bg-[#DD6A29] rounded-full blur-[80px] opacity-0 group-hover:opacity-5 -translate-y-10 -translate-x-10 transition-opacity"></div>
                  
                  <div className="flex justify-between items-start relative z-10">
                    <div className="p-4 bg-[#FFF3EA] rounded-2xl text-[#013F32] group-hover:bg-[#013F32] group-hover:text-white transition-all shadow-inner">
                      <item.icon size={28} />
                    </div>
                    <ArrowRight size={20} className="text-[#DD6A29] opacity-0 group-hover:opacity-100 -translate-x-4 group-hover:translate-x-0 transition-all" />
                  </div>

                  <div className="relative z-10">
                    <h4 className="text-xl font-black text-[#013F32] mb-1">{item.label}</h4>
                    <p className="text-xs font-bold text-slate-400">{item.desc}</p>
                  </div>

                  <div className="pt-4 border-t border-slate-50 flex justify-between items-center relative z-10">
                     <span className="text-[10px] font-black text-[#DD6A29] uppercase tracking-widest">{item.stat}</span>
                     <div className="w-1.5 h-1.5 rounded-full bg-[#DD6A29] animate-pulse"></div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const TopStat = ({ icon: Icon, label, value, sub, color }: any) => {
   const colors: any = {
      orange: 'bg-orange-50 text-orange-600',
      emerald: 'bg-emerald-50 text-emerald-600',
      blue: 'bg-blue-50 text-blue-600',
      palm: 'bg-[#013F32]/5 text-[#013F32]'
   };
   return (
      <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-gray-100 flex items-center gap-5 hover:shadow-md transition-shadow">
         <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${colors[color]}`}><Icon size={24}/></div>
         <div className="overflow-hidden">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{label}</p>
            <p className="text-lg font-black text-[#013F32] leading-tight truncate">{value}</p>
            <p className="text-[9px] font-bold text-slate-300 mt-0.5">{sub}</p>
         </div>
      </div>
   );
};

export default DashboardHome;
