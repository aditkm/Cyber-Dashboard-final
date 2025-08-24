import React, { useState } from 'react';
import { Database, Plus, Search, Tag, Shield } from 'lucide-react';
import { privacyAPI, DataAsset } from '../../services/privacy';

export const DataAssetsPage: React.FC = () => {
  const [assets, setAssets] = useState<DataAsset[]>([
    {
      _id: '1',
      name: 'Customer Database',
      owner: 'Data Team',
      dataTypes: ['PII', 'Contact Information', 'Purchase History'],
      systems: ['CRM', 'E-commerce Platform', 'Data Warehouse'],
      riskLevel: 'high',
      retention: '7 years',
      tags: ['customer', 'transactional', 'gdpr'],
      lastAudited: '2024-01-15'
    },
    {
      _id: '2',
      name: 'Employee Records',
      owner: 'HR Department',
      dataTypes: ['PII', 'Employment History', 'Salary Information'],
      systems: ['HRIS', 'Payroll System'],
      riskLevel: 'critical',
      retention: '10 years after termination',
      tags: ['employee', 'confidential', 'hr'],
      lastAudited: '2024-01-10'
    },
    {
      _id: '3',
      name: 'Marketing Analytics',
      owner: 'Marketing Team',
      dataTypes: ['Behavioral Data', 'Demographics', 'Preferences'],
      systems: ['Analytics Platform', 'Email Marketing Tool'],
      riskLevel: 'medium',
      retention: '2 years',
      tags: ['marketing', 'analytics', 'behavioral'],
      lastAudited: '2024-01-08'
    }
  ]);

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'critical': return 'text-red-600 bg-red-100 border-red-200';
      case 'high': return 'text-orange-600 bg-orange-100 border-orange-200';
      case 'medium': return 'text-yellow-600 bg-yellow-100 border-yellow-200';
      case 'low': return 'text-green-600 bg-green-100 border-green-200';
      default: return 'text-gray-600 bg-gray-100 border-gray-200';
    }
  };

  const getDataTypeColor = (type: string) => {
    if (type === 'PII') return 'text-red-600 bg-red-50';
    if (type.includes('Salary') || type.includes('Financial')) return 'text-orange-600 bg-orange-50';
    if (type.includes('Health') || type.includes('Medical')) return 'text-purple-600 bg-purple-50';
    return 'text-blue-600 bg-blue-50';
  };

  return (
    <div className="space-y-6">
      {/* Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <button className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700">
          <Plus className="h-4 w-4 mr-2" />
          Add Data Asset
        </button>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search data assets..."
            className="pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Assets</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{assets.length}</p>
            </div>
            <Database className="h-8 w-8 text-indigo-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Critical Risk</p>
              <p className="text-3xl font-bold text-red-600">
                {assets.filter(a => a.riskLevel === 'critical').length}
              </p>
            </div>
            <Shield className="h-8 w-8 text-red-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">High Risk</p>
              <p className="text-3xl font-bold text-orange-600">
                {assets.filter(a => a.riskLevel === 'high').length}
              </p>
            </div>
            <Shield className="h-8 w-8 text-orange-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">PII Assets</p>
              <p className="text-3xl font-bold text-purple-600">
                {assets.filter(a => a.dataTypes.includes('PII')).length}
              </p>
            </div>
            <Database className="h-8 w-8 text-purple-600" />
          </div>
        </div>
      </div>

      {/* Data Assets */}
      <div className="space-y-4">
        {assets.map((asset) => (
          <div
            key={asset._id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6"
          >
            {/* Asset Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-start space-x-4">
                <Database className="h-6 w-6 text-indigo-600 mt-1" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {asset.name}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Owner: {asset.owner}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Last audited: {new Date(asset.lastAudited).toLocaleDateString()}
                  </p>
                </div>
              </div>
              
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border capitalize ${getRiskColor(asset.riskLevel)}`}>
                {asset.riskLevel} Risk
              </span>
            </div>

            {/* Asset Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Data Types
                </h4>
                <div className="flex flex-wrap gap-1">
                  {asset.dataTypes.map((type, index) => (
                    <span
                      key={index}
                      className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${getDataTypeColor(type)}`}
                    >
                      {type}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Systems
                </h4>
                <div className="flex flex-wrap gap-1">
                  {asset.systems.map((system, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                    >
                      {system}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Retention Policy
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {asset.retention}
                </p>
              </div>
            </div>

            {/* Tags */}
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Tag className="h-4 w-4 text-gray-400" />
                  <div className="flex flex-wrap gap-1">
                    {asset.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                
                <div className="flex space-x-2">
                  <button className="text-sm font-medium text-indigo-600 hover:text-indigo-900 dark:text-indigo-400">
                    Edit
                  </button>
                  <button className="text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-gray-400">
                    Audit
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};