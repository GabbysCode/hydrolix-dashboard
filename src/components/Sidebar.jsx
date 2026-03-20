import { useState } from 'react';
import { LayoutGrid, Users, BarChart3, Bell, Clock, Settings, LogOut } from 'lucide-react';

const navItems = [
  { icon: LayoutGrid, label: 'Dashboard', id: 'dashboard' },
  { icon: Users, label: 'Fleet', id: 'fleet' },
  { icon: BarChart3, label: 'Analytics', id: 'analytics' },
  { icon: Bell, label: 'Alerts', id: 'alerts' },
  { icon: Clock, label: 'History', id: 'history' },
  { icon: Settings, label: 'Settings', id: 'settings' },
];

export default function Sidebar({ activeView, onViewChange }) {
  const currentView = activeView || 'dashboard';

  return (
    <div className="w-16 bg-white/80 backdrop-blur-sm rounded-2xl flex flex-col items-center py-4 gap-1 shadow-sm">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = currentView === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onViewChange?.(item.id)}
            title={item.label}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer ${
              isActive
                ? 'bg-slate-700 text-white shadow-md scale-105'
                : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100 active:scale-95'
            }`}
          >
            <Icon size={20} />
          </button>
        );
      })}
      <div className="flex-1" />
      <button
        title="Log out"
        onClick={() => onViewChange?.('logout')}
        className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 active:scale-95 transition-all duration-200 cursor-pointer"
      >
        <LogOut size={20} />
      </button>
    </div>
  );
}
