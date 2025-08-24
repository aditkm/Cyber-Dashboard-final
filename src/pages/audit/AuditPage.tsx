import React, { useState } from 'react';
import { FileText, Search, Filter, Download, User, Clock } from 'lucide-react';
import { auditAPI, AuditLog } from '../../services/audit';
import { format } from 'date-fns';

export const AuditPage: React.FC = () => {
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([
    {
      _id: '1',
      actorEmail: 'admin@gcda.com',
      action: 'USER_CREATED',
      entityType: 'User',
      entityId: 'user-456',
      after: { email: 'analyst@gcda.com', roles: ['Analyst'] },
      severity: 'info',
      ip: '192.168.1.100',
      userAgent: 'Mozilla/5.0...',
      at: '2024-01-20T10:30:00Z'
    },
    {
      _id: '2',
      actorEmail: 'analyst@gcda.com',
      action: 'RISK_UPDATED',
      entityType: 'Risk',
      entityId: 'risk-789',
      before: { status: 'Open', likelihood: 3 },
      after: { status: 'Mitigated', likelihood: 3 },
      severity: 'info',
      ip: '192.168.1.101',
      at: '2024-01-20T09:15:00Z'
    },
    {
      _id: '3',
      actorEmail: 'admin@gcda.com',
      action: 'LOGIN_FAILED',
      entityType: 'User',
      entityId: 'user-unknown',
      severity: 'warn',
      ip: '203.0.113.1',
      userAgent: 'curl/7.68.0',
      at: '2024-01-20T08:45:00Z'
    },
    {
      _id: '4',
      actorEmail: 'system@gcda.com',
      action: 'INTEGRATION_SYNC_FAILED',
      entityType: 'Integration',
      entityId: 'splunk-main',
      severity: 'critical',
      ip: '127.0.0.1',
      at: '2024-01-20T07:30:00Z'
    }
  ]);

  const [filters, setFilters] = useState({
    actor: '',
    action: '',
    entityType: '',
    severity: '',
    module: '',
    from: '',
    to: '',
    q: '',
    page: 1,
    limit: 25
  });

  const handleFilterChange = (key: string, value: string | number) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: key !== 'page' ? 1 : value
    }));
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-600 bg-red-100 border-red-200';
      case 'warn': return 'text-yellow-600 bg-yellow-100 border-yellow-200';
      case 'info': return 'text-blue-600 bg-blue-100 border-blue-200';
      default: return 'text-gray-600 bg-gray-100 border-gray-200';
    }
  };

  const getActionIcon = (action: string) => {
    if (action.includes('LOGIN') || action.includes('AUTH')) return User;
    if (action.includes('CREATED') || action.includes('UPDATED') || action.includes('DELETED')) return FileText;
    return Clock;
  };

  const exportLogs = () => {
    // Implementation would export filtered logs to CSV
    auditAPI.exportLogs(filters).then(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center">
            <FileText className="h-8 w-8 text-gray-600 mr-3" />
            Audit Logs
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Track all user actions and system events for compliance and security
          </p>
        </div>
        
        <button
          onClick={exportLogs}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gray-600 hover:bg-gray-700"
        >
          <Download className="h-4 w-4 mr-2" />
          Export Logs
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Events</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{auditLogs.length}</p>
            </div>
            <FileText className="h-8 w-8 text-gray-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Critical</p>
              <p className="text-3xl font-bold text-red-600">
                {auditLogs.filter(log => log.severity === 'critical').length}
              </p>
            </div>
            <Clock className="h-8 w-8 text-red-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Warnings</p>
              <p className="text-3xl font-bold text-yellow-600">
                {auditLogs.filter(log => log.severity === 'warn').length}
              </p>
            </div>
            <Clock className="h-8 w-8 text-yellow-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Today</p>
              <p className="text-3xl font-bold text-blue-600">
                {auditLogs.filter(log => 
                  format(new Date(log.at), 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')
                ).length}
              </p>
            </div>
            <User className="h-8 w-8 text-blue-600" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-4 mb-4">
          <Filter className="h-5 w-5 text-gray-400" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Filters</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search..."
              value={filters.q}
              onChange={(e) => handleFilterChange('q', e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          {/* Actor */}
          <input
            type="text"
            placeholder="Actor email..."
            value={filters.actor}
            onChange={(e) => handleFilterChange('actor', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          />

          {/* Entity Type */}
          <select
            value={filters.entityType}
            onChange={(e) => handleFilterChange('entityType', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          >
            <option value="">All Entities</option>
            <option value="User">User</option>
            <option value="Risk">Risk</option>
            <option value="Policy">Policy</option>
            <option value="Alert">Alert</option>
            <option value="Device">Device</option>
            <option value="Integration">Integration</option>
          </select>

          {/* Severity */}
          <select
            value={filters.severity}
            onChange={(e) => handleFilterChange('severity', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          >
            <option value="">All Severities</option>
            <option value="critical">Critical</option>
            <option value="warn">Warning</option>
            <option value="info">Info</option>
          </select>

          {/* Module */}
          <select
            value={filters.module}
            onChange={(e) => handleFilterChange('module', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          >
            <option value="">All Modules</option>
            <option value="Auth">Auth</option>
            <option value="Users">Users</option>
            <option value="GRC">GRC</option>
            <option value="SIEM">SIEM</option>
            <option value="EDR">EDR</option>
            <option value="Privacy">Privacy</option>
            <option value="Integrations">Integrations</option>
          </select>

          {/* Date Range */}
          <input
            type="date"
            value={filters.from}
            onChange={(e) => handleFilterChange('from', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          />
        </div>
      </div>

      {/* Audit Logs */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Audit Events ({auditLogs.length})
          </h2>
        </div>

        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {auditLogs.map((log) => {
            const ActionIcon = getActionIcon(log.action);
            
            return (
              <div key={log._id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <ActionIcon className="h-5 w-5 text-gray-400 mt-1" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">
                            {log.action.replace(/_/g, ' ')}
                          </p>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${getSeverityColor(log.severity)}`}>
                            {log.severity}
                          </span>
                        </div>
                        
                        <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                          <div className="flex items-center space-x-4">
                            <span>Actor: {log.actorEmail}</span>
                            <span>Module: {log.module}</span>
                            <span>Entity: {log.entityType}</span>
                          </div>
                          <div className="flex items-center space-x-4">
                            <span>IP: {log.ip}</span>
                            <span>{format(new Date(log.at), 'MMM d, yyyy HH:mm:ss')}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Show changes if available */}
                    {(log.before || log.after) && (
                      <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          {log.before && (
                            <div>
                              <p className="font-medium text-red-600 mb-1">Before:</p>
                              <pre className="text-xs text-gray-600 dark:text-gray-400 overflow-x-auto">
                                {JSON.stringify(log.before, null, 2)}
                              </pre>
                            </div>
                          )}
                          {log.after && (
                            <div>
                              <p className="font-medium text-green-600 mb-1">After:</p>
                              <pre className="text-xs text-gray-600 dark:text-gray-400 overflow-x-auto">
                                {JSON.stringify(log.after, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pagination */}
        <div className="bg-gray-50 dark:bg-gray-900 px-6 py-3 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700 dark:text-gray-300">
              Showing {((filters.page - 1) * filters.limit) + 1} to{' '}
              {Math.min(filters.page * filters.limit, auditLogs.length)} of{' '}
              {auditLogs.length} results
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => handleFilterChange('page', filters.page - 1)}
                disabled={filters.page <= 1}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300"
              >
                Previous
              </button>
              <button
                onClick={() => handleFilterChange('page', filters.page + 1)}
                disabled={filters.page * filters.limit >= auditLogs.length}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};