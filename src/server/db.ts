import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { User, Product, Order, Message, Conversation, OrderItem, VendorStats, AdminStats } from '../types';

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DB_DIR, 'marketplace_db.json');

interface Schema {
  users: Record<string, User & { passwordHash: string }>;
  products: Record<string, Product>;
  orders: Record<string, Order>;
  messages: Message[];
  conversations: Record<string, Conversation>;
}

// Simple deterministic hash helper using PBKDF2
export function hashPassword(password: string): string {
  return crypto.pbkdf2Sync(password, 'salt-marketplace-2026', 1000, 64, 'sha512').toString('hex');
}

export function generateUUID(): string {
  return crypto.randomUUID();
}

function getInitialData(): Schema {
  const adminHash = hashPassword('admin123');
  const vendor1Hash = hashPassword('vendor123');
  const vendor2Hash = hashPassword('vendor123');
  const vendor3Hash = hashPassword('vendor123');
  const customerHash = hashPassword('user123');
  const customer2Hash = hashPassword('user123');

  const users: Record<string, User & { passwordHash: string }> = {
    'admin-1': {
      id: 'admin-1',
      email: 'admin@marketplace.com',
      name: 'Platform Root Admin',
      role: 'admin',
      passwordHash: adminHash,
      createdAt: '2026-05-01T08:00:00Z'
    },
    'vendor-1': {
      id: 'vendor-1',
      email: 'aurora@marketplace.com',
      name: 'Aurora Craft Shop',
      role: 'vendor',
      shopName: 'Aurora Crafts',
      shopDescription: 'Beautiful handcrafted pottery, candles, and bespoke home decor.',
      passwordHash: vendor1Hash,
      createdAt: '2026-05-01T10:00:00Z'
    },
    'vendor-2': {
      id: 'vendor-2',
      email: 'nova@marketplace.com',
      name: 'Nova Tech Labs',
      role: 'vendor',
      shopName: 'Nova Technologies',
      shopDescription: 'Cutting-edge electronics, smart gear, and high-performance tech accessories.',
      passwordHash: vendor2Hash,
      createdAt: '2026-05-02T11:00:00Z'
    },
    'vendor-3': {
      id: 'vendor-3',
      email: 'velvet@marketplace.com',
      name: 'Velvet Threads',
      role: 'vendor',
      shopName: 'Velvet Apparel',
      shopDescription: 'Premium minimalist clothing, ethical apparel, and designer wear.',
      passwordHash: vendor3Hash,
      createdAt: '2026-05-03T09:00:00Z'
    },
    'customer-1': {
      id: 'customer-1',
      email: 'user@marketplace.com',
      name: 'John Doe',
      role: 'customer',
      passwordHash: customerHash,
      createdAt: '2026-05-10T14:30:00Z'
    },
    'customer-2': {
      id: 'customer-2',
      email: 'alice@marketplace.com',
      name: 'Alice Smith',
      role: 'customer',
      passwordHash: customer2Hash,
      createdAt: '2026-05-12T10:15:00Z'
    }
  };

  const products: Record<string, Product> = {
    'prod-101': {
      id: 'prod-101',
      name: 'Ceramic Matcha Bowl Set',
      description: 'Handcrafted ceramic chawan bowl with bamboo whisk and scoop, glazed in a soft forest green.',
      price: 45.00,
      imageUrl: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
      category: 'Handmade Crafts',
      stock: 12,
      vendorId: 'vendor-1',
      vendorName: 'Aurora Crafts',
      rating: 4.8,
      reviewsCount: 34,
      createdAt: '2026-05-01T12:00:00Z'
    },
    'prod-102': {
      id: 'prod-102',
      name: 'Organic Soy Wax Candle',
      description: 'Slow-burning scented soy wax candle in a custom concrete vessel. Sandalwood & Cedar scent.',
      price: 24.00,
      imageUrl: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
      category: 'Home Decor',
      stock: 4, // low stock!
      vendorId: 'vendor-1',
      vendorName: 'Aurora Crafts',
      rating: 4.5,
      reviewsCount: 18,
      createdAt: '2026-05-02T13:00:00Z'
    },
    'prod-103': {
      id: 'prod-103',
      name: 'Handwoven Macrame Wall Tapestry',
      description: 'Stunning cotton macrame hanging on natural birchwood drift, perfect for cozying up living spaces.',
      price: 36.00,
      imageUrl: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
      category: 'Home Decor',
      stock: 22,
      vendorId: 'vendor-1',
      vendorName: 'Aurora Crafts',
      rating: 4.9,
      reviewsCount: 41,
      createdAt: '2026-05-03T10:00:00Z'
    },
    'prod-201': {
      id: 'prod-201',
      name: 'Wireless ANC Headphones P60',
      description: 'High-fidelity audio with active noise cancelling, ultra-plush earcups, and 45-hour battery life.',
      price: 139.00,
      imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
      category: 'Tech & Gadgets',
      stock: 8,
      vendorId: 'vendor-2',
      vendorName: 'Nova Technologies',
      rating: 4.7,
      reviewsCount: 52,
      createdAt: '2026-05-02T15:00:00Z'
    },
    'prod-202': {
      id: 'prod-202',
      name: 'Minimalist Walnut Charging Dock',
      description: 'Bespoke walnut wood qi wireless charger with sandblasted anodized aluminum trim.',
      price: 59.00,
      imageUrl: 'https://images.unsplash.com/photo-1622445262465-2481c4574875?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
      category: 'Tech & Gadgets',
      stock: 2, // low stock!
      vendorId: 'vendor-2',
      vendorName: 'Nova Technologies',
      rating: 4.3,
      reviewsCount: 15,
      createdAt: '2026-05-04T09:00:00Z'
    },
    'prod-203': {
      id: 'prod-203',
      name: 'Premium Mechanical Keyboard (65%)',
      description: 'Hot-swappable linear switches, doubleshot PBT keycaps, and solid CNC aluminum case.',
      price: 110.00,
      imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
      category: 'Tech & Gadgets',
      stock: 15,
      vendorId: 'vendor-2',
      vendorName: 'Nova Technologies',
      rating: 4.6,
      reviewsCount: 29,
      createdAt: '2026-05-05T14:00:00Z'
    },
    'prod-301': {
      id: 'prod-301',
      name: 'Organic Cotton Boxy Tee',
      description: 'Thick 240GSM combed organic cotton with a comfortable modern fit. Retains shape and softness.',
      price: 28.00,
      imageUrl: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
      category: 'Fashion & Apparel',
      stock: 35,
      vendorId: 'vendor-3',
      vendorName: 'Velvet Apparel',
      rating: 4.2,
      reviewsCount: 12,
      createdAt: '2026-05-03T11:00:00Z'
    },
    'prod-302': {
      id: 'prod-302',
      name: 'Unisex Knit Alpaca Pullover',
      description: 'Handmade knit sweater crafted with ethically sourced baby-alpaca fibers, warm and incredibly soft.',
      price: 79.00,
      imageUrl: 'https://images.unsplash.com/photo-1517423568366-8b83523034fd?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
      category: 'Fashion & Apparel',
      stock: 14,
      vendorId: 'vendor-3',
      vendorName: 'Velvet Apparel',
      rating: 4.4,
      reviewsCount: 25,
      createdAt: '2026-05-06T16:00:00Z'
    },
    'prod-303': {
      id: 'prod-303',
      name: 'Leather Chelsea Boots',
      description: 'Full-grain oiled cowhide leather, custom Goodyear welt, and soft leather inner lining.',
      price: 125.00,
      imageUrl: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
      category: 'Fashion & Apparel',
      stock: 6,
      vendorId: 'vendor-3',
      vendorName: 'Velvet Apparel',
      rating: 4.8,
      reviewsCount: 31,
      createdAt: '2026-05-07T12:00:00Z'
    }
  };

  const orders: Record<string, Order> = {
    'ord_401': {
      id: 'ord_401',
      customerId: 'customer-1',
      customerName: 'John Doe',
      items: [
        { productId: 'prod-101', name: 'Ceramic Matcha Bowl Set', price: 45.00, quantity: 1, imageUrl: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
        { productId: 'prod-102', name: 'Organic Soy Wax Candle', price: 24.00, quantity: 2, imageUrl: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' }
      ],
      totalAmount: 93.00,
      status: 'delivered',
      shippingAddress: '123 Main St, Springfield, IL 62701',
      paymentStatus: 'paid',
      paymentMethod: 'Credit Card',
      vendorIds: ['vendor-1'],
      createdAt: '2026-05-15T14:00:00Z'
    },
    'ord_402': {
      id: 'ord_402',
      customerId: 'customer-2',
      customerName: 'Alice Smith',
      items: [
        { productId: 'prod-201', name: 'Wireless ANC Headphones P60', price: 139.00, quantity: 1, imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
        { productId: 'prod-301', name: 'Organic Cotton Boxy Tee', price: 28.00, quantity: 1, imageUrl: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' }
      ],
      totalAmount: 167.00,
      status: 'shipped',
      shippingAddress: '456 Oak Lane, Chicago, IL 60611',
      paymentStatus: 'paid',
      paymentMethod: 'PayPal',
      vendorIds: ['vendor-2', 'vendor-3'],
      createdAt: '2026-06-02T10:30:00Z'
    },
    'ord_403': {
      id: 'ord_403',
      customerId: 'customer-1',
      customerName: 'John Doe',
      items: [
        { productId: 'prod-202', name: 'Minimalist Walnut Charging Dock', price: 59.00, quantity: 1, imageUrl: 'https://images.unsplash.com/photo-1622445262465-2481c4574875?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' }
      ],
      totalAmount: 59.00,
      status: 'processing',
      shippingAddress: '123 Main St, Springfield, IL 62701',
      paymentStatus: 'paid',
      paymentMethod: 'Apple Pay',
      vendorIds: ['vendor-2'],
      createdAt: '2026-06-12T09:15:00Z'
    },
    'ord_404': {
      id: 'ord_404',
      customerId: 'customer-2',
      customerName: 'Alice Smith',
      items: [
        { productId: 'prod-103', name: 'Handwoven Macrame Wall Tapestry', price: 36.00, quantity: 1, imageUrl: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' }
      ],
      totalAmount: 36.00,
      status: 'pending',
      shippingAddress: '456 Oak Lane, Chicago, IL 60611',
      paymentStatus: 'pending',
      paymentMethod: 'Credit Card',
      vendorIds: ['vendor-1'],
      createdAt: '2026-06-14T17:10:00Z'
    }
  };

  const conversations: Record<string, Conversation> = {
    'customer-1_vendor-1': {
      id: 'customer-1_vendor-1',
      customerId: 'customer-1',
      customerName: 'John Doe',
      vendorId: 'vendor-1',
      vendorName: 'Aurora Crafts',
      lastMessageText: 'Can I request custom colors for the macrame hanging?',
      lastMessageTime: '2026-06-14T12:00:00Z',
      unreadCountCustomer: 0,
      unreadCountVendor: 1
    }
  };

  const messages: Message[] = [
    {
      id: 'msg-1',
      senderId: 'customer-1',
      senderName: 'John Doe',
      receiverId: 'vendor-1',
      receiverName: 'Aurora Crafts',
      productId: 'prod-103',
      productName: 'Handwoven Macrame Wall Tapestry',
      content: 'Can I request custom colors for the macrame hanging?',
      createdAt: '2026-06-14T12:00:00Z',
      read: false
    }
  ];

  return { users, products, orders, messages, conversations };
}

export class Database {
  private data: Schema;

  constructor() {
    this.data = getInitialData();
    this.init();
  }

  private init() {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
        // Ensure conversations exist if older DB structure is loaded
        if (!this.data.conversations) {
          this.data.conversations = {};
        }
      } else {
        this.save();
      }
    } catch (e) {
      console.error('Error initializing database file, running in memory:', e);
    }
  }

  private save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Error saving database:', e);
    }
  }

  // --- Users Operations ---
  public getUsers() {
    return Object.values(this.data.users).map(u => {
      const { passwordHash, ...rest } = u;
      return rest;
    });
  }

  public findUserById(id: string) {
    const user = this.data.users[id];
    if (!user) return null;
    const { passwordHash, ...rest } = user;
    return rest;
  }

  public findUserByEmail(email: string) {
    const user = Object.values(this.data.users).find(u => u.email.toLowerCase() === email.toLowerCase());
    return user || null;
  }

  public createUser(email: string, name: string, role: 'customer' | 'vendor' | 'admin', passwordHash: string, shopName?: string, shopDescription?: string) {
    const id = generateUUID();
    const newUser = {
      id,
      email,
      name,
      role,
      shopName,
      shopDescription,
      passwordHash,
      createdAt: new Date().toISOString()
    };
    this.data.users[id] = newUser;
    this.save();
    const { passwordHash: _, ...userWithoutPassword } = newUser;
    return userWithoutPassword;
  }

  public updateVendorProfile(id: string, shopName: string, shopDescription: string) {
    const user = this.data.users[id];
    if (user && user.role === 'vendor') {
      user.shopName = shopName;
      user.shopDescription = shopDescription;
      this.data.users[id] = user;
      
      // Update vendor names across their products to stay synchronized
      Object.values(this.data.products).forEach(prod => {
        if (prod.vendorId === id) {
          prod.vendorName = shopName;
        }
      });

      this.save();
      const { passwordHash: _, ...userWithoutPassword } = user;
      return userWithoutPassword;
    }
    return null;
  }

  // --- Products Operations ---
  public getProducts() {
    return Object.values(this.data.products);
  }

  public findProductById(id: string) {
    return this.data.products[id] || null;
  }

  public createProduct(vendorId: string, vendorName: string, p: Omit<Product, 'id' | 'vendorId' | 'vendorName' | 'rating' | 'reviewsCount' | 'createdAt'>) {
    const id = generateUUID();
    const newProduct: Product = {
      ...p,
      id,
      vendorId,
      vendorName,
      rating: 5.0,
      reviewsCount: 0,
      createdAt: new Date().toISOString()
    };
    this.data.products[id] = newProduct;
    this.save();
    return newProduct;
  }

  public updateProduct(id: string, vendorId: string, p: Partial<Omit<Product, 'id' | 'vendorId' | 'vendorName'>>) {
    const prod = this.data.products[id];
    if (!prod || prod.vendorId !== vendorId) return null;
    const updated = { ...prod, ...p } as Product;
    this.data.products[id] = updated;
    this.save();
    return updated;
  }

  public deleteProduct(id: string, vendorId: string) {
    const prod = this.data.products[id];
    if (!prod || prod.vendorId !== vendorId) return false;
    delete this.data.products[id];
    this.save();
    return true;
  }

  // --- Orders Operations ---
  public getOrders() {
    return Object.values(this.data.orders);
  }

  public findOrderById(id: string) {
    return this.data.orders[id] || null;
  }

  public createOrder(customerId: string, customerName: string, items: OrderItem[], totalAmount: number, shippingAddress: string, paymentMethod: string) {
    const id = 'ord_' + generateUUID().slice(0, 8);
    
    // Extract vendorIds
    const vendorIdsSet = new Set<string>();
    items.forEach(item => {
      const prod = this.findProductById(item.productId);
      if (prod) {
        vendorIdsSet.add(prod.vendorId);
        // Decrease stock
        prod.stock = Math.max(0, prod.stock - item.quantity);
      }
    });

    const newOrder: Order = {
      id,
      customerId,
      customerName,
      items,
      totalAmount,
      status: 'pending',
      shippingAddress,
      paymentStatus: 'pending',
      paymentMethod,
      vendorIds: Array.from(vendorIdsSet),
      createdAt: new Date().toISOString()
    };

    this.data.orders[id] = newOrder;
    this.save();
    return newOrder;
  }

  public updateOrderStatus(id: string, status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled') {
    const order = this.data.orders[id];
    if (!order) return null;
    order.status = status;
    this.save();
    return order;
  }

  public updateOrderPaymentStatus(id: string, paymentStatus: 'pending' | 'paid' | 'failed') {
    const order = this.data.orders[id];
    if (!order) return null;
    order.paymentStatus = paymentStatus;
    if (paymentStatus === 'paid' && order.status === 'pending') {
      order.status = 'processing';
    }
    this.save();
    return order;
  }

  // --- Messages & Customer Interactions ---
  public getMessagesForUser(userId: string) {
    return this.data.messages.filter(m => m.senderId === userId || m.receiverId === userId);
  }

  public getMessagesForConversation(convId: string) {
    const parts = convId.split('_');
    if (parts.length !== 2) return [];
    const [cId, vId] = parts;
    return this.data.messages.filter(m => 
      (m.senderId === cId && m.receiverId === vId) || 
      (m.senderId === vId && m.receiverId === cId)
    ).sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  public getConversationsForUser(userId: string, role: string) {
    return Object.values(this.data.conversations).filter(c => 
      role === 'customer' ? c.customerId === userId : c.vendorId === userId
    ).sort((a,b) => new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime());
  }

  public createMessage(senderId: string, senderName: string, receiverId: string, receiverName: string, content: string, productId?: string, productName?: string) {
    // Determine customer vs vendor
    const sender = this.data.users[senderId];
    const receiver = this.data.users[receiverId];
    
    let customerId = '';
    let customerName = '';
    let vendorId = '';
    let vendorName = '';

    if (sender && sender.role === 'customer') {
      customerId = senderId;
      customerName = senderName;
      vendorId = receiverId;
      vendorName = receiverName;
    } else {
      customerId = receiverId;
      customerName = receiverName;
      vendorId = senderId;
      vendorName = senderName;
    }

    const conversationId = `${customerId}_${vendorId}`;
    const messageId = generateUUID();
    const createdAt = new Date().toISOString();

    const newMessage: Message = {
      id: messageId,
      senderId,
      senderName,
      receiverId,
      receiverName,
      productId,
      productName,
      content,
      createdAt,
      read: false
    };

    this.data.messages.push(newMessage);

    // Update conversation
    const prevConv = this.data.conversations[conversationId];
    this.data.conversations[conversationId] = {
      id: conversationId,
      customerId,
      customerName,
      vendorId,
      vendorName,
      lastMessageText: content,
      lastMessageTime: createdAt,
      unreadCountCustomer: prevConv 
        ? (sender.role === 'vendor' ? prevConv.unreadCountCustomer + 1 : 0) 
        : (sender.role === 'vendor' ? 1 : 0),
      unreadCountVendor: prevConv 
        ? (sender.role === 'customer' ? prevConv.unreadCountVendor + 1 : 0) 
        : (sender.role === 'customer' ? 1 : 0)
    };

    this.save();
    return newMessage;
  }

  public markConversationRead(convId: string, readerRole: 'customer' | 'vendor') {
    const conv = this.data.conversations[convId];
    if (conv) {
      if (readerRole === 'customer') {
        conv.unreadCountCustomer = 0;
      } else {
        conv.unreadCountVendor = 0;
      }
      
      // Also mark messages as read
      const parts = convId.split('_');
      const [cId, vId] = parts;
      this.data.messages.forEach(m => {
        if (readerRole === 'customer' && m.senderId === vId && m.receiverId === cId) {
          m.read = true;
        } else if (readerRole === 'vendor' && m.senderId === cId && m.receiverId === vId) {
          m.read = true;
        }
      });

      this.save();
    }
  }

  // --- Statistics Helpers ---
  public getVendorStats(vendorId: string): VendorStats {
    const vendorProducts = this.getProducts().filter(p => p.vendorId === vendorId);
    const vendorProductIds = vendorProducts.map(p => p.id);
    const vendorOrders = this.getOrders().filter(o => 
      o.vendorIds.includes(vendorId) && o.paymentStatus === 'paid'
    );

    let totalSales = 0;
    let totalOrders = vendorOrders.length;
    let lowStockCount = vendorProducts.filter(p => p.stock <= 5).length;

    const ordersByStatus = {
      pending: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0
    };

    // Calculate product items belonging to this vendor
    vendorOrders.forEach(order => {
      ordersByStatus[order.status]++;
      order.items.forEach(item => {
        if (vendorProductIds.includes(item.productId)) {
          totalSales += item.price * item.quantity;
        }
      });
    });

    // Create a dynamic list of sales aggregated by recent dates (last 7 days)
    const recentSalesMap: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      recentSalesMap[dateStr] = 0;
    }

    vendorOrders.forEach(order => {
      const dateStr = new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (recentSalesMap[dateStr] !== undefined) {
        let orderVendorAmount = 0;
        order.items.forEach(item => {
          if (vendorProductIds.includes(item.productId)) {
            orderVendorAmount += item.price * item.quantity;
          }
        });
        recentSalesMap[dateStr] += orderVendorAmount;
      }
    });

    const recentSales = Object.entries(recentSalesMap).map(([date, amount]) => ({
      date,
      amount: Number(amount.toFixed(2))
    }));

    return {
      totalSales: Number(totalSales.toFixed(2)),
      totalOrders,
      totalProducts: vendorProducts.length,
      lowStockCount,
      recentSales,
      ordersByStatus
    };
  }

  public getAdminStats(): AdminStats {
    const allProducts = this.getProducts();
    const allOrders = this.getOrders();
    const allUsers = Object.values(this.data.users);

    const totalRevenue = allOrders
      .filter(o => o.paymentStatus === 'paid')
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const totalVendors = allUsers.filter(u => u.role === 'vendor').length;
    const totalCustomers = allUsers.filter(u => u.role === 'customer').length;
    const totalProducts = allProducts.length;
    const totalOrders = allOrders.length;

    const recentOrders = allOrders
      .sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
      .map(o => ({
        id: o.id,
        customerName: o.customerName,
        totalAmount: o.totalAmount,
        status: o.status,
        createdAt: o.createdAt
      }));

    // Calculate category distribution
    const catMap: Record<string, number> = {};
    allProducts.forEach(p => {
      catMap[p.category] = (catMap[p.category] || 0) + 1;
    });

    const categoryDistribution = Object.entries(catMap).map(([name, value]) => ({
      name,
      value
    }));

    return {
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalVendors,
      totalCustomers,
      totalProducts,
      totalOrders,
      recentOrders,
      categoryDistribution
    };
  }
}

export const dbInstance = new Database();
