import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthResponse, IssuedCredentialDto, UserProfileDto } from '@/types/claims';

const STORAGE_KEY = 'protectyou_claims_auth_v1';

interface PersistedAuth {
  accessToken: string | null;
  user: UserProfileDto | null;
  adminBackup: { accessToken: string; user: UserProfileDto } | null;
}

function loadFromStorage(): PersistedAuth {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return { accessToken: null, user: null, adminBackup: null };
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { accessToken: null, user: null, adminBackup: null };
    const parsed = JSON.parse(raw) as PersistedAuth;
    return {
      accessToken: parsed.accessToken ?? null,
      user: parsed.user ?? null,
      adminBackup: parsed.adminBackup ?? null,
    };
  } catch {
    return { accessToken: null, user: null, adminBackup: null };
  }
}

function saveToStorage(state: PersistedAuth) {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    if (!state.accessToken) {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          accessToken: state.accessToken,
          user: state.user,
          adminBackup: state.adminBackup,
        }),
      );
    }
  } catch {
    // ignore storage errors
  }
}

export interface AuthState extends PersistedAuth {
  recentSeedAdminCredentials: IssuedCredentialDto | null;
}

const initialPersisted = loadFromStorage();

const initialState: AuthState = {
  ...initialPersisted,
  recentSeedAdminCredentials: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSession(state, action: PayloadAction<AuthResponse>) {
      state.accessToken = action.payload.accessToken;
      state.user = action.payload.user;
      state.adminBackup = null;
      state.recentSeedAdminCredentials = null;
      saveToStorage(state);
    },
    startImpersonation(state, action: PayloadAction<AuthResponse>) {
      if (state.accessToken && state.user && state.user.role === 'ADMIN' && !state.adminBackup) {
        state.adminBackup = {
          accessToken: state.accessToken,
          user: state.user,
        };
      }
      state.accessToken = action.payload.accessToken;
      state.user = action.payload.user;
      saveToStorage(state);
    },
    returnToAdmin(state) {
      if (state.adminBackup) {
        state.accessToken = state.adminBackup.accessToken;
        state.user = state.adminBackup.user;
        state.adminBackup = null;
        saveToStorage(state);
      }
    },
    setRecentSeedAdminCredentials(state, action: PayloadAction<IssuedCredentialDto | null>) {
      state.recentSeedAdminCredentials = action.payload;
    },
    logout(state) {
      state.accessToken = null;
      state.user = null;
      state.adminBackup = null;
      state.recentSeedAdminCredentials = null;
      saveToStorage(state);
    },
  },
});

export const {
  setSession,
  startImpersonation,
  returnToAdmin,
  setRecentSeedAdminCredentials,
  logout,
} = authSlice.actions;

export default authSlice.reducer;
