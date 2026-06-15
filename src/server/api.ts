import { Router, Response } from 'express';
import { dbInstance, hashPassword } from './db';
import { authenticate, authorize, AuthenticatedRequest, signToken } from './auth';
import { OrderStatus, PaymentStatus } from '../types';

const apiRouter = Router();

// ==========================================
// AUTHENTICATION ENDPOINTS
// ==========================================

// Register
apiRouter.post('/auth/register', (req, res) => {
  const { email, password, name, role, shopName, shopDescription } = req.body;

  if (!email || !password || !name || !role) {
    res.status(400).json({ error: 'All fields (email, password, name, role) are required' });
    return;
  }

  if (!['customer', 'vendor'].includes(role)) {
    res.status(400).json({ error: 'Invalid role. Must be "customer" or "vendor"' });
    return;
  }

  // Double email check
  const existingUser = dbInstance.findUserByEmail(email);
  if (existingUser) {
    res.status(400).json({ error: 'A user with this email already exists' });
    return;
  }

  if (role === 'vendor' && !shopName) {
    res.status(400).json({ error: 'Shop name is required for vendor registration' });
    return;
  }

  const passwordHash = hashPassword(password);
  const user = dbInstance.createUser(
    email.toLowerCase(),
    name,
    role,
    passwordHash,
    shopName,
    shopDescription
  );

  const token = signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    name: user.name
  });

  res.status(201).json({ user, token });
});

// Login
apiRouter.post('/auth/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }

  const user = dbInstance.findUserByEmail(email);
  if (!user) {
    res.status(400).json({ error: 'Invalid email or password' });
    return;
  }

  const inputHash = hashPassword(password);
  if (user.passwordHash !== inputHash) {
    res.status(400).json({ error: 'Invalid email or password' });
    return;
  }

  const token = signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    name: user.name
  });

  const { passwordHash, ...safeUser } = user;
  res.json({ user: safeUser, token });
});

// Verify JWT & return profile
apiRouter.get('/auth/me', authenticate as any, (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(404).json({ error: 'Not authenticated' });
    return;
  }
  const user = dbInstance.findUserById(req.user.userId);
  if (!user) {
    res.status(404).json({ error: 'User profile not found' });
    return;
  }
  res.json({ user });
});


// ==========================================
// PRODUCT ENDPOINTS
// ==========================================

// Get all products (with search / category filters)
apiRouter.get('/products', (req, res) => {
  const { category, search, vendorId } = req.query;
  let products = dbInstance.getProducts();

  if (category) {
    products = products.filter(p => p.category.toLowerCase() === (category as string).toLowerCase());
  }

  if (vendorId) {
    products = products.filter(p => p.vendorId === (vendorId as string));
  }

  if (search) {
    const q = (search as string).toLowerCase();
    products = products.filter(p => 
      p.name.toLowerCase().includes(q) || 
      p.description.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  }

  res.json(products);
});

// Get single product
apiRouter.get('/products/:id', (req, res) => {
  const product = dbInstance.findProductById(req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  res.json(product);
});

// Create product (Vendor only)
apiRouter.post('/products', authenticate as any, authorize(['vendor']) as any, (req: AuthenticatedRequest, res) => {
  const { name, description, price, imageUrl, category, stock } = req.body;
  const vendor = req.user!;

  if (!name || !description || price === undefined || !imageUrl || !category || stock === undefined) {
    res.status(400).json({ error: 'All fields are required to create a product' });
    return;
  }

  if (Number(price) <= 0 || Number(stock) < 0) {
    res.status(400).json({ error: 'Price must be positive and stock cannot be negative' });
    return;
  }

  // Lookup the actual vendor shopName
  const vendorProfile = dbInstance.findUserById(vendor.userId);
  const shopName = vendorProfile?.shopName || vendor.name;

  const product = dbInstance.createProduct(vendor.userId, shopName, {
    name,
    description,
    price: Number(price),
    imageUrl,
    category,
    stock: Number(stock)
  });

  res.status(201).json(product);
});

// Update product (Vendor only)
apiRouter.put('/products/:id', authenticate as any, authorize(['vendor']) as any, (req: AuthenticatedRequest, res) => {
  const vendor = req.user!;
  const product = dbInstance.findProductById(req.params.id);

  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  if (product.vendorId !== vendor.userId) {
    res.status(403).json({ error: 'Unauthorized: This product does not belong to your shop' });
    return;
  }

  const { name, description, price, imageUrl, category, stock } = req.body;
  const updates: any = {};

  if (name !== undefined) updates.name = name;
  if (description !== undefined) updates.description = description;
  if (price !== undefined) {
    if (Number(price) <= 0) {
      res.status(400).json({ error: 'Price must be positive' });
      return;
    }
    updates.price = Number(price);
  }
  if (imageUrl !== undefined) updates.imageUrl = imageUrl;
  if (category !== undefined) updates.category = category;
  if (stock !== undefined) {
    if (Number(stock) < 0) {
      res.status(400).json({ error: 'Stock cannot be negative' });
      return;
    }
    updates.stock = Number(stock);
  }

  const updatedProduct = dbInstance.updateProduct(req.params.id, vendor.userId, updates);
  res.json(updatedProduct);
});

// Delete product (Vendor or Admin)
apiRouter.delete('/products/:id', authenticate as any, authorize(['vendor', 'admin']) as any, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const product = dbInstance.findProductById(req.params.id);

  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  if (user.role === 'vendor' && product.vendorId !== user.userId) {
    res.status(403).json({ error: 'Unauthorized: This product does not belong to your shop' });
    return;
  }

  dbInstance.deleteProduct(req.params.id, product.vendorId);
  res.json({ message: 'Product deleted successfully' });
});


// ==========================================
// ORDER ENDPOINTS
// ==========================================

// Create order (Customer only)
apiRouter.post('/orders', authenticate as any, authorize(['customer']) as any, (req: AuthenticatedRequest, res) => {
  const { items, totalAmount, shippingAddress, paymentMethod } = req.body;
  const customer = req.user!;

  if (!items || !Array.isArray(items) || items.length === 0 || !shippingAddress || !paymentMethod) {
    res.status(400).json({ error: 'Invalid order request parameters' });
    return;
  }

  // Verify stock before placing order
  for (const item of items) {
    const p = dbInstance.findProductById(item.productId);
    if (!p) {
      res.status(400).json({ error: `Product '${item.name}' no longer exists` });
      return;
    }
    if (p.stock < item.quantity) {
      res.status(400).json({ error: `Insufficient stock for product '${p.name}'. Only ${p.stock} units remaining.` });
      return;
    }
  }

  const order = dbInstance.createOrder(
    customer.userId,
    customer.name,
    items,
    Number(totalAmount),
    shippingAddress,
    paymentMethod
  );

  res.status(201).json(order);
});

// Get orders (Role-based filtering)
apiRouter.get('/orders', authenticate as any, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const allOrders = dbInstance.getOrders();

  if (user.role === 'admin') {
    res.json(allOrders);
  } else if (user.role === 'customer') {
    const customerOrders = allOrders.filter(o => o.customerId === user.userId);
    res.json(customerOrders);
  } else if (user.role === 'vendor') {
    // Return orders containing products from this vendor
    const vendorOrders = allOrders.filter(o => o.vendorIds.includes(user.userId));
    
    // For vendors, filter the order item list to only show items belonging to them
    const customizedOrders = vendorOrders.map(o => {
      const vendorItems = o.items.filter(item => {
        const prod = dbInstance.findProductById(item.productId);
        return prod?.vendorId === user.userId;
      });
      
      const vendorTotal = vendorItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);
      
      return {
        ...o,
        items: vendorItems,
        totalAmount: vendorTotal // specific to this vendor
      };
    });
    
    res.json(customizedOrders);
  }
});

// Update order status (Vendor or Admin)
apiRouter.put('/orders/:id/status', authenticate as any, authorize(['vendor', 'admin']) as any, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const { status } = req.body;

  if (!status || !['pending', 'processing', 'shipped', 'delivered', 'cancelled'].includes(status)) {
    res.status(400).json({ error: 'Invalid order status value' });
    return;
  }

  const order = dbInstance.findOrderById(req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  if (user.role === 'vendor' && !order.vendorIds.includes(user.userId)) {
    res.status(403).json({ error: 'Forbidden: This order does not contain any of your products' });
    return;
  }

  const updatedOrder = dbInstance.updateOrderStatus(req.params.id, status as OrderStatus);
  res.json(updatedOrder);
});

// Simulate checkout payment details processing
apiRouter.put('/orders/:id/payment', authenticate as any, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const { paymentStatus } = req.body;

  if (!paymentStatus || !['pending', 'paid', 'failed'].includes(paymentStatus)) {
    res.status(400).json({ error: 'Invalid payment status' });
    return;
  }

  const order = dbInstance.findOrderById(req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  if (user.role !== 'admin' && order.customerId !== user.userId) {
    res.status(403).json({ error: 'Unauthorized payment modification' });
    return;
  }

  const updatedOrder = dbInstance.updateOrderPaymentStatus(req.params.id, paymentStatus as PaymentStatus);
  res.json(updatedOrder);
});


// ==========================================
// MESSAGES & CUSTOMER CONVERSATION ENDPOINTS
// ==========================================

// Get conversation lists
apiRouter.get('/conversations', authenticate as any, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const convs = dbInstance.getConversationsForUser(user.userId, user.role);
  res.json(convs);
});

// Get complete history of single conversation, mark as read
apiRouter.get('/conversations/:id/messages', authenticate as any, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const conversationId = req.params.id;
  const parts = conversationId.split('_');

  if (parts.length !== 2) {
    res.status(400).json({ error: 'Invalid conversation identity scheme' });
    return;
  }

  const [customerId, vendorId] = parts;
  if (user.userId !== customerId && user.userId !== vendorId) {
    res.status(403).json({ error: 'Access denied to this conversation' });
    return;
  }

  const msgs = dbInstance.getMessagesForConversation(conversationId);
  dbInstance.markConversationRead(conversationId, user.role as 'customer' | 'vendor');

  res.json(msgs);
});

// Submit a message (Customer-Vendor bridge)
apiRouter.post('/messages', authenticate as any, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const { receiverId, receiverName, content, productId, productName } = req.body;

  if (!receiverId || !receiverName || !content) {
    res.status(400).json({ error: 'Recipient ID, recipient name, and content are required' });
    return;
  }

  if (user.userId === receiverId) {
    res.status(400).json({ error: 'Cannot message yourself' });
    return;
  }

  const rUser = dbInstance.findUserById(receiverId);
  if (!rUser) {
    res.status(400).json({ error: 'Recipient user does not exist' });
    return;
  }

  // Cross checks roles (Make sure customer talks to vendor, and vice versa)
  if (user.role === rUser.role) {
    res.status(400).json({ error: 'Messages can only span between Customers and Vendors' });
    return;
  }

  const msg = dbInstance.createMessage(
    user.userId,
    user.name,
    receiverId,
    receiverName,
    content,
    productId,
    productName
  );

  res.status(201).json(msg);
});


// ==========================================
// INTEGRATED STATISTICS & METRICS ENDPOINTS
// ==========================================

// Vendor dashboard values
apiRouter.get('/vendor/stats', authenticate as any, authorize(['vendor']) as any, (req: AuthenticatedRequest, res) => {
  const vendor = req.user!;
  const stats = dbInstance.getVendorStats(vendor.userId);
  res.json(stats);
});

// Update vendor shop settings
apiRouter.put('/vendor/profile', authenticate as any, authorize(['vendor']) as any, (req: AuthenticatedRequest, res) => {
  const vendor = req.user!;
  const { shopName, shopDescription } = req.body;

  if (!shopName || !shopDescription) {
    res.status(400).json({ error: 'Shop name and shop description are required' });
    return;
  }

  const updatedProfile = dbInstance.updateVendorProfile(vendor.userId, shopName, shopDescription);
  if (!updatedProfile) {
    res.status(400).json({ error: 'Failed to update vendor settings' });
    return;
  }

  res.json(updatedProfile);
});

// Admin dashboard statistics
apiRouter.get('/admin/stats', authenticate as any, authorize(['admin']) as any, (req: AuthenticatedRequest, res) => {
  const stats = dbInstance.getAdminStats();
  res.json(stats);
});

export { apiRouter };
