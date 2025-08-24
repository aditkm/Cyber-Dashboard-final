import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  Shield, 
  Bug, 
  Monitor, 
  Activity,
  TrendingUp,
  TrendingDown,
  Clock
} from 'lucide-react';
import { Line, Doughnut, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  BarElement,
} from 'chart.js';
import { apiClient } from '../../services/api';
import { dashboardAPI, DashboardMetrics, ChartData } from '../../services/dashboard';
import { socketService } from '../../services/socket';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  BarElement
);

export const DashboardPage: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [chartData, setChartData] = useState<ChartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
    
    // Subscribe to real-time updates
    socketService.subscribe('dashboard');
    socketService.on('metrics:updated', handleMetricsUpdate);

    return () => {
      socketService.unsubscribe('dashboard');
      socketService.off('metrics:updated', handleMetricsUpdate);
    };
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [metricsResponse, chartsResponse] = await Promise.all([
        dashboardAPI.getMetrics(),
        dashboardAPI.getCharts()
      ]);

      setMetrics(metricsResponse);
      setChartData(chartsResponse);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleMetricsUpdate = (updatedMetrics: Partial<DashboardMetrics>) => {
    setMetrics(prev => prev ? { ...prev, ...updatedMetrics } : null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex">
          <AlertTriangle className="h-5 w-5 text-red-400" />
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Error loading dashboard</h3>
            <div className="mt-2 text-sm text-red-700">{error}</div>
          </div>
        </div>
      </div>
    );
  }

  const kpiCards = [
    {
      title: 'Total Alerts',
      value: metrics?.totalAlerts || 0,
      change: '+12%',
      trending: 'up',
      icon: AlertTriangle,
      color: 'text-orange-600 bg-orange-100'
    },
    {
      title: 'Critical Alerts',
      value: metrics?.criticalAlerts || 0,
      change: '-5%',
      trending: 'down',
      icon: AlertTriangle,
      color: 'text-red-600 bg-red-100'
    },
    {
      title: 'Open Risks',
      value: metrics?.openRisks || 0,
      change: '+3%',
      trending: 'up',
      icon: Shield,
      color: 'text-blue-600 bg-blue-100'
    },
    {
      title: 'Vulnerabilities',
      value: metrics?.openVulns || 0,
      change: '-8%',
      trending: 'down',
      icon: Bug,
      color: 'text-purple-600 bg-purple-100'
    },
    {
      title: 'Active Threats',
      value: metrics?.activeThreats || 0,
      change: '+15%',
      trending: 'up',
      icon: Activity,
      color: 'text-red-600 bg-red-100'
    },
    {
      title: 'Compromised Devices',
      value: metrics?.compromisedDevices || 0,
      change: '0%',
      trending: 'stable',
      icon: Monitor,
      color: 'text-yellow-600 bg-yellow-100'
    }
  ];

  const alertsOverTimeData = {
    labels: chartData?.alertsOverTime?.map(item => item._id) || [],
    datasets: [
      {
        label: 'Total Alerts',
        data: chartData?.alertsOverTime?.map(item => item.count) || [],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
      },
      {
        label: 'Critical',
        data: chartData?.alertsOverTime?.map(item => item.critical) || [],
        borderColor: 'rgb(239, 68, 68)',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        tension: 0.4,
      }
    ]
  };

  const risksByScoreData = {
    labels: ['Low', 'Medium', 'High', 'Critical'],
    datasets: [{
      data: ['Low', 'Medium', 'High', 'Critical'].map(level => {
        const risk = chartData?.risksByScore?.find(r => r._id === level);
        return risk?.count || 0;
      }),
      backgroundColor: [
        'rgba(34, 197, 94, 0.8)',
        'rgba(251, 191, 36, 0.8)',
        'rgba(249, 115, 22, 0.8)',
        'rgba(239, 68, 68, 0.8)'
      ],
      borderColor: [
        'rgb(34, 197, 94)',
        'rgb(251, 191, 36)',
        'rgb(249, 115, 22)',
        'rgb(239, 68, 68)'
      ],
      borderWidth: 1
    }]
  };

  const vulnsBySeverityData = {
    labels: chartData?.vulnsBySeverity?.map(item => item._id.toUpperCase()) || [],
    datasets: [{
      label: 'Vulnerabilities',
      data: chartData?.vulnsBySeverity?.map(item => item.count) || [],
      backgroundColor: [
        'rgba(34, 197, 94, 0.8)',
        'rgba(251, 191, 36, 0.8)',
        'rgba(249, 115, 22, 0.8)',
        'rgba(239, 68, 68, 0.8)'
      ]
    }]
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Real-time cybersecurity operations overview
          </p>
        </div>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <Clock className="h-4 w-4" />
          <span>Last updated: {new Date().toLocaleTimeString()}</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {kpiCards.map((card, index) => {
          const Icon = card.icon;
          const TrendIcon = card.trending === 'up' ? TrendingUp : 
                           card.trending === 'down' ? TrendingDown : Activity;
          
          return (
            <div key={index} className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    {card.title}
                  </p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
                    {card.value.toLocaleString()}
                  </p>
                </div>
                <div className={`p-3 rounded-full ${card.color}`}>
                  <Icon className="h-6 w-6" />
                </div>
              </div>
              <div className="flex items-center mt-4">
                <TrendIcon className={`h-4 w-4 mr-1 ${
                  card.trending === 'up' ? 'text-red-500' :
                  card.trending === 'down' ? 'text-green-500' :
                  'text-gray-500'
                }`} />
                <span className={`text-sm font-medium ${
                  card.trending === 'up' ? 'text-red-500' :
                  card.trending === 'down' ? 'text-green-500' :
                  'text-gray-500'
                }`}>
                  {card.change}
                </span>
                <span className="text-sm text-gray-500 ml-1">from last week</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alerts Over Time */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Alerts Over Time (Last 7 Days)
          </h3>
          <div className="h-64">
            <Line data={alertsOverTimeData} options={chartOptions} />
          </div>
        </div>

        {/* Risk Distribution */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Risk Distribution
          </h3>
          <div className="h-64">
            <Doughnut data={risksByScoreData} options={chartOptions} />
          </div>
        </div>

        {/* Vulnerabilities by Severity */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Vulnerabilities by Severity
          </h3>
          <div className="h-64">
            <Bar data={vulnsBySeverityData} options={chartOptions} />
          </div>
        </div>

        {/* Top Alert Sources */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Top Alert Sources
          </h3>
          <div className="space-y-3">
            {chartData?.topAlertSources?.map((source, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white capitalize">
                    {source._id}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {source.criticalCount} critical
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {source.count}
                  </p>
                  <p className="text-sm text-gray-500">alerts</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};