import React from 'react';
import { ClipboardCheck, Plus, Search, Calendar, User } from 'lucide-react';
import { format } from 'date-fns';

export const AuditsPage: React.FC = () => {
  const audits = [
    {
      id: '1',
      title: 'SOC 2 Type II Audit',
      scope: 'Information Security Controls',
      status: 'in_progress',
      assignee: 'John Doe',
      dueDate: '2024-03-15',
      progress: 65,
      findings: 3
    },
    {
      id: '2',
      title: 'GDPR Compliance Audit',
      scope: 'Data Privacy and Protection',
      status: 'open',
      assignee: 'Jane Smith',
      dueDate: '2024-04-01',
      progress: 25,
      findings: 0
    },
    {
      id: '3',
      title: 'ISO 27001 Internal Audit',
      scope: 'ISMS Implementation',
      status: 'complete',
      assignee: 'Mike Johnson',
      dueDate: '2024-01-30',
      progress: 100,
      findings: 12
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'text-blue-600 bg-blue-100';
      case 'in_progress': return 'text-yellow-600 bg-yellow-100';
      case 'complete': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getProgressColor = (progress: number) => {
    if (progress >= 80) return 'bg-green-500';
    if (progress >= 50) return 'bg-yellow-500';
    return 'bg-blue-500';
  };

  return (
    <div className="space-y-6">
      {/* Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <button className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700">
          <Plus className="h-4 w-4 mr-2" />
          Create Audit
        </button>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search audits..."
            className="pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          />
        </div>
      </div>

      {/* Audits Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {audits.map((audit) => (
          <div
            key={audit.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6"
          >
            {/* Audit Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-start">
                <ClipboardCheck className="h-5 w-5 text-blue-600 mt-1 mr-3" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {audit.title}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {audit.scope}
                  </p>
                </div>
              </div>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getStatusColor(audit.status)}`}>
                {audit.status.replace('_', ' ')}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="mb-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600 dark:text-gray-400">Progress</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {audit.progress}%
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${getProgressColor(audit.progress)}`}
                  style={{ width: `${audit.progress}%` }}
                />
              </div>
            </div>

            {/* Audit Details */}
            <div className="space-y-3">
              <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                <User className="h-4 w-4 mr-2" />
                <span className="font-medium">Assignee:</span>
                <span className="ml-1">{audit.assignee}</span>
              </div>

              <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                <Calendar className="h-4 w-4 mr-2" />
                <span className="font-medium">Due:</span>
                <span className="ml-1">
                  {format(new Date(audit.dueDate), 'MMM d, yyyy')}
                </span>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-gray-200 dark:border-gray-700">
                <div className="text-sm">
                  <span className="font-medium text-gray-900 dark:text-white">
                    {audit.findings}
                  </span>
                  <span className="text-gray-500 ml-1">findings</span>
                </div>
                <button className="text-blue-600 hover:text-blue-700 dark:text-blue-400 text-sm font-medium">
                  View Details
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};