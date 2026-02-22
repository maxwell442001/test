
import { Order, OrderStatus, ChatRoom, ChatMessage, Employee, Product } from './types';

export const ORDER_STATUSES: OrderStatus[] = [
  'Received', 'Under Review', 'Confirmed', 'In Preparation', 'Prepared', 
  'Waiting for Courier', 'Handed Over', 'Delivered', 'Cancelled'
];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  'Received': 'تم الاستقبال',
  'Under Review': 'تحت المراجعة',
  'Reviewed': 'تمت المراجعة',
  'Confirmed': 'تم التأكيد',
  'In Preparation': 'جاري التجهيز',
  'Prepared': 'تم التجهيز',
  'Waiting for Courier': 'في انتظار طيار',
  'Handed Over': 'تم التسليم للمندوب',
  'Delivered': 'تم التوصيل',
  'Cancelled': 'تم الإلغاء'
};

export const CUSTOMER_TAGS = [
  'عميل VIP',
  'عميل مستمر',
  'عميل مؤدب',
  'طلبات قيمة',
  'صعب الإرضاء',
  'عميل منتظم'
];

export const MOCK_CUSTOMERS_DB = [
  { name: 'طاهر علوه', accountName: 'taher_alwa_fb', phones: ['01010303303', ''], addresses: ['المنصوره شارع بلاا لاا', ''], tags: ['عميل VIP', 'عميل مستمر', 'طلبات قيمة'], previousOrdersCount: 45, monthlyAverage: 8.5, deliveryFee: 35, defaultDiscount: 10, notes: 'vip مستمر اصناف كتير' },
  { name: 'أحمد علي حسن', accountName: 'ahmed_ali_fb', phones: ['01011223344', '01299887766'], addresses: ['القاهرة، المعادي، شارع 9', 'الجيزة، الشيخ زايد، كمبوند الياسمين'], tags: ['عميل VIP', 'عميل مستمر'], previousOrdersCount: 15, monthlyAverage: 3, deliveryFee: 35, defaultDiscount: 10, notes: 'يفضل التوصيل بعد الساعة 6 مساءً' },
  { name: 'منى محمود', accountName: 'mona_inst', phones: ['01122334455', ''], addresses: ['التجمع الخامس، شارع التسعين', ''], tags: ['عميل منتظم'], previousOrdersCount: 5, monthlyAverage: 1.2, deliveryFee: 50, defaultDiscount: 0, notes: 'بوابة رقم 3' }
];

export const MOCK_PRODUCTS_DB: Product[] = [
  { id: 'p1', name: 'طماطم بلدي', status: 'Available', category: 'خضروات', unitPrices: { Kilo: 15, Piece: 2, Package: 40 }, stockQuantity: 120, minStockAlert: 10, costPrice: 8 },
  { id: 'p2', name: 'خيار صوبة', status: 'Available', category: 'خضروات', unitPrices: { Kilo: 12, Piece: 1.5, Package: 30 }, stockQuantity: 85, minStockAlert: 15, costPrice: 6 },
  { id: 'p3', name: 'مانجو عويس', status: 'Available', category: 'فواكه', unitPrices: { Kilo: 85, Package: 240, Offer: 500 }, stockQuantity: 45, minStockAlert: 5, costPrice: 55 },
  { id: 'p4', name: 'مشروم فريش', status: 'Available', category: 'خضروات', unitPrices: { Package: 45, Kilo: 160 }, stockQuantity: 30, minStockAlert: 5, costPrice: 28 },
  { id: 'p5', name: 'تفاح أحمر سكري', status: 'Available', category: 'فواكه', unitPrices: { Kilo: 65, Piece: 8, Package: 180 }, stockQuantity: 60, minStockAlert: 8, costPrice: 42 }
];

export const MOCK_EMPLOYEES: Employee[] = [
  { id: 'emp-1', name: 'سارة خالد محمود', roles: ['مدير عام', 'مسئول استقبال'], phone: '01011223344', status: 'Active', permissions: { granted: ['All'], denied: [] }, auth: { username: 'sara_admin' }, dates: { joined: '2023-01-01' } },
  { id: 'emp-2', name: 'أحمد علي جابر', roles: ['مسئول تحضير'], phone: '01122334455', status: 'Active', permissions: { granted: ['Prep_View', 'Order_Update'], denied: [] }, auth: { username: 'ahmed_prep' }, dates: { joined: '2023-05-15' } }
];

// إنشاء 15 فاتورة عشوائية (10 أونلاين، 5 فرع)
const generateMockOrders = (): Order[] => {
  const orders: Order[] = [];
  const names = ['أحمد علي', 'منى محمود', 'طاهر علوه', 'ياسر جلال', 'سعاد حسني', 'كمال الشناوي', 'ليلى علوي', 'عادل إمام'];
  const sources = ['WhatsApp', 'Facebook', 'Instagram', 'POS'];
  const statuses: any[] = ['مكتمل', 'مرتجع بالكامل', 'استبدال', 'ناقص (مرتجع جزئي)', 'شكوى'];

  for (let i = 1; i <= 15; i++) {
    const isPOS = i > 10; // آخر 5 فواتير فرع
    const source = isPOS ? 'POS' : sources[Math.floor(Math.random() * 3)];
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const date = new Date();
    // توزيع التواريخ والأوقات
    date.setHours(4 + (i * 1.5), 0, 0, 0); 

    orders.push({
      id: `ord-${100 + i}`,
      invoiceNumber: `${isPOS ? 'POS' : 'INV'}-20240${i}`,
      createdAt: date.toISOString(),
      operationalDay: date.toISOString().split('T')[0],
      status: 'Delivered',
      customer: {
        name: names[i % names.length],
        phones: [`010${1000000 + i}`],
        addresses: ['المنصورة، المشاية السفلى'],
        tags: ['عميل منتظم'],
        previousOrdersCount: i * 2,
        monthlyAverage: 5,
        notes: 'ملاحظات العميل',
        loyaltyPoints: i * 10
      },
      // Added missing description field to fix property 'description' missing error
      items: [
        { id: `i${i}`, productId: 'p1', productName: 'طماطم بلدي', unit: 'Kilo', quantity: 2, unitPrice: 15, description: '' }
      ],
      discount: { type: 'fixed', value: 0, reason: '' },
      metadata: {
        receivingSupervisor: 'سارة خالد',
        orderSource: source,
        deliveryMethod: 'Internal',
        orderTiming: 'Normal',
      },
      evaluation: {
        productQuality: 'جيدة',
        deliverySpeed: 'سريع',
        courierBehavior: 'مؤدب',
        status: status
      },
      timestamps: { received: date.toISOString() }
    });
  }
  return orders;
};

export const MOCK_ORDERS: Order[] = generateMockOrders();

export const MOCK_CHAT_ROOMS: ChatRoom[] = [
  { id: 'gen-1', name: 'الدردشة العامة', type: 'general', lastMessage: 'تم تحديث أهداف اليوم', lastTimestamp: new Date().toISOString(), unreadCount: 3 }
];

export const MOCK_MESSAGES: ChatMessage[] = [
  { id: 'm1', roomId: 'gen-1', senderId: 's1', senderName: 'سارة خالد', senderRole: 'مشرف', content: 'صباح الخير، نبدأ اليوم بتركيز عالي', type: 'text', timestamp: new Date(Date.now() - 7200000).toISOString() }
];