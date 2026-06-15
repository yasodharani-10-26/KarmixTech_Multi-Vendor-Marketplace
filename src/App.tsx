import React, { useState, useEffect } from 'react';
import { api } from './lib/api';
import { User } from './types';
import AuthPage from './components/AuthPage';
import CustomerDashboard from './components/CustomerDashboard';
import VendorDashboard from './components/VendorDashboard';
import AdminDashboard from './components/AdminDashboard';
import { RefreshCw, Store } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);

  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setSessionLoading(false);
        return;
      }

      try {
        const data = await api.getMe();
        setCurrentUser(data.user);
      } catch (err) {
        console.warn('Session verification failed, logging out:', err);
        // Stale or expired token, clear details
        api.logout();
        setCurrentUser(null);
      } finally {
        setSessionLoading(false);
      }
    };

    verifySession();
  }, []);

  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    api.logout();
    setCurrentUser(null);
  };

  const handleProfileUpdate = (updatedUser: User) => {
    setCurrentUser(updatedUser);
  };

  // Render spinner when validating tokens on system load
  if (sessionLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 text-white">
        <div className="flex items-center gap-2 font-display text-2xl font-bold text-white tracking-widest mb-6 animate-pulse">
          <Store className="w-8 h-8 text-indigo-400" />
          <span>NEXUS</span>
        </div>
        <div className="relative inline-block w-8 h-8 mb-4">
          <span className="absolute inset-0 border-2 border-slate-800 rounded-full"></span>
          <span className="absolute inset-0 border-2 border-indigo-400 rounded-full border-t-transparent animate-spin"></span>
        </div>
        <p className="text-slate-400 text-xs font-mono select-none tracking-wider">SECURE AUTHORIZATION BOOTLOADER...</p>
      </div>
    );
  }

  // State: Logged-out (Auth flow)
  if (!currentUser) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  // State: Logged-in (Role-based Dashboard Dispatcher)
  switch (currentUser.role) {
    case 'admin':
      return <AdminDashboard currentUser={currentUser} onLogout={handleLogout} />;
    case 'vendor':
      return (
        <VendorDashboard 
          currentUser={currentUser} 
          onLogout={handleLogout} 
          onProfileUpdate={handleProfileUpdate} 
        />
      );
    case 'customer':
    default:
      return <CustomerDashboard currentUser={currentUser} onLogout={handleLogout} />;
  }
}
