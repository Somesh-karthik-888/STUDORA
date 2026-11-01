import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { useApp } from '../../context/AppContext';
import { Sparkles, CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export const AppLayout = ({ children }) => {
  const { notification, clearNotification } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-lavender-50 text-slate-800">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex flex-shrink-0">
        <Sidebar />
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-50 flex">
            <Sidebar />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)} />

        {/* Global Adaptive Notification Toast */}
        {notification && (
          <div className="mx-4 lg:mx-8 mt-4 animate-in fade-in slide-in-from-top-4 duration-300">
            <div
              className={`p-4 rounded-2xl border flex items-center justify-between shadow-lg ${
                notification.type === 'success'
                  ? 'bg-emerald-900 text-white border-emerald-700 shadow-emerald-950/20'
                  : notification.type === 'warning'
                  ? 'bg-amber-900 text-white border-amber-700 shadow-amber-950/20'
                  : 'bg-purple-900 text-white border-purple-700 shadow-purple-950/20'
              }`}
            >
              <div className="flex items-center gap-3">
                {notification.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 text-mint-400 flex-shrink-0" />
                ) : (
                  <Sparkles className="w-5 h-5 text-amber-300 flex-shrink-0" />
                )}
                <span className="text-xs font-semibold">{notification.message}</span>
              </div>
              <button
                onClick={clearNotification}
                className="text-slate-300 hover:text-white transition p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 overflow-y-auto px-4 lg:px-8 py-6">
          <div className="max-w-7xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
