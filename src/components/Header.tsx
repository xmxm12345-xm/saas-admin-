import { useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { User, Bell } from 'lucide-react';

const routeNames: Record<string, string> = {
  '/': '仪表盘',
  '/consultations': '问诊记录',
  '/projects': '项目管理',
  '/settings': '个人设置',
};

export default function Header() {
  const location = useLocation();
  const { user } = useAuthStore();
  
  const currentRouteName = routeNames[location.pathname] || '管理系统';

  return (
    <header className="h-16 bg-white border-b border-zinc-200 flex items-center justify-between px-6 shrink-0">
      <h1 className="text-xl font-semibold text-zinc-800">{currentRouteName}</h1>
      
      <div className="flex items-center space-x-4">
        <button className="p-2 text-zinc-400 hover:text-zinc-600 rounded-full hover:bg-zinc-100 transition-colors">
          <Bell className="w-5 h-5" />
        </button>
        <div className="flex items-center space-x-3 border-l border-zinc-200 pl-4">
          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
            <User className="w-5 h-5" />
          </div>
          <span className="text-sm font-medium text-zinc-700 hidden sm:block">
            {user?.email}
          </span>
        </div>
      </div>
    </header>
  );
}
