import { apiClient } from './api';

export interface Integration {
  _id: string;
  name: string;
  type: string;
  baseUrl: string;
  authType: 'apiKey' | 'oauth' | 'basic' | 'bearer';
  status: 'active' | 'inactive' | 'error';
  enabled: boolean;
  lastSyncAt?: string;
  lastErrorAt?: string;
  lastError?: string;
  rateLimitPolicy: string;
  config: any;
  syncStats: {
    totalSyncs: number;
    successfulSyncs: number;
    failedSyncs: number;
    lastSyncDuration?: number;
    recordsSynced: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface IntegrationFilters {
  type?: string;
  status?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export const integrationsAPI = {
  async getIntegrations(filters: IntegrationFilters): Promise<{ data: Integration[]; page: number; limit: number; total: number; totalPages: number }> {
    return apiClient.get('/integrations', { params: filters });
  },

  async getIntegration(id: string): Promise<Integration> {
    return apiClient.get(`/integrations/${id}`);
  },

  async createIntegration(data: Partial<Integration> & { credentials?: any }): Promise<{ message: string; integration: Integration }> {
    return apiClient.post('/integrations', data);
  },

  async updateIntegration(id: string, data: Partial<Integration> & { credentials?: any }): Promise<{ message: string; integration: Integration }> {
    return apiClient.patch(`/integrations/${id}`, data);
  },

  async deleteIntegration(id: string): Promise<{ message: string }> {
    return apiClient.delete(`/integrations/${id}`);
  },

  async testIntegration(id: string): Promise<{ message: string; success: boolean; details: string; status: string }> {
    return apiClient.post(`/integrations/${id}/test`);
  },

  async syncIntegration(id: string): Promise<{ message: string; recordsSynced: number; errors: any[]; startedAt: string; completedAt: string }> {
    return apiClient.post(`/integrations/${id}/sync`);
  }
};