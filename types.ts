

export type OrderStatus = 
  | 'Received' 
  | 'Under Review'
  | 'Reviewed' 
  | 'Confirmed'
  | 'In Preparation' 
  | 'Prepared' 
  | 'Waiting for Courier' 
  | 'Handed Over' 
  | 'Delivered' 
  | 'Cancelled';

export type UserRole = 'SuperAdmin' | 'Supervisor' | 'Preparation' | 'QA' | 'Courier' | 'Management' | 'GeneralManager';
export type FinalInvoiceStatus = 'Completed' | 'Partial' | 'Replacement' | 'Returned' | 'Cancelled' | 'Complaint' | 'مكتمل' | 'مرتجع بالكامل' | 'استبدال' | 'ناقص (مرتجع جزئي)' | 'شكوى';
export type PaymentMethod = 'Cash' | 'Vodafone Cash' | 'InstaPay' | 'Visa';

export interface Product {
  id: string;
  name: string;
  status: 'Available' | 'Out of Stock' | 'Hidden';
  category: string;
  unitPrices: Partial<Record<UnitType, number>>;
  stockQuantity: number; // جديد: كمية المخزون
  minStockAlert: number; // جديد: حد الطلب
  costPrice: number;    // جديد: سعر التكلفة
  offerDescription?: string;
  note?: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  companyName?: string;
  balance: number; // مديونية المورد
  category: string;
}

export interface PurchaseInvoice {
  id: string;
  invoiceNumber: string;
  supplierId: string;
  supplierName: string;
  date: string;
  items: Array<{
    productId: string;
    productName: string;
    quantity: number;
    costPrice: number;
    unit: string;
  }>;
  totalAmount: number;
  paidAmount: number;
  paymentMethod: PaymentMethod;
}

export interface TreasuryTransaction {
  id: string;
  type: 'Income' | 'Expense';
  category: 'Sales' | 'Purchases' | 'Salary' | 'Rent' | 'Utilities' | 'Maintenance' | 'Other';
  amount: number;
  date: string;
  description: string;
  createdBy: string;
  referenceId?: string; // ID الفاتورة المرتبطة إن وجد
}

export type UnitType = 'Piece' | 'Kilo' | 'Basket' | 'Package' | 'Offer';

// Adding missing types for system-wide consistency
export type CustomerTag = string;

export interface Customer {
  id?: string;
  customerCode?: number;
  name: string;
  accountName?: string;
  phones: string[];
  addresses: string[];
  tags: CustomerTag[];
  previousOrdersCount: number;
  monthlyAverage: number;
  notes: string;
  deliveryFee?: number;
  defaultDiscount?: number;
  loyaltyPoints?: number;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  unit: UnitType;
  description: string;
  quantity: number;
  unitPrice: number;
  note?: string;
  availability?: string;
}

export interface Order {
  id: string;
  invoiceNumber: string;
  createdAt: string;
  operationalDay: string;
  status: OrderStatus;
  customer: Customer;
  items: OrderItem[];
  discount: { type: 'fixed' | 'percentage'; value: number; reason: string; };
  metadata: {
    receivingSupervisor: string;
    preparingStaff?: string;
    deliveryMethod: 'Internal' | 'Shipping Company';
    courierName?: string;
    courierPhone?: string;
    orderSource: string;
    isPaidByCourier?: boolean;
    paymentMethod?: PaymentMethod;
    marketingCampaign?: string | string[];
    orderTiming: string;
    orderTimingValue?: string;
    loyaltyDiscountUsed?: number;
    /* Fix: Added missing properties to metadata to fix POS errors and support financial adjustments */
    manualAdjustment?: { amount: number; reason: string };
    changeDiscount?: number;
  };
  // Added optional note fields to evaluation type to fix TypeScript errors in History/OrderHistory views
  evaluation?: {
    productQuality: string;
    productQualityNote?: string;
    deliverySpeed: string;
    deliverySpeedNote?: string;
    courierBehavior: string;
    courierBehaviorNote?: string;
    status: FinalInvoiceStatus;
  };
  timestamps: { 
    received: string; 
    preparationStarted?: string; 
    prepared?: string; 
    delivered?: string; 
  };
}

export interface Employee {
  id: string;
  name: string;
  roles: string[];
  phone: string;
  status: 'Active' | 'Suspended';
  permissions: { granted: string[]; denied: string[] };
  auth: { username: string; password?: string };
  dates: { joined: string; separated?: string };
}

export interface ChatRoom {
  id: string;
  name: string;
  type: 'general' | 'role' | 'order';
  orderId?: string;
  lastMessage?: string;
  lastTimestamp?: string;
  unreadCount: number;
}

export type MessageType = 'text' | 'audio' | 'file';

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  content: string;
  type: MessageType;
  timestamp: string;
  isUrgent?: boolean;
}