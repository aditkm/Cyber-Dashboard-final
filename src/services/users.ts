import { apiClient } from './api';

export interface User {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  status: 'active' | 'locked' | 'inactive';
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserFilters {
  role?: string;
  status?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export const usersAPI = {
  async getUsers(filters: UserFilters): Promise<{ data: User[]; page: number; limit: number; total: number; totalPages: number }> {
    return apiClient.get('/users', { params: filters });
  },

  async getUser(id: string): Promise<User> {
    return apiClient.get(`/users/${id}`);
  },

  async createUser(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    roles?: string[];
  }): Promise<{ message: string; user: User }> {
    return apiClient.post('/users', data);
  },

  async updateUser(id: string, data: Partial<User>): Promise<{ message: string; user: User }> {
    return apiClient.patch(`/users/${id}`, data);
  },

  async deleteUser(id: string): Promise<{ message: string }> {
    return apiClient.delete(`/users/${id}`);
  },

  async lockUser(id: string): Promise<{ message: string; user: User }> {
    return apiClient.patch(`/users/${id}/lock`);
  }
};