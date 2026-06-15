import React, { useState, useEffect, useRef } from 'react';
import { 
  Store, TrendingUp, ShoppingBag, Package, MessageCircle, 
  Settings, Plus, Edit, Trash2, Check, RefreshCw, Send, 
  MessageSquare, AlertTriangle, UserCheck, ChevronRight, X, Clock
} from 'lucide-react';
import { api } from '../lib/api';
import { VendorStats, Product, Order, Conversation, Message, User } from '../types';

interface VendorDashboardProps {
  currentUser: User;
  onLogout: () => void;
  onProfileUpdate: (updatedUser: User) => void;
}

export default function VendorDashboard({ currentUser, onLogout, onProfileUpdate }: VendorDashboardProps) {
  // Stats
  const [stats, setStats] = useState<VendorStats | null>(null);
  
  // Product List
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Tabs
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'orders' | 'support' | 'settings'>('overview');

  // New Product Form
  const [newProdName, setNewProdName] = useState('');
  const [newProdCategory, setNewProdCategory] = useState('Handmade Crafts');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdStock, setNewProdStock] = useState('');
  const [newProdImage, setNewProdImage] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Edit Product Modal / Form
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('');
  const [editDesc, setEditDesc] = useState('');

  // Orders List
  const [orders, setOrders] = useState<Order[]>([]);

  // Support Conversations
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messageHistory, setMessageHistory] = useState<Message[]>([]);
  const [newMessageText, setNewMessageText] = useState('');
  const [supportLoading, setSupportLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Shop Settings
  const [shopNameText, setShopNameText] = useState(currentUser.shopName || '');
  const [shopDescText, setShopDescText] = useState(currentUser.shopDescription || '');
  const [settingsSuccess, setSettingsSuccess] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const fetchedStats = await api.getVendorStats();
      const fetchedProducts = await api.getProducts({ vendorId: currentUser.id });
      const fetchedOrders = await api.getOrders();
      const fetchedConvs = await api.getConversations();

      setStats(fetchedStats);
      setProducts(fetchedProducts);
      setOrders(fetchedOrders);
      setConversations(fetchedConvs);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch vendor statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentUser]);

  // Handle active conversation messaging intervals
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (activeConversation) {
      const fetchHistory = async () => {
        try {
          const msgs = await api.getMessages(activeConversation.id);
          setMessageHistory(msgs);
        } catch (_) {}
      };
      
      fetchHistory();
      // Poll message updates every 4 seconds for a reactive experience
      interval = setInterval(fetchHistory, 4000);
    }
    return () => clearInterval(interval);
  }, [activeConversation]);

  // Scroll to new chat message bottom
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messageHistory]);

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setActionLoading(true);

    if (!newProdName || !newProdPrice || !newProdStock || !newProdDesc) {
      setError('Please fill in all product details');
      setActionLoading(false);
      return;
    }

    const priceNum = Number(newProdPrice);
    const stockNum = Number(newProdStock);

    if (isNaN(priceNum) || priceNum <= 0) {
      setError('Price must be a positive number');
      setActionLoading(false);
      return;
    }
    if (isNaN(stockNum) || stockNum < 0) {
      setError('Stock cannot be negative');
      setActionLoading(false);
      return;
    }

    // Default neat fallback image
    const finalImage = newProdImage.trim() 
      ? newProdImage.trim() 
      : 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=500&auto=format&fit=crop&q=60';

    try {
      await api.createProduct({
        name: newProdName,
        category: newProdCategory,
        price: priceNum,
        stock: stockNum,
        imageUrl: finalImage,
        description: newProdDesc
      });

      // Clear form
      setNewProdName('');
      setNewProdPrice('');
      setNewProdStock('');
      setNewProdImage('');
      setNewProdDesc('');
      setShowAddForm(false);
      
      // Reload lists
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to list product.');
    } finally {
      setActionLoading(false);
    }
  };

  const startEditProduct = (p: Product) => {
    setEditingProduct(p);
    setEditPrice(p.price.toString());
    setEditStock(p.stock.toString());
    setEditDesc(p.description);
  };

  const handleSaveProductEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setError('');
    setActionLoading(true);

    const priceNum = Number(editPrice);
    const stockNum = Number(editStock);

    if (isNaN(priceNum) || priceNum <= 0) {
      setError('Price must be a positive number');
      setActionLoading(false);
      return;
    }
    if (isNaN(stockNum) || stockNum < 0) {
      setError('Stock cannot be negative');
      setActionLoading(false);
      return;
    }

    try {
      await api.updateProduct(editingProduct.id, {
        price: priceNum,
        stock: stockNum,
        description: editDesc
      });

      setEditingProduct(null);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to update catalog details.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to remove product "${name}" permanently?`)) return;
    setActionLoading(true);
    try {
      await api.deleteProduct(id);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to delete product.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    setActionLoading(true);
    try {
      await api.updateOrderStatus(orderId, newStatus);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to update order status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessageText.trim() || !activeConversation) return;

    try {
      const msg = await api.sendMessage({
        receiverId: activeConversation.customerId,
        receiverName: activeConversation.customerName,
        content: newMessageText.trim()
      });
      setMessageHistory([...messageHistory, msg]);
      setNewMessageText('');
      
      // Update locally
      const updatedConvs = conversations.map(c => {
        if (c.id === activeConversation.id) {
          return {
            ...c,
            lastMessageText: msg.content,
            lastMessageTime: msg.createdAt
          };
        }
        return c;
      });
      setConversations(updatedConvs);
    } catch (_) {}
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSuccess('');
    setError('');
    if (!shopNameText) {
      setError('Shop name is required');
      return;
    }

    try {
      const updatedUser = await api.updateVendorProfile(shopNameText, shopDescText);
      onProfileUpdate(updatedUser);
      setSettingsSuccess('Shop settings saved successfully!');
    } catch (err: any) {
      setError(err.message || 'Failed to update shop parameters.');
    }
  };

  // Image Helper choices for the products listing form
  const unsplashOptions = [
    { name: 'Ceramics & Crafts', url: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=500&auto=format&fit=crop&q=60' },
    { name: 'Candles', url: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?w=500&auto=format&fit=crop&q=60' },
    { name: 'Apparel Tee', url: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=500&auto=format&fit=crop&q=60' },
    { name: 'Knitwear', url: 'https://images.unsplash.com/photo-1517423568366-8b83523034fd?w=500&auto=format&fit=crop&q=60' },
    { name: 'Electronics/Audio', url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&auto=format&fit=crop&q=60' },
    { name: 'Woodwork', url: 'https://images.unsplash.com/photo-1622445262465-2481c4574875?w=500&auto=format&fit=crop&q=60' }
  ];

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-indigo-150">
      
      {/* Sidebar Navigation & Layout Grid */}
      <div className="grid md:grid-cols-12 min-h-screen">
        
        {/* Navigation Sidebar */}
        <nav className="md:col-span-3 lg:col-span-2 bg-slate-900 text-slate-300 flex flex-col justify-between border-r border-slate-800 p-4 sticky top-0 h-screen z-20">
          <div className="space-y-8">
            {/* Header / Brand */}
            <div className="p-3">
              <div className="flex items-center gap-2 font-display text-white font-bold text-lg tracking-tight">
                <Store className="w-5.5 h-5.5 text-indigo-400" />
                <span>NEXUS</span>
                <span className="text-[9px] text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-400/20 uppercase font-mono font-normal">VENDOR</span>
              </div>
              <p className="text-[10px] text-slate-400 font-mono tracking-widest mt-2">{currentUser.shopName || 'Independent Merchant'}</p>
            </div>

            {/* Nav Menu */}
            <div className="flex flex-col gap-1.5">
              {[
                { tab: 'overview', icon: TrendingUp, label: 'Analytics Board' },
                { tab: 'products', icon: ShoppingBag, label: 'Shop Products' },
                { tab: 'orders', icon: Package, label: 'Orders Portal' },
                { tab: 'support', icon: MessageCircle, label: 'Client Messages', badge: conversations.reduce((acc, c) => acc + c.unreadCountVendor, 0) },
                { tab: 'settings', icon: Settings, label: 'Shop Settings' }
              ].map(({ tab, icon: Icon, label, badge }) => (
                <button
                  key={tab}
                  id={`vendor-nav-tab-${tab}`}
                  onClick={() => {
                    setActiveTab(tab as any);
                    setError('');
                  }}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition cursor-pointer ${
                    activeTab === tab 
                      ? 'bg-indigo-650 text-white shadow-sm' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </span>
                  {badge && badge > 0 ? (
                    <span className="bg-rose-500 text-white font-bold px-2 py-0.5 rounded-full text-[9px] font-mono animate-pulse">{badge}</span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>

          {/* User Signout Section */}
          <div className="pt-4 border-t border-slate-800 p-2 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-slate-850 flex items-center justify-center font-mono text-xs font-bold text-slate-200 uppercase border border-slate-800">
                {currentUser.name.slice(0, 2)}
              </div>
              <div className="overflow-hidden">
                <p className="text-[11px] font-bold text-slate-200 truncate">{currentUser.name}</p>
                <p className="text-[9px] text-slate-400 truncate">{currentUser.email}</p>
              </div>
            </div>
            <button 
              id="vendor-btn-logout"
              onClick={onLogout}
              className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700/60 transition text-xs font-bold text-slate-350 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              Logout Deck
            </button>
          </div>
        </nav>

        {/* Dynamic Display Canvas */}
        <section className="md:col-span-9 lg:col-span-10 p-6 md:p-10 overflow-y-auto max-h-screen">
          
          {/* Header Bar */}
          <div className="flex border-b border-slate-200 pb-4 justify-between items-center flex-wrap gap-4 mb-8">
            <div>
              <h2 className="font-display font-extrabold text-2xl text-slate-900 tracking-tight capitalize">
                {activeTab === 'overview' ? 'Analytics Board' : 
                 activeTab === 'products' ? 'Inventory Workbench' : 
                 activeTab === 'orders' ? 'Fulfilment Dispatch Engine' :
                 activeTab === 'support' ? 'Customer Support Inbox' : 
                 'Shop Customization'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {activeTab === 'overview' ? 'Live business indexes, sales margins, and product status reports.' : 
                 activeTab === 'products' ? 'Create new merchant items, manage stock counts, and edit listings.' : 
                 activeTab === 'orders' ? 'Progress buyers orders, review details, and oversee shipments.' :
                 activeTab === 'support' ? 'Maintain direct communication links with active marketplace customers.' : 
                 'Update your store aesthetics, biography descriptions, and identity assets.'}
              </p>
            </div>

            <button
              id="vendor-btn-sync"
              onClick={loadData}
              disabled={loading}
              className="px-3.5 py-1.5 text-xs font-bold border border-slate-200 bg-white rounded-xl text-slate-700 font-mono shadow-sm hover:cursor-pointer hover:border-slate-350 disabled:opacity-50 flex items-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>SYNC LEDGERS</span>
            </button>
          </div>

          {/* Operational Errors */}
          {error && (
            <div id="vendor-error-banner" className="mb-6 p-4 bg-rose-50 border border-rose-100 rounded-xl flex items-center gap-2 animate-fade">
              <span className="w-1.5 h-1.5 bg-rose-600 rounded-full shrink-0"></span>
              <p className="text-xs font-medium text-rose-700">{error}</p>
            </div>
          )}

          {/* LOADING SCREEN */}
          {loading && !stats ? (
            <div className="py-24 text-center">
              <div className="relative inline-block w-12 h-12 mb-4">
                <span className="absolute inset-0 border-4 border-indigo-100 rounded-full"></span>
                <span className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></span>
              </div>
              <p className="text-slate-500 text-sm font-semibold">Synchronizing Merchant Terminal...</p>
            </div>
          ) : (
            stats && (
              <div className="space-y-8 animate-fade-in">
                
                {/* TAB: OVERVIEW */}
                {activeTab === 'overview' && (
                  <div className="space-y-8 animate-fade-in">
                    
                    {/* Stat Panels */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                      
                      {/* STAT 1: Net Sales */}
                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                          <TrendingUp className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Shop Net Revenue</p>
                          <h3 className="text-2xl font-display font-bold text-slate-900 mt-1">${stats.totalSales.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
                          <span className="text-[9px] text-emerald-600 bg-emerald-500/5 px-2 py-0.5 rounded border border-emerald-500/10 font-medium font-mono">100% Pinned Payouts</span>
                        </div>
                      </div>

                      {/* STAT 2: Orders Received */}
                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                          <Package className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Shipments</p>
                          <h3 className="text-2xl font-display font-bold text-slate-900 mt-1">{stats.totalOrders} Purchases</h3>
                          <span className="text-[9px] text-indigo-600 bg-indigo-550/5 px-2 py-0.5 rounded border border-indigo-500/10 font-medium font-mono">Fulfillment Logged</span>
                        </div>
                      </div>

                      {/* STAT 3: Listed Products */}
                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="p-3 bg-teal-50 text-teal-600 rounded-xl">
                          <ShoppingBag className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Inventories</p>
                          <h3 className="text-2xl font-display font-bold text-slate-900 mt-1">{stats.totalProducts} Items</h3>
                          <span className="text-[9px] text-teal-600 bg-teal-500/5 px-2 py-0.5 rounded border border-teal-505/10 font-medium font-mono">Published Live</span>
                        </div>
                      </div>

                      {/* STAT 4: Stock Warning */}
                      <div className={`p-6 rounded-2xl border shadow-sm flex items-center gap-4 ${
                        stats.lowStockCount > 0 
                          ? 'bg-amber-50/45 border-amber-100 text-amber-900' 
                          : 'bg-white border-slate-100'
                      }`}>
                        <div className={`p-3 rounded-xl ${
                          stats.lowStockCount > 0 ? 'bg-amber-100 text-amber-700' : 'bg-slate-50 text-slate-400'
                        }`}>
                          <AlertTriangle className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Stock Restock Alert</p>
                          <h3 className="text-2xl font-display font-bold text-slate-900 mt-1">{stats.lowStockCount} Flags</h3>
                          {stats.lowStockCount > 0 ? (
                            <span className="text-[9px] font-bold text-amber-750 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 font-mono">Restock Needed</span>
                          ) : (
                            <span className="text-[9px] text-slate-400 font-medium font-mono">All units healthy</span>
                          )}
                        </div>
                      </div>

                    </div>

                    {/* Weekly Sales Chart */}
                    <div className="grid lg:grid-cols-12 gap-8">
                      
                      {/* Weekly Graph (Custom SVG bar chart representing high-finish design) */}
                      <div className="lg:col-span-8 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                        <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-550 mb-6 font-display">Weekly Business margins (USD)</h4>
                        
                        {stats.recentSales.length === 0 ? (
                          <div className="py-12 text-center text-slate-400 text-xs">No active margins recorded this week</div>
                        ) : (
                          <div className="space-y-6">
                            {/* Graphic Bars Grid */}
                            <div className="flex justify-between items-end h-44 px-4 pb-2 border-b border-slate-100">
                              {stats.recentSales.map((item, index) => {
                                const maxSales = Math.max(...stats.recentSales.map(s => s.amount), 1);
                                const percent = (item.amount / maxSales) * 100;
                                
                                return (
                                  <div key={item.date} className="flex flex-col items-center flex-1 group">
                                    {/* Tooltip */}
                                    <div className="opacity-0 group-hover:opacity-100 absolute transform -translate-y-8 bg-slate-900 text-white text-[10px] font-mono px-2 py-1 rounded shadow pointer-events-none transition-opacity font-semibold">
                                      ${item.amount.toFixed(2)}
                                    </div>
                                    <div 
                                      className="w-8 sm:w-12 bg-indigo-600 rounded-t-lg group-hover:bg-indigo-700 active:bg-indigo-850 transition-all shadow-md group-hover:shadow-indigo-150"
                                      style={{ height: `${percent === 0 ? 3 : percent}%` }}
                                    ></div>
                                    <p className="text-[10px] font-semibold text-slate-500 font-mono mt-2 tracking-tight">{item.date}</p>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Orders Status Grid */}
                      <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
                        <div>
                          <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-550 mb-4 font-display">Orders Distribution Pipeline</h4>
                          <div className="space-y-3.5">
                            {[
                              { label: 'Pending Payout', count: stats.ordersByStatus.pending, color: 'bg-amber-100 text-amber-800' },
                              { label: 'Processing Dispatch', count: stats.ordersByStatus.processing, color: 'bg-indigo-50 border-indigo-100 text-indigo-700' },
                              { label: 'Shipped (Transit)', count: stats.ordersByStatus.shipped, color: 'bg-blue-50 text-blue-700' },
                              { label: 'Completed Purchases', count: stats.ordersByStatus.delivered, color: 'bg-emerald-50 text-emerald-700' },
                              { label: 'Cancelled / Rejected', count: stats.ordersByStatus.cancelled, color: 'bg-rose-50 text-rose-700' }
                            ].map(({ label, count, color }) => (
                              <div key={label} className="flex justify-between items-center text-xs">
                                <span className="font-semibold text-slate-650">{label}</span>
                                <span className={`px-2.5 py-0.5 rounded-full font-mono font-bold ${color}`}>{count}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="pt-4 border-t border-slate-100 mt-6 flex justify-between items-center bg-slate-50 p-3 rounded-xl">
                          <p className="text-[10px] font-semibold text-slate-400">Merchant Health Grade:</p>
                          <span className="text-xs font-mono font-extrabold text-emerald-600">A+ EXCELLENT</span>
                        </div>
                      </div>

                    </div>

                  </div>
                )}

                {/* TAB: PRODUCTS */}
                {activeTab === 'products' && (
                  <div className="space-y-6 animate-fade-in">
                    
                    {/* Add Product Button and Search Layout */}
                    <div className="flex justify-between items-center">
                      <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-550 font-display">Shop Listings Directory</h4>
                      <button
                        id="vendor-btn-add-product"
                        onClick={() => setShowAddForm(!showAddForm)}
                        className="py-1.5 px-4 rounded-xl text-xs font-bold tracking-wide text-white bg-indigo-650 hover:bg-indigo-750 active:bg-indigo-900 transition flex items-center gap-1.5 hover:cursor-pointer shadow-sm shadow-indigo-100"
                      >
                        {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                        <span>{showAddForm ? 'Close Sandbox' : 'List New Product'}</span>
                      </button>
                    </div>

                    {/* New Product Creator Drawer / Sandbox */}
                    {showAddForm && (
                      <form onSubmit={handleAddProduct} className="p-6 bg-white border border-slate-200 shadow-lg rounded-2.5xl animate-slice-down space-y-4">
                        <div className="flex items-center gap-1.5 text-indigo-950 font-semibold text-xs tracking-wide border-b border-slate-100 pb-2">
                          <Package className="w-4 h-4 text-indigo-500 animate-pulse" />
                          <span>NEW PRODUCT INVENTORY SPECIFICATIONS</span>
                        </div>
                        
                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 tracking-wide mb-1">Item Title *</label>
                            <input
                              type="text"
                              id="vendor-add-prod-name"
                              placeholder="e.g. Cedar Incense Holders"
                              value={newProdName}
                              onChange={(e) => setNewProdName(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-55 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-505/10 focus:border-indigo-500 text-sm text-slate-800"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 tracking-wide mb-1">Inventory category Class *</label>
                            <select
                              id="vendor-add-prod-category"
                              value={newProdCategory}
                              onChange={(e) => setNewProdCategory(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-55 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-505/10 focus:border-indigo-500 text-sm text-slate-800"
                            >
                              <option value="Handmade Crafts">Handmade Crafts</option>
                              <option value="Home Decor">Home Decor</option>
                              <option value="Fashion & Apparel">Fashion & Apparel</option>
                              <option value="Tech & Gadgets">Tech & Gadgets</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 tracking-wide mb-1">Pricing (USD) *</label>
                            <input
                              type="number"
                              id="vendor-add-prod-price"
                              placeholder="0.00"
                              value={newProdPrice}
                              onChange={(e) => setNewProdPrice(e.target.value)}
                              step="0.01"
                              className="w-full px-3 py-2 bg-slate-55 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-550/10 focus:border-indigo-500 text-sm text-slate-800"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 tracking-wide mb-1">Starting Stock Count *</label>
                            <input
                              type="number"
                              id="vendor-add-prod-stock"
                              placeholder="1"
                              value={newProdStock}
                              onChange={(e) => setNewProdStock(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-55 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-550/10 focus:border-indigo-500 text-sm text-slate-800"
                              required
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-600 tracking-wide mb-1">Product Showcase Image URL (Or select template presets below) *</label>
                          <input
                            type="url"
                            id="vendor-add-prod-image"
                            placeholder="https://images.unsplash.com/your-image"
                            value={newProdImage}
                            onChange={(e) => setNewProdImage(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-55 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-505/10 focus:border-indigo-500 text-sm text-slate-800"
                          />
                          {/* Image presets helper */}
                          <div className="flex flex-wrap gap-2 mt-2">
                            {unsplashOptions.map(preset => (
                              <button
                                key={preset.name}
                                type="button"
                                onClick={() => setNewProdImage(preset.url)}
                                className={`text-[10px] font-mono font-semibold px-2.5 py-1.5 border rounded-lg transition-colors cursor-pointer ${
                                  newProdImage === preset.url 
                                    ? 'bg-indigo-600 border-indigo-650 text-white' 
                                    : 'bg-white border-slate-200 hover:border-slate-350 text-slate-600'
                                }`}
                              >
                                {preset.name}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-600 tracking-wide mb-1">Items Description narrative *</label>
                          <textarea
                            placeholder="Write comprehensive sales copy or materials detail..."
                            value={newProdDesc}
                            onChange={(e) => setNewProdDesc(e.target.value)}
                            rows={3}
                            className="w-full px-3 py-2 bg-slate-55 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-505/10 focus:border-indigo-500 text-sm text-slate-800 resize-none"
                            required
                          />
                        </div>

                        <button
                          type="submit"
                          id="vendor-btn-add-prod-submit"
                          disabled={actionLoading}
                          className="w-full py-2.5 px-4 text-xs font-bold tracking-wider uppercase text-white bg-indigo-650 hover:bg-indigo-750 active:bg-indigo-900 rounded-xl transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-4 h-4" />
                          <span>{actionLoading ? 'Publishing Listing...' : 'PROVISION PLATFORM PUBLICATION'}</span>
                        </button>
                      </form>
                    )}

                    {/* Active Products Tables */}
                    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                      {products.length === 0 ? (
                        <p className="text-slate-400 text-xs py-12 text-center">Your shop catalog is currently empty. Click "List New Product" to start.</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-slate-150 text-slate-400 font-semibold uppercase tracking-wider">
                                <th className="pb-3">Visual</th>
                                <th className="pb-3">Product details</th>
                                <th className="pb-3">Market Classification</th>
                                <th className="pb-3 text-right">In Stock Unit</th>
                                <th className="pb-3 text-right">Retail Pricing</th>
                                <th className="pb-3 text-right pl-4">System Rating</th>
                                <th className="pb-3 text-center">Safety Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {products.map(prod => (
                                <tr key={prod.id} className="hover:bg-slate-50/50 transition">
                                  <td className="py-3">
                                    <img src={prod.imageUrl} alt={prod.name} className="w-10 h-10 object-cover rounded-lg border border-slate-200" referrerPolicy="no-referrer" />
                                  </td>
                                  <td className="py-3 font-semibold text-slate-900 pr-4">
                                    <div className="max-w-xs">
                                      <h5 className="font-semibold text-slate-805 truncate">{prod.name}</h5>
                                      <p className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">{prod.description}</p>
                                    </div>
                                  </td>
                                  <td className="py-3 text-slate-500 font-mono tracking-wide">{prod.category}</td>
                                  <td className="py-3 text-right font-mono text-slate-800">
                                    <span className={`px-2 py-0.5 rounded-md font-bold font-mono ${
                                      prod.stock <= 5 ? 'bg-amber-100 text-amber-800' : 'bg-slate-50 text-slate-705'
                                    }`}>
                                      {prod.stock} left
                                    </span>
                                  </td>
                                  <td className="py-3 text-right font-mono font-extrabold text-slate-900">${prod.price.toFixed(2)}</td>
                                  <td className="py-3 text-right font-mono text-amber-600 pl-4">★ {prod.rating.toFixed(1)} ({prod.reviewsCount})</td>
                                  <td className="py-3 text-center space-x-2">
                                    <button
                                      id={`vendor-edit-prod-${prod.id}`}
                                      onClick={() => startEditProduct(prod)}
                                      className="p-1.5 border border-slate-200 text-slate-500 hover:text-indigo-650 rounded-lg hover:border-indigo-150 bg-slate-50 hover:bg-white transition cursor-pointer"
                                      title="Edit Product"
                                    >
                                      <Edit className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      id={`vendor-delete-prod-${prod.id}`}
                                      onClick={() => handleDeleteProduct(prod.id, prod.name)}
                                      className="p-1.5 border border-rose-100 text-rose-500 hover:text-rose-850 rounded-lg hover:border-rose-150 bg-rose-50 hover:bg-white transition cursor-pointer"
                                      title="Delete Listing"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Edit Modal (Tailwind Card conditional render) */}
                    {editingProduct && (
                      <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
                        <div className="bg-white max-w-md w-full rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xl animate-scale-up">
                          <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                            <h3 className="font-display font-bold text-sm text-slate-900">Update catalog item: {editingProduct.name}</h3>
                            <button onClick={() => setEditingProduct(null)} className="text-slate-400 hover:text-slate-650 cursor-pointer">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          
                          <form onSubmit={handleSaveProductEdit} className="space-y-4">
                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">Retails Price (USD)</label>
                              <input
                                type="number"
                                id="vendor-edit-price"
                                step="0.01"
                                value={editPrice}
                                onChange={(e) => setEditPrice(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-1 focus:ring-indigo-605 text-sm"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">Inventory stock Count</label>
                              <input
                                type="number"
                                id="vendor-edit-stock"
                                value={editStock}
                                onChange={(e) => setEditStock(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-1 focus:ring-indigo-605 text-sm"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">Narrative Description</label>
                              <textarea
                                value={editDesc}
                                onChange={(e) => setEditDesc(e.target.value)}
                                rows={3}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-1 focus:ring-indigo-605 text-sm resize-none"
                                required
                              />
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingProduct(null)}
                                className="flex-1 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white text-slate-600 cursor-pointer hover:bg-slate-50"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                id="vendor-edit-submit"
                                className="flex-1 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 cursor-pointer hover:bg-indigo-700"
                              >
                                {actionLoading ? 'Saving...' : 'Update Details'}
                              </button>
                            </div>
                          </form>
                        </div>
                      </div>
                    )}

                  </div>
                )}

                {/* TAB: ORDERS */}
                {activeTab === 'orders' && (
                  <div className="space-y-6 animate-fade-in bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                    <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-550 mb-2 font-display">Orders Containing Your Products</h4>
                    
                    {orders.length === 0 ? (
                      <p className="text-slate-400 text-xs py-12 text-center">No purchases recorded belonging to your products yet</p>
                    ) : (
                      <div className="space-y-6">
                        {orders.map(order => {
                          const vendorTotal = order.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
                          
                          return (
                            <div key={order.id} className="p-5 border border-slate-105 rounded-2xl hover:border-slate-300 transition space-y-4">
                              
                              {/* Order Metadata Header */}
                              <div className="flex justify-between items-center flex-wrap gap-2 pb-3 border-b border-slate-100">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-slate-900 font-bold text-sm">{order.id}</span>
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono tracking-wider font-bold capitalize ${
                                      order.paymentStatus === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                                    }`}>
                                      Simulated Payment: {order.paymentStatus}
                                    </span>
                                  </div>
                                  <p className="text-[10px] text-slate-400 font-mono mt-1">Placed: {new Date(order.createdAt).toLocaleString()}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-[10px] text-slate-450 uppercase font-bold">Your Earnings</p>
                                  <p className="text-base font-bold text-slate-900 font-mono">${vendorTotal.toFixed(2)}</p>
                                </div>
                              </div>

                              {/* Order Items belonging to Vendor */}
                              <div className="space-y-2">
                                {order.items.map(item => (
                                  <div key={item.productId} className="flex gap-3 text-xs items-center">
                                    <img src={item.imageUrl} alt={item.name} className="w-8 h-8 object-cover rounded border border-slate-100" referrerPolicy="no-referrer" />
                                    <div className="flex-1">
                                      <p className="font-semibold text-slate-800">{item.name}</p>
                                      <p className="text-[10px] text-slate-400 font-mono">${item.price.toFixed(2)} &times; {item.quantity}</p>
                                    </div>
                                    <p className="font-mono font-bold text-slate-700">${(item.price * item.quantity).toFixed(2)}</p>
                                  </div>
                                ))}
                              </div>

                              {/* Shipping Information & Fulfilment progression */}
                              <div className="flex justify-between items-end flex-wrap gap-4 pt-3 border-t border-slate-100">
                                <div>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Dispatch Destination</p>
                                  <p className="text-xs text-slate-600 font-medium">{order.shippingAddress}</p>
                                  <p className="text-[10px] text-slate-500 font-medium">Buyer: <strong className="text-slate-700 font-semibold">{order.customerName}</strong></p>
                                </div>

                                <div className="space-y-1">
                                  <label className="block text-[10px] font-bold text-slate-400 uppercase text-right tracking-wide">Fulfillment progression</label>
                                  <div className="flex items-center gap-1.5">
                                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold tracking-wide capitalize rounded-lg ${
                                      order.status === 'delivered' ? 'bg-emerald-50 text-emerald-700 font-bold' :
                                      order.status === 'shipped' ? 'bg-blue-50 text-blue-700 font-bold' : 
                                      'bg-amber-50 text-amber-800 font-bold'
                                    }`}>
                                      Active State: {order.status}
                                    </span>
                                    
                                    <select
                                      id={`order-status-select-${order.id}`}
                                      value={order.status}
                                      onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                                      className="py-1 px-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-600 bg-white"
                                    >
                                      <option value="pending">Pending</option>
                                      <option value="processing">Processing</option>
                                      <option value="shipped">Shipped</option>
                                      <option value="delivered">Delivered</option>
                                      <option value="cancelled">Cancelled</option>
                                    </select>
                                  </div>
                                </div>
                              </div>

                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB: SUPPORT (CLIENT CHAT INBOX) */}
                {activeTab === 'support' && (
                  <div className="animate-fade-in bg-white border border-slate-200 rounded-2.5xl shadow-sm overflow-hidden h-[540px] grid md:grid-cols-12">
                    
                    {/* Conversations Drawer Side */}
                    <div className="md:col-span-4 border-r border-slate-150 flex flex-col h-full bg-slate-50/50">
                      <div className="p-4 bg-slate-55 border-b border-slate-120">
                        <h4 className="text-xs font-bold uppercase text-slate-600 tracking-wider flex items-center gap-2">
                          <MessageSquare className="w-4 h-4 text-slate-400" />
                          <span>Client Support Sessions</span>
                        </h4>
                      </div>

                      {conversations.length === 0 ? (
                        <div className="p-6 text-center text-slate-400 text-xs">No customer conversations started yet</div>
                      ) : (
                        <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
                          {conversations.map(conv => {
                            const isSelected = activeConversation?.id === conv.id;
                            return (
                              <button
                                key={conv.id}
                                id={`vendor-conv-item-${conv.id}`}
                                onClick={() => setActiveConversation(conv)}
                                className={`w-full text-left p-4 hover:bg-slate-100/50 transition flex justify-between items-start cursor-pointer ${
                                  isSelected ? 'bg-white border-l-4 border-indigo-650 pl-3' : ''
                                }`}
                              >
                                <div className="space-y-1.5 max-w-[80%]">
                                  <p className="font-semibold text-slate-900 text-xs flex items-center gap-1.5">
                                    <UserCheck className="w-3.5 h-3.5 text-indigo-500" />
                                    <span>{conv.customerName}</span>
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{conv.lastMessageText}</p>
                                </div>
                                <div className="text-right flex flex-col items-end gap-1 shrink-0">
                                  <span className="text-[9px] font-mono text-slate-400">
                                    {new Date(conv.lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                  {conv.unreadCountVendor > 0 ? (
                                    <span className="w-2.5 h-2.5 bg-rose-500 rounded-full animate-pulse" title="Unread Message"></span>
                                  ) : null}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Active Message History Window */}
                    <div className="md:col-span-8 flex flex-col h-full bg-white relative">
                      {activeConversation ? (
                        <div className="flex flex-col h-full">
                          
                          {/* Chat Window Header */}
                          <div className="p-4 border-b border-slate-110 flex justify-between items-center bg-slate-50/50">
                            <div>
                              <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                <span>Support session with: {activeConversation.customerName}</span>
                              </p>
                              <p className="text-[10px] text-slate-400 font-mono mt-0.5">Session UID: {activeConversation.id}</p>
                            </div>
                            <button onClick={() => setActiveConversation(null)} className="text-slate-400 hover:text-slate-600 md:hidden cursor-pointer">
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Chat Messages */}
                          <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[380px]">
                            {messageHistory.map(m => {
                              const isSelf = m.senderId === currentUser.id;
                              return (
                                <div key={m.id} className={`flex ${isSelf ? 'justify-end' : 'justify-start'}`}>
                                  <div className={`max-w-[70%] p-3.5 rounded-2xl text-xs space-y-1 shadow-sm ${
                                    isSelf 
                                      ? 'bg-indigo-600 text-white rounded-br-none' 
                                      : 'bg-slate-100 text-slate-900 rounded-bl-none'
                                  }`}>
                                    {/* Product Context reference */}
                                    {m.productName && !isSelf && (
                                      <div className="p-2 border-l-2 border-indigo-400 bg-white/10 text-white leading-relaxed rounded-md mb-2 font-mono text-[9px] truncate">
                                        Ref: {m.productName}
                                      </div>
                                    )}
                                    <p className="leading-relaxed">{m.content}</p>
                                    <p className={`text-[8px] font-mono text-right ${isSelf ? 'text-indigo-200' : 'text-slate-400'}`}>
                                      {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                            <div ref={chatBottomRef} />
                          </div>

                          {/* Chat Submit Box */}
                          <form onSubmit={handleSendMessage} className="p-4 border-t border-slate-130 flex gap-2 bg-slate-50">
                            <input
                              type="text"
                              id="vendor-chat-input"
                              placeholder={`Type a helpful reply to ${activeConversation.customerName}...`}
                              value={newMessageText}
                              onChange={(e) => setNewMessageText(e.target.value)}
                              className="flex-1 px-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-600 focus:border-indigo-650 bg-white text-slate-800"
                            />
                            <button
                              id="vendor-chat-btn-send"
                              type="submit"
                              className="p-2 rounded-xl bg-indigo-600 text-white cursor-pointer hover:bg-indigo-750 transition"
                            >
                              <Send className="w-4 h-4" />
                            </button>
                          </form>

                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full text-center p-8 space-y-4">
                          <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                            <MessageCircle className="w-8 h-8 opacity-75" />
                          </div>
                          <div>
                            <h5 className="font-semibold text-slate-800 text-sm">Select a Conversation</h5>
                            <p className="text-xs text-slate-400 mt-1 max-w-xs">Click on any active buyer session in the side tray to review and send messages.</p>
                          </div>
                        </div>
                      )}
                    </div>

                  </div>
                )}

                {/* TAB: SETTINGS */}
                {activeTab === 'settings' && (
                  <form onSubmit={handleSaveSettings} className="bg-white p-6 rounded-2xl border border-slate-105 shadow-sm space-y-5 animate-fade-in max-w-2xl">
                    <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-550 border-b border-slate-100 pb-2 font-display">Shop Profile Parameters</h4>
                    
                    {/* Setup Success Banner */}
                    {settingsSuccess && (
                      <div id="vendor-settings-success" className="p-4 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-xl text-xs font-semibold flex items-center gap-1.5">
                        <Check className="w-4 h-4 shrink-0 text-emerald-600" />
                        <span>{settingsSuccess}</span>
                      </div>
                    )}

                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 tracking-wider mb-1.5 uppercase">Shop Name *</label>
                        <input
                          type="text"
                          id="vendor-shop-name-input"
                          value={shopNameText}
                          onChange={(e) => setShopNameText(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-650/10 focus:border-indigo-600 rounded-xl text-xs sm:text-sm text-slate-800 font-medium"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 tracking-wider mb-1.5 uppercase">Shop Description biography</label>
                        <textarea
                          value={shopDescText}
                          onChange={(e) => setShopDescText(e.target.value)}
                          rows={4}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-650/10 focus:border-indigo-600 rounded-xl text-xs sm:text-sm text-slate-800 font-medium resize-none"
                        />
                        <p className="text-[10px] text-slate-400 mt-1.5">This profile description is displayed to customers under shop catalogs to inspire trust and drive orders.</p>
                      </div>
                    </div>

                    <button
                      type="submit"
                      id="vendor-shop-settings-save"
                      className="py-2.5 px-6 rounded-xl font-bold text-xs tracking-wider uppercase text-white bg-indigo-600 hover:bg-indigo-750 transition active:bg-indigo-900 cursor-pointer shadow shadow-indigo-100"
                    >
                      Save Settings Profile
                    </button>
                  </form>
                )}

              </div>
            )
          )}

        </section>

      </div>
    </div>
  );
}
