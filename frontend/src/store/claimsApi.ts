import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  ClaimDetailDto,
  ClaimDocumentDto,
  ClaimQueuePageDto,
  ClaimsQueryParams,
  ClaimStatus,
  CreateClaimRequest,
  DocumentCategory,
  MarketCode,
  ProblemDetail,
  ReferenceDataDto,
  RepairerMessageDto,
  WorkbenchSummaryDto,
} from '@/types/claims';

export function extractProblemDetail(error: unknown): ProblemDetail | null {
  if (!error || typeof error !== 'object') {
    return null;
  }
  if ('data' in error && error.data && typeof error.data === 'object') {
    return error.data as ProblemDetail;
  }
  return null;
}

export const claimsApi = createApi({
  reducerPath: 'claimsApi',
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.MODE === 'test' ? 'http://localhost:5173/api/v1' : '/api/v1',
  }),
  tagTypes: ['Summary', 'Claims', 'Claim', 'ReferenceData'],
  endpoints: (builder) => ({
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
      invalidatesTags: ['Claims', 'Summary', 'ReferenceData'],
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
      invalidatesTags: (_res, _err, { claimId }) => [{ type: 'Claim', id: claimId }, 'Claims', 'Summary'],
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
      invalidatesTags: (_res, _err, { claimId }) => [{ type: 'Claim', id: claimId }, 'Claims', 'Summary'],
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
  useGetReferenceDataQuery,
  useGetWorkbenchSummaryQuery,
  useGetClaimsQueueQuery,
  useGetClaimDetailQuery,
  useCreateClaimMutation,
  useUpdateClaimStatusMutation,
  useUpdateExposureMutation,
  useAssignRepairerMutation,
  useUploadDocumentMutation,
  useDeleteDocumentMutation,
  useSendRepairerMessageMutation,
  useRetryRepairerMessageMutation,
  useSimulateInboundReplyMutation,
} = claimsApi;
