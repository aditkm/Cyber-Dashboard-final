// Mock API client for demo purposes
// In production, this would use axios to connect to the actual backend

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';

class APIClient {
  private baseURL: string;

  constructor() {
    this.baseURL = BASE_URL;
  }

  private async mockRequest<T>(url: string, options?: any): Promise<T> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 700));
    
    // For demo purposes, return mock data or throw errors
    console.log(`Mock API call: ${options?.method || 'GET'} ${url}`);
    
    // Return empty data for now - individual services will provide their own mock data
    return {} as T;
  }

  async get<T = any>(url: string, params?: any): Promise<T> {
    return this.mockRequest<T>(url, { method: 'GET', params });
  }

  async post<T = any>(url: string, data?: any): Promise<T> {
    return this.mockRequest<T>(url, { method: 'POST', data });
  }

  async patch<T = any>(url: string, data?: any): Promise<T> {
    return this.mockRequest<T>(url, { method: 'PATCH', data });
  }

  async put<T = any>(url: string, data?: any): Promise<T> {
    return this.mockRequest<T>(url, { method: 'PUT', data });
  }

  async delete<T = any>(url: string): Promise<T> {
    return this.mockRequest<T>(url, { method: 'DELETE' });
  }

  async upload<T = any>(url: string, formData: FormData): Promise<T> {
    return this.mockRequest<T>(url, { method: 'POST', data: formData, headers: { 'Content-Type': 'multipart/form-data' } });
  }
}

export const apiClient = new APIClient();