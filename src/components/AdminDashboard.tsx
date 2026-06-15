import React, { useState, useEffect } from 'react';
import { 
  Shield, TrendingUp, Users, ShoppingBag, ShoppingCart, 
  Trash2, RefreshCw, LogOut, PackageCheck, AlertCircle, FileText
} from 'lucide-react';
import { api } from '../lib/api';
import { AdminStats, Product, User } from '../types';

interface AdminDashboardProps {
  currentUser: User;
  onLogout: () => void;
}

export default function AdminDashboard({ currentUser, onLogout }: AdminDashboardProps) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'vendors'>('overview');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const fetchedStats = await api.getAdminStats();
      const fetchedProducts = await api.getProducts();
      setStats(fetchedStats);
      setProducts(fetchedProducts);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch administrator statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to remove product "${name}" from the market?`)) return;
    try {
      await api.deleteProduct(id);
      setProducts(products.filter(p => p.id !== id));
      // Reload stats to keep category count in sync
      const fetchedStats = await api.getAdminStats();
      setStats(fetchedStats);
    } catch (err: any) {
      alert(err.message || 'Failed to delete product.');
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.vendorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-indigo-150">
      
      {/* Top Navbar */}
      <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Shield className="w-6 h-6 text-indigo-400" />
            <div>
              <h1 className="font-display font-bold text-lg tracking-tight flex items-center gap-1.5">
                NEXUS <span className="text-[10px] text-indigo-400 border border-indigo-400/30 bg-indigo-500/10 rounded-full px-2 py-0.5 tracking-widest uppercase font-mono font-normal">ROOT SECURITY</span>
              </h1>
              <p className="text-[10px] text-slate-400 font-mono tracking-wide">MVM Platform Management Control</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline-block text-xs font-medium text-slate-300">
              Logged in as: <strong className="text-white font-semibold font-mono">{currentUser.name}</strong>
            </span>
            <button 
              id="admin-btn-logout"
              onClick={onLogout}
              className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 hover:cursor-pointer transition flex items-center gap-1.5 text-xs font-semibold"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Alerts or errors */}
        {error && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-rose-800">Operational Sync Error</h3>
              <p className="text-xs text-rose-700 mt-1">{error}</p>
              <button onClick={loadData} className="mt-2 text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1">
                <RefreshCw className="w-3 h-3" /> Retry Loading Network
              </button>
            </div>
          </div>
        )}

        {/* Tab Controls */}
        <div className="flex border-b border-slate-200 mb-8 items-center justify-between flex-wrap gap-4">
          <div className="flex gap-4">
            <button
              id="admin-tab-overview"
              onClick={() => setActiveTab('overview')}
              className={`pb-3 text-xs md:text-sm font-semibold tracking-wider uppercase border-b-2 transition ${
                activeTab === 'overview' 
                  ? 'border-indigo-600 text-indigo-600' 
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Platform Overview
            </button>
            <button
              id="admin-tab-products"
              onClick={() => setActiveTab('products')}
              className={`pb-3 text-xs md:text-sm font-semibold tracking-wider uppercase border-b-2 transition ${
                activeTab === 'products' 
                  ? 'border-indigo-600 text-indigo-600' 
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Global Listings ({products.length})
            </button>
          </div>

          <button
            id="admin-btn-refresh"
            onClick={loadData}
            disabled={loading}
            className="mb-2 px-3.5 py-1.5 text-xs font-bold border border-slate-200 hover:border-slate-350 bg-white rounded-xl text-slate-700 flex items-center gap-1.5 shadow-sm hover:cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Sycing System...' : 'Refresh Records'}</span>
          </button>
        </div>

        {/* LOADING STATE */}
        {loading && !stats ? (
          <div className="py-24 text-center">
            <div className="relative inline-block w-12 h-12 mb-4">
              <span className="absolute inset-0 border-4 border-indigo-200 rounded-full"></span>
              <span className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></span>
            </div>
            <p className="text-slate-500 text-sm font-semibold">Consolidating Platform Ledgers...</p>
          </div>
        ) : (
          stats && (
            <div>
              {/* Tab: Overview */}
              {activeTab === 'overview' && (
                <div className="space-y-8 animate-fade-in">
                  
                  {/* Grid Stat Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    
                    {/* CARD 1: Revenue */}
                    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                      <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                        <TrendingUp className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Aggregate Revenue</p>
                        <h3 className="text-2xl font-display font-bold text-slate-900 mt-1">${stats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
                        <p className="text-[10px] text-emerald-600 font-medium font-mono mt-0.5 flex items-center gap-1">
                          <span>100% Verified Sales</span>
                        </p>
                      </div>
                    </div>

                    {/* CARD 2: Active Vendors */}
                    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                      <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                        <Users className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Shops</p>
                        <h3 className="text-2xl font-display font-bold text-slate-900 mt-1">{stats.totalVendors} Vendors</h3>
                        <p className="text-[10px] text-indigo-600 font-medium font-mono mt-0.5">Role-Based Isolated Accounts</p>
                      </div>
                    </div>

                    {/* CARD 3: Items catalog */}
                    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                      <div className="p-3 bg-teal-50 text-teal-600 rounded-xl">
                        <ShoppingBag className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Platform Products</p>
                        <h3 className="text-2xl font-display font-bold text-slate-900 mt-1">{stats.totalProducts} Items</h3>
                        <p className="text-[10px] text-teal-600 font-medium font-mono mt-0.5">Active inventories</p>
                      </div>
                    </div>

                    {/* CARD 4: Live Orders */}
                    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                      <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                        <ShoppingCart className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Platform Orders</p>
                        <h3 className="text-2xl font-display font-bold text-slate-900 mt-1">{stats.totalOrders} Orders</h3>
                        <p className="text-[10px] text-amber-600 font-medium font-mono mt-0.5">Fulfillment Pipeline active</p>
                      </div>
                    </div>

                  </div>

                  {/* Secondary analytics: Category share with custom visual chart */}
                  <div className="grid lg:grid-cols-12 gap-8">
                    
                    {/* Category Distribution Chart */}
                    <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                      <h3 className="text-sm font-semibold text-slate-900 tracking-wider uppercase mb-4 text-slate-550">Category Distribution</h3>
                      
                      {stats.categoryDistribution.length === 0 ? (
                        <p className="text-xs text-slate-400 py-12 text-center">No categories mapped yet</p>
                      ) : (
                        <div className="space-y-4">
                          {stats.categoryDistribution.map((cat, idx) => {
                            const colors = ['bg-indigo-500', 'bg-emerald-500', 'bg-amber-500', 'bg-pink-500', 'bg-teal-500'];
                            const color = colors[idx % colors.length];
                            const sum = stats.categoryDistribution.reduce((acc, c) => acc + c.value, 0);
                            const percent = sum > 0 ? (cat.value / sum) * 100 : 0;
                            
                            return (
                              <div key={cat.name} className="space-y-1.5">
                                <div className="flex justify-between items-center text-xs">
                                  <span className="font-medium text-slate-700">{cat.name}</span>
                                  <span className="font-mono text-slate-500 font-semibold">{cat.value} ({percent.toFixed(0)}%)</span>
                                </div>
                                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                  <div className={`${color} h-full rounded-full`} style={{ width: `${percent}%` }}></div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Master logbook: Recent Orders */}
                    <div className="lg:col-span-8 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold text-slate-900 tracking-wider uppercase text-slate-550 flex items-center gap-2">
                          <FileText className="w-4 h-4 text-slate-400" />
                          <span>Recent Master Order Pipeline Log</span>
                        </h3>
                        <span className="px-2.5 py-0.5 bg-indigo-50 text-[10px] font-mono text-indigo-700 rounded-lg">Operational Ledgers</span>
                      </div>

                      {stats.recentOrders.length === 0 ? (
                        <p className="text-xs text-slate-400 py-12 text-center">No platform orders verified yet</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-slate-105 text-slate-400 font-semibold uppercase tracking-wider">
                                <th className="pb-3 pr-2">Order ID</th>
                                <th className="pb-3">Buyer Name</th>
                                <th className="pb-3 text-right">Invoice</th>
                                <th className="pb-3 pl-4">Fulfillment Status</th>
                                <th className="pb-3 pr-2 text-right">Date Raised</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {stats.recentOrders.map(ord => (
                                <tr key={ord.id} className="hover:bg-slate-50/50 transition">
                                  <td className="py-3 pr-2 font-mono font-medium text-slate-900">{ord.id}</td>
                                  <td className="py-3 font-semibold text-slate-700">{ord.customerName}</td>
                                  <td className="py-3 text-right font-mono font-bold text-slate-800">${ord.totalAmount.toFixed(2)}</td>
                                  <td className="py-3 pl-4">
                                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide capitalize ${
                                      ord.status === 'delivered' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                                      ord.status === 'shipped' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                                      ord.status === 'cancelled' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                                      'bg-amber-50 text-amber-750 border border-amber-100'
                                    }`}>
                                      <span className={`w-1 h-1 rounded-full ${
                                        ord.status === 'delivered' ? 'bg-emerald-600' :
                                        ord.status === 'shipped' ? 'bg-blue-600' :
                                        ord.status === 'cancelled' ? 'bg-rose-600' :
                                        'bg-amber-500'
                                      }`}></span>
                                      {ord.status}
                                    </span>
                                  </td>
                                  <td className="py-3 pr-2 text-right text-slate-400 font-mono">{new Date(ord.createdAt).toLocaleDateString()}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                  </div>

                </div>
              )}

              {/* Tab: Products Gate */}
              {activeTab === 'products' && (
                <div className="space-y-6 animate-fade-in bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                  
                  {/* Search box */}
                  <div className="flex justify-between items-center flex-wrap gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Product Inventory Overseer</h3>
                      <p className="text-xs text-slate-400 mt-1">Review, search, or remove specific merchant inventory products from the platform.</p>
                    </div>

                    <input
                      type="text"
                      id="admin-search-products"
                      placeholder="Search items, vendors, or category..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="px-4 py-2 border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-550/10 focus:outline-none rounded-xl text-xs w-full max-w-sm font-body text-slate-800 bg-slate-50 hover:bg-slate-100/50 focus:bg-white transition"
                    />
                  </div>

                  {filteredProducts.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 text-xs border border-dashed border-slate-200 rounded-xl">
                      No matching products discovered in inventory archives
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-150 text-slate-400 font-semibold uppercase tracking-wider">
                            <th className="pb-3">Visual representation</th>
                            <th className="pb-3">Product Name</th>
                            <th className="pb-3">Shop Vendor Owner</th>
                            <th className="pb-3">Inventory Class</th>
                            <th className="pb-3 text-right">In Stock Unit</th>
                            <th className="pb-3 text-right">Unit Pricing</th>
                            <th className="pb-3 text-right pl-4">Review Score</th>
                            <th className="pb-3 text-center">Safety Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredProducts.map(prod => (
                            <tr key={prod.id} className="hover:bg-slate-50/50 transition">
                              <td className="py-3">
                                <img src={prod.imageUrl} alt={prod.name} className="w-10 h-10 object-cover rounded-lg border border-slate-200" referrerPolicy="no-referrer" />
                              </td>
                              <td className="py-3 font-semibold text-slate-900 pr-4">
                                <div>
                                  <h4 className="font-semibold text-slate-850">{prod.name}</h4>
                                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">{prod.id}</p>
                                </div>
                              </td>
                              <td className="py-3 text-slate-600 font-medium">
                                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-750 bg-slate-100 px-2 py-1 rounded-lg">
                                  {prod.vendorName}
                                </span>
                              </td>
                              <td className="py-3 text-slate-450 font-mono tracking-wide">{prod.category}</td>
                              <td className="py-3 text-right font-mono text-slate-800 font-bold">{prod.stock}</td>
                              <td className="py-3 text-right font-mono font-extrabold text-indigo-650">${prod.price.toFixed(2)}</td>
                              <td className="py-3 text-right font-mono text-amber-600 pl-4">★ {prod.rating.toFixed(1)} ({prod.reviewsCount})</td>
                              <td className="py-3 text-center">
                                <button
                                  id={`admin-delete-prod-${prod.id}`}
                                  onClick={() => handleDeleteProduct(prod.id, prod.name)}
                                  className="p-2 bg-rose-50 hover:bg-rose-100 border border-rose-100 text-rose-600 hover:text-rose-800 rounded-xl transition cursor-pointer"
                                  title="Delete product listing"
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
              )}

            </div>
          )
        )}

      </main>
    </div>
  );
}
