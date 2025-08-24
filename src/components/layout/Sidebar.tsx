import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Shield, 
  AlertTriangle, 
  Monitor, 
  Bug, 
  UserCheck, 
  FileText, 
  Settings,
  ChevronLeft,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onToggle }) => {
  const location = useLocation();
  const { hasPermission } = useAuth();

  const menuItems = [
    {
      path: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      permission: 'dashboard:read'
    },
    {
      path: '/grc',
      label: 'GRC',
      icon: Shield,
      permission: 'grc:read'
    },
    {
      path: '/siem',
      label: 'SIEM',
      icon: AlertTriangle,
      permission: 'siem:read'
    },
    {
      path: '/edr',
      label: 'EDR/XDR',
      icon: Monitor,
      permission: 'edr:read'
    },
    {
      path: '/vulnerabilities',
      label: 'Vulnerabilities',
      icon: Bug,
      permission: 'vuln:read'
    },
    {
      path: '/privacy',
      label: 'Privacy',
      icon: UserCheck,
      permission: 'privacy:read'
    },
    {
      path: '/audit',
      label: 'Audit Logs',
      icon: FileText,
      permission: 'audit:read'
    },
    {
      path: '/admin',
      label: 'Admin',
      icon: Settings,
      permission: 'users:read'
    }
  ];

  const filteredMenuItems = menuItems.filter(item => hasPermission(item.permission));

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden"
          onClick={onToggle}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 left-0 z-50 bg-gray-900 text-white transition-all duration-300
        ${isOpen ? 'w-64' : 'w-20 lg:w-20'}
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Header */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-800">
          <div className={`flex items-center space-x-3 ${!isOpen && 'lg:justify-center'}`}>
            <ShieldCheck className="h-8 w-8 text-blue-500 flex-shrink-0" />
            {isOpen && (
              <div>
                <h1 className="text-xl font-bold">GCDA</h1>
                <p className="text-xs text-gray-400">CyberSecOps</p>
              </div>
            )}
          </div>
          <button
            onClick={onToggle}
            className={`p-1.5 rounded-lg hover:bg-gray-800 transition-colors ${!isOpen && 'hidden lg:block'}`}
          >
            <ChevronLeft className={`h-5 w-5 transition-transform ${!isOpen && 'rotate-180'}`} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="mt-8 px-4">
          <ul className="space-y-2">
            {filteredMenuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname.startsWith(item.path);
              
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={`
                      flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors
                      ${isActive 
                        ? 'bg-blue-600 text-white' 
                        : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                      }
                      ${!isOpen && 'justify-center'}
                    `}
                    title={!isOpen ? item.label : undefined}
                  >
                    <Icon className="h-5 w-5 flex-shrink-0" />
                    {isOpen && <span className="font-medium">{item.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Status indicator */}
        {isOpen && (
          <div className="absolute bottom-4 left-4 right-4">
            <div className="bg-gray-800 rounded-lg p-3">
              <div className="flex items-center space-x-2">
                <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm text-gray-300">System Online</span>
              </div>
              <p className="text-xs text-gray-500 mt-1">All services operational</p>
            </div>
          </div>
        )}
      </div>
    </>
  );
};