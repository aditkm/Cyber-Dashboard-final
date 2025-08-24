import { apiClient } from './api';

export interface Vulnerability {
  _id: string;
  source: string;
  asset: string;
  cveId?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  cvss?: {
    score: number;
    version: string;
    vector: string;
  };
  title: string;
  description: string;
  detectedAt: string;
  status: 'open' | 'fixed' | 'risk_accepted' | 'false_positive';
  assignedTo?: {
    _id: string;
    firstName: string;
    lastName: string;
  };
  dueDate?: string;
  references: string[];
  tags: string[];
}

export interface VulnerabilitiesResponse {
  data: Vulnerability[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface VulnFilters {
  severity?: string;
  status?: string;
  cve?: string;
  asset?: string;
  from?: string;
  to?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export const vulnerabilitiesAPI = {
  async getVulnerabilities(filters: VulnFilters): Promise<VulnerabilitiesResponse> {
    // Mock data for demo purposes
    const mockResponse: VulnerabilitiesResponse = {
      data: [
        {
          _id: '1',
          source: 'Nessus',
          asset: 'web-server-01',
          cveId: 'CVE-2023-1234',
          severity: 'high',
          cvss: {
            score: 7.5,
            version: '3.1',
            vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N'
          },
          title: 'SQL Injection Vulnerability',
          description: 'A SQL injection vulnerability was found in the login form.',
          detectedAt: '2024-01-15T10:30:00Z',
          status: 'open',
          assignedTo: {
            _id: 'user1',
            firstName: 'John',
            lastName: 'Doe'
          },
          dueDate: '2024-02-15T00:00:00Z',
          references: ['https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2023-1234'],
          tags: ['web', 'database', 'critical']
        },
        {
          _id: '2',
          source: 'OpenVAS',
          asset: 'mail-server-02',
          severity: 'medium',
          title: 'Outdated SSL Certificate',
          description: 'The SSL certificate is approaching expiration.',
          detectedAt: '2024-01-14T15:45:00Z',
          status: 'open',
          references: [],
          tags: ['ssl', 'certificate']
        }
      ],
      page: filters.page || 1,
      limit: filters.limit || 10,
      total: 2,
      totalPages: 1
    };
    
    await apiClient.get('/vuln/list', { params: filters });
    return mockResponse;
  },

  async getVulnerability(id: string): Promise<Vulnerability> {
    // Mock single vulnerability data
    const mockVulnerability: Vulnerability = {
      _id: id,
      source: 'Nessus',
      asset: 'web-server-01',
      cveId: 'CVE-2023-1234',
      severity: 'high',
      cvss: {
        score: 7.5,
        version: '3.1',
        vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N'
      },
      title: 'SQL Injection Vulnerability',
      description: 'A SQL injection vulnerability was found in the login form.',
      detectedAt: '2024-01-15T10:30:00Z',
      status: 'open',
      assignedTo: {
        _id: 'user1',
        firstName: 'John',
        lastName: 'Doe'
      },
      dueDate: '2024-02-15T00:00:00Z',
      references: ['https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2023-1234'],
      tags: ['web', 'database', 'critical']
    };
    
    await apiClient.get(`/vuln/${id}`);
    return mockVulnerability;
  },

  async updateVulnerability(id: string, data: Partial<Vulnerability>): Promise<{ message: string; vulnerability: Vulnerability }> {
    // Mock update response
    const mockResponse = {
      message: 'Vulnerability updated successfully',
      vulnerability: {
        _id: id,
        source: 'Nessus',
        asset: 'web-server-01',
        severity: 'high',
        title: 'SQL Injection Vulnerability',
        description: 'A SQL injection vulnerability was found in the login form.',
        detectedAt: '2024-01-15T10:30:00Z',
        status: 'open',
        references: [],
        tags: ['web', 'database'],
        ...data
      } as Vulnerability
    };
    
    await apiClient.patch(`/vuln/${id}`, data);
    return mockResponse;
  },

  async uploadScanResults(file: File): Promise<{ message: string; batchId: string; total: number; accepted: number; rejected: number; errors: any[] }> {
    // Mock upload response
    const mockResponse = {
      message: 'Scan results uploaded successfully',
      batchId: 'batch_' + Date.now(),
      total: 10,
      accepted: 8,
      rejected: 2,
      errors: []
    };
    
    const formData = new FormData();
    formData.append('file', file);
    await apiClient.upload('/vuln/upload', formData);
    return mockResponse;
  },

  async getCVEInfo(cveId: string): Promise<any> {
    // Mock CVE info
    const mockCVEInfo = {
      id: cveId,
      description: 'Mock CVE description for demonstration purposes',
      severity: 'HIGH',
      score: 7.5,
      vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N',
      references: ['https://cve.mitre.org/cgi-bin/cvename.cgi?name=' + cveId]
    };
    
    await apiClient.get(`/vuln/cve/${cveId}`);
    return mockCVEInfo;
  }
};