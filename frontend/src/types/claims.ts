export type MarketCode = 'UK' | 'US' | 'DE' | 'SG' | 'AU' | 'JP';
export type LineOfBusiness = 'MOTOR' | 'PROPERTY';
export type ClaimPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type ClaimStatus =
  | 'FNOL_RECEIVED'
  | 'UNDER_REVIEW'
  | 'AWAITING_DOCUMENTS'
  | 'REPAIR_AUTHORIZED'
  | 'IN_REPAIR'
  | 'SETTLEMENT_PENDING'
  | 'SETTLED'
  | 'CLOSED'
  | 'REJECTED';

export type DocumentCategory =
  | 'ESTIMATE'
  | 'POLICE_REPORT'
  | 'PHOTO_EVIDENCE'
  | 'INVOICE'
  | 'POLICY_SCHEDULE'
  | 'OTHER';

export type ScanStatus = 'SCANNING' | 'VERIFIED' | 'QUARANTINED';
export type DispatchStatus = 'QUEUED' | 'DISPATCHED' | 'DELIVERED' | 'FAILED';

export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  currentVersion?: number;
  currentStatus?: ClaimStatus;
}

export interface WorkbenchSummaryDto {
  openClaimsCount: number;
  slaAtRiskCount: number;
  slaBreachedCount: number;
  totalNetExposureUsd: number;
  pendingRepairerCount: number;
}

export interface MarketDto {
  code: MarketCode;
  name: string;
  currency: string;
  fxRateToUsd: number;
  slaTargetHours: number;
}

export interface RepairerDto {
  id: number;
  name: string;
  marketCode: MarketCode;
  specialty: string;
  email: string;
  phone: string;
  slaResponseHours: number;
}

export interface PolicySummaryDto {
  id: number;
  policyNumber: string;
  marketCode: MarketCode;
  lineOfBusiness: LineOfBusiness;
  holderName: string;
  coverageLimit: number;
  deductible: number;
  status: string;
}

export interface ReferenceDataDto {
  markets: MarketDto[];
  repairers: RepairerDto[];
  policies: PolicySummaryDto[];
  adjusters: string[];
}

export interface ClaimQueueItemDto {
  id: number;
  claimNumber: string;
  marketCode: MarketCode;
  lineOfBusiness: LineOfBusiness;
  status: ClaimStatus;
  priority: ClaimPriority;
  claimantName: string;
  policyNumber: string;
  assignedAdjuster: string;
  currency: string;
  netOutstandingExposure: number;
  overLimitWarning: boolean;
  slaDueAt: string;
  slaBreached: boolean;
  updatedAt: string;
  version: number;
}

export interface ClaimQueuePageDto {
  items: ClaimQueueItemDto[];
  totalItems: number;
  page: number;
  size: number;
  totalPages: number;
}

export interface ClaimantDto {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  preferredContact: string;
}

export interface ClaimEventDto {
  id: number;
  eventType: string;
  actor: string;
  summary: string;
  createdAt: string;
}

export interface ClaimDocumentDto {
  id: number;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
  category: DocumentCategory;
  scanStatus: ScanStatus;
  uploadedBy: string;
  uploadedAt: string;
}

export interface RepairerMessageDto {
  id: number;
  direction: 'OUTBOUND' | 'INBOUND';
  senderName: string;
  subject: string;
  body: string;
  dispatchStatus: DispatchStatus;
  attemptCount: number;
  lastError: string | null;
  createdAt: string;
  dispatchedAt: string | null;
}

export interface ClaimDetailDto {
  id: number;
  claimNumber: string;
  marketCode: MarketCode;
  lineOfBusiness: LineOfBusiness;
  status: ClaimStatus;
  allowedNextStatuses: ClaimStatus[];
  priority: ClaimPriority;
  assignedAdjuster: string;
  incidentDate: string;
  reportedAt: string;
  slaDueAt: string;
  slaBreached: boolean;
  incidentLocation: string;
  incidentSummary: string;
  currency: string;
  grossReserve: number;
  paidToDate: number;
  deductibleApplied: number;
  netOutstandingExposure: number;
  coverageRemaining: number;
  overLimitWarning: boolean;
  netExposureUsd: number;
  version: number;
  policy: PolicySummaryDto;
  claimant: ClaimantDto;
  assignedRepairer: RepairerDto | null;
  events: ClaimEventDto[];
  documents: ClaimDocumentDto[];
  messages: RepairerMessageDto[];
}

export interface ClaimsQueryParams {
  marketCode?: MarketCode | 'ALL';
  lineOfBusiness?: LineOfBusiness | 'ALL';
  status?: ClaimStatus | 'ALL';
  adjuster?: string;
  slaAtRiskOnly?: boolean;
  search?: string;
  page?: number;
  size?: number;
}

export type UserRole = 'ADMIN' | 'ADJUSTER';

export interface BootstrapStatusDto {
  initialized: boolean;
  userCount: number;
  claimCount: number;
}

export interface IssuedCredentialDto {
  userId: number;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
  temporaryPassword: string;
}

export interface SeedDemoResponse {
  initialized: boolean;
  adminCredentials: IssuedCredentialDto;
  adjusterCount: number;
  seededClaimCount: number;
}

export interface UserProfileDto {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
  assignedMarkets: string[];
  impersonatedBy: string | null;
}

export interface AuthResponse {
  accessToken: string;
  expiresInSeconds: number;
  user: UserProfileDto;
}

export interface AdjusterSummaryDto {
  id: number;
  username: string;
  email: string;
  fullName: string;
  assignedMarkets: string[];
  active: boolean;
  createdAt: string;
  openClaimsCount: number;
  slaBreachedCount: number;
  totalNetExposureUsd: number;
}

export interface CreateAdjusterRequest {
  username: string;
  email: string;
  fullName: string;
  assignedMarkets?: string;
}

export interface CreateClaimRequest {
  policyId: number;
  claimantName: string;
  claimantEmail: string;
  claimantPhone?: string;
  incidentDate: string;
  incidentLocation: string;
  incidentSummary: string;
  priority: ClaimPriority;
  initialReserve: number;
  assignedAdjuster: string;
}
