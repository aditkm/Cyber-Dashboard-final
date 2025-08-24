import React, { useState } from 'react';
import { Plus, Settings, Play, Pause, RefreshCw, AlertCircle, CheckCircle } from 'lucide-react';
import { integrationsAPI, Integration } from '../../services/integrations';
import { format } from 'date-fns';

export const IntegrationsPage: React.FC = () => {
  const [integrations, setIntegrations] = useState<Integration[]>([
    {
      _id: '1',
      name: 'Splunk SIEM',
      type: 'splunk',
      baseUrl: 'https://splunk.company.com:8089',
      status: 'active',
      enabled: true,
      authType: 'apiKey',
      lastSyncAt: '2024-01-20T10:30:00Z',
      rateLimitPolicy: '100/min',
      config: {
        searchIndex: 'main',
        timeField: '_time'
      },
      syncStats: {
        totalSyncs: 100,
        successfulSyncs: 95,
        failedSyncs: 5,
        recordsSynced: 1000
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-20T10:30:00Z'
    },
    {
      _id: '2',
      name: 'CrowdStrike EDR',
      type: 'crowdstrike',
      baseUrl: 'https://api.crowdstrike.com',
      status: 'active',
      enabled: true,
      authType: 'oauth',
      lastSyncAt: '2024-01-20T10:25:00Z',
      rateLimitPolicy: '60/min',
      config: {
        environment: 'production'
      },
      syncStats: {
        totalSyncs: 50,
        successfulSyncs: 48,
        failedSyncs: 2,
        recordsSynced: 500
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-20T10:25:00Z'
    },
    {
      _id: '3',
      name: 'ServiceNow GRC',
      type: 'servicenow',
      baseUrl: 'https://company.service-now.com',
      status: 'error',
      enabled: true,
      authType: 'basic',
      lastSyncAt: '2024-01-20T08:15:00Z',
      rateLimitPolicy: '120/min',
      config: {
        tablePrefix: 'u_'
      },
      syncStats: {
        totalSyncs: 20,
        successfulSyncs: 15,
        failedSyncs: 5,
        recordsSynced: 200
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-20T08:15:00Z'
    },
    {
      _id: '4',
      name: 'Qualys VMDR',
      type: 'qualys',
      baseUrl: 'https://qualysapi.qualys.com',
      status: 'inactive',
      enabled: false,
      authType: 'apiKey',
      rateLimitPolicy: '300/hour',
      config: {
        scanType: 'all'
      },
      syncStats: {
        totalSyncs: 0,
        successfulSyncs: 0,
        failedSyncs: 0,
        recordsSynced: 0
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z'
    }
  ]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-600 bg-green-100';
      case 'inactive': return 'text-gray-600 bg-gray-100';
      case 'error': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return CheckCircle;
      case 'error': return AlertCircle;
      default: return Pause;
    }
  };

  const toggleIntegrationStatus = (id: string) => {
    setIntegrations(prev => prev.map(integration => 
      integration._id === id 
        ? { 
            ...integration, 
            status: integration.status === 'active' ? 'inactive' : 'active' 
          }
        : integration
    ));
  };

  const syncIntegration = (id: string) => {
    setIntegrations(prev => prev.map(integration => 
      integration._id === id 
        ? { 
            ...integration, 
            lastSyncAt: new Date().toISOString() 
          }
        : integration
    ));
  };

  return (
    <div className="space-y-6">
      {/* Actions */}
      <div className="flex justify-between items-center">
        <button className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gray-600 hover:bg-gray-700">
          <Plus className="h-4 w-4 mr-2" />
          Add Integration
        </button>
        
        <button className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700">
          <RefreshCw className="h-4 w-4 mr-2" />
          Sync All
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{integrations.length}</p>
            </div>
            <Settings className="h-8 w-8 text-gray-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active</p>
              <p className="text-3xl font-bold text-green-600">
                {integrations.filter(i => i.status === 'active').length}
              </p>
            </div>
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Errors</p>
              <p className="text-3xl font-bold text-red-600">
                {integrations.filter(i => i.status === 'error').length}
              </p>
            </div>
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Inactive</p>
              <p className="text-3xl font-bold text-gray-600">
                {integrations.filter(i => i.status === 'inactive').length}
              </p>
            </div>
            <Pause className="h-8 w-8 text-gray-600" />
          </div>
        </div>
      </div>

      {/* Integrations */}
      <div className="space-y-4">
        {integrations.map((integration) => {
          const StatusIcon = getStatusIcon(integration.status);
          
          return (
            <div
              key={integration._id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6"
            >
              {/* Integration Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start space-x-4">
                  <StatusIcon className={`h-6 w-6 mt-1 ${
                    integration.status === 'active' ? 'text-green-600' :
                    integration.status === 'error' ? 'text-red-600' :
                    'text-gray-600'
                  }`} />
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {integration.name}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {integration.baseUrl}
                    </p>
                    <p className="text-xs text-gray-500 mt-1 capitalize">
                      Type: {integration.type} • Rate Limit: {integration.rateLimitPolicy}
                    </p>
                  </div>
                </div>
                
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium capitalize ${getStatusColor(integration.status)}`}>
                  {integration.status}
                </span>
              </div>

              {/* Integration Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Configuration
                  </h4>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                    <pre className="text-xs text-gray-600 dark:text-gray-400">
                      {JSON.stringify(integration.config, null, 2)}
                    </pre>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Sync Information
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Last Sync:</span>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {integration.lastSyncAt 
                          ? format(new Date(integration.lastSyncAt), 'MMM d, HH:mm')
                          : 'Never'
                        }
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Rate Policy:</span>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {integration.rateLimitPolicy}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end space-x-2 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button className="px-3 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-300">
                  <Settings className="h-4 w-4 mr-1 inline" />
                  Configure
                </button>
                <button
                  onClick={() => syncIntegration(integration._id)}
                  className="px-3 py-2 text-sm font-medium text-blue-700 bg-blue-100 rounded-lg hover:bg-blue-200 dark:bg-blue-900 dark:text-blue-300"
                >
                  <RefreshCw className="h-4 w-4 mr-1 inline" />
                  Sync Now
                </button>
                <button
                  onClick={() => toggleIntegrationStatus(integration._id)}
                  className={`px-3 py-2 text-sm font-medium rounded-lg ${
                    integration.status === 'active'
                      ? 'text-red-700 bg-red-100 hover:bg-red-200 dark:bg-red-900 dark:text-red-300'
                      : 'text-green-700 bg-green-100 hover:bg-green-200 dark:bg-green-900 dark:text-green-300'
                  }`}
                >
                  {integration.status === 'active' ? (
                    <>
                      <Pause className="h-4 w-4 mr-1 inline" />
                      Disable
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-1 inline" />
                      Enable
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};