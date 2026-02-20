import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { 
  LayoutDashboard, 
  Target, 
  History, 
  LogOut,
  Menu,
  X,
  Calendar,
  UtensilsCrossed
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { motion, AnimatePresence } from 'framer-motion';

export default function Layout({ children, currentPageName }) {
  const [sidebarOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const isActive = (pageName) => currentPageName === pageName;

  const handleLogout = async () => {
    await base44.auth.logout();
  };

  const [healthGoalsCompleted, setHealthGoalsCompleted] = React.useState(() => {
    return localStorage.getItem('healthGoalsCompleted') === 'true';
  });

  React.useEffect(() => {
    const handleGoalsUpdated = () => {
      const completed = localStorage.getItem('healthGoalsCompleted') === 'true';
      setHealthGoalsCompleted(completed);
    };
    window.addEventListener('goalsUpdated', handleGoalsUpdated);
    return () => {
      window.removeEventListener('goalsUpdated', handleGoalsUpdated);
    };
  }, []);

  const navItems = [
    ...(healthGoalsCompleted ? [] : [{ name: 'Health Goals', icon: Target, pageName: 'Home' }]),
    { name: 'Dashboard', icon: LayoutDashboard, pageName: 'Dashboard' },
    ...(healthGoalsCompleted ? [{ name: 'Weekly Plan', icon: Calendar, pageName: 'WeeklyPlan' }] : []),
    { name: 'Map', icon: UtensilsCrossed, pageName: 'Map' },
    { name: 'History', icon: History, pageName: 'History' },
  ];

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar - Desktop */}
      <div className="hidden md:flex flex-col w-64 bg-gradient-to-b from-gray-900 to-gray-800 text-white shadow-xl">
        <div className="p-6 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Outer circle (plate) */}
              <circle cx="20" cy="20" r="18" stroke="url(#gradient)" strokeWidth="2.5" fill="none"/>
              {/* T shape with negative space */}
              <rect x="17" y="10" width="6" height="20" fill="url(#gradient)"/>
              <rect x="10" y="10" width="20" height="5" fill="url(#gradient)"/>
              {/* Inner circle (bowl/negative space) */}
              <circle cx="20" cy="25" r="4" fill="#1f2937"/>
              <defs>
                <linearGradient id="gradient" x1="0" y1="0" x2="40" y2="40">
                  <stop offset="0%" stopColor="#3b82f6"/>
                  <stop offset="100%" stopColor="#8b5cf6"/>
                </linearGradient>
              </defs>
            </svg>
            <div>
              <h1 className="text-2xl font-bold text-white">
                Track&Table
              </h1>
              <p className="text-xs text-gray-400">Eat smart. Move smart.</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = isActive(item.pageName);
            return (
              <a
                key={item.pageName}
                href={createPageUrl(item.pageName)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-300 hover:bg-gray-700'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.name}</span>
              </a>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-700">
          <Button
            onClick={handleLogout}
            variant="ghost"
            className="w-full justify-start text-gray-300 hover:text-white hover:bg-gray-700"
          >
            <LogOut className="w-4 h-4 mr-3" />
            Logout
          </Button>
        </div>
      </div>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 md:hidden"
          >
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => setIsOpen(false)}
            />
            <motion.div 
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="absolute left-0 top-0 w-64 h-screen bg-gray-900 text-white flex flex-col shadow-xl"
            >
          <div className="p-6 border-b border-gray-700 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <svg width="36" height="36" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="20" cy="20" r="18" stroke="url(#gradient-mobile)" strokeWidth="2.5" fill="none"/>
                <rect x="17" y="10" width="6" height="20" fill="url(#gradient-mobile)"/>
                <rect x="10" y="10" width="20" height="5" fill="url(#gradient-mobile)"/>
                <circle cx="20" cy="25" r="4" fill="#111827"/>
                <defs>
                  <linearGradient id="gradient-mobile" x1="0" y1="0" x2="40" y2="40">
                    <stop offset="0%" stopColor="#3b82f6"/>
                    <stop offset="100%" stopColor="#8b5cf6"/>
                  </linearGradient>
                </defs>
              </svg>
              <h1 className="text-2xl font-bold text-white">
                Track&Table
              </h1>
            </div>
            <button onClick={() => setIsOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <nav className="flex-1 p-4 space-y-2">
            {navItems.map(item => {
              const Icon = item.icon;
              const active = isActive(item.pageName);
              return (
                <a
                  key={item.pageName}
                  href={createPageUrl(item.pageName)}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.name}</span>
                </a>
              );
            })}
          </nav>

          <div className="p-4 border-t border-gray-700">
            <Button
              onClick={() => {
                setIsOpen(false);
                handleLogout();
              }}
              variant="ghost"
              className="w-full justify-start text-gray-300 hover:text-white hover:bg-gray-700"
            >
              <LogOut className="w-4 h-4 mr-3" />
              Logout
            </Button>
            </div>
            </motion.div>
            </motion.div>
            )}
            </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile Header */}
        <div className="md:hidden bg-white border-b border-gray-200 px-4 py-4 flex items-center justify-between shadow-sm">
          <h1 className="text-xl font-bold text-gray-900">Track&Table</h1>
          <button
            onClick={() => setIsOpen(!sidebarOpen)}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <Menu className="w-6 h-6 text-gray-900" />
          </button>
        </div>

        {/* Page Content */}
        <div className="flex-1 overflow-auto">
          {children}
        </div>
      </div>
    </div>
  );
}