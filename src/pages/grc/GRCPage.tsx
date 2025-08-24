import React from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Shield, FileText, ClipboardCheck } from 'lucide-react';
import { RisksPage } from './RisksPage';
import { PoliciesPage } from './PoliciesPage';
import { AuditsPage } from './AuditsPage';

export const GRCPage: React.FC = () => {
  const location = useLocation();

  const tabs = [
    { path: '/grc/risks', label: 'Risks', icon: Shield },
    { path: '/grc/policies', label: 'Policies', icon: FileText },
    { path: '/grc/audits', label: 'Audits', icon: ClipboardCheck },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center">
          <Shield className="h-8 w-8 text-blue-600 mr-3" />
          Governance, Risk & Compliance
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Manage organizational risks, policies, and compliance audits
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
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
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
        <Route path="/risks" element={<RisksPage />} />
        <Route path="/policies" element={<PoliciesPage />} />
        <Route path="/audits" element={<AuditsPage />} />
        <Route path="/" element={<RisksPage />} />
      </Routes>
    </div>
  );
};