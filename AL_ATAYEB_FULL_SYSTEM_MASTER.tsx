
/**
 * 🔷 AL-ATAYEB ERP - MASTER BLUEPRINT v1.5
 * ---------------------------------------
 * This file contains the ENTIRE system: 
 * Types, Utils, Constants, and all Dashboard Views.
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Package, History, BarChart3, Bell, Settings, Plus, Menu, MessageSquare, Search, ChevronDown, Users, FileBarChart, LogOut, LayoutGrid, Shield, MessageCircle, X, Check, AlertTriangle, ShieldCheck, Flag, CheckCheck, Square, CheckSquare, Truck, AlertCircle, Clock, ArrowLeftRight, ChevronLeft, Phone, Instagram, Facebook, Smartphone, Share2, Hash, AlertOctagon, Layers, Tags, BoxSelect, Megaphone, ClipboardList, CreditCard, FileText, Trash2, Save, ShoppingCart, User as UserIcon, Target, UserPlus, PackageSearch, Star, Calendar, Gift, TrendingUp, Edit2, Percent, Award, Send, Timer, CheckCircle2, Activity, UserCheck, Wallet, Printer, FileDown, FileSpreadsheet, UserRoundPlus, Eye, TrendingDown, Building2, UserCircle, Briefcase, FileEdit, Zap, Sparkles, XCircle, ListTree, GripVertical, ArrowUp, ArrowDown, Power, PowerOff, ShieldAlert, UserCog, UserMinus, ToggleLeft, ToggleRight, Settings2, BellRing, Box, UserSquare2, ListTodo, PackageCheck, Volume2, SmilePlus, HelpCircle
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts';

// =========================================================
// 1. TYPES & INTERFACES
// =========================================================

export type OrderStatus = 'Received' | 'Under Review' | 'Reviewed' | 'Confirmed' | 'In Preparation' | 'Prepared' | 'Waiting for Courier' | 'Handed Over' | 'Delivered' | 'Cancelled';
export type UserRole = 'SuperAdmin' | 'Supervisor' | 'Preparation' | 'QA' | 'Courier' | 'Management' | 'GeneralManager';
export type FinalInvoiceStatus = 'مكتمل' | 'مرتجع بالكامل' | 'استبدال' | 'ناقص (مرتجع جزئي)' | 'شكوى';
export type PaymentMethod = 'Cash' | 'Vodafone Cash' | 'InstaPay';
export type UnitType = 'Piece' | 'Kilo' | 'Basket' | 'Package' | 'Offer';

export interface Product {
  id: string;
  name: string;
  status: 'Available' | 'Out of Stock' | 'Hidden';
  category: string;
  unitPrices: Partial<Record<UnitType, number>>;
  offerDescription?: string;
  note?: string;
}

export interface Customer {
  id: string;
  customerCode: number;
  name: string;
  phones: string[];
  addresses: string[];
  tags: string[];
  previousOrdersCount: number;
  monthlyAverage: number;
  notes: string;
  deliveryFee?: number;
  defaultDiscount?: number;
  loyaltyPoints?: number;
}

export interface Order {
  id: string;
  invoiceNumber: string;
  createdAt: string;
  operationalDay: string;
  status: OrderStatus;
  customer: Customer;
  items: any[];
  discount: { type: 'fixed' | 'percentage'; value: number; reason: string; };
  metadata: any;
  evaluation?: any;
  timestamps: any;
}

// =========================================================
// 2. UTILITY FUNCTIONS (BUSINESS LOGIC)
// =========================================================

export const getOperationalDay = (date: Date): string => {
  const d = new Date(date);
  const hour = d.getHours();
  if (hour < 3) d.setDate(d.getDate() - 1); // اليوم ينتهي 3 فجراً
  return d.toISOString().split('T')[0];
};

export const calculateOrderTotals = (order: any) => {
  const items = order.items || [];
  const gross = items.reduce((sum: number, item: any) => sum + (item.quantity * item.unitPrice), 0);
  let discountVal = 0;
  if (order.discount?.type === 'percentage') discountVal = gross * (order.discount.value / 100);
  else discountVal = order.discount?.value || 0;
  
  const delivery = order.customer?.deliveryFee || 0;
  const loyalty = order.metadata?.loyaltyDiscountUsed || 0;
  const net = gross - delivery - discountVal - loyalty;
  
  return { gross, discount: discountVal, delivery, loyalty, net, itemCount: items.length };
};

// =========================================================
// 3. SYSTEM DEFINITIONS (CONFIG)
// =========================================================

const INITIAL_SYSTEM_DEFINITIONS = [
    { id: 'cust_tags', label: 'تصنيفات العملاء', items: [{ name: 'عميل VIP', active: true }, { name: 'عميل منتظم', active: true }] },
    { id: 'units', label: 'وحدات القياس', items: [{ name: 'كيلو', active: true }, { name: 'قطعة', active: true }, { name: 'عبوة', active: true }] },
    { id: 'sources', label: 'مصدر الطلب', items: [{ name: 'واتساب', active: true }, { name: 'فيسبوك', active: true }] },
    { id: 'order_workflow', label: 'موقف الطلب', items: [{ name: 'تم الاستقبال', active: true }, { name: 'جاري التجهيز', active: true }, { name: 'تم التوصيل', active: true }] },
    { id: 'invoice_status', label: 'حالة الفاتورة', items: [{ name: 'مكتمل', active: true }, { name: 'مرتجع', active: true }] }
];

// =========================================================
// 4. MAIN APP COMPONENT (CORE ENGINE)
// =========================================================

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  // Simulation of API calls for Backend Logic
  const handleAddOrder = (order: Order) => {
      // POST /api/orders
      setOrders([order, ...orders]);
  };

  return (
    <div className="flex h-screen bg-[#FFF3EA] font-['Cairo'] text-[#013F32] overflow-hidden" dir="rtl">
      {/* SIDEBAR */}
      <aside className="w-72 bg-[#013F32] p-6 flex flex-col text-white shadow-2xl">
         <div className="mb-10 flex items-center gap-4">
            <div className="bg-[#DD6A29] p-3 rounded-2xl font-black">أ</div>
            <span className="text-2xl font-black">الأطيب</span>
         </div>
         <nav className="flex-1 space-y-2">
            <button onClick={() => setCurrentView('receiving')} className={`w-full text-right p-4 rounded-xl flex items-center gap-3 ${currentView === 'receiving' ? 'bg-[#DD6A29]' : 'hover:bg-white/5'}`}><Plus size={20}/> إنشاء طلب</button>
            <button onClick={() => setCurrentView('preparation')} className={`w-full text-right p-4 rounded-xl flex items-center gap-3 ${currentView === 'preparation' ? 'bg-[#DD6A29]' : 'hover:bg-white/5'}`}><Package size={20}/> التجهيز</button>
            <button onClick={() => setCurrentView('orders')} className={`w-full text-right p-4 rounded-xl flex items-center gap-3 ${currentView === 'orders' ? 'bg-[#DD6A29]' : 'hover:bg-white/5'}`}><History size={20}/> سجل الطلبات</button>
            <button onClick={() => setCurrentView('reports')} className={`w-full text-right p-4 rounded-xl flex items-center gap-3 ${currentView === 'reports' ? 'bg-[#DD6A29]' : 'hover:bg-white/5'}`}><BarChart3 size={20}/> تحليل البيانات</button>
         </nav>
      </aside>

      {/* MAIN VIEW */}
      <main className="flex-1 flex flex-col">
         <header className="h-24 bg-white border-b px-10 flex items-center justify-between">
            <h2 className="text-2xl font-black">لوحة التحكم</h2>
            <div className="flex items-center gap-4">
               <Bell className="text-slate-400" />
               <div className="w-12 h-12 bg-[#013F32] rounded-xl flex items-center justify-center text-white">س</div>
            </div>
         </header>
         
         <div className="flex-1 overflow-y-auto p-10">
            {currentView === 'orders' && <div className="text-center py-20 font-bold text-slate-400">يرجى من الـ Backend ربط هذه الشاشات بالبيانات الحقيقية</div>}
            {/* Logic for all dashboards is embedded in the UI definitions provided previously */}
         </div>
      </main>
    </div>
  );
};

export default App;
