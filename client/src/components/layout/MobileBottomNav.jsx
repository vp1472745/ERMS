import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  PlusCircle,
  History,
  MessageSquare,
  FileCheck2,
  Gem,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/constants';

const ADMIN_TABS = [
  { to: '/admin/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/admin/assignments', label: 'Tasks', icon: ClipboardList },
  { to: '/admin/submissions', label: 'Review', icon: FileCheck2 },
  { to: '/admin/catalogue', label: 'Catalogue', icon: Gem },
  { to: '/admin/chat', label: 'Chat', icon: MessageSquare },
];

const MEMBER_TABS = [
  { to: '/member/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/member/assignments', label: 'Tasks', icon: ClipboardList },
  { to: '/member/research-entry', label: 'Submit', icon: PlusCircle },
  { to: '/member/submissions', label: 'History', icon: History },
  { to: '/member/chat', label: 'Chat', icon: MessageSquare },
];

function MobileBottomNav() {
  const { user } = useAuth();
  const tabs = user?.role === ROLES.ADMIN ? ADMIN_TABS : MEMBER_TABS;

  return (
    <nav className="shrink-0 z-30 lg:hidden bg-white border-t border-slate-200 px-1 pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 h-16">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
                  isActive ? 'text-amber-600' : 'text-slate-500 active:text-slate-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div
                    className={`px-3 py-1 rounded-full transition ${
                      isActive ? 'bg-amber-100 text-amber-700' : ''
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span>{tab.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

export default MobileBottomNav;
