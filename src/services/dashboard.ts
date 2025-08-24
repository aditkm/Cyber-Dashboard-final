import { apiClient } from './api';

export interface DashboardMetrics {
  totalAlerts: number;
  criticalAlerts: number;
  openRisks: number;
  openVulns: number;
  activeThreats: number;
  compromisedDevices: number;
}

export interface ChartData {
  alertsOverTime: Array<{ _id: string; count: number; critical: number; high: number }>;
  risksByScore: Array<{ _id: string; count: number }>;
  vulnsBySeverity: Array<{ _id: string; count: number }>;
  topAlertSources: Array<{ _id: string; count: number; criticalCount: number }>;
  deviceStatus: Array<{ _id: string; count: number }>;
  threatTrends: Array<{ _id: string; count: number }>;
}

export const dashboardAPI = {
  async getMetrics(params?: { from?: string; to?: string }): Promise<DashboardMetrics> {
    return apiClient.get('/dashboard/metrics', { params });
  },

  async getCharts(params?: { from?: string; to?: string }): Promise<ChartData> {
    return apiClient.get('/dashboard/charts', { params });
  },

  async getHeatmap(): Promise<any[]> {
    return apiClient.get('/dashboard/heatmap');
  }
};