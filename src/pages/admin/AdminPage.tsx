import React from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Settings, Users, Key, Zap } from 'lucide-react';
import { UsersManagementPage } from './UsersManagementPage';
import { IntegrationsPage } from './IntegrationsPage';

export const AdminPage: React.FC = () => {
  const location = useLocation();

  const tabs = [
    { path: '/admin/users', label: 'User Management', icon: Users },
    { path: '/admin/integrations', label: 'Integrations', icon: Zap },
    { path: '/admin/api-keys', label: 'API Keys', icon: Key },
    { path: '/admin/settings', label: 'System Settings', icon: Settings },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center">
          <Settings className="h-8 w-8 text-gray-600 mr-3" />
          Administration
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Manage users, integrations, and system configuration
        </p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = location.pathname.startsWith(tab.path);
            
            return (
              <Link
                key={tab.path}
                to={tab.path}
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                  isActive
                    ? 'border-gray-500 text-gray-600 dark:text-gray-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Content */}
      <Routes>
        <Route path="/users" element={<UsersManagementPage />} />
        <Route path="/integrations" element={<IntegrationsPage />} />
        <Route path="/api-keys" element={<div>API Keys Management - Coming Soon</div>} />
        <Route path="/settings" element={<div>System Settings - Coming Soon</div>} />
        <Route path="/" element={<UsersManagementPage />} />
      </Routes>
    </div>
  );
};