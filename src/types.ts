export type UserRole = 'customer' | 'vendor' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  shopName?: string;
  shopDescription?: string;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  category: string;
  stock: number;
  vendorId: string;
  vendorName: string;
  rating: number;
  reviewsCount: number;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
}

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid' | 'failed';

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  shippingAddress: string;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  vendorIds: string[]; // Vendors involved in this order
  createdAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  receiverName: string;
  productId?: string;
  productName?: string;
  content: string;
  createdAt: string;
  read: boolean;
}

export interface Conversation {
  id: string; // combination of customerId_vendorId
  customerId: string;
  customerName: string;
  vendorId: string;
  vendorName: string;
  lastMessageText: string;
  lastMessageTime: string;
  unreadCountCustomer: number;
  unreadCountVendor: number;
}

export interface VendorStats {
  totalSales: number;
  totalOrders: number;
  totalProducts: number;
  lowStockCount: number;
  recentSales: { date: string; amount: number }[];
  ordersByStatus: {
    pending: number;
    processing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
  };
}

export interface AdminStats {
  totalRevenue: number;
  totalVendors: number;
  totalCustomers: number;
  totalProducts: number;
  totalOrders: number;
  recentOrders: { id: string; customerName: string; totalAmount: number; status: string; createdAt: string }[];
  categoryDistribution: { name: string; value: number }[];
}
