import React from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { UserCheck, FileUp as FileUser, Database } from 'lucide-react';
import { DSARPage } from './DSARPage';
import { ConsentPage } from './ConsentPage';
import { DataAssetsPage } from './DataAssetsPage';

export const PrivacyPage: React.FC = () => {
  const location = useLocation();

  const tabs = [
    { path: '/privacy/dsar', label: 'Data Subject Requests', icon: FileUser },
    { path: '/privacy/consent', label: 'Consent Management', icon: UserCheck },
    { path: '/privacy/assets', label: 'Data Assets', icon: Database },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center">
          <UserCheck className="h-8 w-8 text-indigo-600 mr-3" />
          Privacy Management
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Manage data subject rights, consent, and data asset inventory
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
                    ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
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
        <Route path="/dsar" element={<DSARPage />} />
        <Route path="/consent" element={<ConsentPage />} />
        <Route path="/assets" element={<DataAssetsPage />} />
        <Route path="/" element={<DSARPage />} />
      </Routes>
    </div>
  );
};