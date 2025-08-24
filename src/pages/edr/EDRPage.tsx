import React from 'react';
import { Monitor, MapPin, Activity, Shield } from 'lucide-react';

export const EDRPage: React.FC = () => {
  const devices = [
    {
      id: '1',
      hostname: 'WORKSTATION-001',
      ip: '192.168.1.101',
      os: 'Windows 11',
      status: 'healthy',
      threats: 0,
      lastSeen: '2024-01-20T10:30:00Z',
      location: 'New York, NY'
    },
    {
      id: '2',
      hostname: 'SERVER-DB-01',
      ip: '192.168.1.50',
      os: 'Ubuntu 22.04',
      status: 'isolated',
      threats: 1,
      lastSeen: '2024-01-20T09:45:00Z',
      location: 'London, UK'
    },
    {
      id: '3',
      hostname: 'LAPTOP-SALES-03',
      ip: '192.168.1.203',
      os: 'macOS Sonoma',
      status: 'compromised',
      threats: 3,
      lastSeen: '2024-01-20T08:15:00Z',
      location: 'Tokyo, Japan'
    }
  ];

  const threats = [
    {
      id: '1',
      deviceId: '3',
      type: 'Malware',
      severity: 'high',
      status: 'open',
      detectedAt: '2024-01-20T08:15:00Z',
      description: 'Suspicious executable detected in Downloads folder'
    },
    {
      id: '2',
      deviceId: '2',
      type: 'Suspicious Network Activity',
      severity: 'medium',
      status: 'investigating',
      detectedAt: '2024-01-20T07:30:00Z',
      description: 'Unusual outbound connections to unknown IP addresses'
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-600 bg-green-100';
      case 'isolated': return 'text-yellow-600 bg-yellow-100';
      case 'compromised': return 'text-red-600 bg-red-100';
      case 'offline': return 'text-gray-600 bg-gray-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-600 bg-red-100';
      case 'high': return 'text-orange-600 bg-orange-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'low': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center">
            <Monitor className="h-8 w-8 text-green-600 mr-3" />
            EDR/XDR Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Endpoint Detection and Response monitoring
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            <span className="font-medium">{devices.length}</span> devices monitored
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Devices</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{devices.length}</p>
            </div>
            <Monitor className="h-8 w-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Threats</p>
              <p className="text-3xl font-bold text-red-600">{threats.length}</p>
            </div>
            <Activity className="h-8 w-8 text-red-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Isolated</p>
              <p className="text-3xl font-bold text-yellow-600">
                {devices.filter(d => d.status === 'isolated').length}
              </p>
            </div>
            <Shield className="h-8 w-8 text-yellow-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Compromised</p>
              <p className="text-3xl font-bold text-red-600">
                {devices.filter(d => d.status === 'compromised').length}
              </p>
            </div>
            <Monitor className="h-8 w-8 text-red-600" />
          </div>
        </div>
      </div>

      {/* Devices and Threats */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Devices */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Monitored Devices
            </h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {devices.map((device) => (
                <div
                  key={device.id}
                  className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <Monitor className="h-5 w-5 text-gray-400" />
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 dark:text-white">
                        {device.hostname}
                      </h3>
                      <div className="flex items-center space-x-2 text-xs text-gray-500">
                        <span>{device.ip}</span>
                        <span>•</span>
                        <span>{device.os}</span>
                      </div>
                      <div className="flex items-center space-x-1 text-xs text-gray-500 mt-1">
                        <MapPin className="h-3 w-3" />
                        <span>{device.location}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getStatusColor(device.status)}`}>
                      {device.status}
                    </span>
                    {device.threats > 0 && (
                      <div className="text-xs text-red-600 mt-1">
                        {device.threats} threat{device.threats > 1 ? 's' : ''}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Active Threats */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Active Threats
            </h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {threats.map((threat) => (
                <div
                  key={threat.id}
                  className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 dark:text-white">
                        {threat.type}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Device: {devices.find(d => d.id === threat.deviceId)?.hostname}
                      </p>
                    </div>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getSeverityColor(threat.severity)}`}>
                      {threat.severity}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                    {threat.description}
                  </p>
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>{new Date(threat.detectedAt).toLocaleString()}</span>
                    <span className="capitalize font-medium">{threat.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Global Threat Map Placeholder */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Global Threat Map
        </h2>
        <div className="h-64 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
          <div className="text-center text-gray-500 dark:text-gray-400">
            <MapPin className="h-12 w-12 mx-auto mb-2" />
            <p>Interactive threat map would be displayed here</p>
            <p className="text-sm">Showing device locations and threat origins</p>
          </div>
        </div>
      </div>
    </div>
  );
};