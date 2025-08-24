import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

interface Risk {
  _id: string;
  title: string;
  description: string;
  category: string;
  ownerId: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  likelihood: number;
  impact: number;
  status: string;
  score: number;
  riskLevel: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

interface RisksResponse {
  data: Risk[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface RiskFilters {
  status?: string;
  category?: string;
  riskLevel?: string;
  owner?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export const risksAPI = createApi({
  reducerPath: 'risksAPI',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api/v1/grc',
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['Risk'],
  endpoints: (builder) => ({
    getRisks: builder.query<RisksResponse, RiskFilters>({
      query: (filters) => ({
        url: '/risks',
        params: filters,
      }),
      providesTags: ['Risk'],
    }),
    getRisk: builder.query<Risk, string>({
      query: (id) => `/risks/${id}`,
      providesTags: (result, error, id) => [{ type: 'Risk', id }],
    }),
    createRisk: builder.mutation<
      { message: string; risk: Risk },
      Partial<Risk>
    >({
      query: (riskData) => ({
        url: '/risks',
        method: 'POST',
        body: riskData,
      }),
      invalidatesTags: ['Risk'],
    }),
    updateRisk: builder.mutation<
      { message: string; risk: Risk },
      { id: string; data: Partial<Risk> }
    >({
      query: ({ id, data }) => ({
        url: `/risks/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Risk', id }, 'Risk'],
    }),
    deleteRisk: builder.mutation<{ message: string }, string>({
      query: (id) => ({
        url: `/risks/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Risk'],
    }),
  }),
});

export const {
  useGetRisksQuery,
  useGetRiskQuery,
  useCreateRiskMutation,
  useUpdateRiskMutation,
  useDeleteRiskMutation,
} = risksAPI;