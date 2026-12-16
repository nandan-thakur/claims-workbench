import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ClaimStatus, LineOfBusiness, MarketCode } from '@/types/claims';

export interface WorkbenchUiState {
  activeAdjuster: string;
  selectedClaimId: number | null;
  marketFilter: MarketCode | 'ALL';
  lobFilter: LineOfBusiness | 'ALL';
  statusFilter: ClaimStatus | 'ALL';
  slaAtRiskOnly: boolean;
  search: string;
}

const initialState: WorkbenchUiState = {
  activeAdjuster: 'ALL',
  selectedClaimId: null,
  marketFilter: 'ALL',
  lobFilter: 'ALL',
  statusFilter: 'ALL',
  slaAtRiskOnly: false,
  search: '',
};

const workbenchSlice = createSlice({
  name: 'workbench',
  initialState,
  reducers: {
    setActiveAdjuster(state, action: PayloadAction<string>) {
      state.activeAdjuster = action.payload;
    },
    setSelectedClaimId(state, action: PayloadAction<number | null>) {
      state.selectedClaimId = action.payload;
    },
    setMarketFilter(state, action: PayloadAction<MarketCode | 'ALL'>) {
      state.marketFilter = action.payload;
    },
    setLobFilter(state, action: PayloadAction<LineOfBusiness | 'ALL'>) {
      state.lobFilter = action.payload;
    },
    setStatusFilter(state, action: PayloadAction<ClaimStatus | 'ALL'>) {
      state.statusFilter = action.payload;
    },
    setSlaAtRiskOnly(state, action: PayloadAction<boolean>) {
      state.slaAtRiskOnly = action.payload;
    },
    setSearch(state, action: PayloadAction<string>) {
      state.search = action.payload;
    },
    resetFilters(state) {
      state.activeAdjuster = 'ALL';
      state.marketFilter = 'ALL';
      state.lobFilter = 'ALL';
      state.statusFilter = 'ALL';
      state.slaAtRiskOnly = false;
      state.search = '';
    },
  },
});

export const {
  setActiveAdjuster,
  setSelectedClaimId,
  setMarketFilter,
  setLobFilter,
  setStatusFilter,
  setSlaAtRiskOnly,
  setSearch,
  resetFilters,
} = workbenchSlice.actions;

export default workbenchSlice.reducer;
