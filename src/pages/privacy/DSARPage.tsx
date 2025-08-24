import React, { useState } from 'react';
import { Plus, Search, Calendar, User, Clock, CheckCircle, XCircle } from 'lucide-react';
import { privacyAPI, DSAR } from '../../services/privacy';
import { format, addDays } from 'date-fns';

export const DSARPage: React.FC = () => {
  const [requests, setRequests] = useState<DSAR[]>([
    {
      _id: '1',
      requester: {
        name: 'John Smith',
        email: 'john.smith@example.com',
        country: 'United States',
        identifier: 'customer-12345'
      },
      type: 'access',
      status: 'in_review',
      submittedAt: '2024-01-15T10:30:00Z',
      dueAt: '2024-02-14T23:59:59Z',
      linkedSystems: ['CRM', 'Marketing Platform', 'Support System'],
      notes: [
        {
          author: 'Privacy Team',
          text: 'Request received and under review',
          timestamp: '2024-01-15T10:35:00Z'
        }
      ]
    },
    {
      _id: '2',
      requester: {
        name: 'Marie Dubois',
        email: 'marie.dubois@example.fr',
        country: 'France',
        identifier: 'user-67890'
      },
      type: 'delete',
      status: 'completed',
      submittedAt: '2024-01-10T14:20:00Z',
      dueAt: '2024-02-09T23:59:59Z',
      linkedSystems: ['User Database', 'Analytics'],
      notes: [
        {
          author: 'Privacy Team',
          text: 'Data deletion completed across all systems',
          timestamp: '2024-01-12T16:45:00Z'
        }
      ]
    },
    {
      _id: '3',
      requester: {
        name: 'Ahmed Hassan',
        email: 'ahmed.hassan@example.com',
        country: 'United Kingdom',
        identifier: 'emp-54321'
      },
      type: 'rectify',
      status: 'submitted',
      submittedAt: '2024-01-20T09:15:00Z',
      dueAt: '2024-02-19T23:59:59Z',
      linkedSystems: ['HR System', 'Payroll'],
      notes: []
    }
  ]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted': return 'text-blue-600 bg-blue-100';
      case 'in_review': return 'text-yellow-600 bg-yellow-100';
      case 'completed': return 'text-green-600 bg-green-100';
      case 'rejected': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'access': return 'text-blue-600 bg-blue-50';
      case 'delete': return 'text-red-600 bg-red-50';
      case 'rectify': return 'text-orange-600 bg-orange-50';
      case 'export': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getDaysUntilDue = (dueDate: string) => {
    const due = new Date(dueDate);
    const now = new Date();
    const diffTime = due.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <div className="space-y-6">
      {/* Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <button className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700">
          <Plus className="h-4 w-4 mr-2" />
          Manual DSAR Entry
        </button>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search requests..."
            className="pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Requests</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{requests.length}</p>
            </div>
            <User className="h-8 w-8 text-indigo-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">In Review</p>
              <p className="text-3xl font-bold text-yellow-600">
                {requests.filter(r => r.status === 'in_review').length}
              </p>
            </div>
            <Clock className="h-8 w-8 text-yellow-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Completed</p>
              <p className="text-3xl font-bold text-green-600">
                {requests.filter(r => r.status === 'completed').length}
              </p>
            </div>
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Overdue</p>
              <p className="text-3xl font-bold text-red-600">
                {requests.filter(r => getDaysUntilDue(r.dueAt) < 0 && r.status !== 'completed').length}
              </p>
            </div>
            <XCircle className="h-8 w-8 text-red-600" />
          </div>
        </div>
      </div>

      {/* DSAR Requests */}
      <div className="space-y-4">
        {requests.map((request) => {
          const daysUntilDue = getDaysUntilDue(request.dueAt);
          const isOverdue = daysUntilDue < 0 && request.status !== 'completed';
          
          return (
            <div
              key={request._id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6"
            >
              {/* Request Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start space-x-4">
                  <User className="h-5 w-5 text-indigo-600 mt-1" />
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {request.requester.name}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {request.requester.email} • {request.requester.country}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      ID: {request.requester.identifier}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium capitalize ${getTypeColor(request.type)}`}>
                    {request.type} Request
                  </span>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getStatusColor(request.status)}`}>
                    {request.status.replace('_', ' ')}
                  </span>
                </div>
              </div>

              {/* Request Details */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-4">
                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Timeline
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center text-gray-600 dark:text-gray-400">
                      <Calendar className="h-4 w-4 mr-2" />
                      Submitted: {format(new Date(request.submittedAt), 'MMM d, yyyy')}
                    </div>
                    <div className={`flex items-center ${isOverdue ? 'text-red-600' : 'text-gray-600 dark:text-gray-400'}`}>
                      <Clock className="h-4 w-4 mr-2" />
                      Due: {format(new Date(request.dueAt), 'MMM d, yyyy')}
                      {isOverdue && <span className="ml-1 text-xs">(Overdue)</span>}
                    </div>
                    {!isOverdue && request.status !== 'completed' && (
                      <div className="text-xs text-gray-500">
                        {daysUntilDue} days remaining
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Linked Systems
                  </h4>
                  <div className="flex flex-wrap gap-1">
                    {request.linkedSystems.map((system, index) => (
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
                    Progress
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Status</span>
                      <span className="font-medium text-gray-900 dark:text-white capitalize">
                        {request.status.replace('_', ' ')}
                      </span>
                    </div>
                    {request.status === 'in_review' && (
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div className="bg-yellow-600 h-2 rounded-full" style={{ width: '60%' }} />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Notes */}
              {request.notes.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Latest Notes
                  </h4>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                    {request.notes.slice(-2).map((note, index) => (
                      <div key={index} className="text-sm">
                        <div className="flex justify-between items-start mb-1">
                          <span className="font-medium text-gray-700 dark:text-gray-300">
                            {note.author}
                          </span>
                          <span className="text-xs text-gray-500">
                            {format(new Date(note.timestamp), 'MMM d, HH:mm')}
                          </span>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">{note.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end space-x-2 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button className="px-3 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-300">
                  View Details
                </button>
                {request.status === 'submitted' && (
                  <button className="px-3 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">
                    Start Review
                  </button>
                )}
                {request.status === 'in_review' && (
                  <button className="px-3 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700">
                    Mark Complete
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};