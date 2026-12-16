import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import type {
  AdjusterSummaryDto,
  AuthResponse,
  BootstrapStatusDto,
  ClaimDetailDto,
  ClaimDocumentDto,
  ClaimQueuePageDto,
  ClaimsQueryParams,
  ClaimStatus,
  CreateAdjusterRequest,
  CreateClaimRequest,
  DocumentCategory,
  IssuedCredentialDto,
  MarketCode,
  ProblemDetail,
  ReferenceDataDto,
  RepairerMessageDto,
  SeedDemoResponse,
  UserProfileDto,
  WorkbenchSummaryDto,
} from '@/types/claims';
import { logout } from './authSlice';

export function extractProblemDetail(error: unknown): ProblemDetail | null {
  if (!error || typeof error !== 'object') {
    return null;
  }
  if ('data' in error && error.data && typeof error.data === 'object') {
    return error.data as ProblemDetail;
  }
  return null;
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.MODE === 'test' ? 'http://localhost:5173/api/v1' : '/api/v1',
  prepareHeaders: (headers, { getState }) => {
    const state = getState() as { auth?: { accessToken?: string | null } };
    const token = state.auth?.accessToken;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const baseQueryWithAuth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  const result = await rawBaseQuery(args, api, extraOptions);
  const url = typeof args === 'string' ? args : args.url;
  if (result.error && result.error.status === 401 && url !== '/auth/login') {
    api.dispatch(logout());
  }
  return result;
};

export const claimsApi = createApi({
  reducerPath: 'claimsApi',
  baseQuery: baseQueryWithAuth,
  tagTypes: ['Bootstrap', 'Summary', 'Claims', 'Claim', 'ReferenceData', 'Adjusters'],
  endpoints: (builder) => ({
    getBootstrapStatus: builder.query<BootstrapStatusDto, void>({
      query: () => '/bootstrap/status',
      providesTags: ['Bootstrap'],
    }),

    seedDemoData: builder.mutation<SeedDemoResponse, void>({
      query: () => ({
        url: '/bootstrap/seed-demo',
        method: 'POST',
      }),
      invalidatesTags: ['Bootstrap'],
    }),

    login: builder.mutation<AuthResponse, { usernameOrEmail: string; password: string }>({
      query: (body) => ({
        url: '/auth/login',
        method: 'POST',
        body,
      }),
    }),

    getMe: builder.query<UserProfileDto, void>({
      query: () => '/auth/me',
    }),

    changePassword: builder.mutation<void, { currentPassword: string; newPassword: string }>({
      query: (body) => ({
        url: '/auth/change-password',
        method: 'POST',
        body,
      }),
    }),

    getAdminAdjusters: builder.query<AdjusterSummaryDto[], void>({
      query: () => '/admin/adjusters',
      providesTags: ['Adjusters'],
    }),

    createAdjuster: builder.mutation<IssuedCredentialDto, CreateAdjusterRequest>({
      query: (body) => ({
        url: '/admin/adjusters',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Adjusters', 'ReferenceData'],
    }),

    resetAdjusterPassword: builder.mutation<IssuedCredentialDto, number>({
      query: (userId) => ({
        url: `/admin/adjusters/${userId}/reset-password`,
        method: 'POST',
      }),
    }),

    impersonateAdjuster: builder.mutation<AuthResponse, number>({
      query: (userId) => ({
        url: `/admin/impersonate/${userId}`,
        method: 'POST',
      }),
    }),

    getReferenceData: builder.query<ReferenceDataDto, void>({
      query: () => '/reference-data',
      providesTags: ['ReferenceData'],
    }),

    getWorkbenchSummary: builder.query<
      WorkbenchSummaryDto,
      { adjuster?: string; marketCode?: MarketCode | 'ALL' }
    >({
      query: ({ adjuster, marketCode }) => {
        const params = new URLSearchParams();
        if (adjuster && adjuster !== 'ALL') {
          params.set('adjuster', adjuster);
        }
        if (marketCode && marketCode !== 'ALL') {
          params.set('marketCode', marketCode);
        }
        const qs = params.toString();
        return qs ? `/workbench/summary?${qs}` : '/workbench/summary';
      },
      providesTags: ['Summary'],
    }),

    getClaimsQueue: builder.query<ClaimQueuePageDto, ClaimsQueryParams>({
      query: (arg) => {
        const params = new URLSearchParams();
        if (arg.marketCode && arg.marketCode !== 'ALL') params.set('marketCode', arg.marketCode);
        if (arg.lineOfBusiness && arg.lineOfBusiness !== 'ALL') params.set('lineOfBusiness', arg.lineOfBusiness);
        if (arg.status && arg.status !== 'ALL') params.set('status', arg.status);
        if (arg.adjuster && arg.adjuster !== 'ALL') params.set('adjuster', arg.adjuster);
        if (arg.slaAtRiskOnly) params.set('slaAtRiskOnly', 'true');
        if (arg.search && arg.search.trim()) params.set('search', arg.search.trim());
        params.set('page', String(arg.page ?? 0));
        params.set('size', String(arg.size ?? 25));
        return `/claims?${params.toString()}`;
      },
      providesTags: ['Claims'],
    }),

    getClaimDetail: builder.query<ClaimDetailDto, number>({
      query: (claimId) => `/claims/${claimId}`,
      providesTags: (_result, _error, claimId) => [{ type: 'Claim', id: claimId }],
    }),

    createClaim: builder.mutation<ClaimDetailDto, CreateClaimRequest>({
      query: (body) => ({
        url: '/claims',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Claims', 'Summary', 'ReferenceData', 'Adjusters'],
    }),

    updateClaimStatus: builder.mutation<
      ClaimDetailDto,
      { claimId: number; targetStatus: ClaimStatus; reason?: string; actor: string; version: number }
    >({
      query: ({ claimId, ...body }) => ({
        url: `/claims/${claimId}/status`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, _err, { claimId }) => [
        { type: 'Claim', id: claimId },
        'Claims',
        'Summary',
        'Adjusters',
      ],
    }),

    updateExposure: builder.mutation<
      ClaimDetailDto,
      {
        claimId: number;
        grossReserve: number;
        paidToDate: number;
        deductibleApplied: number;
        reason?: string;
        actor: string;
        version: number;
      }
    >({
      query: ({ claimId, ...body }) => ({
        url: `/claims/${claimId}/exposure`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, _err, { claimId }) => [
        { type: 'Claim', id: claimId },
        'Claims',
        'Summary',
        'Adjusters',
      ],
    }),

    assignRepairer: builder.mutation<
      ClaimDetailDto,
      { claimId: number; repairerId: number; actor: string; version: number }
    >({
      query: ({ claimId, ...body }) => ({
        url: `/claims/${claimId}/repairer`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, _err, { claimId }) => [{ type: 'Claim', id: claimId }, 'Claims'],
    }),

    reassignClaimAdjuster: builder.mutation<
      ClaimDetailDto,
      { claimId: number; assignedAdjuster: string; version: number }
    >({
      query: ({ claimId, ...body }) => ({
        url: `/claims/${claimId}/adjuster`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, _err, { claimId }) => [
        { type: 'Claim', id: claimId },
        'Claims',
        'Summary',
        'Adjusters',
      ],
    }),

    uploadDocument: builder.mutation<
      ClaimDocumentDto,
      { claimId: number; file: File; category: DocumentCategory; uploadedBy: string }
    >({
      query: ({ claimId, file, category, uploadedBy }) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('category', category);
        formData.append('uploadedBy', uploadedBy);
        return {
          url: `/claims/${claimId}/documents`,
          method: 'POST',
          body: formData,
        };
      },
      invalidatesTags: (_res, _err, { claimId }) => [{ type: 'Claim', id: claimId }],
    }),

    deleteDocument: builder.mutation<void, { claimId: number; documentId: number; actor: string }>({
      query: ({ claimId, documentId, actor }) => ({
        url: `/claims/${claimId}/documents/${documentId}?actor=${encodeURIComponent(actor)}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_res, _err, { claimId }) => [{ type: 'Claim', id: claimId }],
    }),

    sendRepairerMessage: builder.mutation<
      RepairerMessageDto,
      { claimId: number; senderName: string; subject: string; body: string }
    >({
      query: ({ claimId, ...body }) => ({
        url: `/claims/${claimId}/messages`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, _err, { claimId }) => [{ type: 'Claim', id: claimId }, 'Summary'],
    }),

    retryRepairerMessage: builder.mutation<RepairerMessageDto, { claimId: number; messageId: number }>({
      query: ({ claimId, messageId }) => ({
        url: `/claims/${claimId}/messages/${messageId}/retry`,
        method: 'POST',
      }),
      invalidatesTags: (_res, _err, { claimId }) => [{ type: 'Claim', id: claimId }, 'Summary'],
    }),

    simulateInboundReply: builder.mutation<
      RepairerMessageDto,
      { claimId: number; subject: string; body: string }
    >({
      query: ({ claimId, ...body }) => ({
        url: `/claims/${claimId}/messages/simulate-inbound`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, _err, { claimId }) => [{ type: 'Claim', id: claimId }],
    }),
  }),
});

export const {
  useGetBootstrapStatusQuery,
  useSeedDemoDataMutation,
  useLoginMutation,
  useGetMeQuery,
  useChangePasswordMutation,
  useGetAdminAdjustersQuery,
  useCreateAdjusterMutation,
  useResetAdjusterPasswordMutation,
  useImpersonateAdjusterMutation,
  useGetReferenceDataQuery,
  useGetWorkbenchSummaryQuery,
  useGetClaimsQueueQuery,
  useGetClaimDetailQuery,
  useCreateClaimMutation,
  useUpdateClaimStatusMutation,
  useUpdateExposureMutation,
  useAssignRepairerMutation,
  useReassignClaimAdjusterMutation,
  useUploadDocumentMutation,
  useDeleteDocumentMutation,
  useSendRepairerMessageMutation,
  useRetryRepairerMessageMutation,
  useSimulateInboundReplyMutation,
} = claimsApi;
