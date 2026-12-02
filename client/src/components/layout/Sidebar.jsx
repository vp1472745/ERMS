import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  FileCheck2,
  Gem,
  BookmarkCheck,
  MessageSquare,
  BarChart3,
  Tags,
  Bell,
  UserCircle,
  PlusCircle,
  History,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/constants';

const ADMIN_LINKS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/team', label: 'Team Management', icon: Users },
  { to: '/admin/assignments', label: 'Research Assignments', icon: ClipboardList },
  { to: '/admin/submissions', label: 'All Research Submissions', icon: FileCheck2 },
  { to: '/admin/catalogue', label: 'Product Catalogue', icon: Gem },
  { to: '/admin/shortlist', label: 'Product Shortlist', icon: BookmarkCheck },
  { to: '/admin/chat', label: 'Team Chat', icon: MessageSquare },
  { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
  { to: '/admin/categories', label: 'Categories / Settings', icon: Tags },
];

const MEMBER_LINKS = [
  { to: '/member/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/member/assignments', label: 'My Assignments', icon: ClipboardList },
  { to: '/member/research-entry', label: 'Submit Research', icon: PlusCircle },
  { to: '/member/submissions', label: 'My Research History', icon: History },
  { to: '/member/chat', label: 'Admin Chat', icon: MessageSquare },
  { to: '/member/notifications', label: 'Notifications', icon: Bell },
  { to: '/member/profile', label: 'My Profile', icon: UserCircle },
];

function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth();
  const links = user?.role === ROLES.ADMIN ? ADMIN_LINKS : MEMBER_LINKS;

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-40 h-full w-64 bg-slate-900 text-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">ERMS</h2>
            <p className="text-xs text-slate-400">Earring Research System</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white lg:hidden cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 text-xs text-slate-400">
          Logged in as{' '}
          <span className="text-white font-medium capitalize">
            {user?.role?.replace('_', ' ')}
          </span>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;

