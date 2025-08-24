import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

interface Alert {
  _id: string;
  source: string;
  timestamp: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  asset: string;
  status: 'open' | 'acknowledged' | 'resolved' | 'false_positive';
  acknowledgedBy?: {
    _id: string;
    firstName: string;
    lastName: string;
  };
  acknowledgedAt?: string;
}

interface AlertsResponse {
  data: Alert[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface AlertFilters {
  source?: string;
  severity?: string;
  status?: string;
  from?: string;
  to?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export const alertsAPI = createApi({
  reducerPath: 'alertsAPI',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api/v1/siem',
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['Alert'],
  endpoints: (builder) => ({
    getAlerts: builder.query<AlertsResponse, AlertFilters>({
      query: (filters) => ({
        url: '/alerts',
        params: filters,
      }),
      providesTags: ['Alert'],
    }),
    getAlert: builder.query<Alert, string>({
      query: (id) => `/alerts/${id}`,
      providesTags: (result, error, id) => [{ type: 'Alert', id }],
    }),
    acknowledgeAlert: builder.mutation<{ message: string; alert: Alert }, string>({
      query: (id) => ({
        url: `/alerts/${id}/acknowledge`,
        method: 'POST',
      }),
      invalidatesTags: (result, error, id) => [{ type: 'Alert', id }, 'Alert'],
    }),
    updateAlertStatus: builder.mutation<
      { message: string; alert: Alert },
      { id: string; status: string }
    >({
      query: ({ id, status }) => ({
        url: `/alerts/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Alert', id }, 'Alert'],
    }),
  }),
});

export const {
  useGetAlertsQuery,
  useGetAlertQuery,
  useAcknowledgeAlertMutation,
  useUpdateAlertStatusMutation,
} = alertsAPI;