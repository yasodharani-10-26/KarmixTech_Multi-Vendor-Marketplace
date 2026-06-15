import { User, Product, Order, Conversation, Message, VendorStats, AdminStats } from '../types';

const API_BASE = '/api';

function getHeaders(): HeadersInit {
  const token = localStorage.getItem('token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let errMsg = `Request failed with status ${res.status}`;
    try {
      const errData = await res.json();
      errMsg = errData.error || errMsg;
    } catch (_) {}
    throw new Error(errMsg);
  }
  return res.json() as Promise<T>;
}

export const api = {
  // --- Auth API ---
  async login(email: string, password: string): Promise<{ user: User; token: string }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await handleResponse<{ user: User; token: string }>(res);
    localStorage.setItem('token', data.token);
    return data;
  },

  async register(registerData: any): Promise<{ user: User; token: string }> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(registerData),
    });
    const data = await handleResponse<{ user: User; token: string }>(res);
    localStorage.setItem('token', data.token);
    return data;
  },

  async getMe(): Promise<{ user: User }> {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getHeaders(),
    });
    return handleResponse<{ user: User }>(res);
  },

  logout(): void {
    localStorage.removeItem('token');
  },

  // --- Products API ---
  async getProducts(filters?: { category?: string; search?: string; vendorId?: string }): Promise<Product[]> {
    const params = new URLSearchParams();
    if (filters?.category) params.append('category', filters.category);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.vendorId) params.append('vendorId', filters.vendorId);
    
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE}/products${query}`, {
      headers: getHeaders(),
    });
    return handleResponse<Product[]>(res);
  },

  async getProductById(id: string): Promise<Product> {
    const res = await fetch(`${API_BASE}/products/${id}`, {
      headers: getHeaders(),
    });
    return handleResponse<Product>(res);
  },

  async createProduct(productData: Omit<Product, 'id' | 'vendorId' | 'vendorName' | 'rating' | 'reviewsCount' | 'createdAt'>): Promise<Product> {
    const res = await fetch(`${API_BASE}/products`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(productData),
    });
    return handleResponse<Product>(res);
  },

  async updateProduct(id: string, productData: Partial<Product>): Promise<Product> {
    const res = await fetch(`${API_BASE}/products/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(productData),
    });
    return handleResponse<Product>(res);
  },

  async deleteProduct(id: string): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/products/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return handleResponse<{ message: string }>(res);
  },

  // --- Orders API ---
  async createOrder(orderData: { items: any[]; totalAmount: number; shippingAddress: string; paymentMethod: string }): Promise<Order> {
    const res = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(orderData),
    });
    return handleResponse<Order>(res);
  },

  async getOrders(): Promise<Order[]> {
    const res = await fetch(`${API_BASE}/orders`, {
      headers: getHeaders(),
    });
    return handleResponse<Order[]>(res);
  },

  async updateOrderStatus(id: string, status: string): Promise<Order> {
    const res = await fetch(`${API_BASE}/orders/${id}/status`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ status }),
    });
    return handleResponse<Order>(res);
  },

  async payOrder(id: string, paymentStatus: 'paid' | 'failed'): Promise<Order> {
    const res = await fetch(`${API_BASE}/orders/${id}/payment`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ paymentStatus }),
    });
    return handleResponse<Order>(res);
  },

  // --- Conversations & Messages API ---
  async getConversations(): Promise<Conversation[]> {
    const res = await fetch(`${API_BASE}/conversations`, {
      headers: getHeaders(),
    });
    return handleResponse<Conversation[]>(res);
  },

  async getMessages(convId: string): Promise<Message[]> {
    const res = await fetch(`${API_BASE}/conversations/${convId}/messages`, {
      headers: getHeaders(),
    });
    return handleResponse<Message[]>(res);
  },

  async sendMessage(msgData: { receiverId: string; receiverName: string; content: string; productId?: string; productName?: string }): Promise<Message> {
    const res = await fetch(`${API_BASE}/messages`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(msgData),
    });
    return handleResponse<Message>(res);
  },

  // --- Dashboard Statistics API ---
  async getVendorStats(): Promise<VendorStats> {
    const res = await fetch(`${API_BASE}/vendor/stats`, {
      headers: getHeaders(),
    });
    return handleResponse<VendorStats>(res);
  },

  async updateVendorProfile(shopName: string, shopDescription: string): Promise<User> {
    const res = await fetch(`${API_BASE}/vendor/profile`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ shopName, shopDescription }),
    });
    return handleResponse<User>(res);
  },

  async getAdminStats(): Promise<AdminStats> {
    const res = await fetch(`${API_BASE}/admin/stats`, {
      headers: getHeaders(),
    });
    return handleResponse<AdminStats>(res);
  }
};
