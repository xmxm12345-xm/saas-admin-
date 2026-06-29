import { NavLink } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, Settings, LogOut, Stethoscope } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';

export default function Sidebar() {
  const { setUser } = useAuthStore();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  const navItems = [
    { to: '/', icon: LayoutDashboard, label: '仪表盘' },
    { to: '/consultations', icon: Stethoscope, label: '问诊记录' },
    { to: '/projects', icon: FolderKanban, label: '项目管理' },
    { to: '/settings', icon: Settings, label: '个人设置' },
  ];

  return (
    <aside className="w-64 bg-zinc-900 text-zinc-100 flex flex-col">
      <div className="h-16 flex items-center px-6 border-b border-zinc-800">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center mr-3">
          <span className="font-bold text-white text-lg">S</span>
        </div>
        <span className="font-semibold text-lg tracking-wide">SaaS Admin</span>
      </div>
      
      <nav className="flex-1 px-4 py-6 space-y-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center px-4 py-3 rounded-lg transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
              }`
            }
          >
            <item.icon className="w-5 h-5 mr-3" />
            <span className="font-medium">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-zinc-800">
        <button
          onClick={handleLogout}
          className="flex items-center w-full px-4 py-3 rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition-colors"
        >
          <LogOut className="w-5 h-5 mr-3" />
          <span className="font-medium">退出登录</span>
        </button>
      </div>
    </aside>
  );
}
