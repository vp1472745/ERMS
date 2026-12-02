import { useEffect, useRef, useState } from 'react';
import { Menu, LogOut, Bell, CheckCheck, Gem } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { notificationService } from '../../services/notificationService';
import { formatDateTime, getNotificationPath } from '../../utils/formatters';
import { Button } from '../common';

function Navbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const dropdownRef = useRef(null);

  async function loadNotifications() {
    try {
      const res = await notificationService.getNotifications();
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    if (!user) return;
    loadNotifications();
  }, [user, location.pathname]);

  useEffect(() => {
    if (!socket) return;

    function handleNewNotification() {
      loadNotifications();
    }

    socket.on('new_notification', handleNewNotification);
    return () => {
      socket.off('new_notification', handleNewNotification);
    };
  }, [socket]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function handleNotificationClick(item) {
    if (!item.isRead) {
      try {
        await notificationService.markAsRead(item._id);
        setNotifications((prev) =>
          prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (err) {
        console.error(err);
      }
    }

    setDropdownOpen(false);
    navigate(getNotificationPath(item, user?.role));
  }

  async function handleMarkAllRead() {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <header className="h-14 sm:h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-3.5 sm:px-6 flex items-center justify-between shrink-0 sticky top-0 z-20">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onMenuClick}
          className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 active:bg-slate-200 lg:hidden cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Mobile App Brand Header */}
        <div className="flex items-center gap-2 lg:hidden">
          <div className="w-7 h-7 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center">
            <Gem className="w-4 h-4" />
          </div>
          <span className="font-bold text-slate-900 text-base tracking-tight">ERMS</span>
        </div>

        <span className="text-sm font-medium text-slate-600 hidden lg:inline">
          Welcome back, <strong className="text-slate-900">{user?.name}</strong>
        </span>
      </div>

      <div className="flex items-center gap-3">
        {/* Notification Bell with Unread Count & Click-to-Redirect Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-bold bg-rose-600 text-white rounded-full">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {dropdownOpen && (
            <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
                <span className="text-sm font-semibold text-slate-900">
                  Notifications {unreadCount > 0 ? `(${unreadCount} new)` : ''}
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="flex items-center gap-1 text-xs font-medium text-amber-600 hover:text-amber-700 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <p className="p-6 text-center text-sm text-slate-500">
                    No notifications yet.
                  </p>
                ) : (
                  notifications.slice(0, 10).map((item) => (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => handleNotificationClick(item)}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition cursor-pointer flex items-start gap-2.5 ${
                        item.isRead ? 'opacity-70' : 'bg-amber-50/40'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                          item.isRead ? 'bg-slate-300' : 'bg-amber-500'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                          {item.body}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          {formatDateTime(item.createdAt)}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>

              {user?.role === 'team_member' && (
                <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50 text-center">
                  <Link
                    to="/member/notifications"
                    onClick={() => setDropdownOpen(false)}
                    className="text-xs font-medium text-slate-700 hover:text-slate-900"
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>

        <Button variant="outline" size="sm" onClick={logout}>
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}

export default Navbar;
