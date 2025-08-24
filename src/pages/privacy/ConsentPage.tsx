import React, { useState } from 'react';
import { UserCheck, Search, Filter, Calendar, ToggleLeft, ToggleRight } from 'lucide-react';
import { privacyAPI, Consent } from '../../services/privacy';
import { format } from 'date-fns';

export const ConsentPage: React.FC = () => {
  const [consents, setConsents] = useState<Consent[]>([
    {
      _id: '1',
      subjectId: 'user-12345',
      subjectEmail: 'john.doe@example.com',
      channel: 'web',
      purpose: 'Marketing Communications',
      granted: true,
      grantedAt: '2024-01-15T10:30:00Z',
      revokedAt: null,
      version: '1.2'
    },
    {
      _id: '2',
      subjectId: 'user-67890',
      subjectEmail: 'jane.smith@example.com',
      channel: 'mobile_app',
      purpose: 'Analytics & Performance',
      granted: false,
      grantedAt: '2023-12-10T14:20:00Z',
      revokedAt: '2024-01-10T09:15:00Z',
      version: '1.1'
    },
    {
      _id: '3',
      subjectId: 'user-54321',
      subjectEmail: 'bob.wilson@example.com',
      channel: 'web',
      purpose: 'Essential Cookies',
      granted: true,
      grantedAt: '2024-01-20T16:45:00Z',
      revokedAt: null,
      version: '1.2'
    }
  ]);

  const [filters, setFilters] = useState({
    purpose: '',
    channel: '',
    status: '',
    q: ''
  });

  const purposes = ['Marketing Communications', 'Analytics & Performance', 'Essential Cookies', 'Personalization'];
  const channels = ['web', 'mobile_app', 'email', 'phone'];

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const filteredConsents = consents.filter(consent => {
    return (
      (!filters.purpose || consent.purpose === filters.purpose) &&
      (!filters.channel || consent.channel === filters.channel) &&
      (!filters.status || (filters.status === 'granted' ? consent.granted : !consent.granted)) &&
      (!filters.q || 
        consent.subjectEmail.toLowerCase().includes(filters.q.toLowerCase()) ||
        consent.purpose.toLowerCase().includes(filters.q.toLowerCase())
      )
    );
  });

  const toggleConsent = (consentId: string) => {
    setConsents(prev => prev.map(consent => 
      consent._id === consentId 
        ? {
            ...consent,
            granted: !consent.granted,
            revokedAt: consent.granted ? new Date().toISOString() : null
          }
        : consent
    ));
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-4 mb-4">
          <Filter className="h-5 w-5 text-gray-400" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Filters</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by email or purpose..."
              value={filters.q}
              onChange={(e) => handleFilterChange('q', e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          {/* Purpose */}
          <select
            value={filters.purpose}
            onChange={(e) => handleFilterChange('purpose', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          >
            <option value="">All Purposes</option>
            {purposes.map(purpose => (
              <option key={purpose} value={purpose}>{purpose}</option>
            ))}
          </select>

          {/* Channel */}
          <select
            value={filters.channel}
            onChange={(e) => handleFilterChange('channel', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          >
            <option value="">All Channels</option>
            {channels.map(channel => (
              <option key={channel} value={channel}>{channel.replace('_', ' ').toUpperCase()}</option>
            ))}
          </select>

          {/* Status */}
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          >
            <option value="">All Statuses</option>
            <option value="granted">Granted</option>
            <option value="revoked">Revoked</option>
          </select>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Consents</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{consents.length}</p>
            </div>
            <UserCheck className="h-8 w-8 text-indigo-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Granted</p>
              <p className="text-3xl font-bold text-green-600">
                {consents.filter(c => c.granted).length}
              </p>
            </div>
            <ToggleRight className="h-8 w-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Revoked</p>
              <p className="text-3xl font-bold text-red-600">
                {consents.filter(c => !c.granted).length}
              </p>
            </div>
            <ToggleLeft className="h-8 w-8 text-red-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Opt-in Rate</p>
              <p className="text-3xl font-bold text-blue-600">
                {Math.round((consents.filter(c => c.granted).length / consents.length) * 100)}%
              </p>
            </div>
            <UserCheck className="h-8 w-8 text-blue-600" />
          </div>
        </div>
      </div>

      {/* Consent Records */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Consent Records ({filteredConsents.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Subject
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Purpose
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Channel
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Version
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredConsents.map((consent) => (
                <tr key={consent._id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4">
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {consent.subjectEmail}
                      </div>
                      <div className="text-sm text-gray-500">
                        ID: {consent.subjectId}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900 dark:text-white">
                      {consent.purpose}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300 capitalize">
                      {consent.channel.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      {consent.granted ? (
                        <div className="flex items-center">
                          <ToggleRight className="h-5 w-5 text-green-500 mr-2" />
                          <span className="text-sm font-medium text-green-600">Granted</span>
                        </div>
                      ) : (
                        <div className="flex items-center">
                          <ToggleLeft className="h-5 w-5 text-red-500 mr-2" />
                          <span className="text-sm font-medium text-red-600">Revoked</span>
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-500">
                      <div>
                        Granted: {format(new Date(consent.grantedAt), 'MMM d, yyyy')}
                      </div>
                      {consent.revokedAt && (
                        <div>
                          Revoked: {format(new Date(consent.revokedAt), 'MMM d, yyyy')}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900 dark:text-white">
                      v{consent.version}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => toggleConsent(consent._id)}
                      className={`text-sm font-medium ${
                        consent.granted 
                          ? 'text-red-600 hover:text-red-900' 
                          : 'text-green-600 hover:text-green-900'
                      }`}
                    >
                      {consent.granted ? 'Revoke' : 'Grant'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};