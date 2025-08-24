import { apiClient } from './api';

export interface DSAR {
  _id: string;
  requester: {
    name: string;
    email: string;
    country: string;
    identifier: string;
  };
  type: 'access' | 'delete' | 'rectify' | 'export';
  status: 'submitted' | 'in_review' | 'completed' | 'rejected';
  submittedAt: string;
  dueAt: string;
  linkedSystems: string[];
  notes: Array<{
    author: string;
    text: string;
    timestamp: string;
  }>;
}

export interface Consent {
  _id: string;
  subjectId: string;
  subjectEmail: string;
  channel: 'web' | 'mobile_app' | 'email' | 'phone';
  purpose: string;
  granted: boolean;
  grantedAt: string;
  revokedAt?: string;
  version: string;
}

export interface DataAsset {
  _id: string;
  name: string;
  owner: string;
  dataTypes: string[];
  systems: string[];
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  retention: string;
  tags: string[];
  lastAudited?: string;
}

export const privacyAPI = {
  // DSAR endpoints
  async getDSARs(params?: any): Promise<{ data: DSAR[]; page: number; limit: number; total: number; totalPages: number }> {
    return apiClient.get('/privacy/dsar', { params });
  },

  async createDSAR(data: Partial<DSAR>): Promise<{ message: string; dsar: DSAR }> {
    return apiClient.post('/privacy/dsar', data);
  },

  async updateDSAR(id: string, data: Partial<DSAR>): Promise<{ message: string; dsar: DSAR }> {
    return apiClient.patch(`/privacy/dsar/${id}`, data);
  },

  // Consent endpoints
  async getConsents(params?: any): Promise<{ data: Consent[]; page: number; limit: number; total: number; totalPages: number }> {
    return apiClient.get('/privacy/consent', { params });
  },

  async createConsent(data: Partial<Consent>): Promise<{ message: string; consent: Consent }> {
    return apiClient.post('/privacy/consent', data);
  },

  async updateConsent(id: string, data: Partial<Consent>): Promise<{ message: string; consent: Consent }> {
    return apiClient.patch(`/privacy/consent/${id}`, data);
  },

  // Data Assets endpoints
  async getDataAssets(params?: any): Promise<{ data: DataAsset[]; page: number; limit: number; total: number; totalPages: number }> {
    return apiClient.get('/privacy/assets', { params });
  },

  async createDataAsset(data: Partial<DataAsset>): Promise<{ message: string; asset: DataAsset }> {
    return apiClient.post('/privacy/assets', data);
  },

  async updateDataAsset(id: string, data: Partial<DataAsset>): Promise<{ message: string; asset: DataAsset }> {
    return apiClient.patch(`/privacy/assets/${id}`, data);
  }
};