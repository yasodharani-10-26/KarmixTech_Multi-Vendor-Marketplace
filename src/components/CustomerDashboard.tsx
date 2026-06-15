import React, { useState, useEffect, useRef } from 'react';
import { 
  ShoppingBag, Search, Sparkles, Star, Plus, Minus, ShoppingCart, 
  X, CreditCard, ChevronRight, CheckCircle2, PackageSearch, 
  MapPin, MessageSquare, Send, Tag, HelpCircle, Store, LogOut, ArrowLeft
} from 'lucide-react';
import { api } from '../lib/api';
import { Product, Order, OrderItem, Conversation, Message, User } from '../types';

interface CustomerDashboardProps {
  currentUser: User;
  onLogout: () => void;
}

export default function CustomerDashboard({ currentUser, onLogout }: CustomerDashboardProps) {
  // Feed listings
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Browsing filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Interactive Product Modal
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [activeProductQty, setActiveProductQty] = useState(1);
  const [contactingVendor, setContactingVendor] = useState(false);
  const [vendorQuestionText, setVendorQuestionText] = useState('');

  // Cart Local State
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);
  const [showCartDrawer, setShowCartDrawer] = useState(false);

  // Checkout and simulators
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'details' | 'submitting' | 'success'>('cart');
  const [shippingName, setShippingName] = useState(currentUser.name);
  const [shippingAddress, setShippingAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Credit Card');
  const [cardHolder, setCardHolder] = useState(currentUser.name);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExp, setCardExp] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [latestCreatedOrder, setLatestCreatedOrder] = useState<Order | null>(null);

  // Tabs (Browse, Orders History, Messages)
  const [activeTab, setActiveTab] = useState<'shop' | 'orders' | 'messages'>('shop');

  // Customer Orders List
  const [orders, setOrders] = useState<Order[]>([]);

  // Customer Conversations
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messageHistory, setMessageHistory] = useState<Message[]>([]);
  const [newMessageText, setNewMessageText] = useState('');
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const loadFeed = async () => {
    setLoading(true);
    setError('');
    try {
      const filters = selectedCategory !== 'All' ? { category: selectedCategory } : undefined;
      const fetchedProducts = await api.getProducts(filters);
      setProducts(fetchedProducts);

      const fetchedOrders = await api.getOrders();
      setOrders(fetchedOrders);

      const fetchedConvs = await api.getConversations();
      setConversations(fetchedConvs);
    } catch (err: any) {
      setError(err.message || 'Failed to sync marketplace feed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed();
  }, [selectedCategory, activeTab]);

  // Support Inbox pooling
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
      interval = setInterval(fetchHistory, 4000);
    }
    return () => clearInterval(interval);
  }, [activeConversation]);

  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messageHistory]);

  const categories = ['All', 'Handmade Crafts', 'Home Decor', 'Fashion & Apparel', 'Tech & Gadgets'];

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.vendorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Cart operations
  const addToCart = (product: Product, quantity: number) => {
    const existingIndex = cart.findIndex(item => item.product.id === product.id);
    if (existingIndex > -1) {
      const currentQty = cart[existingIndex].quantity;
      if (currentQty + quantity > product.stock) {
        alert(`Insufficient stock. Only ${product.stock} units remaining.`);
        return;
      }
      const updated = [...cart];
      updated[existingIndex].quantity += quantity;
      setCart(updated);
    } else {
      if (quantity > product.stock) {
        alert(`Insufficient stock. Only ${product.stock} units remaining.`);
        return;
      }
      setCart([...cart, { product, quantity }]);
    }
    setActiveProduct(null);
    setActiveProductQty(1);
    setShowCartDrawer(true);
  };

  const updateCartQty = (productId: string, diff: number) => {
    const idx = cart.findIndex(it => it.product.id === productId);
    if (idx === -1) return;
    
    const updated = [...cart];
    const newQty = updated[idx].quantity + diff;
    const prod = updated[idx].product;

    if (newQty > prod.stock) {
      alert(`Only ${prod.stock} units available in stock.`);
      return;
    }

    if (newQty <= 0) {
      updated.splice(idx, 1);
    } else {
      updated[idx].quantity = newQty;
    }
    setCart(updated);
  };

  const cartTotalSum = cart.reduce((acc, it) => acc + (it.product.price * it.quantity), 0);

  // Direct question overlay on product modal
  const handleSendVendorQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProduct || !vendorQuestionText.trim()) return;

    try {
      await api.sendMessage({
        receiverId: activeProduct.vendorId,
        receiverName: activeProduct.vendorName,
        content: vendorQuestionText.trim(),
        productId: activeProduct.id,
        productName: activeProduct.name
      });
      alert(`Message successfully dispatched to ${activeProduct.vendorName}! You can view reviews and follow-ups in the "Client Messages" tab.`);
      setVendorQuestionText('');
      setContactingVendor(false);
    } catch (err: any) {
      alert(err.message || 'Failed to dispatch question.');
    }
  };

  // Submit Checkout & Credit Card Swipe simulation
  const handleProceedCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shippingAddress.trim() || !shippingName.trim()) {
      alert('Please fill in shipping information details.');
      return;
    }
    setCheckoutStep('details');
  };

  const handleSimulatePayment = async () => {
    setCheckoutStep('submitting');
    setError('');

    if (paymentMethod === 'Credit Card') {
      if (!cardNumber || !cardExp || !cardCvv) {
        alert('Please fill in card detail elements to authorize payment.');
        setCheckoutStep('details');
        return;
      }
    }

    // Prepare items format matching backend schema OrderItem
    const orderItems: OrderItem[] = cart.map(it => ({
      productId: it.product.id,
      name: it.product.name,
      price: it.product.price,
      quantity: it.quantity,
      imageUrl: it.product.imageUrl
    }));

    try {
      const order = await api.createOrder({
        items: orderItems,
        totalAmount: cartTotalSum,
        shippingAddress: shippingAddress.trim(),
        paymentMethod
      });

      // Simulate swipe processing check
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Credit card simulation success, mark order as paid
      const finalizedOrder = await api.payOrder(order.id, 'paid');
      setLatestCreatedOrder(finalizedOrder);
      setCart([]);
      setCheckoutStep('success');
      
      // Update order histories
      const fetchedOrders = await api.getOrders();
      setOrders(fetchedOrders);
    } catch (err: any) {
      setError(err.message || 'Transaction declined by payment engine.');
      setCheckoutStep('details');
    }
  };

  // Chat window messages submission
  const handleSendInboxMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessageText.trim() || !activeConversation) return;

    try {
      const msg = await api.sendMessage({
        receiverId: activeConversation.vendorId,
        receiverName: activeConversation.vendorName,
        content: newMessageText.trim()
      });
      setMessageHistory([...messageHistory, msg]);
      setNewMessageText('');

      // Update conversations locally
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

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-indigo-150 relative">
      
      {/* Top Header */}
      <header className="bg-white border-b border-slate-105 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center flex-wrap gap-4">
          
          <div className="flex items-center gap-3">
            <ShoppingBag className="w-6.5 h-6.5 text-indigo-600" />
            <div>
              <h1 className="font-display font-black text-xl tracking-wide flex items-center gap-1.5 text-slate-900">
                Nexus <span className="text-indigo-600 text-xs px-2.5 py-0.5 rounded-full border border-indigo-100 bg-indigo-50 font-mono tracking-normal font-semibold uppercase">Market</span>
              </h1>
              <p className="text-[10px] text-slate-400 font-mono tracking-wider">Independent Multi-Vendor Trading Portal</p>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="flex items-center gap-2 md:gap-5 flex-wrap">
            <button
              id="customer-tab-shop"
              onClick={() => { setActiveTab('shop'); setSelectedCategory('All'); }}
              className={`px-3 py-1.5 rounded-xl text-xs sm:text-xs tracking-wider uppercase font-bold transition cursor-pointer ${
                activeTab === 'shop' ? 'bg-indigo-650 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Browse Products
            </button>
            <button
              id="customer-tab-orders"
              onClick={() => setActiveTab('orders')}
              className={`px-3 py-1.5 rounded-xl text-xs sm:text-xs tracking-wider uppercase font-bold transition cursor-pointer ${
                activeTab === 'orders' ? 'bg-indigo-650 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Order Tracker ({orders.length})
            </button>
            <button
              id="customer-tab-messages"
              onClick={() => setActiveTab('messages')}
              className={`px-3 py-1.5 rounded-xl text-xs sm:text-xs tracking-wider uppercase font-bold transition cursor-pointer ${
                activeTab === 'messages' ? 'bg-indigo-650 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Messenger
            </button>

            {/* Shopping Cart Trigger */}
            <button
              id="customer-btn-cart-trigger"
              onClick={() => { setShowCartDrawer(true); setCheckoutStep('cart'); }}
              className="px-3.5 py-2 hover:bg-slate-50 text-slate-650 border border-slate-200 hover:border-slate-350 transition rounded-xl flex items-center gap-1 text-xs font-bold cursor-pointer relative"
            >
              <ShoppingCart className="w-4 h-4 text-indigo-600" />
              <span>Cart</span>
              {cart.length > 0 ? (
                <span className="bg-rose-500 text-white font-mono font-bold text-[9px] px-1.5 py-0.5 rounded-full text-center relative -right-1 animate-bounce">
                  {cart.reduce((sum, i) => sum + i.quantity, 0)}
                </span>
              ) : null}
            </button>

            <button 
              id="customer-btn-logout"
              onClick={onLogout}
              className="p-2 border border-slate-200 text-slate-400 hover:text-slate-705 bg-white hover:bg-slate-50 rounded-xl transition cursor-pointer"
              title="Logout session"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>
      </header>

      {/* Main Grid Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
        
        {/* TAB: SHOP */}
        {activeTab === 'shop' && (
          <div className="space-y-8 animate-fade-in">
            
            {/* Banner block */}
            <div className="relative bg-slate-900 rounded-3xl p-8 md:p-14 text-white overflow-hidden flex flex-col justify-between min-h-[220px]">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-indigo-900 via-slate-900 to-black opacity-80 z-0"></div>
              
              <div className="relative z-10 max-w-2xl">
                <span className="text-[10px] bg-indigo-500/10 border border-indigo-400/30 text-indigo-300 font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded-full">Explore catalog</span>
                <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight leading-tight mt-4 text-white">
                  Discover bespoke goods from <span className="text-indigo-300">verified merchants</span>.
                </h2>
                <p className="text-slate-300 text-sm mt-3 leading-relaxed">
                  Supporting independent artisans, creators, and technology suppliers through secure role-based portals and checkout gateways.
                </p>
              </div>
            </div>

            {/* Category selection and searches */}
            <div className="flex justify-between items-center flex-wrap gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
              <div className="flex gap-2 py-1 max-w-full overflow-x-auto">
                {categories.map(cat => (
                  <button
                    key={cat}
                    id={`filter-category-${cat}`}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide whitespace-nowrap transition cursor-pointer ${
                      selectedCategory === cat 
                        ? 'bg-indigo-600 text-white' 
                        : 'bg-slate-50 hover:bg-slate-120 text-slate-600'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:max-w-xs shrink-0">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  id="customer-product-search"
                  placeholder="Search articles or shops..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:border-indigo-505 focus:ring-1 focus:ring-indigo-650/10 focus:outline-none rounded-xl text-xs font-body text-slate-800"
                />
              </div>
            </div>

            {/* ERROR STATS */}
            {error && (
              <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl text-rose-700 text-xs font-medium">
                {error}
              </div>
            )}

            {/* PRODUCTS STREAM */}
            {loading ? (
              <div className="py-24 text-center">
                <div className="relative inline-block w-12 h-12 mb-4">
                  <span className="absolute inset-0 border-4 border-indigo-100 rounded-full"></span>
                  <span className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></span>
                </div>
                <p className="text-slate-500 text-sm font-semibold">Tuning Product Wavebands...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-24 text-center border-2 border-dashed border-slate-200 rounded-3xl bg-white space-y-3">
                <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 mx-auto">
                  <PackageSearch className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-755 text-sm">No items found matching criteria</h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">Try broadening your search query or switching categories in filters.</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredProducts.map(prod => (
                  <div 
                    key={prod.id} 
                    id={`product-card-${prod.id}`}
                    onClick={() => { setActiveProduct(prod); setActiveProductQty(1); }}
                    className="group bg-white rounded-2.5xl border border-slate-100 overflow-hidden hover:border-slate-350 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between hover:-translate-y-1 hover:cursor-pointer"
                  >
                    {/* Item Image */}
                    <div className="relative overflow-hidden aspect-video bg-slate-100">
                      <img 
                        src={prod.imageUrl} 
                        alt={prod.name} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                        referrerPolicy="no-referrer"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-1 bg-white/90 backdrop-blur-xs text-[9px] font-mono font-bold text-slate-900 rounded-lg shadow-sm tracking-wide">
                        {prod.category}
                      </span>
                      {prod.stock === 0 ? (
                        <span className="absolute inset-x-0 bottom-0 bg-rose-600/90 py-1.5 text-center text-white font-bold font-mono text-[10px] tracking-widest uppercase">OUT OF STOCK</span>
                      ) : prod.stock <= 4 ? (
                        <span className="absolute top-3 right-3 px-2.5 py-1 bg-amber-500 text-white font-mono font-bold text-[9px] uppercase rounded-lg shadow-sm">ONLY {prod.stock} LEFT</span>
                      ) : null}
                    </div>

                    {/* Metadata Content */}
                    <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex justify-between items-start gap-4">
                          <h4 className="font-display font-bold text-base text-slate-900 tracking-tight line-clamp-1 py-0.5">{prod.name}</h4>
                          <span className="text-base font-extrabold text-slate-955 font-mono inline-block text-right shrink-0">${prod.price.toFixed(2)}</span>
                        </div>
                        <p className="text-xs text-slate-450 line-clamp-2 leading-relaxed">{prod.description}</p>
                      </div>

                      {/* Merchant references and ratings */}
                      <div className="pt-4 border-t border-slate-100 flex justify-between items-center text-[11px]">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold text-slate-600 bg-slate-50 font-mono border border-slate-150">
                          <Store className="w-3.5 h-3.5 text-slate-400" />
                          <span>{prod.vendorName}</span>
                        </span>
                        
                        <div className="flex items-center gap-1 font-mono text-amber-600 font-bold">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          <span>{prod.rating.toFixed(1)}</span>
                          <span className="text-slate-400">({prod.reviewsCount})</span>
                        </div>
                      </div>
                    </div>

                  </div>
                ))}
              </div>
            )}

            {/* PRODUCT DETAIL MODAL OVERLAY */}
            {activeProduct && (
              <div className="fixed inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 z-50">
                <div className="bg-white max-w-2xl w-full rounded-2.5xl border border-slate-200 overflow-hidden shadow-2xl animate-scale-up grid md:grid-cols-2 max-h-[90vh]">
                  
                  {/* Left component image */}
                  <div className="relative bg-slate-100 h-64 md:h-full min-h-[250px]">
                    <img src={activeProduct.imageUrl} alt={activeProduct.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    <span className="absolute top-4 left-4 bg-white/90 px-3 py-1 text-[10px] font-mono uppercase tracking-wide font-bold text-slate-900 rounded-lg shadow-sm border border-slate-150">
                      {activeProduct.category}
                    </span>
                  </div>

                  {/* Right side information */}
                  <div className="p-6 md:p-8 flex flex-col justify-between overflow-y-auto max-h-[450px] md:max-h-[600px] space-y-6">
                    
                    {/* Header Details */}
                    <div>
                      <div className="flex justify-between items-start gap-4 mb-2">
                        <h3 className="font-display font-extrabold text-xl text-slate-900 tracking-tight leading-snug">{activeProduct.name}</h3>
                        <button onClick={() => { setActiveProduct(null); setContactingVendor(false); }} className="text-slate-400 hover:text-slate-650 cursor-pointer p-1 shrink-0">
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      <div className="flex gap-3 items-center flex-wrap pt-1 pb-4">
                        <span className="text-lg font-black text-indigo-650 font-mono">${activeProduct.price.toFixed(2)}</span>
                        <span className="text-slate-400 font-mono">|</span>
                        <div className="flex items-center gap-1 font-mono text-xs text-amber-600 font-bold">
                          <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                          <span>{activeProduct.rating.toFixed(1)}</span>
                          <span className="text-slate-400 font-normal">({activeProduct.reviewsCount} reviews)</span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-500 leading-relaxed pt-2 border-t border-slate-100">{activeProduct.description}</p>
                    </div>

                    {/* Interactive chat builder overlay */}
                    {contactingVendor ? (
                      <form onSubmit={handleSendVendorQuestion} className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 mt-2 space-y-3.5 animate-slice-down">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-bold text-indigo-950 uppercase tracking-wide">Inquire with {activeProduct.vendorName}</span>
                          <button type="button" onClick={() => setContactingVendor(false)} className="text-[10px] font-bold text-indigo-600 hover:text-indigo-850 cursor-pointer">Cancel</button>
                        </div>
                        <textarea
                          placeholder={`Ask about shipping, dimensions, customization parameters...`}
                          value={vendorQuestionText}
                          onChange={(e) => setVendorQuestionText(e.target.value)}
                          rows={2}
                          className="w-full p-2 text-xs bg-white border border-slate-200 focus:outline-none rounded-lg text-slate-800 resize-none"
                          required
                        />
                        <button
                          type="submit"
                          id="customer-btn-submit-inquiry"
                          className="w-full py-1.5 px-3 bg-indigo-600 hover:bg-indigo-750 font-bold text-white text-[10px] uppercase rounded-lg transition tracking-wide cursor-pointer flex items-center justify-center gap-1"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>SEND INQUIRY WIRE</span>
                        </button>
                      </form>
                    ) : (
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs flex justify-between items-center">
                        <div>
                          <p className="text-[10px] font-mono text-slate-400">Sold by</p>
                          <p className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                            <Store className="w-4 h-4 text-indigo-500 shrink-0" />
                            <span>{activeProduct.vendorName}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          id="customer-btn-initiate-contact"
                          onClick={() => setContactingVendor(true)}
                          className="px-3 py-1.5 border border-indigo-200 text-indigo-600 font-bold rounded-lg hover:bg-white text-[10px] uppercase cursor-pointer"
                        >
                          Contact Shop
                        </button>
                      </div>
                    )}

                    {/* Stock check & Add to Card Buttons */}
                    <div className="pt-4 border-t border-slate-110 space-y-4">
                      {activeProduct.stock > 0 ? (
                        <div className="space-y-4">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Select Quantity</span>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => setActiveProductQty(Math.max(1, activeProductQty - 1))}
                                className="p-1 border border-slate-200 text-slate-600 rounded bg-slate-50 cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="font-mono font-bold text-sm w-4 text-center text-slate-850">{activeProductQty}</span>
                              <button
                                type="button"
                                onClick={() => setActiveProductQty(Math.min(activeProduct.stock, activeProductQty + 1))}
                                className="p-1 border border-slate-200 text-slate-600 rounded bg-slate-50 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <button
                            type="button"
                            id="customer-btn-add-to-cart"
                            onClick={() => addToCart(activeProduct, activeProductQty)}
                            className="w-full py-3 px-4 rounded-xl font-bold text-xs tracking-wider uppercase text-white bg-indigo-600 hover:bg-indigo-750 hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer shadow shadow-indigo-100"
                          >
                            <ShoppingCart className="w-4 h-4" />
                            <span>ADD TO ORDERS CART</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="w-full py-3 px-4 rounded-xl text-xs font-bold text-slate-400 bg-slate-100 cursor-not-allowed"
                        >
                          SOLDOUT (Unavailable)
                        </button>
                      )}
                    </div>

                  </div>

                </div>
              </div>
            )}

          </div>
        )}

        {/* TAB: ORDERS HISTORIES */}
        {activeTab === 'orders' && (
          <div className="bg-white p-6 rounded-2.5xl border border-slate-100 shadow-sm space-y-6">
            <h3 className="font-display font-extrabold text-lg text-slate-900 tracking-tight flex items-center gap-2">
              <PackageSearch className="w-5.3 h-5.3 text-indigo-600" />
              <span>Historical Order Tracker Ledger</span>
            </h3>

            {orders.length === 0 ? (
              <div className="py-24 text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 mx-auto">
                  <PackageSearch className="w-8 h-8 opacity-75" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-800 text-xs">No orders recorded yet</h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">Items added in your cart and checked out will populate this historical timeline view.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {orders.map(order => (
                  <div key={order.id} className="p-6 border border-slate-105 rounded-2xl hover:border-slate-300 transition space-y-4">
                    
                    {/* Log details */}
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3 flex-wrap gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-extrabold text-sm text-slate-900">{order.id}</span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-widest capitalize ${
                            order.paymentStatus === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                          }`}>
                            Invoice: {order.paymentStatus}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono mt-1">Slipped Date: {new Date(order.createdAt).toLocaleString()}</p>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-[9px] text-slate-400 font-bold uppercase">Total Bill</p>
                          <p className="text-sm font-extrabold text-indigo-650 font-mono">${order.totalAmount.toFixed(2)}</p>
                        </div>
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-[10px] font-bold tracking-widest capitalize rounded-lg ${
                          order.status === 'delivered' ? 'bg-emerald-55 text-emerald-755 font-extrabold' :
                          order.status === 'shipped' ? 'bg-indigo-50 border-indigo-100 text-indigo-700' : 
                          'bg-amber-50 text-amber-800'
                        }`}>
                          Pipeline: {order.status}
                        </span>
                      </div>
                    </div>

                    {/* Order List components */}
                    <div className="space-y-2">
                      {order.items.map(item => (
                        <div key={item.productId} className="flex gap-4 items-center text-xs text-slate-800">
                          <img src={item.imageUrl} alt={item.name} className="w-8 h-8 object-cover rounded border border-slate-150" referrerPolicy="no-referrer" />
                          <div className="flex-1">
                            <p className="font-semibold">{item.name}</p>
                            <p className="text-[10px] text-slate-400 font-mono">${item.price.toFixed(2)} &times; {item.quantity}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Footer destination */}
                    <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between items-center flex-wrap gap-2">
                      <p className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>Address: {order.shippingAddress}</span>
                      </p>
                      <p className="font-mono text-[10px]">Payment Class: {order.paymentMethod}</p>
                    </div>

                  </div>
                ))}
              </div>
            )}

          </div>
        )}

        {/* TAB: CUSTOMER MESSENGER CHAT */}
        {activeTab === 'messages' && (
          <div className="bg-white border border-slate-150 rounded-2.5xl shadow-sm overflow-hidden h-[540px] grid md:grid-cols-12 animate-fade-in">
            
            {/* Conversations list tray */}
            <div className="md:col-span-4 border-r border-slate-150 flex flex-col h-full bg-slate-50/50">
              <div className="p-4 bg-slate-55 border-b border-slate-110">
                <h4 className="text-xs font-bold uppercase text-slate-650 tracking-wider">Active Shop Support Channels</h4>
              </div>
              
              {conversations.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-xs">No active shop conversations found. Contact support via any product listing details modal.</div>
              ) : (
                <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
                  {conversations.map(conv => {
                    const isSelected = activeConversation?.id === conv.id;
                    return (
                      <button
                        key={conv.id}
                        id={`customer-conv-item-${conv.id}`}
                        onClick={() => setActiveConversation(conv)}
                        className={`w-full text-left p-4 hover:bg-slate-100/50 transition flex justify-between cursor-pointer ${
                          isSelected ? 'bg-white border-l-4 border-indigo-650 pl-3' : ''
                        }`}
                      >
                        <div className="max-w-[80%] space-y-1">
                          <p className="font-semibold text-slate-800 text-xs flex items-center gap-1">
                            <Store className="w-3.5 h-3.5 text-indigo-505" />
                            <span>{conv.vendorName}</span>
                          </p>
                          <p className="text-[11px] text-slate-400 truncate mt-0.5">{conv.lastMessageText}</p>
                        </div>
                        <div className="text-right flex flex-col items-end gap-1 font-mono text-[9px] text-slate-400">
                          <span>
                            {new Date(conv.lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {conv.unreadCountCustomer > 0 ? (
                            <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></span>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Conversation Window */}
            <div className="md:col-span-8 flex flex-col h-full relative">
              {activeConversation ? (
                <div className="flex flex-col h-full">
                  
                  {/* Header bar */}
                  <div className="p-4 border-b border-slate-110 bg-slate-50/50 flex justify-between items-center">
                    <div>
                      <p className="text-xs font-bold text-slate-900 flex items-center gap-1">
                        <Store className="w-4 h-4 text-indigo-650" />
                        <span>Chatting with shop: {activeConversation.vendorName}</span>
                      </p>
                    </div>
                  </div>

                  {/* Message displays */}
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
                            {m.productName && !isSelf && (
                              <div className="p-1.5 border-l-2 border-indigo-400 bg-black/10 text-white mt-0.5 mb-2 rounded font-mono text-[9px] truncate">
                                Item: {m.productName}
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

                  {/* Submission box */}
                  <form onSubmit={handleSendInboxMessage} className="p-4 border-t border-slate-115 flex gap-2 bg-slate-55">
                    <input
                      type="text"
                      id="customer-chat-input"
                      placeholder="Type your message description..."
                      value={newMessageText}
                      onChange={(e) => setNewMessageText(e.target.value)}
                      className="flex-1 px-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-650 bg-white"
                    />
                    <button
                      id="customer-chat-btn-send"
                      type="submit"
                      className="p-2 rounded-xl bg-indigo-600 hover:bg-slate-950 text-white transition cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>

                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center p-8 space-y-4">
                  <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                    <MessageSquare className="w-8 h-8 opacity-75" />
                  </div>
                  <div>
                    <h5 className="font-semibold text-slate-800 text-sm">Ongoing Support Communications</h5>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm">Select any ongoing active support session in the side tray to read replies and send questions to shop owners.</p>
                  </div>
                </div>
              )}
            </div>

          </div>
        )}

      </main>

      {/* FIXED SLIDE DRAWER: SHOPPING CART AND CHECKOUT PIPELINES */}
      {showCartDrawer && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex justify-end z-50">
          <div className="bg-white max-w-md w-full h-full flex flex-col justify-between overflow-y-auto animate-slide-left border-l border-slate-200 shadow-2xl relative">
            
            {/* Drawer Header */}
            <div className="p-6 border-b border-slate-105 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-display font-extrabold text-base text-slate-900 tracking-tight flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-indigo-600" />
                <span>
                  {checkoutStep === 'cart' ? 'Your Shopping Bag' : 
                   checkoutStep === 'details' ? 'Transaction & Checkout Details' :
                   checkoutStep === 'success' ? 'Checkout Receipt' : 'Authorizing swipe...'}
                </span>
              </h3>
              <button onClick={() => setShowCartDrawer(false)} className="text-slate-400 hover:text-slate-650 p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Inner scroll panels conditional states */}
            <div className="p-6 flex-1 overflow-y-auto space-y-6">
              
              {/* STATE 1: VIEW CART ITEMS */}
              {checkoutStep === 'cart' && (
                <div className="space-y-6">
                  {cart.length === 0 ? (
                    <div className="py-24 text-center space-y-3">
                      <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto opacity-75" />
                      <p className="text-xs text-slate-400 font-semibold">Your shopping card bag is empty</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {cart.map(item => (
                        <div key={item.product.id} className="flex gap-4 items-center bg-slate-50 p-4 rounded-2xl border border-slate-105 hover:border-slate-300 transition">
                          <img src={item.product.imageUrl} alt={item.product.name} className="w-12 h-12 object-cover rounded-lg border border-slate-150" referrerPolicy="no-referrer" />
                          <div className="flex-1 overflow-hidden">
                            <h5 className="font-semibold text-xs text-slate-900 truncate">{item.product.name}</h5>
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">${item.product.price.toFixed(2)} &times; {item.quantity}</p>
                          </div>
                          
                          <div className="flex items-center gap-2 shrink-0">
                            <button onClick={() => updateCartQty(item.product.id, -1)} className="p-0.5 border border-slate-200 text-slate-505 rounded cursor-pointer bg-white">
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-mono font-bold text-xs text-slate-800 w-3 text-center">{item.quantity}</span>
                            <button onClick={() => updateCartQty(item.product.id, 1)} className="p-0.5 border border-slate-200 text-slate-505 rounded cursor-pointer bg-white">
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}

                      {/* Cumulative Total values */}
                      <div className="space-y-2.5 pt-4 border-t border-slate-155">
                        <div className="flex justify-between items-center text-xs font-semibold">
                          <span className="text-slate-500">Subtotal items</span>
                          <span className="text-slate-900 font-mono">${cartTotalSum.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs font-semibold">
                          <span className="text-slate-500">Simulated Shipping</span>
                          <span className="text-indigo-650 font-bold font-mono">FREE SHIPPING</span>
                        </div>
                        <div className="flex justify-between items-center text-sm font-bold pt-2 border-t border-dashed border-slate-200">
                          <span>Est Total Bill</span>
                          <span className="text-indigo-650 font-mono text-base">${cartTotalSum.toFixed(2)}</span>
                        </div>
                      </div>

                    </div>
                  )}
                </div>
              )}

              {/* STATE 2: SHIPPING INPUT AND CREDIT CARD SWIPE DETAILS */}
              {checkoutStep === 'details' && (
                <div className="space-y-4 animate-fade-in">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-1">Fulfillment Details</h4>
                  
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Receipt Name *</label>
                    <input
                      type="text"
                      placeholder="Shipping Recipient"
                      value={shippingName}
                      onChange={(e) => setShippingName(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 focus:bg-white text-xs text-slate-800 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Shipping Destination Address *</label>
                    <input
                      type="text"
                      placeholder="e.g. 123 Main St, Applet City"
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-55 border border-slate-200 focus:bg-white focus:outline-none text-xs text-slate-800 rounded-xl"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Simulated Gate Choices *</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-xs text-slate-800 rounded-xl focus:outline-none"
                    >
                      <option value="Credit Card">Credit Card Swipe</option>
                      <option value="PayPal">PayPal Check</option>
                      <option value="Apple Pay">Apple Pay Integration</option>
                    </select>
                  </div>

                  {/* Credit Card simulator card panel */}
                  {paymentMethod === 'Credit Card' && (
                    <div className="p-4 bg-slate-900 text-white rounded-2.5xl space-y-3.5 shadow-md relative overflow-hidden text-xs mt-3">
                      <div className="absolute inset-0 bg-gradient-to-tr from-indigo-950 via-slate-950 to-indigo-950 opacity-90 z-0"></div>
                      
                      <div className="relative z-10 flex justify-between items-center pb-2 border-b border-slate-800">
                        <span className="font-mono text-[9px] tracking-widest text-indigo-300 font-bold uppercase">NEXUS SIM SWIPE CARD</span>
                        <CreditCard className="w-5 h-5 text-indigo-400" />
                      </div>

                      <div className="space-y-3 relative z-10">
                        <div>
                          <label className="block text-[8px] font-bold text-slate-400 uppercase">Card number string</label>
                          <input
                            type="text"
                            placeholder="4111 2222 3333 4444"
                            value={cardNumber}
                            onChange={(e) => setCardNumber(e.target.value)}
                            className="bg-transparent border-b border-slate-800 focus:border-indigo-400 focus:outline-none font-mono text-xs w-full text-white pt-1 tracking-widest"
                            required
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[8px] font-bold text-slate-400 uppercase">Expiry code</label>
                            <input
                              type="text"
                              placeholder="MM/YY"
                              value={cardExp}
                              onChange={(e) => setCardExp(e.target.value)}
                              className="bg-transparent border-b border-slate-800 focus:border-indigo-400 focus:outline-none font-mono text-xs w-full text-white pt-1"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-[8px] font-bold text-slate-400 uppercase">Security code cvv</label>
                            <input
                              type="password"
                              placeholder="•••"
                              value={cardCvv}
                              onChange={(e) => setCardCvv(e.target.value)}
                              className="bg-transparent border-b border-slate-800 focus:border-indigo-400 focus:outline-none font-mono text-xs w-full text-white pt-1"
                              required
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* STATE 3: SUBMITTING TRANSACTION */}
              {checkoutStep === 'submitting' && (
                <div className="py-24 text-center space-y-4 animate-fade-in">
                  <div className="relative inline-block w-12 h-12">
                    <span className="absolute inset-0 border-4 border-indigo-100 rounded-full"></span>
                    <span className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></span>
                  </div>
                  <h4 className="font-semibold text-slate-800 text-sm">Authorizing Swipe Ledger...</h4>
                  <p className="text-xs text-slate-400 font-medium">Validating cryptographic order parameters, decrementing stock tables, and packaging order dispatch tickets.</p>
                </div>
              )}

              {/* STATE 4: SUCCESS RECEIPT */}
              {checkoutStep === 'success' && latestCreatedOrder && (
                <div className="space-y-6 text-center py-8 animate-scale-up">
                  <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center mx-auto text-emerald-600 animate-pulse border border-emerald-100">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div>
                    <h4 className="font-display font-extrabold text-base text-slate-900">ORDER CONFIRMED SUCCESSFUL</h4>
                    <p className="text-xs text-slate-400 mt-1">Simulated swipe passed checks. Stock updated.</p>
                  </div>

                  <div className="bg-slate-50 border border-slate-105 rounded-2xl p-4 text-xs font-mono select-all space-y-2 text-left">
                    <div className="flex justify-between border-b pb-2 mb-2 font-bold text-slate-500 uppercase text-[9px]">
                      <span>Receipt Field</span>
                      <span>Value Record</span>
                    </div>
                    <p className="flex justify-between"><span>Tracking Uid:</span> <strong className="text-slate-800">{latestCreatedOrder.id}</strong></p>
                    <p className="flex justify-between"><span>Authorized sum:</span> <strong className="text-slate-800">${latestCreatedOrder.totalAmount.toFixed(2)}</strong></p>
                    <p className="flex justify-between"><span>Payment form:</span> <strong className="text-slate-800">{latestCreatedOrder.paymentMethod}</strong></p>
                    <p className="flex justify-between"><span>Dispatch block:</span> <strong className="text-indigo-600">PREPING DISPATCH</strong></p>
                  </div>
                </div>
              )}

            </div>

            {/* Drawer Footer Actions */}
            <div className="p-6 border-t border-slate-105 bg-slate-50 flex gap-2">
              {checkoutStep === 'cart' && cart.length > 0 && (
                <button
                  type="button"
                  id="checkout-btn-to-details"
                  onClick={handleProceedCheckout}
                  className="w-full py-3 bg-indigo-650 hover:bg-slate-950 font-bold text-xs text-white uppercase rounded-xl tracking-wider hover:shadow-lg hover:cursor-pointer transition flex items-center justify-center gap-2 shadow shadow-indigo-100"
                >
                  <span>PROCEED TO FULFILLMENT DETAILS</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}

              {checkoutStep === 'details' && (
                <div className="w-full space-y-2">
                  <button
                    type="button"
                    id="checkout-btn-authorize"
                    onClick={handleSimulatePayment}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-750 font-bold text-xs text-white uppercase tracking-wider rounded-xl hover:cursor-pointer transition shadow shadow-indigo-150"
                  >
                    AUTHORIZE SIMULATED PAYMENTS
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckoutStep('cart')}
                    className="w-full py-2 bg-transparent text-slate-500 font-bold text-xs tracking-wider uppercase rounded-xl border border-slate-200 hover:bg-slate-100/50 cursor-pointer text-center"
                  >
                    Back to shopping cart
                  </button>
                </div>
              )}

              {checkoutStep === 'success' && (
                <button
                  type="button"
                  onClick={() => { setShowCartDrawer(false); setCheckoutStep('cart'); setActiveTab('orders'); }}
                  className="w-full py-2.5 bg-slate-900 border border-slate-230 font-bold text-xs text-white uppercase tracking-wider hover:bg-slate-800 rounded-xl hover:cursor-pointer text-center"
                >
                  VIEW LOGGED TRACKING LEDGER
                </button>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
