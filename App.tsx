
import React, { useState, useEffect } from 'react';
import {
  Package, History, BarChart3, Bell, Settings, Plus, Menu, MessageSquare, Search, ChevronDown, Users, FileBarChart, LogOut, LayoutGrid, Shield, MessageCircle, X, Check, AlertTriangle, ShieldCheck, Flag, CheckCheck, Square, CheckSquare, Truck, AlertCircle, Clock, ArrowLeftRight, ChevronLeft,
  Phone, Instagram, Facebook, Smartphone, Share2, Hash, AlertOctagon, Layers, Tags, BoxSelect, Megaphone, ClipboardList, CreditCard, FileText, Calculator, ShoppingBag, Banknote, Warehouse, Target, Home, Maximize, Minimize, Store, ShoppingBasket, Sparkles
} from 'lucide-react';
import { supabase } from './supabaseClient';
import { MOCK_ORDERS, MOCK_CUSTOMERS_DB } from './constants';
import { Order, Customer, OrderStatus, Product } from './types';
import { getOperationalDay, generateInvoiceCode } from './utils';

// Views
import DashboardHome from './views/DashboardHome';
import ReceivingDashboard from './views/ReceivingDashboard';
import PreparationDashboard from './views/PreparationDashboard';
import OrderHistory from './views/OrderHistory';
import AnalyticsDashboard from './views/AnalyticsDashboard';
import ChatDashboard from './views/ChatDashboard';
import StaffDashboard from './views/StaffDashboard';
import ProductsDashboard from './views/ProductsDashboard';
import CustomersDashboard from './views/CustomersDashboard';
import SettingsDashboard from './views/SettingsDashboard';
import ShippingDashboard from './views/ShippingDashboard';
import TreasuryDashboard from './views/TreasuryDashboard';
import POSDashboard from './views/POSDashboard';
import PurchasesDashboard from './views/PurchasesDashboard';

type View = 'dashboard' | 'receiving' | 'pos' | 'preparation' | 'orders' | 'reports' | 'chat' | 'staff' | 'products' | 'purchases' | 'customers' | 'settings' | 'shipping' | 'treasury';

const INITIAL_DEFINITIONS = [
  { id: 'cust_tags', label: 'تصنيفات العملاء', icon: Tags, color: 'text-orange-500', description: 'إدارة أوسمة العملاء للتمييز التسويقي', items: [{ name: 'عميل VIP', active: true }, { name: 'عميل مستمر', active: true }, { name: 'طلبات قيمة', active: true }] },
  { id: 'units', label: 'وحدات القياس', icon: BoxSelect, color: 'text-blue-500', description: 'الوحدات المستخدمة في بيع الأصناف', items: [{ name: 'كيلو', active: true }, { name: 'قطعة', active: true }, { name: 'عبوة', active: true }, { name: 'عرض', active: true }] },
  { id: 'sources', label: 'مصدر الطلب', icon: Megaphone, color: 'text-emerald-500', description: 'من أين أتى الطلب للتحليل التسويقي', items: [{ name: 'واتساب', active: true }, { name: 'موبايل', active: true }, { name: 'فيسبوك', active: true }, { name: 'انستجرام', active: true }] },
  { id: 'campaigns', label: 'الحملات التسويقية', icon: Target, color: 'text-purple-500', description: 'ربط الطلبات بحملات إعلانية محددة', items: [{ name: 'بدون حملة', active: true }, { name: 'حملة رمضان', active: true }, { name: 'افتتاح الفرع', active: true }] },
  { id: 'order_workflow', label: 'موقف الطلب', icon: ClipboardList, color: 'text-amber-500', description: 'مراحل التجهيز اللوجستي للطلب', items: [{ name: 'تم الاستقبال', active: true }, { name: 'تحت المراجعة', active: true }, { name: 'تم التأكيد', active: true }, { name: 'جاري التجهيز', active: true }, { name: 'تم التحضير', active: true }, { name: 'انتظار طيار', active: true }, { name: 'تم التسليم للمندوب', active: true }, { name: 'تم التوصيل', active: true }, { name: 'تم الإلغاء', active: true }] },
  { id: 'invoice_status', label: 'حالة الفاتورة', icon: FileText, color: 'text-rose-500', description: 'الوضع المالي النهائي للفاتورة بعد التسليم', items: [{ name: 'مكتمل', active: true }, { name: 'مرتجع بالكامل', active: true }, { name: 'استبدال', active: true }, { name: 'ناقص (مرتجع جزئي)', active: true }, { name: 'شكوى', active: true }] },
  { id: 'payment_methods', label: 'طرق الدفع', icon: CreditCard, color: 'text-sky-500', description: 'وسائل تحصيل النقدية من العملاء', items: [{ name: 'Cash', active: true }, { name: 'Vodafone Cash', active: true }, { name: 'InstaPay', active: true }] },
  { id: 'product_categories', label: 'تصنيفات الأصناف', icon: Layers, color: 'text-indigo-500', description: 'تقسيم المنتجات في قائمة الأصناف', items: [{ name: 'خضروات', active: true }, { name: 'فواكه', active: true }, { name: 'ألبان', active: true }, { name: 'مجمدات', active: true }, { name: 'عروض', active: true }] },
  { id: 'item_status', label: 'توفر الصنف', icon: Package, color: 'text-slate-500', description: 'حالة الصنف أثناء التحضير', items: [{ name: 'متوفر', active: true }, { name: 'ناقص', active: true }, { name: 'بديل', active: true }] },
  { id: 'order_status_msg', label: 'رسائل توقيت الطلب', icon: Clock, color: 'text-cyan-500', description: 'تحديد سرعة أو موعد تسليم الطلب', items: [{ name: 'عادي', active: true }, { name: 'مستعجل جداً', active: true }, { name: 'توقيت محدد', active: true }] },
  { id: 'delivery_zones', label: 'مناطق التوصيل', icon: Truck, color: 'text-red-500', description: 'تحديد المناطق الجغرافية للتوصيل ورسومها', items: [{ name: 'المنصورة - حي الجامعة', active: true }, { name: 'المشاية السفلية', active: true }, { name: 'طلخا - القديمة', active: true }] },
  { id: 'employees', label: 'الموظفين والمسؤولين', icon: Users, color: 'text-indigo-500', description: 'قائمة الموظفين المسؤولين عن استلام وتجهيز الطلبات.', items: [{ name: 'سارة خالد', active: true }, { name: 'أحمد محمود', active: true }, { name: 'محمد علي', active: true }] },
  { id: 'pilots', label: 'الطيارين والمناديب', icon: Truck, color: 'text-orange-500', description: 'إدارة قائمة طياري الدليفري ومناديب الشحن التابعين للمؤسسة.', items: [{ name: 'محمد سمير', active: true }, { name: 'أحمد كمال', active: true }, { name: 'ياسين حسن', active: true }] },
];



const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [systemDefinitions, setSystemDefinitions] = useState(INITIAL_DEFINITIONS);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeChatOrderId, setActiveChatOrderId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'طلب جديد', message: 'تم استلام طلب جديد بقيمة 450 ج.م', time: 'منذ دقيقتين', type: 'order', icon: ShoppingBag, color: 'text-emerald-500', bg: 'bg-emerald-50', read: false },
    { id: 2, title: 'تنبيه مخزون', message: 'صنف "بلح سكري" اقترب من النفاذ', time: 'منذ ساعة', type: 'stock', icon: AlertTriangle, color: 'text-rose-500', bg: 'bg-rose-50', read: false },
    { id: 3, title: 'تحديث نظام', message: 'تم إضافة ميزة التقارير الجديدة بنجاح', time: 'منذ 3 ساعات', type: 'system', icon: Sparkles, color: 'text-[#DD6A29]', bg: 'bg-[#FFF3EA]', read: true },
  ]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const [staff, setStaff] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showChangePassModal, setShowChangePassModal] = useState(false);
  const [selectedUserToSwitch, setSelectedUserToSwitch] = useState<any>(null);
  const [switchPassword, setSwitchPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passError, setPassError] = useState(false);

  // Persistence State for Receiving Dashboard
  const createEmptyDraft = (seq: number, userName: string) => ({
    id: `draft-${Date.now()}-${seq}`,
    sequence: seq,
    invoiceCode: generateInvoiceCode('online', seq),
    customer: {
      name: '', accountName: '', phones: ['', ''], addresses: ['', ''],
      notes: '', tags: [], deliveryFee: 0, defaultDiscount: 0,
      previousOrdersCount: 0, monthlyAverage: 0, loyaltyPoints: 0, lastOrderDate: ''
    },
    items: Array(3).fill(null).map(() => ({
      id: Math.random().toString(), productId: '', productName: '', unit: 'Piece', description: '', quantity: 0, unitPrice: 0, note: ''
    })),
    discount: { type: 'fixed', value: 0, reason: '' },
    redeemLoyalty: 0,
    metadata: {
      orderSource: 'واتساب',
      marketingCampaigns: ['بدون حملة'],
      receivingSupervisor: userName,
      orderTiming: 'عادي',
      orderTimingValue: ''
    },
    generalOrderNote: ''
  });

  const [receivingDrafts, setReceivingDrafts] = useState<any[]>([]);
  const [activeReceivingIndex, setActiveReceivingIndex] = useState(0);
  const [receivingGlobalSequence, setReceivingGlobalSequence] = useState(1);

  // 1. Fetch Initial Data
  const fetchData = async () => {
    // Fetch Orders
    const { data: ordersData } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });
    if (ordersData) {
      const mappedOrders = ordersData.map((o: any) => ({
        ...o,
        invoiceNumber: o.invoice_number || 'N/A',
        operationalDay: o.operational_day || '',
        customer: o.customer_snapshot || { name: 'Unknown', phones: [], addresses: [] },
        createdAt: o.created_at || new Date().toISOString()
      }));
      setOrders(mappedOrders as any);
    }

    // Fetch Customers
    const { data: customersData } = await supabase
      .from('customers')
      .select('*');
    if (customersData) {
      const mappedCustomers = customersData.map((c: any) => ({
        ...c,
        accountName: c.account_name,
        defaultDiscount: c.default_discount,
        deliveryFee: c.delivery_fee,
        previousOrdersCount: c.previous_orders_count,
        monthlyAverage: c.monthly_average,
        loyaltyPoints: c.loyalty_points,
        customerCode: c.customer_code
      }));
      setCustomers(mappedCustomers as any);
    }

    // Fetch Products
    const { data: productsData } = await supabase
      .from('products')
      .select('*');
    if (productsData) {
      const mappedProducts = productsData.map((p: any) => ({
        ...p,
        unitPrices: p.unit_prices,
        costPrice: p.cost_price,
        stockQuantity: p.stock_quantity,
        minStockAlert: p.min_stock_alert,
        offerDescription: p.offer_description
      }));
      setProducts(mappedProducts as any);
    }

    // Fetch Staff
    const { data: staffData } = await supabase
      .from('staff')
      .select('*');
    if (staffData) {
      setStaff(staffData);
      // Set default user if not set
      if (!currentUser && staffData.length > 0) {
        // Look for Taher First, then Sara, then any user
        const taher = staffData.find(s => s.name === 'طاهر');
        const sara = staffData.find(s => s.name === 'سارة خالد');
        const defaultUser = taher || sara || staffData[0];

        setCurrentUser(defaultUser);
        setReceivingDrafts([createEmptyDraft(1, defaultUser.name)]);
      }
    }

    // Fetch System Definitions
    try {
      const { data: defsData, error: defsError } = await supabase
        .from('system_definitions')
        .select('*');

      if (defsError) {
        console.error('Error fetching system definitions:', defsError);
      } else if (defsData && defsData.length > 0) {
        const mergedDefs = INITIAL_DEFINITIONS.map(initial => {
          const remote = defsData.find(d => d.id === initial.id);
          if (remote) {
            let items = remote.items;
            // Handle case where items might be a string (SQLite/Text column)
            if (typeof items === 'string') {
              try {
                items = JSON.parse(items);
              } catch (e) {
                console.error('Failed to parse items for', remote.id, e);
              }
            }
            return { ...initial, items: items || initial.items };
          }
          return initial;
        });
        setSystemDefinitions(mergedDefs as any);
      }
    } catch (err) {
      console.error('Failed to fetch definitions:', err);
    }
  };

  useEffect(() => {
    fetchData();

    // 2. Setup Real-time Listeners
    const ordersSubscription = supabase
      .channel('public:orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
        const mapOrder = (o: any) => ({
          ...o,
          invoiceNumber: o.invoice_number,
          operationalDay: o.operational_day,
          customer: o.customer_snapshot,
          createdAt: o.created_at
        });

        if (payload.eventType === 'INSERT') {
          setOrders(prev => [mapOrder(payload.new), ...prev]);
        } else if (payload.eventType === 'UPDATE') {
          setOrders(prev => prev.map(o => o.id === payload.new.id ? mapOrder(payload.new) : o));
        } else if (payload.eventType === 'DELETE') {
          setOrders(prev => prev.filter(o => o.id !== payload.old.id));
        }
      })
      .subscribe();

    const customersSubscription = supabase
      .channel('public:customers')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'customers' }, (payload) => {
        const mapCustomer = (c: any) => ({
          ...c,
          accountName: c.account_name,
          defaultDiscount: c.default_discount,
          deliveryFee: c.delivery_fee,
          previousOrdersCount: c.previous_orders_count,
          monthlyAverage: c.monthly_average,
          loyaltyPoints: c.loyalty_points,
          customerCode: c.customer_code
        });

        if (payload.eventType === 'INSERT') {
          setCustomers(prev => [...prev, mapCustomer(payload.new)]);
        } else if (payload.eventType === 'UPDATE') {
          setCustomers(prev => prev.map(c => c.id === payload.new.id ? mapCustomer(payload.new) : c));
        } else if (payload.eventType === 'DELETE') {
          setCustomers(prev => prev.filter(c => c.id !== payload.old.id));
        }
      })
      .subscribe();

    const productsSubscription = supabase
      .channel('public:products')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, (payload) => {
        const mapProduct = (p: any) => ({
          ...p,
          unitPrices: p.unit_prices,
          costPrice: p.cost_price,
          stockQuantity: p.stock_quantity,
          minStockAlert: p.min_stock_alert,
          offerDescription: p.offer_description
        });

        if (payload.eventType === 'INSERT') {
          setProducts(prev => [...prev, mapProduct(payload.new)]);
        } else if (payload.eventType === 'UPDATE') {
          setProducts(prev => prev.map(p => p.id === payload.new.id ? mapProduct(payload.new) : p));
        } else if (payload.eventType === 'DELETE') {
          setProducts(prev => prev.filter(p => p.id !== payload.old.id));
        }
      })
      .subscribe();

    const staffSubscription = supabase
      .channel('public:staff')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'staff' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setStaff(prev => [...prev, payload.new]);
        } else if (payload.eventType === 'UPDATE') {
          setStaff(prev => prev.map(s => s.id === payload.new.id ? payload.new : s));
          // If current user was updated, update current user state
          setCurrentUser(curr => curr?.id === payload.new.id ? payload.new : curr);
        } else if (payload.eventType === 'DELETE') {
          setStaff(prev => prev.filter(s => s.id !== payload.old.id));
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(ordersSubscription);
      supabase.removeChannel(customersSubscription);
      supabase.removeChannel(productsSubscription);
      supabase.removeChannel(staffSubscription);
    };
  }, []);

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch(err => {
        console.error(`Error attempting to enable full-screen mode: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const handleSaveOrder = async (newOrder: Order) => {
    // 1. Calculate totals
    const grossValue = newOrder.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    const totalDiscount = (newOrder.discount.type === 'percentage'
      ? (grossValue * newOrder.discount.value / 100)
      : newOrder.discount.value);
    const netValue = grossValue - totalDiscount;

    // 2. Insert main order
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .insert([{
        invoice_number: newOrder.invoiceNumber,
        operational_day: newOrder.operationalDay,
        status: newOrder.status,
        customer_id: newOrder.customer.id,
        customer_snapshot: newOrder.customer,
        discount: newOrder.discount,
        metadata: newOrder.metadata,
        timestamps: newOrder.timestamps,
        net_value: netValue,
        gross_value: grossValue
      }])
      .select()
      .single();

    if (orderError) {
      console.error('Error saving order header:', orderError);
      alert('⚠️ خطأ في حفظ بيانات الطلب الأساسية: ' + orderError.message);
      return;
    }

    // 3. Insert order items and update stock
    if (orderData && newOrder.items.length > 0) {
      const itemsPayload = newOrder.items.map(item => ({
        order_id: orderData.id,
        product_id: item.productId,
        product_name: item.productName,
        unit: item.unit,
        description: item.description || '',
        quantity: item.quantity,
        unit_price: item.unitPrice,
        note: item.note || ''
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(itemsPayload);

      if (itemsError) {
        console.error('Error saving order items:', itemsError);
        alert('⚠️ تم حفظ الطلب ولكن فشل حفظ الأصناف: ' + itemsError.message);
      } else {
        // Update product stock quantities
        for (const item of newOrder.items) {
          if (!item.productId) continue;

          // Get current stock first to decrease it (or let Postgres handle it with an RPC/Trigger)
          // For simplicity in this environment, we'll fetch then update or use a raw SQL if possible
          const { data: prod } = await supabase
            .from('products')
            .select('stock_quantity')
            .eq('id', item.productId)
            .single();

          if (prod) {
            const newStock = (prod.stock_quantity || 0) - item.quantity;
            await supabase
              .from('products')
              .update({ stock_quantity: newStock })
              .eq('id', item.productId);
          }
        }
      }
    }

    setCurrentView('preparation');
  };

  const handleUpdateOrder = async (updatedOrder: Order) => {
    const { error } = await supabase
      .from('orders')
      .update({
        status: updatedOrder.status,
        metadata: updatedOrder.metadata,
        evaluation: updatedOrder.evaluation,
        timestamps: updatedOrder.timestamps,
        customer_snapshot: updatedOrder.customer
      })
      .eq('id', updatedOrder.id);

    if (error) {
      console.error('Error updating order:', error);
      alert('⚠️ فشل في تحديث الطلب: ' + error.message);
    }
  };

  const handleSaveProduct = async (product: Product) => {
    // Generate UUID if it's a temp ID
    const productId = product.id.startsWith('p-new') ? crypto.randomUUID() : product.id;

    const { data, error } = await supabase
      .from('products')
      .upsert({
        id: productId,
        name: product.name,
        category: product.category,
        status: product.status,
        unit_prices: product.unitPrices,
        stock_quantity: product.stockQuantity,
        min_stock_alert: product.minStockAlert,
        cost_price: product.costPrice,
        offer_description: product.offerDescription
      })
      .select()
      .single();

    if (error) {
      console.error('Error saving product:', error);
      alert('⚠️ فشل في حفظ المنتج: ' + error.message);
      return null;
    }

    const savedVal: Product = {
      ...data,
      unitPrices: data.unit_prices,
      costPrice: data.cost_price,
      stockQuantity: data.stock_quantity,
      minStockAlert: data.min_stock_alert,
      offerDescription: data.offer_description
    };

    setProducts(prev => {
      const idx = prev.findIndex(p => p.id === savedVal.id);
      if (idx !== -1) {
        const updated = [...prev];
        updated[idx] = savedVal;
        return updated;
      }
      return [savedVal, ...prev];
    });

    return savedVal;
  };

  const handleSaveCustomer = async (newCust: Customer) => {
    const payload = {
      name: newCust.name,
      account_name: newCust.accountName,
      phones: newCust.phones,
      addresses: newCust.addresses,
      tags: newCust.tags,
      previous_orders_count: newCust.previousOrdersCount || 0,
      monthly_average: newCust.monthlyAverage || 0,
      notes: newCust.notes || '',
      delivery_fee: newCust.deliveryFee || 35,
      default_discount: newCust.defaultDiscount || 0,
      loyalty_points: newCust.loyaltyPoints || 0,
      customer_code: newCust.customerCode
    };

    const { data: existing } = await supabase
      .from('customers')
      .select('id')
      .filter('phones', 'cs', `{${newCust.phones[0]}}`)
      .maybeSingle();

    let savedCust;
    if (existing) {
      const { data, error } = await supabase
        .from('customers')
        .update(payload)
        .eq('id', existing.id)
        .select()
        .single();
      if (error) {
        console.error('Error updating customer:', error);
        return null;
      }
      savedCust = data;
    } else {
      const { data, error } = await supabase
        .from('customers')
        .insert([payload])
        .select()
        .single();
      if (error) {
        console.error('Error inserting customer:', error);
        return null;
      }
      savedCust = data;
    }

    const finalCust: Customer = {
      ...savedCust,
      accountName: savedCust.account_name,
      defaultDiscount: savedCust.default_discount,
      deliveryFee: savedCust.delivery_fee,
      previousOrdersCount: savedCust.previous_orders_count,
      monthlyAverage: savedCust.monthly_average,
      loyaltyPoints: savedCust.loyalty_points,
      customerCode: savedCust.customer_code
    };

    setCustomers(prev => {
      const idx = prev.findIndex(c => c.id === finalCust.id);
      if (idx !== -1) {
        const updated = [...prev];
        updated[idx] = finalCust;
        return updated;
      }
      return [finalCust, ...prev];
    });

    return finalCust;
  };

  const handleUpdateDefinitions = async (newDefs: any[]) => {
    setSystemDefinitions(newDefs);

    // Prepare batch payload for Supabase
    const payload = newDefs.map(def => ({
      id: def.id,
      label: def.label,
      items: def.items
    }));

    // 1. Perform Upsert
    const { error: upsertError } = await supabase
      .from('system_definitions')
      .upsert(payload, { onConflict: 'id' });

    if (upsertError) {
      console.error('Error upserting definitions:', upsertError);
      alert(`⚠️ فشل في تحديث الإعدادات: ${upsertError.message}`);
      return;
    }

    // 2. Perform Delete for missing categories
    const currentIds = newDefs.map(d => d.id);
    const { error: deleteError } = await supabase
      .from('system_definitions')
      .delete()
      .not('id', 'in', `(${currentIds.map(id => `"${id}"`).join(',')})`);

    if (deleteError) {
      console.error('Error cleaning up deleted categories:', deleteError);
    } else {
      console.log('Definitions synchronized successfully (including deletions)');
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا العميل؟')) return;
    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting customer:', error);
      alert('حدث خطأ أثناء حذف العميل');
    } else {
      fetchData();
    }
  };

  const navGroups = [
    {
      group: 'الرئيسية',
      items: [
        { id: 'dashboard', label: 'لوحة التحكم', icon: Home },
      ]
    },
    {
      group: 'الطلبات والمبيعات',
      items: [
        { id: 'receiving', label: 'إنشاء طلب دليفري', icon: Plus },
        { id: 'pos', label: 'نقاط البيع (الكاشير)', icon: Store },
        { id: 'preparation', label: 'تجهيز الطلبات', icon: Package },
        { id: 'orders', label: 'سجل الفواتير', icon: History },
      ]
    },
    {
      group: 'إدارة البيانات واللوجستيات',
      items: [
        { id: 'products', label: 'الأصناف والمخزون', icon: LayoutGrid },
        { id: 'purchases', label: 'المشتريات والمخزن', icon: ShoppingBasket },
        { id: 'shipping', label: 'الشحن والتوصيل', icon: Truck },
        { id: 'customers', label: 'قاعدة العملاء', icon: Users },
      ]
    },
    {
      group: 'الحسابات والإدارة',
      items: [
        { id: 'treasury', label: 'الخزينة والمصروفات', icon: Banknote },
        { id: 'reports', label: 'التقارير المالية', icon: FileBarChart },
        ...(currentUser?.role === 'مدير عام' || currentUser?.name === 'طاهر' ? [
          { id: 'staff', label: 'إدارة الفريق', icon: ShieldCheck },
          { id: 'settings', label: 'إعدادات النظام', icon: Settings },
        ] : [])
      ]
    }
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-[#FFF3EA] font-['Cairo']">
      <aside className={`${sidebarOpen ? 'w-72' : 'w-24'} bg-[#013F32] transition-all duration-300 flex flex-col z-30 shadow-2xl shrink-0 no-print`}>
        <div className="p-8 flex items-center gap-4 mb-2">
          <div className="bg-[#DD6A29] p-3 rounded-2xl shadow-lg shrink-0">
            <div className="w-6 h-6 border-4 border-white rounded-full flex items-center justify-center font-black text-white text-[10px]">أ</div>
          </div>
          {sidebarOpen && <span className="text-white font-black text-2xl tracking-tight">الأطيب ERP</span>}
        </div>

        <nav className="flex-1 px-4 space-y-6 overflow-y-auto custom-scrollbar py-4">
          {navGroups.map((group) => (
            <div key={group.group} className="space-y-1.5">
              {sidebarOpen && <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] px-4 mb-2">{group.group}</p>}
              {group.items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setCurrentView(item.id as View)}
                  className={`w-full flex items-center gap-4 p-3.5 rounded-2xl transition-all group ${currentView === item.id
                    ? 'bg-[#DD6A29] text-white shadow-lg'
                    : 'text-white/40 hover:bg-white/5 hover:text-white'
                    }`}
                >
                  <item.icon size={20} />
                  {sidebarOpen && <span className="font-bold text-sm whitespace-nowrap">{item.label}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <button
            onClick={() => {
              if (window.confirm('هل أنت متأكد من تسجيل الخروج من النظام؟')) {
                window.location.reload();
              }
            }}
            className="w-full flex items-center gap-4 p-3 text-red-400 hover:bg-white/5 rounded-xl transition-colors"
          >
            <LogOut size={18} />
            {sidebarOpen && <span className="font-bold text-sm">خروج</span>}
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-20 bg-white border-b border-gray-100 flex items-center justify-between px-10 shrink-0 z-40 no-print">
          <div className="flex items-center gap-6">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2.5 bg-gray-50 rounded-xl text-[#013F32] border border-gray-200 hover:bg-slate-100 transition-colors"><Menu size={20} /></button>
            <h2 className="text-xl font-black text-[#013F32]">
              {currentView === 'chat' ? 'الدردشة الداخلية' : navGroups.flatMap(g => g.items).find(i => i.id === currentView)?.label}
            </h2>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-4">
              <button
                onClick={toggleFullScreen}
                className="p-2.5 bg-slate-50 rounded-xl text-[#013F32] border border-gray-200 hover:bg-[#DD6A29] hover:text-white hover:border-[#DD6A29] transition-all"
                title={isFullscreen ? "تصغير الشاشة" : "ملء الشاشة"}
              >
                {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
              </button>

              <div className="relative group">
                <button
                  onClick={() => setCurrentView('chat')}
                  className={`p-2.5 rounded-xl border border-gray-200 transition-all ${currentView === 'chat' ? 'bg-[#013F32] text-white' : 'bg-slate-50 text-slate-300 hover:text-[#013F32]'}`}
                >
                  <MessageCircle size={22} />
                </button>
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#DD6A29] rounded-full border-2 border-white text-[8px] flex items-center justify-center text-white font-black">2</span>
              </div>

              <div className="relative">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className={`p-2.5 rounded-xl border transition-all relative ${showNotifications ? 'bg-[#FFF3EA] border-[#DD6A29] text-[#DD6A29]' : 'bg-slate-50 border-gray-200 text-slate-300 hover:text-[#013F32]'}`}
                >
                  <Bell size={22} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 rounded-full border-2 border-white text-[9px] flex items-center justify-center text-white font-black animate-bounce">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)}></div>
                    <div className="absolute top-full left-0 mt-3 w-80 bg-white rounded-[2rem] shadow-2xl border border-gray-100 z-50 overflow-hidden animate-in slide-in-from-top-2 duration-200">
                      <div className="p-6 bg-[#013F32] text-white flex justify-between items-center">
                        <h4 className="font-black text-sm">الإشعارات</h4>
                        <button
                          onClick={() => {
                            setNotifications(notifications.map(n => ({ ...n, read: true })));
                            setTimeout(() => setShowNotifications(false), 500);
                          }}
                          className="text-[10px] font-bold text-white/60 hover:text-[#DD6A29] transition-colors"
                        >
                          تعيين الكل كمقروء
                        </button>
                      </div>
                      <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                        {notifications.length === 0 ? (
                          <div className="p-10 text-center">
                            <Bell className="mx-auto text-slate-100 mb-2" size={40} />
                            <p className="text-xs font-bold text-slate-300">لا توجد إشعارات حالياً</p>
                          </div>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n.id}
                              className={`p-5 border-b border-gray-50 flex gap-4 hover:bg-[#FFF3EA]/30 transition-all cursor-pointer ${!n.read ? 'bg-[#FCFAF8]' : ''}`}
                              onClick={() => {
                                setNotifications(notifications.map(notif => notif.id === n.id ? { ...notif, read: true } : notif));
                              }}
                            >
                              <div className={`w-10 h-10 rounded-xl ${n.bg} ${n.color} flex items-center justify-center shrink-0`}>
                                <n.icon size={20} />
                              </div>
                              <div className="flex-1 space-y-1">
                                <div className="flex justify-between items-start">
                                  <h5 className="font-black text-[#013F32] text-xs">{n.title}</h5>
                                  <span className="text-[9px] font-bold text-slate-400">{n.time}</span>
                                </div>
                                <p className="text-[10px] font-bold text-slate-500 leading-relaxed">{n.message}</p>
                                {!n.read && <div className="w-1.5 h-1.5 bg-[#DD6A29] rounded-full mt-2"></div>}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="p-4 bg-slate-50 text-center border-t border-gray-100">
                        <button
                          onClick={() => setCurrentView('chat')}
                          className="text-[10px] font-black text-[#013F32] hover:text-[#DD6A29] transition-colors"
                        >
                          مشاهدة كافة الرسائل
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="h-8 w-px bg-slate-100 mx-2"></div>

              <div className="flex items-center gap-3 relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-3 hover:bg-slate-50 p-2 rounded-2xl transition-all"
                >
                  <div className="text-right hidden md:block">
                    <p className="text-xs font-black text-[#013F32]">{currentUser?.name || "..."}</p>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{currentUser?.role || "جار التحميل"}</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#013F32] flex items-center justify-center text-white font-black text-sm shadow-lg">
                    {currentUser?.avatar || <Users size={16} />}
                  </div>
                  <ChevronDown size={14} className={`text-slate-400 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
                </button>

                {showUserMenu && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowUserMenu(false)}></div>
                    <div className="absolute top-full left-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">

                      <div className="p-2">
                        {staff.map((user) => (
                          <button
                            key={user.name}
                            onClick={() => {
                              setSelectedUserToSwitch(user);
                              setShowPasswordModal(true);
                              setShowUserMenu(false);
                              setSwitchPassword('');
                              setPassError(false);
                            }}
                            className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${currentUser?.name === user.name ? 'bg-[#FFF3EA] text-[#013F32]' : 'hover:bg-slate-50 text-slate-600'}`}
                          >
                            <div className="w-8 h-8 rounded-lg bg-[#013F32]/10 flex items-center justify-center text-[#013F32] font-black text-xs">
                              {user.avatar}
                            </div>
                            <div className="text-right">
                              <p className="text-xs font-black">{user.name}</p>
                              <p className="text-[9px] font-bold opacity-60">{user.role}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 bg-[#FFF3EA]">
          <div className="max-w-[1700px] mx-auto h-full">
            {currentView === 'dashboard' && <DashboardHome orders={orders} onNavigate={(v) => setCurrentView(v as View)} />}
            {currentView === 'receiving' && (
              <ReceivingDashboard
                onSave={handleSaveOrder}
                systemDefinitions={systemDefinitions}
                customers={customers}
                products={products}
                onSaveCustomer={handleSaveCustomer}
                drafts={receivingDrafts}
                setDrafts={setReceivingDrafts}
                activeIndex={activeReceivingIndex}
                setActiveIndex={setActiveReceivingIndex}
                globalSequence={receivingGlobalSequence}
                setGlobalSequence={setReceivingGlobalSequence}
              />
            )}
            {currentView === 'pos' && <POSDashboard onCommitSale={handleSaveOrder} products={products} customers={customers} onSaveCustomer={handleSaveCustomer} onSaveProduct={handleSaveProduct} systemDefinitions={systemDefinitions} />}
            {currentView === 'preparation' && (
              <PreparationDashboard
                orders={orders}
                products={products}
                onUpdate={handleUpdateOrder}
                onChatOpen={(id) => { setActiveChatOrderId(id); setCurrentView('chat'); }}
                systemDefinitions={systemDefinitions}
              />
            )}
            {currentView === 'orders' && <OrderHistory orders={orders} onUpdate={handleUpdateOrder} onChatOpen={(id) => { setActiveChatOrderId(id); setCurrentView('chat'); }} systemDefinitions={systemDefinitions} />}
            {currentView === 'products' && <ProductsDashboard systemDefinitions={systemDefinitions} products={products} onSave={(p) => { handleSaveProduct(p); fetchData(); }} />}
            {currentView === 'purchases' && <PurchasesDashboard />}
            {currentView === 'customers' && <CustomersDashboard orders={orders} customers={customers} onDeleteCustomer={handleDeleteCustomer} />}
            {currentView === 'reports' && <AnalyticsDashboard orders={orders} />}
            {currentView === 'shipping' && <ShippingDashboard orders={orders} />}
            {currentView === 'staff' && <StaffDashboard currentUser={currentUser} onRefresh={fetchData} />}
            {currentView === 'treasury' && <TreasuryDashboard />}
            {currentView === 'chat' && <ChatDashboard initialOrderId={activeChatOrderId} />}
            {currentView === 'settings' && <SettingsDashboard definitions={systemDefinitions as any} setDefinitions={handleUpdateDefinitions as any} />}
          </div>
        </div>

        {showPasswordModal && (
          <div className="fixed inset-0 z-[600] flex items-center justify-center p-4 bg-[#013F32]/60 backdrop-blur-sm" dir="rtl">
            <div className="bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl p-8 animate-in zoom-in duration-200">
              <div className="flex flex-col items-center text-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-2xl bg-[#013F32]/10 flex items-center justify-center text-[#013F32] font-black text-xl">
                  {selectedUserToSwitch?.avatar}
                </div>
                <div>
                  <h3 className="text-xl font-black text-[#013F32]">دخول: {selectedUserToSwitch?.name}</h3>
                  <p className="text-xs font-bold text-slate-400">يرجى إدخال كلمة المرور للمتابعة</p>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (switchPassword === selectedUserToSwitch?.password) {
                    setCurrentUser(selectedUserToSwitch);
                    setShowPasswordModal(false);
                  } else {
                    setPassError(true);
                  }
                }}
                className="space-y-4"
              >
                <input
                  type="password"
                  autoFocus
                  placeholder="••••••••"
                  className={`w-full h-14 bg-slate-50 border-2 rounded-2xl px-6 text-center font-bold text-lg outline-none transition-all ${passError ? 'border-rose-500 animate-shake' : 'border-slate-100 focus:border-[#DD6A29]'}`}
                  value={switchPassword}
                  onChange={(e) => {
                    setSwitchPassword(e.target.value);
                    setPassError(false);
                  }}
                />

                {passError && <p className="text-[10px] font-bold text-rose-500 text-center">كلمة المرور غير صحيحة!</p>}

                <div className="flex gap-3">
                  <button
                    type="submit"
                    className="flex-1 h-14 bg-[#013F32] text-white rounded-2xl font-black text-sm shadow-xl hover:bg-black transition-all"
                  >
                    تأكيد الدخول
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPasswordModal(false)}
                    className="px-6 h-14 bg-slate-100 text-slate-400 rounded-2xl font-black text-sm"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #013F3210; border-radius: 20px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #DD6A2920; }
      `}</style>
    </div>
  );
};

export default App;
