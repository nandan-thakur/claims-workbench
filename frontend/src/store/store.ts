import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import { claimsApi } from './claimsApi';
import workbenchReducer from './workbenchSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    workbench: workbenchReducer,
    [claimsApi.reducerPath]: claimsApi.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(claimsApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
