import React, { useState } from 'react';
import { Mail, Lock, User as UserIcon, Store, Shield, ArrowRight, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import { User, UserRole } from '../types';

interface AuthPageProps {
  onAuthSuccess: (user: User) => void;
}

export default function AuthPage({ onAuthSuccess }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<UserRole>('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [shopName, setShopName] = useState('');
  const [shopDescription, setShopDescription] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Quick helper accounts to auto-fill for testing/evaluation
  const fillQuickAcc = (type: 'customer' | 'vendor' | 'admin') => {
    if (type === 'customer') {
      setEmail('user@marketplace.com');
      setPassword('user123');
      setRole('customer');
    } else if (type === 'vendor') {
      setEmail('aurora@marketplace.com');
      setPassword('vendor123');
      setRole('vendor');
    } else if (type === 'admin') {
      setEmail('admin@marketplace.com');
      setPassword('admin123');
      setRole('admin');
    }
    setIsLogin(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!email || !password || (!isLogin && !name)) {
      setError('Please fill in all required fields');
      setLoading(false);
      return;
    }

    if (password.length < 4) {
      setError('Password must be at least 4 characters');
      setLoading(false);
      return;
    }

    try {
      if (isLogin) {
        const data = await api.login(email, password);
        onAuthSuccess(data.user);
      } else {
        const payload: any = { email, password, name, role };
        if (role === 'vendor') {
          if (!shopName) {
            setError('Please provide a shop name');
            setLoading(false);
            return;
          }
          payload.shopName = shopName;
          payload.shopDescription = shopDescription;
        }
        const data = await api.register(payload);
        onAuthSuccess(data.user);
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred during authentication');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 selection:bg-indigo-100 font-sans">
      <div className="w-full max-w-5xl grid md:grid-cols-12 bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100 min-h-[600px]">
        
        {/* Left Side: Editorial Banner */}
        <div className="hidden md:flex md:col-span-5 bg-slate-900 flex-col justify-between p-12 text-white relative">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-950 via-slate-900 to-black opacity-90 z-0"></div>
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight text-white mb-2">
              <Store className="w-8 h-8 text-indigo-400" />
              <span>NEXUS</span>
              <span className="text-indigo-400 text-xs px-2 py-0.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 font-mono tracking-normal font-normal">MVM</span>
            </div>
            <p className="text-slate-400 text-xs tracking-wider uppercase font-mono mt-4 font-semibold">The Unified Platform</p>
          </div>

          <div className="relative z-10 my-auto py-12">
            <h1 className="font-display text-4xl font-extrabold tracking-tight leading-tight mb-4 text-white">
              Empowering independent <span className="text-indigo-300">commerce</span>.
            </h1>
            <p className="text-slate-300 leading-relaxed text-sm">
              Manage products, order pipelines, simulated transactions, and client communications dynamically under Nexus role-based systems.
            </p>
          </div>

          <div className="relative z-10 pt-4 border-t border-slate-800 flex flex-col gap-3">
            <p className="text-slate-400 text-xs font-mono font-medium tracking-wide">Developer Demo Presets:</p>
            <div className="flex flex-wrap gap-2">
              <button 
                id="btn-seed-customer"
                onClick={() => fillQuickAcc('customer')} 
                className="px-3 py-1.5 rounded-lg border border-slate-700/60 bg-slate-800/40 hover:bg-slate-850 hover:border-slate-600 transition text-[11px] font-mono text-indigo-200 flex items-center gap-1.5 cursor-pointer"
              >
                <UserIcon className="w-3.5 h-3.5" /> Customer Account
              </button>
              <button 
                id="btn-seed-vendor"
                onClick={() => fillQuickAcc('vendor')} 
                className="px-3 py-1.5 rounded-lg border border-slate-700/60 bg-slate-800/40 hover:bg-slate-850 hover:border-slate-600 transition text-[11px] font-mono text-emerald-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Store className="w-3.5 h-3.5" /> Vendor Account
              </button>
              <button 
                id="btn-seed-admin"
                onClick={() => fillQuickAcc('admin')} 
                className="px-3 py-1.5 rounded-lg border border-slate-700/60 bg-slate-800/40 hover:bg-slate-850 hover:border-slate-600 transition text-[11px] font-mono text-amber-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" /> Root Admin
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Form Handler */}
        <div className="col-span-12 md:col-span-7 p-8 md:p-14 flex flex-col justify-center">
          
          {/* Header */}
          <div className="mb-8">
            <h2 className="font-display text-2xl md:text-3xl font-bold text-slate-900 tracking-tight mb-2">
              {isLogin ? 'Welcome back to Nexus' : 'Create an account'}
            </h2>
            <p className="text-sm text-slate-500">
              {isLogin 
                ? 'Sign in to access your tailored dashboard and pipeline' 
                : 'Select your custom marketplace role to get started'}
            </p>
          </div>

          {/* Quick presets for mobile */}
          <div className="md:hidden block mb-6 px-4 py-3 bg-slate-50 rounded-xl border border-slate-100">
            <p className="text-[11px] font-mono font-semibold text-slate-500 uppercase tracking-widest mb-2 text-center">Quick Presets</p>
            <div className="flex justify-center gap-2 flex-wrap">
              <button onClick={() => fillQuickAcc('customer')} className="px-2.5 py-1 rounded bg-indigo-50 border border-indigo-150 text-[10px] font-mono text-indigo-700 cursor-pointer">Buyer</button>
              <button onClick={() => fillQuickAcc('vendor')} className="px-2.5 py-1 rounded bg-teal-50 border border-teal-150 text-[10px] font-mono text-teal-700 cursor-pointer">Vendor</button>
              <button onClick={() => fillQuickAcc('admin')} className="px-2.5 py-1 rounded bg-amber-50 border border-amber-150 text-[10px] font-mono text-amber-700 cursor-pointer">Admin</button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Mode / Tabs for Register */}
            {!isLogin && (
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl mb-4">
                <button
                  type="button"
                  id="tab-customer-role"
                  onClick={() => setRole('customer')}
                  className={`py-2 px-4 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    role === 'customer' 
                      ? 'bg-white text-slate-900 shadow-sm' 
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span className="flex items-center justify-center gap-2">
                    <UserIcon className="w-3.5 h-3.5" /> Buyer 
                  </span>
                </button>
                <button
                  type="button"
                  id="tab-vendor-role"
                  onClick={() => setRole('vendor')}
                  className={`py-2 px-4 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    role === 'vendor' 
                      ? 'bg-indigo-650 text-white shadow-sm' 
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span className="flex items-center justify-center gap-2">
                    <Store className="w-3.5 h-3.5" /> Shop Vendor
                  </span>
                </button>
              </div>
            )}

            {/* Error Banner */}
            {error && (
              <div id="auth-error-banner" className="bg-rose-50 text-rose-700 p-4 rounded-xl text-xs font-medium border border-rose-100 flex items-center gap-2 animation-fade">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-600 shrink-0"></span>
                <span>{error}</span>
              </div>
            )}

            {/* Inputs */}
            <div className="space-y-3.5">
              
              {!isLogin && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Full Name</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                      <UserIcon className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      id="auth-input-name"
                      placeholder="Jane Doe"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100/50 focus:bg-white text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-body text-slate-800"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Email Address</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    id="auth-input-email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100/50 focus:bg-white text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-body text-slate-800"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Password</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type="password"
                    id="auth-input-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100/50 focus:bg-white text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-body text-slate-800"
                    required
                  />
                </div>
              </div>

              {/* Vendor Info Section */}
              {!isLogin && role === 'vendor' && (
                <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100/40 space-y-3.5 animate-fade-in mt-2">
                  <div className="flex items-center gap-1.5 text-indigo-950 font-semibold text-xs tracking-wide">
                    <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" />
                    <span>SHOP PROFILE DETAILS</span>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 tracking-wide mb-1">Shop Name *</label>
                    <input
                      type="text"
                      id="auth-input-shopname"
                      placeholder="e.g. Celestial Ceramics"
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      className="w-full px-3 py-2 bg-white text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 tracking-wide mb-1">Shop Description</label>
                    <textarea
                      placeholder="Describe what you sell, what makes your products unique..."
                      value={shopDescription}
                      onChange={(e) => setShopDescription(e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 bg-white text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition text-slate-800 resize-none"
                    />
                  </div>
                </div>
              )}

            </div>

            {/* Submit */}
            <button
              type="submit"
              id="btn-auth-submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 rounded-xl font-semibold text-sm tracking-wide text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-850 shadow-md shadow-indigo-150 hover:shadow-indigo-200 cursor-pointer transition disabled:opacity-75 disabled:pointer-events-none flex items-center justify-center gap-2 group"
            >
              <span>{loading ? 'Authenticating...' : isLogin ? 'Sign In' : 'Create Account'}</span>
              {!loading && <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />}
            </button>
          </form>

          {/* Toggle Register/Login */}
          <div className="text-center mt-6">
            <button
              type="button"
              id="btn-auth-toggle"
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
              }}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-850 transition cursor-pointer"
            >
              {isLogin 
                ? "Don't have an account yet? Register here" 
                : 'Already have an account? Sign In'}
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
