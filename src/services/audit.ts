import { apiClient } from './api';

export interface AuditLog {
  _id: string;
  actorId?: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  before?: any;
  after?: any;
  severity: 'info' | 'warn' | 'critical';
  ip?: string;
  userAgent?: string;
  module?: string;
  at: string;
}

export interface AuditFilters {
  actor?: string;
  entityType?: string;
  action?: string;
  severity?: string;
  from?: string;
  to?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export const auditAPI = {
  async getLogs(filters: AuditFilters): Promise<{ data: AuditLog[]; page: number; limit: number; total: number; totalPages: number }> {
    return apiClient.get('/audit/logs', { params: filters });
  },

  async getLog(id: string): Promise<AuditLog> {
    return apiClient.get(`/audit/logs/${id}`);
  },

  async exportLogs(filters: AuditFilters): Promise<Blob> {
    const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'}/audit/export?${new URLSearchParams(filters as any)}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
      }
    });
    return response.blob();
  },

  async getStats(params?: { from?: string; to?: string }): Promise<any> {
    return apiClient.get('/audit/stats', { params });
  }
};