import React, { useState, useContext, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Menu, UserCircle, LogOut, Settings, Shield, User, Moon, Sun, Check, AlertTriangle, ShieldCheck, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuthContext } from '../../context/AuthContext';
import { AppContext } from '../../context/AppContext';

const INITIAL_NOTIFICATIONS = [
  { id: 1, title: 'Unauthorized login attempt blocked', time: '10m ago', type: 'alert', unread: true },
  { id: 2, title: 'Weekly AI Threat Audit completed', time: '1h ago', type: 'success', unread: true },
  { id: 3, title: 'New Firewall Rules updated', time: '3h ago', type: 'info', unread: false },
];

export function PremiumNavbar({ onMenuClick }: { onMenuClick?: () => void }) {
  const { user, logout } = useContext(AuthContext);
  const { theme, toggleTheme } = useContext(AppContext);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter(n => n.unread).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, unread: false })));
  };

  return (
    <header className="h-16 border-b border-white/5 bg-slate-950/40 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-30">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" className="hover:bg-white/10" onClick={onMenuClick}>
          <Menu className="w-5 h-5 text-gray-300" />
        </Button>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        
        {/* DARK / LIGHT MODE MOON ICON TOGGLE NEAR BELL */}
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={toggleTheme}
          title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
          className="text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
        >
          {theme === 'dark' ? (
            <Moon className="w-5 h-5 text-blue-400 hover:text-blue-300 transition-colors" />
          ) : (
            <Sun className="w-5 h-5 text-amber-400 hover:text-amber-300 transition-colors" />
          )}
        </Button>

        {/* NOTIFICATION BELL & POPOVER */}
        <div className="relative" ref={notifRef}>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => {
              setNotifOpen(!notifOpen);
              setDropdownOpen(false);
            }}
            className="relative text-slate-400 hover:text-white hover:bg-white/5 transition-colors group"
          >
            <Bell className="w-5 h-5 group-hover:animate-[wiggle_1s_ease-in-out_infinite]" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.8)] animate-pulse"></span>
            )}
          </Button>

          {notifOpen && (
            <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-slate-900 border border-white/10 rounded-2xl shadow-2xl shadow-black/80 py-3 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="px-4 pb-3 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-white">Notifications</h4>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 text-[10px] font-extrabold rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button 
                    onClick={markAllAsRead} 
                    className="text-xs text-blue-400 hover:text-blue-300 transition-colors font-medium"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-white/5 px-2 py-1">
                {notifications.map((n) => (
                  <div 
                    key={n.id} 
                    className={`p-3 rounded-xl transition-colors flex gap-3 items-start my-1 ${
                      n.unread ? 'bg-blue-500/5 hover:bg-blue-500/10' : 'hover:bg-white/5'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {n.type === 'alert' ? (
                        <div className="p-1.5 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20">
                          <AlertTriangle className="w-4 h-4" />
                        </div>
                      ) : n.type === 'success' ? (
                        <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          <ShieldCheck className="w-4 h-4" />
                        </div>
                      ) : (
                        <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
                          <Info className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs ${n.unread ? 'font-bold text-white' : 'font-medium text-slate-300'}`}>
                        {n.title}
                      </p>
                      <span className="text-[10px] text-slate-500 font-mono mt-1 block">{n.time}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 px-4 border-t border-white/5 text-center">
                <Link 
                  to="/tracker" 
                  onClick={() => setNotifOpen(false)}
                  className="text-xs font-semibold text-slate-400 hover:text-white transition-colors"
                >
                  View all system logs →
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="h-8 w-px bg-white/10 mx-1 sm:mx-2"></div>
        
        {/* USER PROFILE DROPDOWN */}
        <div className="relative" ref={dropdownRef}>
          <div 
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => {
              setDropdownOpen(!dropdownOpen);
              setNotifOpen(false);
            }}
          >
            <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-700 flex items-center justify-center shadow-lg shadow-black/20 group-hover:border-blue-500/50 transition-all">
              {user?.profilePicture ? (
                <img src={user.profilePicture} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <UserCircle className="w-5 h-5 text-slate-300 group-hover:text-white transition-colors" />
              )}
            </div>
            <span className="text-sm font-medium text-gray-200 hidden sm:block">
              {user?.name || 'Agent'}
            </span>
          </div>

          {dropdownOpen && (
            <div className="absolute right-0 mt-3 w-56 bg-slate-900 border border-white/10 rounded-xl shadow-2xl shadow-black/50 py-2 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="px-4 py-3 border-b border-white/5 mb-1 bg-white/[0.02]">
                <p className="text-sm font-semibold text-white">{user?.name}</p>
                <p className="text-xs text-slate-400 truncate mt-0.5">{user?.email}</p>
              </div>
              
              <Link to="/profile" onClick={() => setDropdownOpen(false)} className="flex items-center px-4 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-colors">
                <User className="w-4 h-4 mr-2" /> Profile
              </Link>
              <Link to="/settings" onClick={() => setDropdownOpen(false)} className="flex items-center px-4 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-colors">
                <Settings className="w-4 h-4 mr-2" /> Settings
              </Link>
              
              <div className="h-px bg-white/10 my-1"></div>
              <button onClick={() => { setDropdownOpen(false); logout(); }} className="w-full flex items-center px-4 py-2 text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
                <LogOut className="w-4 h-4 mr-2" /> Sign out
              </button>
            </div>
          )}
        </div>

      </div>
    </header>
  );
}
